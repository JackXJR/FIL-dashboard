// FEVM 合约交易笔数统计指标计算
// 流量指标（月度交易笔数），分析侧重使用活跃度趋势与波动性
import type { EvmTxsPoint } from "@/data/evmTxs";

export type SimpleTrend = "rising" | "falling" | "stable";

export interface EvmTxsStats {
  /** 最新完整月交易数（排除不足月） */
  latest: number;
  /** 最新原始值（含不足月） */
  latestRaw: number;
  /** 首月交易数 */
  earliest: number;
  /** 峰值交易数 */
  peakCount: number;
  /** 峰值所在月份标签 */
  peakLabel: string;
  /** 峰值时间戳 */
  peakTs: number;
  /** 完整月平均交易数 */
  avgMonthly: number;
  /** 最近 3 个完整月平均 */
  recent3Avg: number;
  /** 最早 3 个完整月平均 */
  first3Avg: number;
  /** 完整月累计交易总数 */
  totalTxs: number;
  /** 最新完整月日均交易数（按 30 天估算） */
  dailyAvgLatest: number;
  /** 波动性（变异系数 CV = std/mean * 100，%） */
  volatility: number;
  trendPhase: "stable" | "accelerating" | "decelerating";
  trend: SimpleTrend;
  /** 数据点总数 */
  count: number;
  /** 完整月数量 */
  fullMonthCount: number;
}

export interface EvmTxsSeriesPoint {
  ts: number;
  label: string;
  txs: number;
}

export interface EvmTxsMonthlyDelta {
  label: string;
  ts: number;
  txs: number; // 当月交易数
  change: number; // 环比变化量
  changePct: number; // 环比百分比
  isPartial: boolean; // 不足月
}

/** 不足月判定阈值：间隔 < 20 天视为部分采样 */
const PARTIAL_THRESHOLD_SEC = 20 * 86400;
/** 月均天数估算（用于日均交易数） */
const DAYS_PER_MONTH = 30;

export function toEvmTxsSeries(points: EvmTxsPoint[]): EvmTxsSeriesPoint[] {
  return points.map((p) => ({
    ts: p.timestamp,
    label: tsLabel(p.timestamp),
    txs: p.txs_count,
  }));
}

/** 月度环比序列 */
export function computeEvmTxsDeltas(points: EvmTxsPoint[]): EvmTxsMonthlyDelta[] {
  const result: EvmTxsMonthlyDelta[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const p = points[i];
    const txs = p.txs_count;
    const prevTxs = prev.txs_count;
    const change = txs - prevTxs;
    const isPartial = p.timestamp - prev.timestamp < PARTIAL_THRESHOLD_SEC;
    result.push({
      label: tsLabel(p.timestamp),
      ts: p.timestamp,
      txs,
      change,
      changePct: prevTxs !== 0 ? (change / prevTxs) * 100 : 0,
      isPartial,
    });
  }
  return result;
}

export function computeEvmTxsStats(points: EvmTxsPoint[]): EvmTxsStats {
  if (points.length < 3) {
    throw new Error("至少需要 3 个数据点才能计算 EVM 交易统计指标");
  }
  const series = toEvmTxsSeries(points);
  const deltas = computeEvmTxsDeltas(points);
  // 完整月 = 非不足月的环比点；首个点本身视为完整月（基准）
  const fullMonths = [
    series[0],
    ...deltas.filter((d) => !d.isPartial).map((d) => ({ ts: d.ts, label: d.label, txs: d.txs })),
  ];
  const fullCounts = fullMonths.map((m) => m.txs);

  const earliest = fullCounts[0];
  const latest = fullCounts[fullCounts.length - 1];
  const latestRaw = series[series.length - 1].txs;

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
  const totalTxs = fullCounts.reduce((s, v) => s + v, 0);
  const dailyAvgLatest = latest / DAYS_PER_MONTH;

  const recent3Avg = avgOfLast(fullCounts, 3);
  const first3Avg = avgOfFirst(fullCounts, 3);

  // 波动性：变异系数 CV
  const variance =
    fullCounts.reduce((s, v) => s + (v - avgMonthly) ** 2, 0) / fullCounts.length;
  const std = Math.sqrt(variance);
  const volatility = avgMonthly !== 0 ? (std / avgMonthly) * 100 : 0;

  // 趋势阶段：前后半段均值对比
  const midIdx = Math.floor(fullCounts.length / 2);
  const firstHalf = fullCounts.slice(0, midIdx);
  const secondHalf = fullCounts.slice(midIdx);
  const firstHalfAvg =
    firstHalf.length > 0 ? firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length : 0;
  const secondHalfAvg =
    secondHalf.length > 0 ? secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length : 0;
  const overallAvg = avgMonthly || 1;
  const diffRatio = (secondHalfAvg - firstHalfAvg) / overallAvg;
  const trendPhase: EvmTxsStats["trendPhase"] =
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
    totalTxs,
    dailyAvgLatest,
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
