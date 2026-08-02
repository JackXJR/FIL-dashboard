import { cn } from "@/lib/utils";
import type { RiskLevel, TrendPhase } from "@/utils/analytics";

const riskConfig: Record<RiskLevel, { label: string; color: string; dot: string; bg: string }> = {
  low: { label: "低风险", color: "text-cyan", dot: "bg-cyan", bg: "bg-cyan/10 border-cyan/40" },
  medium: { label: "中风险", color: "text-amber", dot: "bg-amber", bg: "bg-amber/10 border-amber/40" },
  high: { label: "高风险", color: "text-rose-600", dot: "bg-rose-600", bg: "bg-rose-600/10 border-rose-600/40" },
};

const phaseConfig: Record<TrendPhase, { label: string; desc: string }> = {
  stable: { label: "稳定阶段", desc: "节点流失速度前后一致，趋势平稳" },
  accelerating: { label: "加速衰减", desc: "近期节点流失速度高于前期，下行压力加大" },
  decelerating: { label: "减速衰减", desc: "近期节点流失速度低于前期，下行有望放缓" },
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  const c = riskConfig[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider",
        c.bg,
        c.color,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", c.dot)} />
      {c.label}
    </span>
  );
}

export function PhaseBadge({ phase }: { phase: TrendPhase }) {
  const c = phaseConfig[phase];
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-800 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-mist-200">
      <span className="h-1.5 w-1.5 rounded-full bg-mist-400" />
      {c.label}
    </span>
  );
}

export { riskConfig, phaseConfig };
