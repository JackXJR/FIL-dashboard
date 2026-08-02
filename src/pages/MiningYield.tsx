import { useMemo } from "react";
import {
  Zap,
  Coins,
  TrendingUp,
  TrendingDown,
  Gauge,
  GitCompareArrows,
  RefreshCw,
  Lightbulb,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  computeRewardDeltas,
  toRewardSeries,
  type RewardStats,
} from "@/utils/rewardAnalytics";
import {
  formatFIL,
  formatCompactFIL,
  formatPct,
} from "@/utils/format";
import StatCard from "@/components/ui/StatCard";
import SectionTitle from "@/components/ui/SectionTitle";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";
import MultiLineChart, { type ChartSeries } from "@/components/charts/MultiLineChart";

const CYAN = "rgb(var(--cyan))";
const AMBER = "rgb(var(--amber))";

type Trend = "rising" | "falling" | "stable";
const trendLabel: Record<Trend, string> = {
  rising: "上升",
  falling: "下降",
  stable: "平稳",
};

export default function MiningYield() {
  const { rewardPoints, rewardStats, powerStats, minerStats } = useAppStore();
  const series = useMemo(() => toRewardSeries(rewardPoints), [rewardPoints]);
  const deltas = useMemo(() => computeRewardDeltas(rewardPoints), [rewardPoints]);

  // 单位产出图：全部 14 个点（即时值）
  const perTiBSeries: ChartSeries[] = [
    {
      key: "perTiB",
      label: "单位算力产出",
      color: CYAN,
      points: series.map((s) => ({ ts: s.ts, value: s.perTiB })),
    },
  ];
  // 月度产出图：仅完整月（排除不足月）
  const fullDeltas = deltas.filter((d) => !d.isPartial);
  const issuanceSeries: ChartSeries[] = [
    {
      key: "issuance",
      label: "月度区块产出",
      color: AMBER,
      points: fullDeltas.map((d) => ({ ts: d.ts, value: d.issuance })),
    },
  ];

  // 背离度 = 单位产出变化 - 总算力变化（算力下降为负，相减放大背离）
  const divergence = rewardStats.perTiBChangePct - powerStats.totalChangePct;

  const signals = buildSignals(rewardStats, powerStats, divergence);
  const notes = buildNotes(rewardStats, powerStats);
  const crossValidations = buildCrossValidation(rewardStats, powerStats, minerStats);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-cyan" />
          <span className="eyebrow text-cyan">Mining Yield · Block Reward</span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          产出效率趋势分析
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          单位算力产出（FIL/TiB）衡量矿工每单位存储的收益效率，月度区块产出反映网络总价值创造。
          当算力下行而单位产出上行时，网络启动<span className="text-cyan">自我修正机制</span>——
          幸存矿工收益改善，有望在均衡点止住算力流失。
        </p>
      </section>

      {/* 关键指标卡 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="单位算力产出"
          sub="Per TiB"
          value={formatFIL(rewardStats.latestPerTiB, 6)}
          deltaPct={rewardStats.perTiBChangePct}
          forceTone="good"
          delay={1}
        />
        <StatCard
          label="月度区块产出"
          sub="Monthly Issuance"
          value={formatCompactFIL(rewardStats.latestMonthlyIssuance)}
          deltaPct={rewardStats.issuanceChangePct}
          forceTone="bad"
          delay={2}
        />
        <StatCard
          label="累计已产出"
          sub="Cumulative"
          value={formatCompactFIL(rewardStats.cumulativeFILLatest)}
          deltaLabel={`月增 ${formatCompactFIL(rewardStats.latestMonthlyIssuance)}`}
          forceTone="neutral"
          footerLabel="累计铸造"
          delay={3}
        />
        <StatCard
          label="自我修正强度"
          sub="Divergence"
          value="自我修正"
          deltaLabel={`+${divergence.toFixed(0)} pp`}
          deltaPct={rewardStats.perTiBChangePct}
          forceTone="good"
          footerLabel="产出↑ 算力↓"
          delay={4}
        />
      </section>

      {/* 双趋势图：单位产出 ↑ + 月度产出 ↓ */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-2 lg:grid-cols-2">
        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-cyan">Per-TiB Yield</div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                单位算力产出
              </h3>
            </div>
            <TrendBadge trend={rewardStats.perTiBTrend} tone="good" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={perTiBSeries}
              yUnit="FIL/TiB"
              valueUnit="FIL/TiB"
              valueDecimals={6}
              yFormat={(v) => v.toFixed(4)}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: CYAN }} /> 单位产出
            </span>
            <span>
              {formatFIL(rewardStats.earliestPerTiB, 6)} → {formatFIL(rewardStats.latestPerTiB, 6)}
            </span>
            <span className="text-cyan">{formatPct(rewardStats.perTiBChangePct)}</span>
          </div>
        </div>

        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-amber">Monthly Issuance</div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                月度区块产出
              </h3>
            </div>
            <TrendBadge trend={rewardStats.issuanceTrend} tone="bad" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={issuanceSeries}
              yUnit="FIL"
              valueUnit="FIL"
              valueDecimals={0}
              yFormat={(v) => formatCompactFIL(v, 1)}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: AMBER }} /> 月度产出
            </span>
            <span>
              {formatCompactFIL(rewardStats.earliestMonthlyIssuance)} →{" "}
              {formatCompactFIL(rewardStats.latestMonthlyIssuance)}
            </span>
            <span className="text-amber">{formatPct(rewardStats.issuanceChangePct)}</span>
          </div>
        </div>
      </section>

      {/* 自我修正机制 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-3">
        <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Self-Correction"
          title="自我修正机制解读"
          desc="算力下降与单位产出上升构成反向关系，是 Filecoin 经济模型的内在再均衡。"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cyan">
              <RefreshCw className="h-3.5 w-3.5" />
              再均衡中
            </span>
          }
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <MechanismCard
            step="01"
            title="算力下行"
            value={formatPct(powerStats.totalChangePct, false)}
            tone="bad"
            desc="矿工收益恶化 → 离场 → 总算力下降，区块奖励在更少算力间分配。"
          />
          <MechanismCard
            step="02"
            title="单位产出上行"
            value={formatPct(rewardStats.perTiBChangePct, false)}
            tone="good"
            desc="总算力降幅大于产出降幅，幸存矿工每 TiB 分得更多 FIL，收益改善。"
          />
          <MechanismCard
            step="03"
            title="新均衡待形成"
            value={`背离 +${divergence.toFixed(0)}pp`}
            tone="neutral"
            desc="单位产出需升至覆盖电费+折旧成本后，矿工流失才会停止，当前尚在途中。"
          />
        </div>
      </section>

      {/* 交叉验证 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-4">
        <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-amber/10 blur-3xl" />
        <SectionTitle
          eyebrow="Cross Validation"
          title="与算力 / 节点数的交叉验证"
          desc="产出效率与其它指标的反向 / 同向关系，决定自我修正能否成功止住下行。"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-800 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-mist-200">
              <GitCompareArrows className="h-3.5 w-3.5" />
              多维背离
            </span>
          }
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {crossValidations.map((c, i) => (
            <div
              key={i}
              className="flex items-start gap-4 rounded-md border border-ink-700/60 bg-ink-800/40 p-4"
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                  c.tone === "bad"
                    ? "border-amber/40 bg-amber/10 text-amber"
                    : c.tone === "good"
                      ? "border-cyan/40 bg-cyan/10 text-cyan"
                      : "border-ink-600 bg-ink-800 text-mist-400"
                }`}
              >
                <c.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-mist-50">{c.title}</span>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      c.tone === "bad"
                        ? "text-amber"
                        : c.tone === "good"
                          ? "text-cyan"
                          : "text-mist-400"
                    }`}
                  >
                    {c.tag}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-mist-400">{c.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 投资信号 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-5">
        <SectionTitle
          eyebrow="Investment Signal"
          title="投资信号"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cyan">
              <RefreshCw className="h-3.5 w-3.5" />
              修正信号
            </span>
          }
        />
        <div className="mt-6">
          <SignalList signals={signals} />
        </div>
        <div className="mt-6 rounded-md border border-ink-700/60 bg-ink-800/40 p-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-mist-400" />
            <span className="font-display text-sm font-medium text-mist-200">建议关注点</span>
          </div>
          <ul className="mt-3 space-y-2">
            {notes.map((n, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-mist-400">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-mist-500" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 月度明细表 */}
      <section className="card overflow-hidden opacity-0 animate-fade-up delay-5">
        <div className="flex items-center justify-between border-b border-ink-700/60 px-6 py-4 lg:px-8">
          <div>
            <div className="eyebrow">Monthly Breakdown</div>
            <h3 className="mt-1 font-display text-lg font-medium text-mist-50">月度产出效率环比明细</h3>
          </div>
          <span className="font-mono text-xs text-mist-500">{deltas.length} 个观测周期</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-ink-700/60 font-mono text-[11px] uppercase tracking-wider text-mist-500">
                <th className="px-6 py-3 text-left font-normal lg:px-8">月份</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">单位产出 (FIL/TiB)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">单位产出环比</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">月度产出 (FIL)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">月度产出环比</th>
                <th className="px-6 py-3 text-left font-normal lg:px-8">备注</th>
              </tr>
            </thead>
            <tbody>
              {deltas.map((d, i) => (
                <tr
                  key={i}
                  className="border-b border-ink-700/40 transition-colors hover:bg-ink-800/40"
                >
                  <td className="px-6 py-3 font-mono text-mist-200 lg:px-8">{d.label}</td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-cyan lg:px-8">
                    {d.perTiB.toFixed(6)}
                  </td>
                  <td className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${d.perTiBPct < 0 ? "text-amber" : "text-cyan"}`}>
                    {formatPct(d.perTiBPct)}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-mist-50 lg:px-8">
                    {formatCompactFIL(d.issuance)}
                  </td>
                  <td className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${d.issuancePct === 0 ? "text-mist-500" : d.issuancePct < 0 ? "text-amber" : "text-cyan"}`}>
                    {d.issuancePct === 0 ? "—" : formatPct(d.issuancePct)}
                  </td>
                  <td className="px-6 py-3 lg:px-8">
                    {d.isPartial ? (
                      <span className="rounded-full border border-amber/40 bg-amber/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber">
                        不足月
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-mist-500">完整月</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function TrendBadge({ trend, tone }: { trend: Trend; tone: "good" | "bad" }) {
  const Icon = trend === "rising" ? TrendingUp : trend === "falling" ? TrendingDown : Gauge;
  const color = tone === "good" ? "text-cyan border-cyan/40 bg-cyan/10" : "text-amber border-amber/40 bg-amber/10";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider ${color}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {trendLabel[trend]}
    </span>
  );
}

function MechanismCard({
  step,
  title,
  value,
  desc,
  tone,
}: {
  step: string;
  title: string;
  value: string;
  desc: string;
  tone: "good" | "bad" | "neutral";
}) {
  const valueColor =
    tone === "good" ? "text-cyan text-glow-cyan" : tone === "bad" ? "text-amber" : "text-mist-200";
  return (
    <div className="relative rounded-md border border-ink-700/60 bg-ink-800/40 p-5">
      <span className="absolute right-4 top-3 font-mono text-[10px] text-mist-500">{step}</span>
      <div className="text-[13px] font-medium text-mist-200">{title}</div>
      <div className={`mt-2 stat-value text-2xl ${valueColor}`}>{value}</div>
      <p className="mt-2 text-xs leading-relaxed text-mist-400">{desc}</p>
    </div>
  );
}

function buildSignals(stats: RewardStats, power: { totalChangePct: number }, divergence: number): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 单位产出上升（利好 · 强信号）
  if (stats.perTiBChangePct > 20) {
    signals.push({
      tone: "bullish",
      strength: "strong",
      title: "自我修正机制启动",
      highlight: `单位产出 +${formatPct(stats.perTiBChangePct, false)}`,
      detail: `矿工单位收益显著改善，自我修正机制正在发挥作用，是当前最值得关注的正向信号。`,
      icon: <TrendingUp className="h-4 w-4" />,
    });
  }

  // 月度产出下降减轻抛压（利好）
  if (stats.issuanceChangePct < -15) {
    signals.push({
      tone: "bullish",
      title: "新增抛压减轻",
      highlight: `月度产出 ${formatPct(stats.issuanceChangePct, false)}`,
      detail: `网络总价值创造收缩，对应 FIL 的新增抛压同步减轻，对币价构成一定支撑。`,
      icon: <Coins className="h-4 w-4" />,
    });
  }

  // 背离力度（利好）
  if (divergence > 50) {
    signals.push({
      tone: "bullish",
      title: "再均衡力度较大",
      highlight: `${divergence.toFixed(0)} 个百分点背离`,
      detail: `若单位产出继续上行至矿工成本线之上，算力流失有望企稳，是趋势拐点的先行观察指标。`,
      icon: <Zap className="h-4 w-4" />,
    });
  }

  // 法币收益警示（利空 · 强信号）
  signals.push({
    tone: "bearish",
    strength: "strong",
    title: "法币收益仍可能恶化",
    highlight: `需 FIL 价格维稳`,
    detail: `单位产出以 FIL 计价，若 FIL 价格跌幅超过 ${formatPct(stats.perTiBChangePct, false)} 的产出增益，矿工法币收益仍在恶化，自我修正将失效。需结合币价综合判断。`,
    icon: <TrendingDown className="h-4 w-4" />,
  });

  return signals;
}

function buildNotes(stats: RewardStats, power: { totalChangePct: number; totalMonthlyDecayRate: number }): string[] {
  return [
    "单位产出（FIL 计价）需结合 FIL 法币价格换算真实矿工收益，价格是修正能否成功的关键变量。",
    `月度产出降幅（${formatPct(stats.issuanceChangePct, false)}）小于算力降幅（${formatPct(power.totalChangePct, false)}），是单位产出得以逆势上行的数学根源。`,
    "跟踪单位产出是否接近矿工电费+折旧盈亏平衡点：一旦越过，离场将停止、算力有望企稳。",
    "注意 Filecoin 简单铸造与基线铸造的衰减节奏：长期产出会持续走低，单位产出的上行空间受总量释放约束。",
  ];
}

interface CrossValidation {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tag: string;
  desc: string;
  tone: "good" | "bad" | "neutral";
}

function buildCrossValidation(
  stats: RewardStats,
  power: { totalChangePct: number; latestTotal: number; earliestTotal: number },
  miner: { totalChangePct: number; latest: number; earliest: number },
): CrossValidation[] {
  return [
    {
      icon: TrendingUp,
      title: "单位产出 ↑ vs 总算力 ↓",
      tag: "反向背离",
      tone: "good",
      desc: `单位产出 ${formatPct(stats.perTiBChangePct, false)} 而总算力 ${formatPct(power.totalChangePct, false)}，二者反向运行，印证「算力降→单位产出升」的再均衡逻辑，修正机制有效。`,
    },
    {
      icon: TrendingDown,
      title: "月度产出 ↓ vs 总算力 ↓",
      tag: "同向收缩",
      tone: "bad",
      desc: `月度产出 ${formatPct(stats.issuanceChangePct, false)} 与总算力 ${formatPct(power.totalChangePct, false)} 同向下降，但产出降幅更小，说明单位算力分得奖励上升，网络尚未进入产出崩塌区间。`,
    },
    {
      icon: Zap,
      title: "单位产出 ↑ vs 节点数 ↓",
      tag: "幸存者受益",
      tone: "good",
      desc: `节点数 ${formatPct(miner.totalChangePct, false)} 而单位产出上行，离场的多为低效小矿工，幸存矿工人均收益改善，行业出清伴随集中度提升。`,
    },
    {
      icon: Coins,
      title: "单位产出 vs FIL 价格",
      tag: "需结合币价",
      tone: "neutral",
      desc: "单位产出以 FIL 计价，矿工真实盈亏取决于 FIL 法币价格。若币价同步下跌甚至跌幅更大，产出增益将被完全抵消，自我修正失败，需引入价格数据交叉确认。",
    },
  ];
}
