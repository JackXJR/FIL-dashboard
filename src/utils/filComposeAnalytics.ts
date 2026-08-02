// FIL 用途分布分析工具
// 基于 FilCompose 数据计算代币结构、释放节奏等衍生指标
// 数据单位：attoFIL（bigint），转换为 FIL（number）进行分析

import {
  filCompose,
  attoToFIL,
  getReleasedUsage,
  getDistributionSchedule,
  getMiningSchedule,
  getVestingSchedule,
  getReserveSchedule,
  getSupplySummary,
  TOTAL_SUPPLY_FIL,
} from "@/data/filCompose";

/** DonutChart 片段 */
export interface DistributionSegment {
  label: string;
  value: number;
  color: string;
}

/** 已释放用途片段（用于 DonutChart） */
export function computeReleasedUsageSegments(): DistributionSegment[] {
  const usage = getReleasedUsage();
  return [
    {
      label: "扇区抵押",
      value: attoToFIL(usage.locked),
      color: "rgb(16 185 129)", // emerald-500
    },
    {
      label: "已销毁",
      value: attoToFIL(usage.burnt),
      color: "rgb(59 130 246)", // blue-500
    },
    {
      label: "可交易流通",
      value: attoToFIL(usage.circulating),
      color: "rgb(245 158 11)", // amber-500
    },
    {
      label: "其他（基金会支出等）",
      value: attoToFIL(usage.other),
      color: "rgb(107 114 128)", // gray-500
    },
  ];
}

/** 代币分配细则片段（用于 DonutChart） */
export function computeDistributionSegments(): DistributionSegment[] {
  const schedule = getDistributionSchedule();
  return schedule.map((item) => ({
    label: item.label,
    value: item.amount,
    color: item.color,
  }));
}

/** 释放节奏分析 */
export interface ReleaseRhythm {
  /** 已挖出 FIL（百万） */
  minedM: number;
  /** 剩余可挖 FIL（百万） */
  remainingMinedM: number;
  /** 挖矿完成度 */
  minedCompletionRatio: number;
  /** 已解锁 FIL（百万） */
  vestedM: number;
  /** 剩余待解锁 FIL（百万） */
  remainingVestedM: number;
  /** 解锁完成度 */
  vestedCompletionRatio: number;
  /** 已支出基金会 FIL（百万） */
  disbursedM: number;
  /** 基金会剩余 FIL（百万） */
  remainingReserveM: number;
  /** 基金会支出完成度 */
  reserveCompletionRatio: number;
  /** 已销毁 FIL（百万） */
  burntM: number;
  /** 销毁占总供应比 */
  burntToSupplyRatio: number;
  /** 流通 FIL（百万） */
  circulatingM: number;
  /** 流通占总供应比 */
  circulatingToSupplyRatio: number;
}

/** 综合释放节奏分析 */
export function analyzeReleaseRhythm(): ReleaseRhythm {
  const mining = getMiningSchedule();
  const vesting = getVestingSchedule();
  const reserve = getReserveSchedule();
  const supply = getSupplySummary();

  return {
    minedM: attoToFIL(mining.mined) / 1e6,
    remainingMinedM: attoToFIL(mining.remaining_mined) / 1e6,
    minedCompletionRatio: mining.minedRatio,
    vestedM: attoToFIL(vesting.vested) / 1e6,
    remainingVestedM: attoToFIL(vesting.remaining_vested) / 1e6,
    vestedCompletionRatio: vesting.vestedRatio,
    disbursedM: attoToFIL(reserve.disbursed) / 1e6,
    remainingReserveM: attoToFIL(reserve.remaining) / 1e6,
    reserveCompletionRatio: reserve.disbursedRatio,
    burntM: supply.burnt / 1e6,
    burntToSupplyRatio: supply.burntRatio,
    circulatingM: supply.circulating / 1e6,
    circulatingToSupplyRatio: supply.circulatingRatio,
  };
}

/** 代币结构诊断 */
export interface StructureDiagnosis {
  supplyHealthy: boolean;
  miningOnTrack: boolean;
  vestingOnTrack: boolean;
  burnAccumulating: boolean;
  circulatingHealthy: boolean;
}

/** 代币结构诊断 */
export function diagnoseStructure(): StructureDiagnosis {
  const mining = getMiningSchedule();
  const vesting = getVestingSchedule();
  const supply = getSupplySummary();

  return {
    /** 已释放 > 50% 且仍有待释放 = 健康 */
    supplyHealthy: supply.releasedRatio > 40 && supply.unreleasedRatio > 20,
    /** 挖矿进度正常（> 35%） */
    miningOnTrack: mining.minedRatio > 35,
    /** 解锁进度正常（> 75%） */
    vestingOnTrack: vesting.vestedRatio > 75,
    /** 销毁累积（> 40M FIL） */
    burnAccumulating: supply.burnt > 40_000_000,
    /** 流通健康（> 40%） */
    circulatingHealthy: supply.circulatingRatio > 40,
  };
}

