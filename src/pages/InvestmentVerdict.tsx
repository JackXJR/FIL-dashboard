import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ShieldCheck,
  ShieldAlert,
  Target,
  Rocket,
  AlertTriangle,
  Activity,
  Coins,
  Zap,
  Code2,
  DollarSign,
  Scale,
  Lightbulb,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { computeVerdict, type DimensionPoint, type Tone } from "@/utils/investmentVerdict";
import SectionTitle from "@/components/ui/SectionTitle";
import { cn } from "@/lib/utils";

const toneMeta: Record<Tone, { label: string; color: string; bar: string; chip: string; Icon: React.ComponentType<{ className?: string }> }> = {
  bullish: {
    label: "偏多",
    color: "text-cyan",
    bar: "bg-cyan",
    chip: "border-cyan/40 bg-cyan/10 text-cyan",
    Icon: TrendingUp,
  },
  bearish: {
    label: "偏空",
    color: "text-amber",
    bar: "bg-amber",
    chip: "border-amber/40 bg-amber/10 text-amber",
    Icon: TrendingDown,
  },
  neutral: {
    label: "中性",
    color: "text-blue-400",
    bar: "bg-blue-500",
    chip: "border-blue-500/40 bg-blue-500/10 text-blue-400",
    Icon: Minus,
  },
};

const dimIcon: Record<string, React.ComponentType<{ className?: string }>> = {
  网络基本面: Activity,
  供应结构: Coins,
  产出效率: Zap,
  "FEVM 生态": Code2,
  价格与估值: DollarSign,
};

