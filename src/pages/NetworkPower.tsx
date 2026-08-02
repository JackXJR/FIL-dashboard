import { useMemo } from "react";
import {
  Boxes,
  Database,
  HardDrive,
  PieChart,
  Gauge,
  TrendingDown,
  Lightbulb,
  GitCompareArrows,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  computePowerDeltas,
  toEiBSeries,
  type PowerStats,
} from "@/utils/powerAnalytics";
import {
  formatEiB,
  formatPct,
  formatYearMonth,
} from "@/utils/format";
import StatCard from "@/components/ui/StatCard";
import SectionTitle from "@/components/ui/SectionTitle";
import MultiLineChart, { type ChartSeries } from "@/components/charts/MultiLineChart";
import { RiskBadge, PhaseBadge, phaseConfig } from "@/components/ui/RiskBadge";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";

const CYAN = "rgb(var(--cyan))";   // DC 算力
const AMBER = "rgb(var(--amber))"; // CC 算力

export default function NetworkPower() {
  const { powerPoints, powerStats, minerStats } = useAppStore();
  const series = useMemo(() => toEiBSeries(powerPoints), [powerPoints]);
  const deltas = useMemo(() => computePowerDeltas(powerPoints), [powerPoints]);
  const latestTs = powerPoints[powerPoints.length - 1].block_time;

  const chartSeries: ChartSeries[] = [
    {
      key: "dc",
      label: "DC 算力",
      color: CYAN,
      points: series.map((s) => ({ ts: s.ts, value: s.dc })),
    },
    {
      key: "cc",
      label: "CC 算力",
      color: AMBER,
      points: series.map((s) => ({ ts: s.ts, value: s.cc })),
    },
  ];

  const phase = phaseConfig[powerStats.trendPhase];
  const signals = buildSignals(powerStats);
  const notes = buildNotes(powerStats);
  const crossValidations = buildCrossValidation(powerStats, minerStats);

  const totalEibChange = powerStats.latestTotal - powerStats.earliestTotal;
  const dcEibChange = powerStats.latestDC - powerStats.earliestDC;
  const ccEibChange = powerStats.latestCC - powerStats.earliestCC;

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-cyan" />
          <span className="eyebrow text-cyan">Network Power · CC / DC</span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          网络算力趋势分析
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          Filecoin 网络总算力由 <span className="text-cyan">DC（已验证数据）</span> 与
          <span className="text-amber"> CC（承诺容量）</span> 构成。算力规模反映网络存储供给能力，
          DC/CC 结构变化则揭示生态从「挖矿套利」向「真实存储」的迁移进程。
        </p>
      </section>

      {/* 关键指标卡 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="总算力"
          sub="Total Power"
          value={formatEiB(powerStats.latestTotal)}
          deltaLabel={`${totalEibChange >= 0 ? "+" : ""}${totalEibChange.toFixed(2)} EiB`}
          deltaPct={powerStats.totalChangePct}
          forceTone="bad"
          delay={1}
        />
        <StatCard
          label="DC 算力"
          sub="Verified Data"
          value={formatEiB(powerStats.latestDC)}
          deltaLabel={`${dcEibChange >= 0 ? "+" : ""}${dcEibChange.toFixed(2)} EiB`}
          deltaPct={powerStats.dcChangePct}
          forceTone="bad"
          delay={2}
        />
        <StatCard
          label="CC 算力"
          sub="Committed Cap."
          value={formatEiB(powerStats.latestCC)}
          deltaLabel={`${ccEibChange >= 0 ? "+" : ""}${ccEibChange.toFixed(2)} EiB`}
          deltaPct={powerStats.ccChangePct}
          forceTone="bad"
          delay={3}
        />
        <StatCard
          label="DC 占比"
          sub="DC Share"
          value={`${powerStats.dcShareLatest.toFixed(1)}%`}
          deltaLabel={`${powerStats.dcShareChange >= 0 ? "+" : ""}${powerStats.dcShareChange.toFixed(1)} pp`}
          forceTone="good"
          footerLabel="结构迁移"
          delay={4}
        />
      </section>

      {/* 双线趋势图 */}
      <section className="card overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-2">
        <SectionTitle
          eyebrow="Time Series"
          title="DC / CC 算力月度趋势"
          desc={`数据周期 ${formatYearMonth(powerPoints[0].block_time)} – ${formatYearMonth(latestTs)}，共 ${powerPoints.length} 个观测点。`}
          right={
            <div className="flex items-center gap-2">
              <PhaseBadge phase={powerStats.trendPhase} />
              <RiskBadge level={powerStats.riskLevel} />
            </div>
          }
        />
        <div className="mt-8">
          <MultiLineChart series={chartSeries} yUnit="EiB" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ink-700/60 pt-4 font-mono text-[11px] text-mist-500">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: CYAN }} /> DC 算力
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: AMBER }} /> CC 算力
          </span>
          <span>起始总算力 {formatEiB(powerStats.earliestTotal)}</span>
          <span>最新总算力 {formatEiB(powerStats.latestTotal)}</span>
          <span className="text-amber">
            累计 {formatPct(powerStats.totalChangePct)}
          </span>
        </div>
      </section>

      {/* 交叉验证：与活跃节点数共振 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-3">
        <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Cross Validation"
          title="与活跃节点数的交叉验证"
          desc="多指标共振是判断趋势可靠性的关键。下方对比网络算力与活跃节点数的同期走势。"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cyan">
              <GitCompareArrows className="h-3.5 w-3.5" />
              多指标共振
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
                    : "border-cyan/40 bg-cyan/10 text-cyan"
                }`}
              >
                <c.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-mist-50">{c.title}</span>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      c.tone === "bad" ? "text-amber" : "text-cyan"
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

      {/* 趋势诊断 + 投资信号 */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 趋势诊断 */}
        <div className="card p-6 lg:p-8 opacity-0 animate-fade-up delay-4">
          <SectionTitle
            eyebrow="Trend Diagnosis"
            title="趋势诊断"
            right={<PhaseBadge phase={powerStats.trendPhase} />}
          />
          <div className="mt-6 space-y-4">
            <DiagnosisRow
              icon={Gauge}
              label="当前阶段"
              value={phase.label}
              desc={phase.desc}
            />
            <DiagnosisRow
              icon={Boxes}
              label="总算力月均衰减率"
              value={formatPct(powerStats.totalMonthlyDecayRate, false)}
              desc={`DC 月均 ${formatPct(powerStats.dcMonthlyDecayRate, false)} · CC 月均 ${formatPct(powerStats.ccMonthlyDecayRate, false)}`}
            />
            <DiagnosisRow
              icon={TrendingDown}
              label="CC 流失速度"
              value={formatPct(powerStats.ccChangePct, false)}
              desc={`CC 跌幅远超 DC（${formatPct(powerStats.dcChangePct, false)}），承诺容量加速出清`}
            />
            <DiagnosisRow
              icon={PieChart}
              label="DC 占比变化"
              value={`${powerStats.dcShareChange >= 0 ? "+" : ""}${powerStats.dcShareChange.toFixed(1)} pp`}
              desc={`从 ${powerStats.dcShareEarliest.toFixed(1)}% 升至 ${powerStats.dcShareLatest.toFixed(1)}%，网络向真实数据存储迁移`}
            />
          </div>
        </div>

        {/* 投资信号 */}
        <div className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-5">
          <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-amber/15 blur-3xl" />
          <SectionTitle
            eyebrow="Investment Signal"
            title="投资信号"
            right={<RiskBadge level={powerStats.riskLevel} />}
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
        </div>
      </section>

      {/* 月度数据明细 */}
      <section className="card overflow-hidden opacity-0 animate-fade-up delay-5">
        <div className="flex items-center justify-between border-b border-ink-700/60 px-6 py-4 lg:px-8">
          <div>
            <div className="eyebrow">Monthly Breakdown</div>
            <h3 className="mt-1 font-display text-lg font-medium text-mist-50">月度算力环比明细</h3>
          </div>
          <span className="font-mono text-xs text-mist-500">{deltas.length} 个观测周期</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-ink-700/60 font-mono text-[11px] uppercase tracking-wider text-mist-500">
                <th className="px-6 py-3 text-left font-normal lg:px-8">月份</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">DC (EiB)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">CC (EiB)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">总计 (EiB)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">环比</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">DC 占比</th>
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
                    {d.dc.toFixed(3)}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-amber lg:px-8">
                    {d.cc.toFixed(3)}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-mist-50 lg:px-8">
                    {d.total.toFixed(3)}
                  </td>
                  <td className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${d.totalPct < 0 ? "text-amber" : "text-cyan"}`}>
                    {formatPct(d.totalPct)}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-mist-400 lg:px-8">
                    {d.dcShare.toFixed(1)}%
                    <span className={`ml-1 text-[10px] ${d.dcShareDelta >= 0 ? "text-cyan" : "text-amber"}`}>
                      ({d.dcShareDelta >= 0 ? "+" : ""}{d.dcShareDelta.toFixed(1)}pp)
                    </span>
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

function DiagnosisRow({
  icon: Icon,
  label,
  value,
  desc,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-4 rounded-md border border-ink-700/60 bg-ink-800/40 p-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-ink-600 bg-ink-800 text-mist-400">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[11px] uppercase tracking-wider text-mist-500">{label}</div>
        <div className="mt-1 stat-value text-lg text-mist-50">{value}</div>
        <div className="mt-1 text-xs leading-relaxed text-mist-400">{desc}</div>
      </div>
    </div>
  );
}

function buildSignals(stats: PowerStats): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 总算力累计下跌（利空 · 强信号）
  if (stats.totalChangePct < -40) {
    signals.push({
      tone: "bearish",
      strength: "strong",
      title: "存储供给收缩",
      highlight: `${formatPct(stats.totalChangePct, false)} 累计跌幅`,
      detail: `网络存储供给能力出现趋势性收缩，对 FIL 的基本面形成直接压制。`,
      icon: <Boxes className="h-4 w-4" />,
    });
  }

  // CC 算力加速离场（利空）
  if (Math.abs(stats.ccChangePct) > Math.abs(stats.dcChangePct) + 20) {
    signals.push({
      tone: "bearish",
      title: "承诺容量矿工出清",
      highlight: `CC ${formatPct(stats.ccChangePct, false)} vs DC ${formatPct(stats.dcChangePct, false)}`,
      detail: `CC 算力跌幅显著大于 DC，承诺容量矿工加速离场，反映纯挖矿收益已无法覆盖成本。`,
      icon: <HardDrive className="h-4 w-4" />,
    });
  }

  // DC 占比提升（利好）
  if (stats.dcShareChange > 10) {
    signals.push({
      tone: "bullish",
      title: "结构向真实存储迁移",
      highlight: `DC 占比 +${stats.dcShareChange.toFixed(1)}pp`,
      detail: `网络结构向真实存储迁移，是长期生态健康的正向信号，但难以抵消总量下行的短期压力。`,
      icon: <Database className="h-4 w-4" />,
    });
  }

  // 趋势阶段（利空）
  if (stats.trendPhase === "accelerating") {
    signals.push({
      tone: "bearish",
      title: "下行处于加速阶段",
      detail: `短期企稳信号尚未出现，不建议左侧抄底。`,
      icon: <Gauge className="h-4 w-4" />,
    });
  }
  return signals;
}

function buildNotes(stats: PowerStats): string[] {
  return [
    "总算力与活跃节点数同步下行，二者互为印证，趋势可靠性高，需警惕负反馈循环。",
    `CC 流失速度（${formatPct(stats.ccMonthlyDecayRate, false)}/月）若持续快于 DC，网络将逐步「瘦身」至真实需求底盘，关注是否企稳。`,
    "DC 占比上升是结构性亮点，应跟踪 Verified Client 数据上链量是否同步增长，以验证迁移真实性。",
    "结合 FIL 价格与单位算力收益观察：若价格反弹但算力继续下滑，说明矿工信心未恢复，反弹可持续性存疑。",
  ];
}

interface CrossValidation {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tag: string;
  desc: string;
  tone: "good" | "bad";
}

function buildCrossValidation(
  stats: PowerStats,
  miner: { totalChangePct: number; monthlyDecayRate: number; latest: number; earliest: number },
): CrossValidation[] {
  const items: CrossValidation[] = [];
  items.push({
    icon: TrendingDown,
    title: "总量同步收缩",
    tag: "共振下行",
    tone: "bad",
    desc: `活跃节点数 ${formatPct(miner.totalChangePct, false)}，总算力 ${formatPct(stats.totalChangePct, false)}，两者在同期同向下行，矿工离场与算力流失相互强化，趋势信号相互印证。`,
  });
  items.push({
    icon: Gauge,
    title: "衰减速率对比",
    tag: "算力更急",
    tone: "bad",
    desc: `节点数月均衰减 ${formatPct(miner.monthlyDecayRate, false)}，总算力月均衰减 ${formatPct(stats.totalMonthlyDecayRate, false)}。算力流失节奏更快，说明单矿工平均算力也在下降，不仅是矿工数量减少。`,
  });
  items.push({
    icon: Database,
    title: "结构迁移确认",
    tag: "DC 占比升",
    tone: "good",
    desc: `DC 占比从 ${stats.dcShareEarliest.toFixed(1)}% 升至 ${stats.dcShareLatest.toFixed(1)}%。在总量下行中真实数据占比提升，说明离场以 CC 投机算力为主，网络质量有所改善。`,
  });
  items.push({
    icon: HardDrive,
    title: "单矿工算力",
    tag: "集中度上升",
    tone: "bad",
    desc: `期初单矿工均算力约 ${(stats.earliestTotal / miner.earliest).toFixed(3)} EiB，期末约 ${(stats.latestTotal / miner.latest).toFixed(3)} EiB。单矿工算力上升意味着小矿工出清、算力向头部集中，去中心化程度减弱。`,
  });
  return items;
}
