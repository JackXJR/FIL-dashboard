import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPct, formatDelta } from "@/utils/format";

interface StatCardProps {
  label: string;
  sub?: string;
  value: number | string;
  /** 变化量（整数）。若提供 deltaLabel 则以 deltaLabel 文本展示 */
  delta?: number;
  /** 自定义变化量文本（如 "1.64 EiB"、"+16.4 pp"），覆盖 delta 的数字展示 */
  deltaLabel?: string;
  /** 变化百分比（如 -7.6 表示 -7.6%） */
  deltaPct?: number;
  /** 是否反转颜色语义（下降为好，如节点数上升=好） */
  invertColor?: boolean;
  /** 手动覆盖色调，用于结构型指标（如 DC 占比上升判为正向） */
  forceTone?: "good" | "bad" | "neutral";
  /** 右下角标注（默认 "vs 起始"） */
  footerLabel?: string;
  delay?: 1 | 2 | 3 | 4 | 5 | 6;
}

export default function StatCard({
  label,
  sub,
  value,
  delta,
  deltaLabel,
  deltaPct,
  invertColor = false,
  forceTone,
  footerLabel = "vs 起始",
  delay,
}: StatCardProps) {
  const hasDelta = delta !== undefined || deltaLabel !== undefined;
  const isFlat = delta === 0 && deltaLabel === undefined;
  const isUp = (delta ?? 0) > 0 || (deltaLabel?.startsWith("+") ?? false);
  // 语义沿用原版：invertColor=true 时「上升为好」（如节点数），否则「下降为好」
  const positive = invertColor ? isUp : !isUp;
  const tone = forceTone ?? (isFlat ? "neutral" : positive ? "good" : "bad");
  const toneColor =
    tone === "good" ? "text-cyan" : tone === "bad" ? "text-amber" : "text-mist-400";

  const Icon = isFlat ? Minus : isUp ? ArrowUpRight : ArrowDownRight;

  return (
    <div
      className={cn(
        "card card-hover group relative overflow-hidden p-5 opacity-0 animate-fade-up",
        delay && `delay-${delay}`,
      )}
    >
      {/* 角标光晕 */}
      <div
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full blur-2xl transition-opacity duration-500 group-hover:opacity-100",
          tone === "good" ? "bg-cyan/20" : tone === "bad" ? "bg-amber/20" : "bg-ink-600/30",
          "opacity-60",
        )}
      />
      <div className="relative">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-medium text-mist-200">{label}</span>
          {sub && <span className="eyebrow">{sub}</span>}
        </div>
        <div className="mt-3 flex items-end gap-2">
          <span
            className={cn(
              "stat-value text-3xl text-mist-50",
              tone === "good" && "text-cyan text-glow-cyan",
              tone === "bad" && "text-amber",
            )}
          >
            {typeof value === "number" ? value.toLocaleString("en-US") : value}
          </span>
        </div>
        {hasDelta && (
          <div className="mt-3 flex items-center gap-2 border-t border-ink-700/60 pt-3">
            <Icon className={cn("h-3.5 w-3.5", toneColor)} />
            <span className={cn("font-mono text-xs tabular-nums", toneColor)}>
              {deltaLabel ?? formatDelta(delta ?? 0)}
            </span>
            {deltaPct !== undefined && (
              <span className={cn("font-mono text-xs tabular-nums", toneColor)}>
                ({formatPct(deltaPct)})
              </span>
            )}
            <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-mist-500">
              {footerLabel}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
