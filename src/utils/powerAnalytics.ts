// 网络算力统计指标计算
import type { PowerPoint } from "@/data/networkPower";
import { bytesToEiB } from "@/utils/format";
import type { TrendPhase, RiskLevel } from "@/utils/analytics";

export interface PowerStats {
  /** 最新总算力（EiB） */
  latestTotal: number;
  latestDC: number;
  latestCC: number;
  earliestTotal: number;
  earliestDC: number;
  earliestCC: number;
  /** 总算力累计变化百分比 */
  totalChangePct: number;
  dcChangePct: number;
  ccChangePct: number;
  /** DC 占比（%） */
  dcShareLatest: number;
  dcShareEarliest: number;
  /** DC 占比变化（百分点） */
  dcShareChange: number;
  /** 总算力月均衰减率（%/月） */
  totalMonthlyDecayRate: number;
  dcMonthlyDecayRate: number;
  ccMonthlyDecayRate: number;
  count: number;
  trendPhase: TrendPhase;
  riskLevel: RiskLevel;
}

export interface PowerSeriesPoint {
  ts: number;
  label: string;
  dc: number; // EiB
  cc: number; // EiB
  total: number; // EiB
  dcShare: number; // %
}

/** 转换为 EiB 序列，便于图表与统计消费 */
export function toEiBSeries(points: PowerPoint[]): PowerSeriesPoint[] {
  return points.map((p) => {
    const dc = bytesToEiB(p.dc);
    const cc = bytesToEiB(p.cc);
    const total = dc + cc;
    return {
      ts: p.block_time,
      label: tsLabel(p.block_time),
      dc,
      cc,
      total,
      dcShare: (dc / total) * 100,
    };
  });
}

export interface PowerMonthlyDelta {
  label: string;
  ts: number;
  total: number;
  dc: number;
  cc: number;
  totalDelta: number;
  totalPct: number;
  dcShare: number;
  dcShareDelta: number; // 占比变化（百分点）
}

/** 月度环比序列（总算力变化 + DC 占比变化） */
export function computePowerDeltas(points: PowerPoint[]): PowerMonthlyDelta[] {
  const series = toEiBSeries(points);
  return series.slice(1).map((cur, i) => {
    const prev = series[i];
    return {
      label: cur.label,
      ts: cur.ts,
      total: cur.total,
      dc: cur.dc,
      cc: cur.cc,
      totalDelta: cur.total - prev.total,
      totalPct: ((cur.total - prev.total) / prev.total) * 100,
      dcShare: cur.dcShare,
      dcShareDelta: cur.dcShare - prev.dcShare,
    };
  });
}

export function computePowerStats(points: PowerPoint[]): PowerStats {
  if (points.length < 2) {
    throw new Error("至少需要 2 个数据点才能计算统计指标");
  }
  const series = toEiBSeries(points);
  const first = series[0];
  const last = series[series.length - 1];

  const pct = (now: number, prev: number) => ((now - prev) / prev) * 100;
  const totalChangePct = pct(last.total, first.total);
  const dcChangePct = pct(last.dc, first.dc);
  const ccChangePct = pct(last.cc, first.cc);

  const dcShareLatest = last.dcShare;
  const dcShareEarliest = first.dcShare;
  const dcShareChange = dcShareLatest - dcShareEarliest;

  // 月均衰减率（复合）
  const n = series.length - 1;
  const monthlyRate = (ratio: number) => (Math.pow(ratio, 1 / n) - 1) * 100;
  const totalMonthlyDecayRate = monthlyRate(last.total / first.total);
  const dcMonthlyDecayRate = monthlyRate(last.dc / first.dc);
  const ccMonthlyDecayRate = monthlyRate(last.cc / first.cc);

  // 趋势阶段：基于总算力前后半段平均月衰减率
  const deltas = computePowerDeltas(points);
  const half = Math.floor(deltas.length / 2);
  const firstHalf = deltas.slice(0, half);
  const secondHalf = deltas.slice(half);
  const avg = (arr: PowerMonthlyDelta[]) =>
    arr.reduce((s, d) => s + d.totalPct, 0) / arr.length;
  const firstAvg = avg(firstHalf);
  const secondAvg = avg(secondHalf);
  const diff = Math.abs(secondAvg) - Math.abs(firstAvg);
  let trendPhase: TrendPhase;
  if (Math.abs(diff) < 1) trendPhase = "stable";
  else if (secondAvg < firstAvg) trendPhase = "accelerating";
  else trendPhase = "decelerating";

  // 风险等级：基于总算力月均衰减率绝对值
  const absRate = Math.abs(totalMonthlyDecayRate);
  let riskLevel: RiskLevel;
  if (absRate < 3) riskLevel = "low";
  else if (absRate < 7) riskLevel = "medium";
  else riskLevel = "high";

  return {
    latestTotal: last.total,
    latestDC: last.dc,
    latestCC: last.cc,
    earliestTotal: first.total,
    earliestDC: first.dc,
    earliestCC: first.cc,
    totalChangePct,
    dcChangePct,
    ccChangePct,
    dcShareLatest,
    dcShareEarliest,
    dcShareChange,
    totalMonthlyDecayRate,
    dcMonthlyDecayRate,
    ccMonthlyDecayRate,
    count: points.length,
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
