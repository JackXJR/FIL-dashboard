// FEVM 合约余额统计指标计算
import type { ContractBalancePoint } from "@/data/contractBalance";
import { attoToFIL } from "@/utils/format";

export type SimpleTrend = "rising" | "falling" | "stable";

export interface ContractStats {
  /** 最新合约余额（FIL） */
  latest: number;
  /** 起始合约余额（FIL） */
  earliest: number;
  /** 累计变化量（FIL） */
  totalChange: number;
  /** 累计变化百分比 */
  totalChangePct: number;
  /** 最近完整月环比变化量（FIL） */
  lastMonthChange: number;
  /** 最近完整月环比百分比 */
  lastMonthChangePct: number;
  /** 月均增长率（%） */
  monthlyGrowthRate: number;
  trendPhase: "stable" | "accelerating" | "decelerating";
  trend: SimpleTrend;
  count: number;
}

export interface ContractSeriesPoint {
  ts: number;
  label: string;
  balance: number; // FIL
}

export interface ContractMonthlyDelta {
  label: string;
  ts: number;
  balance: number; // 当期余额（FIL）
  change: number; // 环比变化量（FIL）
  changePct: number; // 环比百分比
  isPartial: boolean; // 不足月
}

/** 不足月判定阈值：间隔 < 20 天视为部分采样 */
const PARTIAL_THRESHOLD_SEC = 20 * 86400;

export function toContractSeries(points: ContractBalancePoint[]): ContractSeriesPoint[] {
  return points.map((p) => ({
    ts: p.block_time,
    label: tsLabel(p.block_time),
    balance: attoToFIL(p.contract_total_balance, 2),
  }));
}

/** 月度环比序列 */
export function computeContractDeltas(points: ContractBalancePoint[]): ContractMonthlyDelta[] {
  const result: ContractMonthlyDelta[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const p = points[i];
    const balance = attoToFIL(p.contract_total_balance, 2);
    const prevBalance = attoToFIL(prev.contract_total_balance, 2);
    const change = balance - prevBalance;
    const isPartial = p.block_time - prev.block_time < PARTIAL_THRESHOLD_SEC;
    result.push({
      label: tsLabel(p.block_time),
      ts: p.block_time,
      balance,
      change,
      changePct: (change / prevBalance) * 100,
      isPartial,
    });
  }
  return result;
}

export function computeContractStats(points: ContractBalancePoint[]): ContractStats {
  if (points.length < 3) {
    throw new Error("至少需要 3 个数据点才能计算合约余额统计指标");
  }
  const series = toContractSeries(points);
  const deltas = computeContractDeltas(points);
  const fullMonths = deltas.filter((d) => !d.isPartial);

  const first = series[0];
  const last = series[series.length - 1];

  const latest = last.balance;
  const earliest = first.balance;
  const totalChange = latest - earliest;
  const totalChangePct = (totalChange / earliest) * 100;

  // 最近一个完整月的环比
  const lastFull = fullMonths[fullMonths.length - 1];
  const lastMonthChange = lastFull.change;
  const lastMonthChangePct = lastFull.changePct;

  // 月均增长率（基于完整月的几何平均近似）
  const monthlyGrowthRate = fullMonths.length > 0
    ? (Math.pow(latest / earliest, 1 / fullMonths.length) - 1) * 100
    : 0;

  // 趋势阶段：比较后半段与前半段的平均增速
  const midIdx = Math.floor(fullMonths.length / 2);
  const firstHalf = fullMonths.slice(0, midIdx);
  const secondHalf = fullMonths.slice(midIdx);
  const firstHalfAvgPct = firstHalf.length > 0
    ? firstHalf.reduce((s, d) => s + d.changePct, 0) / firstHalf.length
    : 0;
  const secondHalfAvgPct = secondHalf.length > 0
    ? secondHalf.reduce((s, d) => s + d.changePct, 0) / secondHalf.length
    : 0;
  const diff = secondHalfAvgPct - firstHalfAvgPct;
  const trendPhase: ContractStats["trendPhase"] =
    Math.abs(diff) < 3 ? "stable" : diff > 0 ? "accelerating" : "decelerating";

  const trend: SimpleTrend =
    totalChangePct > 1 ? "rising" : totalChangePct < -1 ? "falling" : "stable";

  return {
    latest,
    earliest,
    totalChange,
    totalChangePct,
    lastMonthChange,
    lastMonthChangePct,
    monthlyGrowthRate,
    trendPhase,
    trend,
    count: points.length,
  };
}

function tsLabel(ts: number): string {
  const d = new Date(ts * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}.${m}`;
}