/** 生成代币结构相关的投资信号 */
export function buildStructureSignals(): {
  tone: "bullish" | "bearish" | "neutral";
  title: string;
  detail: string;
  highlight?: string;
}[] {
  const signals: {
    tone: "bullish" | "bearish" | "neutral";
    title: string;
    detail: string;
    highlight?: string;
  }[] = [];

  const diag = diagnoseStructure();
  const supply = getSupplySummary();
  const mining = getMiningSchedule();
  const vesting = getVestingSchedule();
  const reserve = getReserveSchedule();

  // 流通健康（利好）
  if (diag.circulatingHealthy) {
    signals.push({
      tone: "bullish",
      title: "流通盘活跃",
      highlight: `${supply.circulatingRatio.toFixed(1)}% 占总供应`,
      detail: `已有 ${(supply.circulating / 1e6).toFixed(2)}M FIL 进入可交易流通，
        占总供应的 ${supply.circulatingRatio.toFixed(1)}%，
        市场流动性充足，有利于价格发现。`,
    });
  }

  // 挖矿进度（利好）
  if (diag.miningOnTrack) {
    signals.push({
      tone: "bullish",
      title: "挖矿释放有序",
      highlight: `${mining.minedRatio.toFixed(1)}% 完成度`,
      detail: `已挖出 ${attoToFIL(mining.mined).toFixed(0)} FIL，
        完成挖矿总量的 ${mining.minedRatio.toFixed(1)}%，
        矿工持续获得奖励，支撑 FIL 经济循环。`,
    });
  }

  // 解锁进度（利好）
  if (diag.vestingOnTrack) {
    signals.push({
      tone: "bullish",
      title: "解锁释放进入尾声",
      highlight: `${vesting.vestedRatio.toFixed(1)}% 已解锁`,
      detail: `${vesting.vestedRatio.toFixed(1)}% 的初始解锁份额已释放完毕，
        剩余 ${attoToFIL(vesting.remaining_vested).toFixed(0)} FIL 待解锁，
        未来解锁压力逐步减轻。`,
    });
  }

  // 基金会支出（中性）
  if (reserve.disbursedRatio > 35) {
    signals.push({
      tone: "neutral",
      title: "基金会资金使用",
      highlight: `${reserve.disbursedRatio.toFixed(1)}% 已支出`,
      detail: `基金会已支出 ${attoToFIL(reserve.disbursed).toFixed(0)} FIL（占基金会总资金的 ${reserve.disbursedRatio.toFixed(1)}%），
        剩余 ${attoToFIL(reserve.remaining).toFixed(0)} FIL 将持续支持生态发展。`,
    });
  }

  // 销毁累积（利好）
  if (diag.burnAccumulating) {
    signals.push({
      tone: "bullish",
      title: "永久销毁累积",
      highlight: `${(supply.burnt / 1e6).toFixed(2)}M FIL 已销毁`,
      detail: `已有 ${(supply.burnt / 1e6).toFixed(2)}M FIL 被永久销毁，
        占总供应的 ${supply.burntRatio.toFixed(2)}%，
        通缩效应持续增强长期价值支撑。`,
    });
  }

  // 扇区抵押（利好）
  const lockedFIL = attoToFIL(filCompose.locked);
  if (lockedFIL > 50_000_000) {
    signals.push({
      tone: "bullish",
      title: "扇区抵押支撑",
      highlight: `${(lockedFIL / 1e6).toFixed(2)}M FIL 质押`,
      detail: `${(lockedFIL / 1e6).toFixed(2)}M FIL 被扇区锁定，
        占总供应的 ${((lockedFIL / TOTAL_SUPPLY_FIL) * 100).toFixed(2)}%，
        矿工长期质押构成 FIL 价格的坚实底部支撑。`,
    });
  }

  return signals;
}

/** 释放节奏摘要 */
export function getRhythmSummary() {
  const mining = getMiningSchedule();
  const vesting = getVestingSchedule();
  const reserve = getReserveSchedule();

  return {
    mined: attoToFIL(mining.mined),
    remainingMined: attoToFIL(mining.remaining_mined),
    minedRatio: mining.minedRatio,
    vested: attoToFIL(vesting.vested),
    remainingVested: attoToFIL(vesting.remaining_vested),
    vestedRatio: vesting.vestedRatio,
    disbursed: attoToFIL(reserve.disbursed),
    remainingReserve: attoToFIL(reserve.remaining),
    disbursedRatio: reserve.disbursedRatio,
  };
}
