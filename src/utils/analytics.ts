// 活跃节点数统计指标计算
import type { ActiveMinerPoint } from "@/data/activeMiners";

export type TrendPhase = "stable" | "accelerating" | "decelerating";
export type RiskLevel = "low" | "medium" | "high";

export interface MinerStats {
  /** 最新节点数 */
  latest: number;
  /** 起始节点数 */
  earliest: number;
  /** 数据点总数 */
  count: number;
  /** 累计变化量 */
  totalChange: number;
  /** 累计变化百分比（如 -61.2） */
  totalChangePct: number;
  /** 最近一月环比变化量 */
  lastMonthChange: number;
  /** 最近一月环比百分比 */
  lastMonthChangePct: number;
  /** 月均衰减率（如 -7.6 表示 -7.6%/月） */
  monthlyDecayRate: number;
  /** 最大单月跌幅百分比 */
  maxMonthlyDropPct: number;
  /** 最大单月跌幅发生月份 */
  maxMonthlyDropLabel: string;
  /** 趋势阶段 */
  trendPhase: TrendPhase;
  /** 风险等级 */
  riskLevel: RiskLevel;
}

export interface MonthlyDelta {
  label: string;
  ts: number;
  value: number;
  prev: number;
  delta: number;
  pct: number;
}

/** 计算每月环比变化序列 */
export function computeMonthlyDeltas(points: ActiveMinerPoint[]): MonthlyDelta[] {
  return points.slice(1).map((p, i) => {
    const prev = points[i];
    const delta = p.active_miner_count - prev.active_miner_count;
    const pct = (delta / prev.active_miner_count) * 100;
    return {
      ts: p.block_time,
      label: tsLabel(p.block_time),
      value: p.active_miner_count,
      prev: prev.active_miner_count,
      delta,
      pct,
    };
  });
}

/** 计算全部派生统计指标 */
export function computeMinerStats(points: ActiveMinerPoint[]): MinerStats {
  if (points.length < 2) {
    throw new Error("至少需要 2 个数据点才能计算统计指标");
  }

  const latest = points[points.length - 1].active_miner_count;
  const earliest = points[0].active_miner_count;
  const totalChange = latest - earliest;
  const totalChangePct = (totalChange / earliest) * 100;

  const deltas = computeMonthlyDeltas(points);
  const lastDelta = deltas[deltas.length - 1];
  const lastMonthChange = lastDelta.delta;
  const lastMonthChangePct = lastDelta.pct;

  // 月均衰减率（复合）：r = (latest/earliest)^(1/n) - 1
  const n = deltas.length;
  const ratio = latest / earliest;
  const monthlyDecayRate = (Math.pow(ratio, 1 / n) - 1) * 100;

  // 最大单月跌幅
  let maxMonthlyDropPct = 0;
  let maxMonthlyDropLabel = "";
  for (const d of deltas) {
    if (d.pct < maxMonthlyDropPct) {
      maxMonthlyDropPct = d.pct;
      maxMonthlyDropLabel = d.label;
    }
  }

  // 趋势阶段：比较前半段与后半段的平均月衰减率
  const half = Math.floor(deltas.length / 2);
  const firstHalf = deltas.slice(0, half);
  const secondHalf = deltas.slice(half);
  const avg = (arr: MonthlyDelta[]) =>
    arr.reduce((s, d) => s + d.pct, 0) / arr.length;
  const firstAvg = avg(firstHalf);
  const secondAvg = avg(secondHalf);
  const diff = Math.abs(secondAvg) - Math.abs(firstAvg);
  let trendPhase: TrendPhase;
  if (Math.abs(diff) < 1) {
    trendPhase = "stable";
  } else if (secondAvg < firstAvg) {
    // 后半段更负 → 衰减加速
    trendPhase = "accelerating";
  } else {
    trendPhase = "decelerating";
  }

  // 风险等级：基于月均衰减率绝对值
  const absRate = Math.abs(monthlyDecayRate);
  let riskLevel: RiskLevel;
  if (absRate < 3) riskLevel = "low";
  else if (absRate < 7) riskLevel = "medium";
  else riskLevel = "high";

  return {
    latest,
    earliest,
    count: points.length,
    totalChange,
    totalChangePct,
    lastMonthChange,
    lastMonthChangePct,
    monthlyDecayRate,
    maxMonthlyDropPct,
    maxMonthlyDropLabel,
    trendPhase,
    riskLevel,
  };
}

function tsLabel(ts: number): string {
  const d = new Date(ts * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}.${m}`;
}
