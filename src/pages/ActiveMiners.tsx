import { useMemo } from "react";
import {
  Activity,
  TrendingDown,
  Calendar,
  Gauge,
  Lightbulb,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { computeMonthlyDeltas } from "@/utils/analytics";
import { formatInt, formatPct, formatDelta, formatYearMonth } from "@/utils/format";
import StatCard from "@/components/ui/StatCard";
import SectionTitle from "@/components/ui/SectionTitle";
import LineChart from "@/components/charts/LineChart";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";
import { RiskBadge, PhaseBadge, phaseConfig } from "@/components/ui/RiskBadge";

export default function ActiveMiners() {
  const { activeMinerPoints, minerStats } = useAppStore();
  const deltas = useMemo(() => computeMonthlyDeltas(activeMinerPoints), [activeMinerPoints]);
  const latestTs = activeMinerPoints[activeMinerPoints.length - 1].block_time;
  const prevTs = activeMinerPoints[activeMinerPoints.length - 2].block_time;

  const phase = phaseConfig[minerStats.trendPhase];

  const signals = buildSignals(minerStats);
  const notes = buildNotes(minerStats);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-amber" />
          <span className="eyebrow text-amber">Active Miner Count</span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          活跃节点数分析
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          活跃矿工数反映 Filecoin 网络中持续提供存储服务的参与者规模，是衡量网络参与度与生态健康度的核心先行指标。
          节点持续流失通常预示算力、质押与代币需求的中长期承压。
        </p>
      </section>

      {/* 关键指标卡 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="最新节点数"
          sub="Latest"
          value={minerStats.latest}
          delta={minerStats.totalChange}
          deltaPct={minerStats.totalChangePct}
          invertColor
          delay={1}
        />
        <StatCard
          label="最近一月环比"
          sub="MoM"
          value={formatPct(minerStats.lastMonthChangePct, false)}
          delta={minerStats.lastMonthChange}
          invertColor
          delay={2}
        />
        <StatCard
          label="月均衰减率"
          sub="Monthly Decay"
          value={formatPct(minerStats.monthlyDecayRate, false)}
          invertColor
          delay={3}
        />
        <StatCard
          label="最大单月跌幅"
          sub="Max Drop"
          value={formatPct(minerStats.maxMonthlyDropPct, false)}
          invertColor
          delay={4}
        />
      </section>

      {/* 时序折线图 */}
      <section className="card overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-2">
        <SectionTitle
          eyebrow="Time Series"
          title="月度活跃矿工数趋势"
          desc={`数据周期 ${formatYearMonth(activeMinerPoints[0].block_time)} – ${formatYearMonth(latestTs)}，共 ${activeMinerPoints.length} 个观测点。`}
          right={
            <div className="flex items-center gap-2">
              <PhaseBadge phase={minerStats.trendPhase} />
              <RiskBadge level={minerStats.riskLevel} />
            </div>
          }
        />
        <div className="mt-8">
          <LineChart points={activeMinerPoints} declining />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ink-700/60 pt-4 font-mono text-[11px] text-mist-500">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber" /> 活跃矿工数
          </span>
          <span>起始 {formatInt(minerStats.earliest)}</span>
          <span>最新 {formatInt(minerStats.latest)}</span>
          <span className="text-amber">
            累计 {formatDelta(minerStats.totalChange)} ({formatPct(minerStats.totalChangePct)})
          </span>
        </div>
      </section>

      {/* 趋势诊断 + 投资信号 */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 趋势诊断 */}
        <div className="card p-6 lg:p-8 opacity-0 animate-fade-up delay-3">
          <SectionTitle
            eyebrow="Trend Diagnosis"
            title="趋势诊断"
            right={<PhaseBadge phase={minerStats.trendPhase} />}
          />
          <div className="mt-6 space-y-4">
            <DiagnosisRow
              icon={Gauge}
              label="当前阶段"
              value={phase.label}
              desc={phase.desc}
            />
            <DiagnosisRow
              icon={Calendar}
              label="最近一期"
              value={`${formatYearMonth(prevTs)} → ${formatYearMonth(latestTs)}`}
              desc={`环比 ${formatDelta(minerStats.lastMonthChange)}（${formatPct(minerStats.lastMonthChangePct)}）`}
            />
            <DiagnosisRow
              icon={TrendingDown}
              label="单月最大跌幅"
              value={`${formatPct(minerStats.maxMonthlyDropPct, false)}`}
              desc={`发生在 ${minerStats.maxMonthlyDropLabel}，流失 ${formatInt(
                Math.abs(
                  deltas.find((d) => d.label === minerStats.maxMonthlyDropLabel)?.delta ?? 0,
                ),
              )} 个节点`}
            />
            <DiagnosisRow
              icon={Activity}
              label="月均衰减率"
              value={formatPct(minerStats.monthlyDecayRate, false)}
              desc="按复合速率计算的月均节点流失速度"
            />
          </div>
        </div>

        {/* 投资信号 */}
        <div className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-4">
          <div
            className={`pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full blur-3xl ${
              minerStats.riskLevel === "high" ? "bg-amber/15" : minerStats.riskLevel === "medium" ? "bg-amber/10" : "bg-cyan/10"
            }`}
          />
          <SectionTitle
            eyebrow="Investment Signal"
            title="投资信号"
            right={<RiskBadge level={minerStats.riskLevel} />}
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
            <h3 className="mt-1 font-display text-lg font-medium text-mist-50">月度环比明细</h3>
          </div>
          <span className="font-mono text-xs text-mist-500">{deltas.length} 个观测周期</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-ink-700/60 font-mono text-[11px] uppercase tracking-wider text-mist-500">
                <th className="px-6 py-3 text-left font-normal lg:px-8">月份</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">活跃节点</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">环比变化</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">环比百分比</th>
                <th className="px-6 py-3 text-left font-normal lg:px-8">可视化</th>
              </tr>
            </thead>
            <tbody>
              {deltas.map((d, i) => {
                const maxAbs = Math.max(...deltas.map((x) => Math.abs(x.pct)));
                const widthPct = (Math.abs(d.pct) / maxAbs) * 100;
                return (
                  <tr
                    key={i}
                    className="border-b border-ink-700/40 transition-colors hover:bg-ink-800/40"
                  >
                    <td className="px-6 py-3 font-mono text-mist-200 lg:px-8">{d.label}</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-mist-50 lg:px-8">
                      {formatInt(d.value)}
                    </td>
                    <td className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${d.delta < 0 ? "text-amber" : "text-cyan"}`}>
                      {formatDelta(d.delta)}
                    </td>
                    <td className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${d.pct < 0 ? "text-amber" : "text-cyan"}`}>
                      {formatPct(d.pct)}
                    </td>
                    <td className="px-6 py-3 lg:px-8">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-28 overflow-hidden rounded-full bg-ink-700">
                          <div
                            className={`h-full rounded-full ${d.pct < 0 ? "bg-amber" : "bg-cyan"}`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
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

function buildSignals(stats: ReturnType<typeof useAppStore.getState>["minerStats"]): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 累计跌幅信号（利空 · 强信号）
  if (stats.totalChangePct < -50) {
    signals.push({
      tone: "bearish",
      strength: "strong",
      title: "节点趋势性收缩",
      highlight: `${formatPct(stats.totalChangePct, false)} 累计跌幅`,
      detail: `网络参与度出现趋势性收缩，需警惕矿工出清对 FIL 估值的中长期压制。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  } else if (stats.totalChangePct < -20) {
    signals.push({
      tone: "bearish",
      title: "节点温和回落",
      highlight: `${formatPct(stats.totalChangePct, false)} 累计跌幅`,
      detail: `节点规模温和回落，需结合算力集中度判断影响。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  }

  // 月均衰减率信号（利空）
  if (Math.abs(stats.monthlyDecayRate) >= 7) {
    signals.push({
      tone: "bearish",
      strength: "strong",
      title: "衰减率处于高位",
      highlight: `${formatPct(stats.monthlyDecayRate, false)} 月均`,
      detail: `节点流失速度超过网络自然更替区间，生态健康度承压。`,
      icon: <Gauge className="h-4 w-4" />,
    });
  } else if (Math.abs(stats.monthlyDecayRate) >= 3) {
    signals.push({
      tone: "bearish",
      title: "衰减率中等",
      highlight: `${formatPct(stats.monthlyDecayRate, false)} 月均`,
      detail: `需持续跟踪是否进一步恶化。`,
      icon: <Gauge className="h-4 w-4" />,
    });
  }

  // 趋势阶段信号
  if (stats.trendPhase === "accelerating") {
    signals.push({
      tone: "bearish",
      title: "下行趋势加速",
      detail: `近期节点流失速度高于前期，短期不宜盲目抄底。`,
      icon: <Activity className="h-4 w-4" />,
    });
  } else if (stats.trendPhase === "decelerating") {
    signals.push({
      tone: "bullish",
      title: "下行动能减弱",
      detail: `近期节点流失速度较前期放缓，但仍需等待企稳信号确认。`,
      icon: <Activity className="h-4 w-4" />,
    });
  } else {
    signals.push({
      tone: "neutral",
      title: "趋势处于稳态",
      detail: `节点流失速度前后基本一致，关注后续拐点。`,
      icon: <Activity className="h-4 w-4" />,
    });
  }
  return signals;
}

function buildNotes(stats: ReturnType<typeof useAppStore.getState>["minerStats"]): string[] {
  const notes: string[] = [
    "交叉验证网络算力指标：若算力同步下滑，则节点流失已传导至网络供给能力。",
    "关注 FIL 价格与节点数的背离：价格持续下跌导致矿工收益恶化，会进一步加速出清。",
    "跟踪质押与解锁节奏：大规模解锁可能加剧矿工离场，形成负反馈循环。",
    `重点观察 ${stats.maxMonthlyDropLabel} 类型的异常月份是否重现，以判断是否存在结构性风险事件。`,
  ];
  return notes;
}
