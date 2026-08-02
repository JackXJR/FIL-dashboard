// FIL 投资价值综合评估
// 跨维度整合：网络基本面 / 供应结构 / 产出效率 / FEVM 生态 / 价格与估值
// 各维度评分 0-100，加权汇总后输出投资结论与操作建议
// 评分基于已有 stats 计算（数据驱动），避免硬编码

import type { MinerStats } from "@/utils/analytics";
import type { PowerStats } from "@/utils/powerAnalytics";
import type { RewardStats } from "@/utils/rewardAnalytics";
import type { ContractStats } from "@/utils/contractAnalytics";
import type { ContractCountStats } from "@/utils/contractCountAnalytics";
import type { EvmTxsStats } from "@/utils/evmTxsAnalytics";
import type { EvmGasStats } from "@/utils/evmGasAnalytics";
import type { BaseDataResult } from "@/data/baseData";
import { getSupplySummary, getVestingSchedule, getMiningSchedule, attoToFIL } from "@/data/filCompose";

export interface VerdictInput {
  minerStats: MinerStats;
  powerStats: PowerStats;
  rewardStats: RewardStats;
  contractStats: ContractStats;
  contractCountStats: ContractCountStats;
  evmTxsStats: EvmTxsStats;
  evmGasStats: EvmGasStats;
  baseData: BaseDataResult;
}

export type Tone = "bullish" | "bearish" | "neutral";

export interface DimensionPoint {
  /** 维度标题 */
  label: string;
  /** 英文副标题 */
  sub: string;
  /** 0-100 评分 */
  score: number;
  /** 维度定调 */
  tone: Tone;
  /** 一句话结论 */
  summary: string;
  /** 利好条目 */
  pros: string[];
  /** 利空条目 */
  cons: string[];
  /** 权重（0-1） */
  weight: number;
}

export interface VerdictResult {
  /** 总分 0-100 */
  totalScore: number;
  /** 总定调 */
  tone: Tone;
  /** 投资评级 */
  rating: string;
  /** 评级说明 */
  ratingDesc: string;
  /** 五维评分 */
  dimensions: DimensionPoint[];
  /** 综合结论 */
  conclusion: string;
  /** 投资建议 */
  advice: {
    /** 建议仓位 */
    position: string;
    /** 风险等级 */
    riskLevel: "低" | "中" | "高";
    /** 投资周期 */
    horizon: string;
    /** 操作策略 */
    strategy: string;
    /** 关键看多触发信号 */
    bullTriggers: string[];
    /** 关键看空触发信号 */
    bearTriggers: string[];
  };
}

const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

/** 评分 → 定调：<40 偏空，40-60 中性，>60 偏多 */
function toneFromScore(score: number): Tone {
  if (score >= 60) return "bullish";
  if (score < 40) return "bearish";
  return "neutral";
}

/** 网络基本面：活跃矿工 + 网络算力 + DC 结构优化 */
function scoreNetworkFundamentals(input: VerdictInput): DimensionPoint {
  const { minerStats, powerStats } = input;
  const pros: string[] = [];
  const cons: string[] = [];

  // 起始 50 分
  let score = 50;

  // 矿工衰减：每 -10% 扣 5 分（与算力高度相关，降低重复扣分）
  const minerPct = minerStats.totalChangePct;
  score += (minerPct / 10) * 5;

  // 算力变化：每 -10% 扣 4 分
  const powerPct = powerStats.totalChangePct;
  score += (powerPct / 10) * 4;

  // DC 占比提升（结构优化）：每 +5pp 加 7 分，上限 +21
  const dcGain = Math.max(0, powerStats.dcShareChange);
  score += Math.min(21, (dcGain / 5) * 7);

  // 衰减减速（下行有望放缓）加分
  if (powerStats.trendPhase === "decelerating") score += 5;

  // 风险等级扣分
  if (minerStats.riskLevel === "high") score -= 8;
  else if (minerStats.riskLevel === "medium") score -= 4;

  score = clamp(score);

  // 条目
  if (minerPct < -10) cons.push(`活跃矿工大幅退出 ${minerPct.toFixed(1)}%（${minerStats.earliest} → ${minerStats.latest}），网络安全边际下降`);
  if (powerPct < -10) cons.push(`全网算力收缩 ${powerPct.toFixed(1)}%，存储规模缩水`);
  if (minerStats.riskLevel === "high") cons.push(`矿工月均衰减率 ${minerStats.monthlyDecayRate.toFixed(1)}%/月，风险等级偏高`);
  if (dcGain > 3) pros.push(`DC（真实数据）占比提升 ${dcGain.toFixed(1)}pp 至 ${powerStats.dcShareLatest.toFixed(1)}%，算力结构优化`);
  if (powerStats.trendPhase === "decelerating") pros.push("算力衰减速率已放缓，下行趋势进入减速阶段");

  if (pros.length === 0) pros.push("算力结构仍在自我修正，DC 占比维持高位");
  if (cons.length === 0) cons.push("网络规模尚未出现明显扩张信号");

  return {
    label: "网络基本面",
    sub: "Network Fundamentals",
    score,
    tone: toneFromScore(score),
    weight: 0.2,
    summary: `矿工 ${minerStats.latest}（${minerPct.toFixed(1)}%）、算力 ${powerStats.latestTotal.toFixed(2)} EiB（${powerPct.toFixed(1)}%）同步承压，但 DC 占比升至 ${powerStats.dcShareLatest.toFixed(1)}%，结构优化对冲部分风险。`,
    pros,
    cons,
  };
}

