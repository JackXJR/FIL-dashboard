// FEVM 合约 Gas 消耗统计指标计算
// 流量指标（月度 gas 消耗），bigint 输入，内部换算为 GigaGas (1 GGas = 1e9 gas) 做统计
import type { EvmGasPoint } from "@/data/evmGas";

export type SimpleTrend = "rising" | "falling" | "stable";

/** 1 GigaGas = 1e9 gas */
const GIGA = 10n ** 9n;

/** 将 bigint gas 换算为 GigaGas (number)，保留指定小数位 */
export function gasToGigaGas(gas: bigint, decimals = 2): number {
  const scale = 10n ** BigInt(decimals);
  return Number((gas * scale) / GIGA) / Number(scale);
}

export interface EvmGasStats {
  /** 最新完整月 gas 消耗（GGas，排除不足月） */
  latest: number;
  /** 最新原始值（GGas，含不足月） */
  latestRaw: number;
  /** 首月 gas 消耗（GGas） */
  earliest: number;
  /** 峰值 gas 消耗（GGas） */
  peakCount: number;
  /** 峰值所在月份标签 */
  peakLabel: string;
  /** 峰值时间戳 */
  peakTs: number;
  /** 完整月平均 gas 消耗（GGas） */
  avgMonthly: number;
  /** 最近 3 个完整月平均（GGas） */
  recent3Avg: number;
  /** 最早 3 个完整月平均（GGas） */
  first3Avg: number;
  /** 完整月累计 gas 消耗（GGas） */
  totalGas: number;
  /** 最新完整月日均 gas 消耗（GGas，按 30 天估算） */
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

export interface EvmGasSeriesPoint {
  ts: number;
  label: string;
  gas: number; // GGas
}

export interface EvmGasMonthlyDelta {
  label: string;
  ts: number;
  gas: number; // 当月 gas 消耗（GGas）
  change: number; // 环比变化量（GGas）
  changePct: number; // 环比百分比
  isPartial: boolean; // 不足月
}

/** 不足月判定阈值：间隔 < 20 天视为部分采样 */
const PARTIAL_THRESHOLD_SEC = 20 * 86400;
/** 月均天数估算（用于日均 gas） */
const DAYS_PER_MONTH = 30;

export function toEvmGasSeries(points: EvmGasPoint[]): EvmGasSeriesPoint[] {
  return points.map((p) => ({
    ts: p.timestamp,
    label: tsLabel(p.timestamp),
    gas: gasToGigaGas(p.txs_gas, 2),
  }));
}

/** 月度环比序列 */
export function computeEvmGasDeltas(points: EvmGasPoint[]): EvmGasMonthlyDelta[] {
  const result: EvmGasMonthlyDelta[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const p = points[i];
    const gas = gasToGigaGas(p.txs_gas, 2);
    const prevGas = gasToGigaGas(prev.txs_gas, 2);
    const change = gas - prevGas;
    const isPartial = p.timestamp - prev.timestamp < PARTIAL_THRESHOLD_SEC;
    result.push({
      label: tsLabel(p.timestamp),
      ts: p.timestamp,
      gas,
      change,
      changePct: prevGas !== 0 ? (change / prevGas) * 100 : 0,
      isPartial,
    });
  }
  return result;
}

export function computeEvmGasStats(points: EvmGasPoint[]): EvmGasStats {
  if (points.length < 3) {
    throw new Error("至少需要 3 个数据点才能计算 EVM Gas 统计指标");
  }
  const series = toEvmGasSeries(points);
  const deltas = computeEvmGasDeltas(points);
  // 完整月 = 非不足月的环比点；首个点本身视为完整月（基准）
  const fullMonths = [
    series[0],
    ...deltas.filter((d) => !d.isPartial).map((d) => ({ ts: d.ts, label: d.label, gas: d.gas })),
  ];
  const fullCounts = fullMonths.map((m) => m.gas);

  const earliest = fullCounts[0];
  const latest = fullCounts[fullCounts.length - 1];
  const latestRaw = series[series.length - 1].gas;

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
  const totalGas = fullCounts.reduce((s, v) => s + v, 0);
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
  const trendPhase: EvmGasStats["trendPhase"] =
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
    totalGas,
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