export default function InvestmentVerdict() {
  const store = useAppStore();
  const verdict = useMemo(
    () =>
      computeVerdict({
        minerStats: store.minerStats,
        powerStats: store.powerStats,
        rewardStats: store.rewardStats,
        contractStats: store.contractStats,
        contractCountStats: store.contractCountStats,
        evmTxsStats: store.evmTxsStats,
        evmGasStats: store.evmGasStats,
        baseData: store.baseData,
      }),
    [store],
  );

  const overallTone = toneMeta[verdict.tone];
  const ratingIsBullish = verdict.totalScore >= 60;
  const ratingIsBearish = verdict.totalScore < 40;

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-gradient-to-r from-cyan to-blue-600" />
          <span className="eyebrow text-cyan">Investment Verdict · Synthesis</span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          FIL 投资价值综合评估
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          综合网络基本面、供应结构、产出效率、FEVM 生态、价格与估值五大维度，对 FIL 是否具备投资价值给出量化评分与操作建议。
          所有评分基于链上时序数据计算，避免主观拍脑袋。
        </p>
      </section>

      {/* 总评 Hero：评分仪表 + 评级 */}
      <section className="relative overflow-hidden rounded-lg border border-ink-700/70 bg-ink-900/60 px-8 py-8 opacity-0 animate-fade-up delay-1 lg:px-10">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className={cn("pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl", ratingIsBullish ? "bg-cyan/15" : ratingIsBearish ? "bg-amber/15" : "bg-blue-500/15")} />

        <div className="relative flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:justify-between">
          {/* 评分仪表 */}
          <ScoreGauge score={verdict.totalScore} tone={verdict.tone} />

          {/* 评级与结论 */}
          <div className="flex-1 lg:pl-4">
            <div className="eyebrow text-mist-500">Overall Verdict</div>
            <div className="mt-2 flex items-center gap-3">
              <span className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider", overallTone.chip)}>
                <overallTone.Icon className="h-3.5 w-3.5" />
                {overallTone.label}
              </span>
              <h2 className="font-display text-2xl font-medium text-mist-50 lg:text-3xl">
                {verdict.rating}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-mist-400">{verdict.ratingDesc}</p>
            <p className="mt-4 text-sm leading-relaxed text-mist-300">{verdict.conclusion}</p>
          </div>
        </div>
      </section>

      {/* 五维评分卡 */}
      <section className="opacity-0 animate-fade-up delay-2">
        <SectionTitle
          eyebrow="Dimension Scores"
          title="五维评分明细"
          desc="每个维度独立评分（0-100）并附利好/利空条目，权重加权汇总为总分。"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {verdict.dimensions.map((d) => (
            <DimensionCard key={d.label} dim={d} />
          ))}
        </div>
      </section>

      {/* 投资建议 */}
      <section className="card relative overflow-hidden p-6 opacity-0 animate-fade-up delay-3 lg:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Investment Advice"
          title="投资建议"
          desc="基于综合评分给出的仓位、风控、周期与操作策略建议。"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cyan">
              <Lightbulb className="h-3.5 w-3.5" />
              操作指引
            </span>
          }
        />

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdviceTile icon={Scale} label="建议仓位" value={verdict.advice.position} tone="cyan" />
          <AdviceTile
            icon={verdict.advice.riskLevel === "高" ? ShieldAlert : ShieldCheck}
            label="风险等级"
            value={verdict.advice.riskLevel}
            tone={verdict.advice.riskLevel === "高" ? "amber" : verdict.advice.riskLevel === "中" ? "blue" : "cyan"}
          />
          <AdviceTile icon={Target} label="投资周期" value={verdict.advice.horizon} tone="violet" />
          <AdviceTile icon={Rocket} label="操作策略" value={verdict.advice.strategy} tone="emerald" />
        </div>

        {/* 触发信号 */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <TriggerList
            title="看多触发信号"
            tone="bullish"
            items={verdict.advice.bullTriggers}
          />
          <TriggerList
            title="看空触发信号"
            tone="bearish"
            items={verdict.advice.bearTriggers}
          />
        </div>
      </section>

      {/* 免责声明 */}
      <section className="overflow-hidden rounded-lg border border-amber/30 bg-amber/5 opacity-0 animate-fade-up delay-4">
        <div className="flex items-start gap-3 px-6 py-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-amber/40 bg-amber/10">
            <AlertTriangle className="h-5 w-5 text-amber" />
          </div>
          <div className="flex-1">
            <div className="font-display text-base font-medium text-mist-50">风险提示与免责声明</div>
            <p className="mt-1 text-sm leading-relaxed text-mist-400">
              以上评估基于 Mock 链上数据快照与时序指标计算，评分模型与权重为辅助决策参考，不构成任何投资要约或承诺。
              加密资产具有高波动性，请结合自身风险承受能力独立判断，并密切关注算力企稳、生态活跃度与解锁节奏等关键变量的拐点信号。
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

/** 评分仪表（半圆） */
function ScoreGauge({ score, tone }: { score: number; tone: Tone }) {
  const pct = Math.max(0, Math.min(100, score));
  // 半圆：180°，pathLength 100
  const meta = toneMeta[tone];
  return (
    <div className="relative flex h-44 w-56 items-center justify-center">
      <svg className="h-44 w-56" viewBox="0 0 120 70">
        <path
          d="M 10 60 A 50 50 0 0 1 110 60"
          className="fill-none stroke-ink-700/70"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 10 60 A 50 50 0 0 1 110 60"
          className={cn("fill-none transition-all duration-700", meta.bar)}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * 157} 157`}
          pathLength={157}
          style={{ filter: "drop-shadow(0 0 6px currentColor)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
        <span className={cn("stat-value text-4xl text-glow-cyan", meta.color)}>{pct.toFixed(0)}</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">综合评分 / 100</span>
      </div>
    </div>
  );
}

/** 维度评分卡 */
function DimensionCard({ dim }: { dim: DimensionPoint }) {
  const meta = toneMeta[dim.tone];
  const Icon = dimIcon[dim.label] || Activity;
  return (
    <div className={cn("card relative overflow-hidden p-5")}>
      <span className={cn("absolute left-0 top-0 h-full w-1", meta.bar)} />
      <div className="pl-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn("flex h-8 w-8 items-center justify-center rounded-md border", meta.chip)}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-medium text-mist-50">{dim.label}</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-mist-500">{dim.sub}</div>
            </div>
          </div>
          <div className="text-right">
            <div className={cn("stat-value text-2xl", meta.color)}>{dim.score.toFixed(0)}</div>
            <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider", meta.chip)}>
              {meta.label}
            </span>
          </div>
        </div>

        {/* 分数条 */}
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-700/60">
          <div className={cn("h-full rounded-full", meta.bar)} style={{ width: `${dim.score}%` }} />
        </div>

        {/* 权重 */}
        <div className="mt-2 font-mono text-[10px] text-mist-500">权重 {(dim.weight * 100).toFixed(0)}%</div>

        {/* 一句话结论 */}
        <p className="mt-3 text-xs leading-relaxed text-mist-400">{dim.summary}</p>

        {/* 利好 / 利空 */}
        <div className="mt-3 grid grid-cols-1 gap-2">
          {dim.pros.map((p, i) => (
            <div key={`pro-${i}`} className="flex items-start gap-2 text-xs text-mist-300">
              <TrendingUp className="mt-0.5 h-3 w-3 shrink-0 text-cyan" />
              <span>{p}</span>
            </div>
          ))}
          {dim.cons.map((c, i) => (
            <div key={`con-${i}`} className="flex items-start gap-2 text-xs text-mist-400">
              <TrendingDown className="mt-0.5 h-3 w-3 shrink-0 text-amber" />
              <span>{c}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** 建议小卡 */
function AdviceTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone: "cyan" | "amber" | "blue" | "violet" | "emerald";
}) {
  const toneMap = {
    cyan: "border-cyan/40 bg-cyan/10 text-cyan",
    amber: "border-amber/40 bg-amber/10 text-amber",
    blue: "border-blue-500/40 bg-blue-500/10 text-blue-400",
    violet: "border-violet-600/40 bg-violet-600/10 text-violet-600",
    emerald: "border-emerald-600/40 bg-emerald-600/10 text-emerald-600",
  } as const;
  return (
    <div className="rounded-md border border-ink-700/60 bg-ink-800/40 p-4">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-mist-500">
        <div className={cn("flex h-7 w-7 items-center justify-center rounded-md border", toneMap[tone])}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        {label}
      </div>
      <div className="mt-2 text-sm font-medium leading-relaxed text-mist-100">{value}</div>
    </div>
  );
}

/** 触发信号列表 */
function TriggerList({
  title,
  tone,
  items,
}: {
  title: string;
  tone: "bullish" | "bearish";
  items: string[];
}) {
  const isBull = tone === "bullish";
  return (
    <div
      className={cn(
        "rounded-md border p-4",
        isBull ? "border-cyan/30 bg-cyan/5" : "border-amber/30 bg-amber/5",
      )}
    >
      <div className="flex items-center gap-2">
        {isBull ? (
          <TrendingUp className="h-4 w-4 text-cyan" />
        ) : (
          <TrendingDown className="h-4 w-4 text-amber" />
        )}
        <span className={cn("font-display text-sm font-medium", isBull ? "text-cyan" : "text-amber")}>
          {title}
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {items.map((t, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-mist-300">
            <span
              className={cn(
                "mt-1.5 h-1 w-1 shrink-0 rounded-full",
                isBull ? "bg-cyan" : "bg-amber",
              )}
            />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