/** 供应结构：锁仓 + 销毁 + 解锁进度 + 流通 */
function scoreSupplyStructure(input: VerdictInput): DimensionPoint {
  const bd = input.baseData;
  const supply = getSupplySummary();
  const vesting = getVestingSchedule();
  const mining = getMiningSchedule();
  const pros: string[] = [];
  const cons: string[] = [];

  let score = 50;

  // 锁仓支撑：locked_rate 每 +5% 加 5 分，上限 +15
  score += Math.min(15, (bd.locked_rate / 5) * 5);
  // 销毁通缩：burn_rate 每 +1% 加 2 分，上限 +8
  score += Math.min(8, bd.burn_rate * 2);
  // 解锁接近尾声：vestedRatio 每 +5% 加 3 分（>75% 才计），上限 +12
  if (vesting.vestedRatio > 75) score += Math.min(12, ((vesting.vestedRatio - 75) / 5) * 3);
  // 挖矿待释放压力：minedRatio 越低通胀压力越大，每 -10% 扣 4 分
  score += ((mining.minedRatio - 50) / 10) * 4;
  // 流通健康
  if (supply.circulatingRatio > 40) score += 4;

  score = clamp(score);

  pros.push(`锁仓率 ${bd.locked_rate.toFixed(1)}%（${(bd.locked / 1e6).toFixed(1)}M FIL 质押），构成价格底部支撑`);
  pros.push(`已销毁 ${(supply.burnt / 1e6).toFixed(2)}M FIL（占总供应 ${supply.burntRatio.toFixed(2)}%），通缩效应累积`);
  pros.push(`解锁进度 ${vesting.vestedRatio.toFixed(1)}%，剩余待解锁仅 ${(attoToFIL(vesting.remaining_vested) / 1e6).toFixed(1)}M FIL，抛压接近尾声`);
  cons.push(`挖矿待释放仍占 ${(100 - mining.minedRatio).toFixed(1)}%（剩余约 ${(attoToFIL(mining.remaining_mined) / 1e6).toFixed(0)}M FIL），长期通胀压力存在`);

  return {
    label: "供应结构",
    sub: "Supply Structure",
    score,
    tone: toneFromScore(score),
    weight: 0.25,
    summary: `锁仓 ${bd.locked_rate.toFixed(1)}% + 销毁 ${bd.burn_rate.toFixed(1)}% + 解锁 ${vesting.vestedRatio.toFixed(1)}% 三重支撑，代币经济学偏多头；挖矿待释放是长期通胀主因。`,
    pros,
    cons,
  };
}

/** 产出效率：单位产出自我修正 */
function scoreYield(input: VerdictInput): DimensionPoint {
  const { rewardStats } = input;
  const pros: string[] = [];
  const cons: string[] = [];

  let score = 50;
  // 单位产出回升：每 +10% 加 8 分，上限 +24；下跌则扣分
  score += Math.max(-24, Math.min(24, (rewardStats.perTiBChangePct / 10) * 8));
  score = clamp(score);

  if (rewardStats.perTiBChangePct > 0) {
    pros.push(`单位算力产出回升 ${rewardStats.perTiBChangePct.toFixed(1)}%（${rewardStats.earliestPerTiB.toFixed(6)} → ${rewardStats.latestPerTiB.toFixed(6)} FIL/TiB），自我修正机制生效`);
    pros.push("剩余矿工单 TiB 收益改善，有助于算力企稳");
  }
  cons.push("产出回升源于算力下降而非需求增长，持续性需观察真实存储需求");

  return {
    label: "产出效率",
    sub: "Mining Yield",
    score,
    tone: toneFromScore(score),
    weight: 0.2,
    summary: `单位产出 ${rewardStats.perTiBChangePct >= 0 ? "回升" : "下行"} ${Math.abs(rewardStats.perTiBChangePct).toFixed(1)}%，自我修正机制${rewardStats.perTiBChangePct >= 0 ? "启动" : "承压"}。`,
    pros,
    cons,
  };
}

