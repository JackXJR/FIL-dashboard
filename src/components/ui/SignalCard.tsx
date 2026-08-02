import { cn } from "@/lib/utils";

/**
 * 投资信号类型
 * - bullish: 利好（青色）
 * - bearish: 利空（琥珀/玫红）
 * - neutral: 中性观察（蓝/紫）
 */
export type SignalTone = "bullish" | "bearish" | "neutral";

/**
 * 信号强度
 * - strong: 强信号（粗边框 + 实色头部 + 置顶）
 * - normal: 普通信号
 */
export type SignalStrength = "strong" | "normal";

export interface InvestmentSignal {
  /** 信号类型 */
  tone: SignalTone;
  /** 信号强度 */
  strength?: SignalStrength;
  /** 信号标题（简短概括，4-8 字） */
  title: string;
  /** 关键数据点（高亮显示） */
  highlight?: string;
  /** 详细说明 */
  detail: string;
  /** 左侧图标 */
  icon: React.ReactNode;
}

const toneConfig: Record<
  SignalTone,
  {
    label: string;
    labelStyle: React.CSSProperties;
    barStyle: React.CSSProperties;
    iconStyle: React.CSSProperties;
    highlightStyle: React.CSSProperties;
    borderClass: string;
  }
> = {
  bullish: {
    label: "利好",
    labelStyle: {
      backgroundColor: "rgb(var(--cyan))",
      color: "rgb(var(--ink-950))",
      borderColor: "rgb(var(--cyan))",
      boxShadow: "0 0 12px rgb(var(--cyan) / 0.5)",
    },
    barStyle: { backgroundColor: "rgb(var(--cyan))" },
    iconStyle: { backgroundColor: "rgb(var(--cyan) / 0.1)", color: "rgb(var(--cyan))" },
    highlightStyle: { color: "rgb(var(--cyan))" },
    borderClass: "border-cyan/40",
  },
  bearish: {
    label: "利空",
    labelStyle: {
      backgroundColor: "rgb(var(--amber))",
      color: "#fff",
      borderColor: "rgb(var(--amber))",
      boxShadow: "0 0 12px rgb(var(--amber) / 0.5)",
    },
    barStyle: { backgroundColor: "rgb(var(--amber))" },
    iconStyle: { backgroundColor: "rgb(var(--amber) / 0.1)", color: "rgb(var(--amber))" },
    highlightStyle: { color: "rgb(var(--amber))" },
    borderClass: "border-amber/40",
  },
  neutral: {
    label: "观察",
    labelStyle: {
      backgroundColor: "rgb(var(--blue))",
      color: "#fff",
      borderColor: "rgb(var(--blue))",
      boxShadow: "0 0 12px rgb(var(--blue) / 0.5)",
    },
    barStyle: { backgroundColor: "rgb(var(--blue))" },
    iconStyle: { backgroundColor: "rgb(var(--blue) / 0.1)", color: "rgb(var(--blue))" },
    highlightStyle: { color: "rgb(var(--blue))" },
    borderClass: "border-blue-600/40",
  },
};

interface SignalCardProps {
  signal: InvestmentSignal;
  /** 是否为列表中第一个（strong 信号会放大显示） */
  featured?: boolean;
}

export default function SignalCard({ signal, featured = false }: SignalCardProps) {
  const cfg = toneConfig[signal.tone];
  const isStrong = signal.strength === "strong";
  const isFeatured = isStrong && featured;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border bg-ink-900/60 transition-all",
        cfg.borderClass,
        isFeatured ? "p-5 shadow-[0_8px_24px_-12px_rgb(15_23_42/0.15)]" : "p-4",
      )}
    >
      {/* 左侧色条 */}
      <span className="absolute left-0 top-0 h-full w-1" style={cfg.barStyle} />

      <div className="flex items-start gap-3 pl-2">
        {/* 图标 */}
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-md",
            isFeatured ? "h-10 w-10" : "h-8 w-8",
          )}
          style={cfg.iconStyle}
        >
          {signal.icon}
        </div>

        {/* 内容 */}
        <div className="min-w-0 flex-1">
          {/* 标题行：标签 + 标题 + 强度 */}
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-xs font-bold tracking-wider"
              style={cfg.labelStyle}
            >
              {cfg.label}
            </span>
            <h4
              className={cn(
                "font-medium text-mist-50",
                isFeatured ? "text-base" : "text-sm",
              )}
            >
              {signal.title}
            </h4>
            {isStrong && (
              <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-ink-700 bg-ink-800 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-mist-400">
                <span className="h-1 w-1 rounded-full bg-amber" />
                重点
              </span>
            )}
          </div>

          {/* 关键数据高亮 */}
          {signal.highlight && (
            <div
              className={cn(
                "mt-2 stat-value",
                isFeatured ? "text-2xl" : "text-lg",
              )}
              style={cfg.highlightStyle}
            >
              {signal.highlight}
            </div>
          )}

          {/* 详细说明 */}
          <p
            className={cn(
              "mt-2 leading-relaxed text-mist-400",
              isFeatured ? "text-sm" : "text-xs",
            )}
          >
            {signal.detail}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * 投资信号列表容器
 * 自动将 strong 信号置顶并以大卡片展示
 */
export function SignalList({ signals }: { signals: InvestmentSignal[] }) {
  // 按 strength 排序：strong 优先
  const sorted = [...signals].sort((a, b) => {
    if (a.strength === "strong" && b.strength !== "strong") return -1;
    if (a.strength !== "strong" && b.strength === "strong") return 1;
    return 0;
  });

  let featuredUsed = false;

  return (
    <div className="space-y-3">
      {sorted.map((s, i) => {
        const featured = s.strength === "strong" && !featuredUsed;
        if (featured) featuredUsed = true;
        return <SignalCard key={i} signal={s} featured={featured} />;
      })}
    </div>
  );
}
