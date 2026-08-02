// FEVM 合约部署数量统计指标计算
// 与合约余额不同：这是「流量」指标（月度新增部署数），分析侧重活跃度趋势与波动性
import type { ContractCountPoint } from "@/data/contractCount";

export type SimpleTrend = "rising" | "falling" | "stable";

export interface ContractCountStats {
  /** 最新完整月部署数（排除不足月） */
  latest: number;
  /** 最新原始值（含不足月） */
  latestRaw: number;
  /** 首月部署数 */
  earliest: number;
  /** 峰值部署数 */
  peakCount: number;
  /** 峰值所在月份标签 */
  peakLabel: string;
  /** 峰值时间戳 */
  peakTs: number;
  /** 完整月平均部署数 */
  avgMonthly: number;
  /** 最近 3 个完整月平均 */
  recent3Avg: number;
  /** 最早 3 个完整月平均 */
  first3Avg: number;
  /** 完整月累计部署总数 */
  totalDeployed: number;
  /** 波动性（变异系数 CV = std/mean * 100，%） */
  volatility: number;
  trendPhase: "stable" | "accelerating" | "decelerating";
  trend: SimpleTrend;
  /** 数据点总数 */
  count: number;
  /** 完整月数量 */
  fullMonthCount: number;
}

export interface ContractCountSeriesPoint {
  ts: number;
  label: string;
  count: number;
}

export interface ContractCountMonthlyDelta {
  label: string;
  ts: number;
  count: number; // 当月部署数
  change: number; // 环比变化量
  changePct: number; // 环比百分比
  isPartial: boolean; // 不足月
}

/** 不足月判定阈值：间隔 < 20 天视为部分采样 */
const PARTIAL_THRESHOLD_SEC = 20 * 86400;

export function toContractCountSeries(points: ContractCountPoint[]): ContractCountSeriesPoint[] {
  return points.map((p) => ({
    ts: p.block_time,
    label: tsLabel(p.block_time),
    count: p.contract_counts,
  }));
}

/** 月度环比序列 */
export function computeContractCountDeltas(points: ContractCountPoint[]): ContractCountMonthlyDelta[] {
  const result: ContractCountMonthlyDelta[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const p = points[i];
    const count = p.contract_counts;
    const prevCount = prev.contract_counts;
    const change = count - prevCount;
    const isPartial = p.block_time - prev.block_time < PARTIAL_THRESHOLD_SEC;
    result.push({
      label: tsLabel(p.block_time),
      ts: p.block_time,
      count,
      change,
      changePct: prevCount !== 0 ? (change / prevCount) * 100 : 0,
      isPartial,
    });
  }
  return result;
}

export function computeContractCountStats(points: ContractCountPoint[]): ContractCountStats {
  if (points.length < 3) {
    throw new Error("至少需要 3 个数据点才能计算合约部署统计指标");
  }
  const series = toContractCountSeries(points);
  const deltas = computeContractCountDeltas(points);
  // 完整月 = 非不足月的环比点；首个点本身视为完整月（基准）
  const fullMonths = [series[0], ...deltas.filter((d) => !d.isPartial).map((d) => ({
    ts: d.ts,
    label: d.label,
    count: d.count,
  }))];
  const fullCounts = fullMonths.map((m) => m.count);

  const earliest = fullCounts[0];
  // latest = 最后一个完整月
  const latest = fullCounts[fullCounts.length - 1];
  // latestRaw = 原始最后一个点（可能不足月）
  const latestRaw = series[series.length - 1].count;

  // 峰值
  let peakIdx = 0;
  for (let i = 1; i < fullCounts.length; i++) {
    if (fullCounts[i] > fullCounts[peakIdx]) peakIdx = i;
  }
  const peakCount = fullCounts[peakIdx];
  const peakLabel = fullMonths[peakIdx].label;
  const peakTs = fullMonths[peakIdx].ts;

  // 平均
  const avgMonthly = fullCounts.reduce((s, v) => s + v, 0) / fullCounts.length;
  const totalDeployed = fullCounts.reduce((s, v) => s + v, 0);

  // 最近 3 / 最早 3 完整月平均
  const recent3Avg = avgOfLast(fullCounts, 3);
  const first3Avg = avgOfFirst(fullCounts, 3);

  // 波动性：变异系数 CV（标准差 / 均值 * 100）
  const variance = fullCounts.reduce((s, v) => s + (v - avgMonthly) ** 2, 0) / fullCounts.length;
  const std = Math.sqrt(variance);
  const volatility = avgMonthly !== 0 ? (std / avgMonthly) * 100 : 0;

  // 趋势阶段：前后半段均值对比
  const midIdx = Math.floor(fullCounts.length / 2);
  const firstHalf = fullCounts.slice(0, midIdx);
  const secondHalf = fullCounts.slice(midIdx);
  const firstHalfAvg = firstHalf.length > 0
    ? firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length
    : 0;
  const secondHalfAvg = secondHalf.length > 0
    ? secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length
    : 0;
  const overallAvg = avgMonthly || 1;
  const diffRatio = (secondHalfAvg - firstHalfAvg) / overallAvg; // 相对均值的偏差比
  const trendPhase: ContractCountStats["trendPhase"] =
    Math.abs(diffRatio) < 0.1 ? "stable" : diffRatio > 0 ? "accelerating" : "decelerating";

  // 趋势方向：最近3月均值 vs 最早3月均值
  const trendRatio = first3Avg !== 0 ? recent3Avg / first3Avg : 1;
  const trend: SimpleTrend =
    trendRatio > 1.1 ? "rising" : trendRatio < 0.9 ? "falling" : "stable";

  return {
    latest,
    latestRaw,
    earliest,
    peakCount,
    peakLabel,
    peakTs,
    avgMonthly,
    recent3Avg,
    first3Avg,
    totalDeployed,
    volatility,
    trendPhase,
    trend,
    count: points.length,
    fullMonthCount: fullMonths.length,
  };
}

function avgOfLast(arr: number[], n: number): number {
  const slice = arr.slice(Math.max(0, arr.length - n));
  return slice.length > 0 ? slice.reduce((s, v) => s + v, 0) / slice.length : 0;
}

function avgOfFirst(arr: number[], n: number): number {
  const slice = arr.slice(0, Math.min(n, arr.length));
  return slice.length > 0 ? slice.reduce((s, v) => s + v, 0) / slice.length : 0;
}

function tsLabel(ts: number): string {
  const d = new Date(ts * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}.${m}`;
}