/** FEVM 生态：合约余额（资金沉淀）+ 部署/交易/Gas（活跃度） */
function scoreEcosystem(input: VerdictInput): DimensionPoint {
  const { contractStats, contractCountStats, evmTxsStats, evmGasStats } = input;
  const pros: string[] = [];
  const cons: string[] = [];

  let score = 50;
  // 合约余额增长（资金沉淀）：每 +50% 加 8 分，上限 +24
  score += Math.max(-16, Math.min(24, (contractStats.totalChangePct / 50) * 8));
  // 交易活跃度趋势：rising +8 / stable 0 / falling -10
  if (evmTxsStats.trend === "rising") score += 8;
  else if (evmTxsStats.trend === "falling") score -= 10;
  // 部署趋势
  if (contractCountStats.trend === "rising") score += 5;
  else if (contractCountStats.trend === "falling") score -= 6;
  // Gas 消耗趋势
  if (evmGasStats.trend === "falling") score -= 4;

  score = clamp(score);

  if (contractStats.totalChangePct > 20) {
    pros.push(`合约余额强劲增长 ${contractStats.totalChangePct.toFixed(1)}%（${contractStats.earliest.toFixed(1)}M → ${contractStats.latest.toFixed(1)}M FIL），链上资金沉淀加速`);
  }
  if (contractStats.trendPhase === "accelerating") pros.push("合约余额增速加快，DeFi 采用度上行");
  if (evmTxsStats.trend === "falling") cons.push(`合约交易从峰值 ${evmTxsStats.peakCount.toLocaleString()} 回落至 ${evmTxsStats.latest.toLocaleString()}，真实使用活跃度走弱`);
  if (contractCountStats.trend === "falling") cons.push(`合约部署放缓（近 3 月均 ${contractCountStats.recent3Avg.toFixed(0)} vs 早期 ${contractCountStats.first3Avg.toFixed(0)}），开发者热度降温`);
  if (evmGasStats.trend === "falling") cons.push("Gas 消耗下行，链上计算需求减弱");
  if (pros.length === 0) pros.push("生态资金面保持净流入");
  if (cons.length === 0) cons.push("活跃度指标尚未形成向上拐点");

  return {
    label: "FEVM 生态",
    sub: "FEVM Ecosystem",
    score,
    tone: toneFromScore(score),
    weight: 0.2,
    summary: `资金面强（余额 ${contractStats.totalChangePct >= 0 ? "+" : ""}${contractStats.totalChangePct.toFixed(1)}%）但活跃度弱（交易/部署/Gas 均回落），生态"蓄水"先于"用例爆发"。`,
    pros,
    cons,
  };
}

/** 价格与估值：估值水位 + 锁仓底部 + 投机热度 */
function scoreValuation(input: VerdictInput): DimensionPoint {
  const bd = input.baseData;
  const pros: string[] = [];
  const cons: string[] = [];

  let score = 50;
  // 锁仓底部支撑：locked_rate 每 +5% 加 4 分，上限 +12
  score += Math.min(12, (bd.locked_rate / 5) * 4);
  // 低投机热度（换手率 < 5%）加 6 分，> 20% 扣 6 分
  if (bd.change_rate < 5) score += 6;
  else if (bd.change_rate > 20) score -= 6;
  // 市值排名靠后扣分（>50 扣 5）
  if (bd.rank > 50) score -= 5;
  // 24h 上涨小幅加分
  score += Math.max(-4, Math.min(4, bd.price_change_rate));

  score = clamp(score);

  pros.push(`估值处于低位（流通市值 $${(bd.circulating / 1e6).toFixed(0)}M，排名 ${bd.rank}），下行空间受限`);
  pros.push(`换手率 ${bd.change_rate.toFixed(2)}%，投机热度低，筹码换手充分`);
  if (bd.price_change_rate > 0) pros.push(`24h 价格 ${bd.price_change_rate > 0 ? "上涨" : "下跌"} ${Math.abs(bd.price_change_rate).toFixed(1)}%，短期情绪偏暖`);
  cons.push(`单价 $${bd.price.toFixed(3)} 距历史高点较远，市场信心不足`);
  cons.push("缺乏强力上涨催化剂，需链上基本面共振确认");

  return {
    label: "价格与估值",
    sub: "Price & Valuation",
    score,
    tone: toneFromScore(score),
    weight: 0.15,
    summary: `单价 $${bd.price.toFixed(3)}、流通市值 $${(bd.circulating / 1e6).toFixed(0)}M（排名 ${bd.rank}），估值低位 + 锁仓支撑构成安全垫，但缺乏上行催化。`,
    pros,
    cons,
  };
}

