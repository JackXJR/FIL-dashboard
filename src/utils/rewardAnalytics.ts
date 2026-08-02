// 产出效率统计指标计算
import type { RewardPoint } from "@/data/miningRewards";
import { attoToFIL, perTiBAttoToFIL } from "@/utils/format";

export type SimpleTrend = "rising" | "falling" | "stable";

export interface RewardStats {
  /** 最新单位算力产出（FIL/TiB） */
  latestPerTiB: number;
  earliestPerTiB: number;
  /** 单位产出累计变化（%） */
  perTiBChangePct: number;
  /** 最近一个完整月的区块奖励产出（FIL） */
  latestMonthlyIssuance: number;
  earliestMonthlyIssuance: number;
  /** 月度产出变化（%） */
  issuanceChangePct: number;
  /** 累计已产出 FIL */
  cumulativeFILLatest: number;
  perTiBTrend: SimpleTrend;
  issuanceTrend: SimpleTrend;
  count: number;
}

export interface RewardSeriesPoint {
  ts: number;
  label: string;
  perTiB: number; // FIL/TiB
  cumulativeFIL: number; // 累计 FIL
}

export interface RewardMonthlyDelta {
  label: string;
  ts: number;
  perTiB: number; // 当期单位产出（FIL/TiB）
  issuance: number; // 当月产出（FIL）
  perTiBPct: number; // 单位产出环比（%）
  issuancePct: number; // 月度产出环比（%）
  isPartial: boolean; // 不足月
}

/** 不足月判定阈值：间隔 < 20 天视为部分采样 */
const PARTIAL_THRESHOLD_SEC = 20 * 86400;

export function toRewardSeries(points: RewardPoint[]): RewardSeriesPoint[] {
  return points.map((p) => ({
    ts: p.block_time,
    label: tsLabel(p.block_time),
    perTiB: perTiBAttoToFIL(Number(p.block_reward_per_tib)),
    cumulativeFIL: attoToFIL(p.acc_block_rewards, 2),
  }));
}

/** 月度环比序列：单位产出环比 + 月度产出（累计差值）环比 */
export function computeRewardDeltas(points: RewardPoint[]): RewardMonthlyDelta[] {
  const result: RewardMonthlyDelta[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const p = points[i];
    const issuanceAtto = p.acc_block_rewards - prev.acc_block_rewards;
    const issuance = attoToFIL(issuanceAtto, 2);
    const perTiB = perTiBAttoToFIL(Number(p.block_reward_per_tib));
    const prevPerTiB = perTiBAttoToFIL(Number(prev.block_reward_per_tib));
    const isPartial = p.block_time - prev.block_time < PARTIAL_THRESHOLD_SEC;
    // issuancePct：与上一个完整月的产出对比（首个 delta 无可比，置 0）
    const prevFull = [...result].reverse().find((d) => !d.isPartial);
    const issuancePct =
      prevFull && !isPartial
        ? ((issuance - prevFull.issuance) / prevFull.issuance) * 100
        : 0;
    result.push({
      label: tsLabel(p.block_time),
      ts: p.block_time,
      perTiB,
      issuance,
      perTiBPct: ((perTiB - prevPerTiB) / prevPerTiB) * 100,
      issuancePct,
      isPartial,
    });
  }
  return result;
}

export function computeRewardStats(points: RewardPoint[]): RewardStats {
  if (points.length < 3) {
    throw new Error("至少需要 3 个数据点才能计算产出效率统计指标");
  }
  const series = toRewardSeries(points);
  const deltas = computeRewardDeltas(points);
  const fullMonths = deltas.filter((d) => !d.isPartial);

  const first = series[0];
  const last = series[series.length - 1];

  const latestPerTiB = last.perTiB;
  const earliestPerTiB = first.perTiB;
  const perTiBChangePct = ((latestPerTiB - earliestPerTiB) / earliestPerTiB) * 100;

  const latestMonthlyIssuance = fullMonths[fullMonths.length - 1].issuance;
  const earliestMonthlyIssuance = fullMonths[0].issuance;
  const issuanceChangePct =
    ((latestMonthlyIssuance - earliestMonthlyIssuance) / earliestMonthlyIssuance) * 100;

  const cumulativeFILLatest = last.cumulativeFIL;

  const trend = (pct: number): SimpleTrend =>
    pct > 1 ? "rising" : pct < -1 ? "falling" : "stable";

  return {
    latestPerTiB,
    earliestPerTiB,
    perTiBChangePct,
    latestMonthlyIssuance,
    earliestMonthlyIssuance,
    issuanceChangePct,
    cumulativeFILLatest,
    perTiBTrend: trend(perTiBChangePct),
    issuanceTrend: trend(issuanceChangePct),
    count: points.length,
  };
}

function tsLabel(ts: number): string {
  const d = new Date(ts * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}.${m}`;
}