/** 总分 → 评级 */
function ratingFromScore(score: number): { rating: string; desc: string; tone: Tone } {
  if (score >= 65) return { rating: "具备投资价值", desc: "多维度共振偏多，基本面健康，可考虑逢低布局", tone: "bullish" };
  if (score >= 50) return { rating: "谨慎观望", desc: "结构性机会与压力并存，建议小仓位观察，等待双重确认信号", tone: "neutral" };
  if (score >= 35) return { rating: "中性偏空", desc: "基本面承压，短期缺乏向上动力，建议轻仓或观望", tone: "neutral" };
  return { rating: "暂不具备投资价值", desc: "多维度同步恶化，下行风险显著，建议规避", tone: "bearish" };
}

/** 综合评估主入口 */
export function computeVerdict(input: VerdictInput): VerdictResult {
  const dimensions: DimensionPoint[] = [
    scoreNetworkFundamentals(input),
    scoreSupplyStructure(input),
    scoreYield(input),
    scoreEcosystem(input),
    scoreValuation(input),
  ];

  const totalScore = dimensions.reduce((s, d) => s + d.score * d.weight, 0);
  const { rating, desc, tone } = ratingFromScore(totalScore);

  // 综合结论
  const netDim = dimensions.find((d) => d.label === "网络基本面")!;
  const supplyDim = dimensions.find((d) => d.label === "供应结构")!;
  const ecoDim = dimensions.find((d) => d.label === "FEVM 生态")!;
  const yieldDim = dimensions.find((d) => d.label === "产出效率")!;

  const conclusion =
    `FIL 当前呈现"代币经济学偏多、网络基本面偏空"的分化格局：` +
    `${supplyDim.tone === "bullish" ? "锁仓+销毁+解锁尾声三重支撑代币结构" : "代币结构中性"}，` +
    `${yieldDim.tone === "bullish" ? "产出自我修正机制已启动" : "产出修正尚未见效"}，` +
    `${ecoDim.tone === "bullish" ? "FEVM 资金面强劲但活跃度待跟进" : "FEVM 生态活跃度走弱"}，` +
    `但${netDim.tone === "bearish" ? "矿工与算力同步收缩构成主要下行风险" : "网络规模扩张乏力"}。` +
    `综合评分 ${totalScore.toFixed(0)}/100，定调「${rating}」。`;

  // 风险等级：网络基本面 + 矿工风险
  const riskLevel: "低" | "中" | "高" =
    input.minerStats.riskLevel === "high" ? "高" : input.minerStats.riskLevel === "medium" ? "中" : "低";

  // 建议仓位：分数越高仓位越重
  let position: string;
  if (totalScore >= 65) position = "建议仓位 5-10%（逢低分批建仓）";
  else if (totalScore >= 50) position = "建议仓位 1-3%（小仓位试探 / 定投观察）";
  else if (totalScore >= 35) position = "建议仓位 0-1%（轻仓或空仓观望）";
  else position = "建议空仓规避";

  // 投资周期
  const horizon =
    totalScore >= 50
      ? "中长期（6-12 个月+），等待算力企稳与生态活跃度回升共振"
      : "短期观望为主，待基本面出现明确拐点再介入";

  // 操作策略
  const strategy =
    totalScore >= 65
      ? "逢回调分批买入，以锁仓支撑位为止损参照，持有等待生态数据兑现"
      : totalScore >= 50
        ? "不建议追高；可小仓位定投积累，重点跟踪算力企稳 + 合约活跃度回升双重确认后再加仓"
        : totalScore >= 35
          ? "以观望为主，避免左侧接刀；若出现算力止跌 + 矿工数回升信号可轻仓试探"
          : "规避为主，等待基本面止跌企稳后再评估";

  // 触发信号
  const bullTriggers = [
    "活跃矿工数止跌回升（月环比转正）",
    "全网算力企稳或回升，DC 占比维持 85%+",
    "FEVM 合约交易笔数与 Gas 消耗重回上升通道",
    "单位产出持续回升且伴随真实存储需求增长",
    "价格放量突破并站稳关键阻力位",
  ];
  const bearTriggers = [
    "矿工数与算力加速下行，月衰减率扩大",
    "锁仓率显著下滑（矿工大规模解除质押）",
    "合约余额由升转降（链上资金外流）",
    "待释放 FIL 集中解锁引发抛压",
    "FEVM 活跃度持续萎缩，生态叙事证伪",
  ];

  return {
    totalScore,
    tone,
    rating,
    ratingDesc: desc,
    dimensions,
    conclusion,
    advice: {
      position,
      riskLevel,
      horizon,
      strategy,
      bullTriggers,
      bearTriggers,
    },
  };
}
