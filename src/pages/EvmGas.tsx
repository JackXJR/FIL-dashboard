import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Gauge,
  GitCompareArrows,
  Flame,
  Lightbulb,
  Activity,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  computeEvmGasDeltas,
  toEvmGasSeries,
  type EvmGasStats,
} from "@/utils/evmGasAnalytics";
import { formatPct, formatCompactNumber } from "@/utils/format";
import StatCard from "@/components/ui/StatCard";
import SectionTitle from "@/components/ui/SectionTitle";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";
import MultiLineChart, { type ChartSeries } from "@/components/charts/MultiLineChart";

const ROSE = "rgb(var(--rose))";
const CYAN = "rgb(var(--cyan))";

type Trend = "rising" | "falling" | "stable";
const trendLabel: Record<Trend, string> = {
  rising: "上升",
  falling: "下降",
  stable: "平稳",
};

// 流量指标的 phase 语义
const phaseLabels: Record<EvmGasStats["trendPhase"], string> = {
  stable: "平稳运行",
  accelerating: "消耗回升",
  decelerating: "消耗放缓",
};

// 波动性评估阈值（变异系数 %）
function volatilityLevel(cv: number): { label: string; tone: "good" | "bad" | "neutral" } {
  if (cv < 30) return { label: "低波动", tone: "good" };
  if (cv < 60) return { label: "中等波动", tone: "neutral" };
  return { label: "高波动", tone: "bad" };
}

export default function EvmGas() {
  const { evmGasPoints, evmGasStats, evmTxsStats, powerStats, minerStats, contractStats } =
    useAppStore();
  const series = useMemo(() => toEvmGasSeries(evmGasPoints), [evmGasPoints]);
  const deltas = useMemo(() => computeEvmGasDeltas(evmGasPoints), [evmGasPoints]);

  const stats = evmGasStats;

  // 单笔交易平均 gas 消耗（GGas/笔）—— 衡量交易复杂度
  const avgGasPerTxLatest =
    evmTxsStats.latest !== 0 ? stats.latest / evmTxsStats.latest : 0;
  const avgGasPerTxEarliest =
    evmTxsStats.earliest !== 0 ? stats.earliest / evmTxsStats.earliest : 0;
  const complexityChangePct =
    avgGasPerTxEarliest !== 0
      ? ((avgGasPerTxLatest - avgGasPerTxEarliest) / avgGasPerTxEarliest) * 100
      : 0;

  // 月度 Gas 走势图（全部点）
  const gasSeries: ChartSeries[] = [
    {
      key: "gas",
      label: "月度 Gas 消耗",
      color: ROSE,
      points: series.map((s) => ({ ts: s.ts, value: s.gas })),
    },
  ];

  // 环比变化图（仅完整月）
  const fullDeltas = deltas.filter((d) => !d.isPartial);
  const changeSeries: ChartSeries[] = [
    {
      key: "change",
      label: "环比变化",
      color: CYAN,
      points: fullDeltas.map((d) => ({ ts: d.ts, value: d.change })),
    },
  ];

  const volLevel = volatilityLevel(stats.volatility);
  const signals = buildSignals(stats, complexityChangePct);
  const notes = buildNotes(stats, evmTxsStats, powerStats, minerStats, contractStats, complexityChangePct);
  const crossValidations = buildCrossValidation(
    stats,
    evmTxsStats,
    powerStats,
    minerStats,
    complexityChangePct,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8" style={{ background: "rgb(var(--rose))" }} />
          <span className="eyebrow" style={{ color: "rgb(var(--rose))" }}>
            FEVM Gas Consumption
          </span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          FEVM 合约 Gas 消耗走势分析
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          月度 EVM 交易 gas 消耗总量衡量链上<span style={{ color: "rgb(var(--rose))" }}>计算资源真实消耗</span>
          ——合约被调用时实际烧掉的 gas。Gas 与交易笔数的关系揭示交易复杂度：
          <span style={{ color: "rgb(var(--rose))" }}>Gas 升而笔数降</span>，意味着单笔交易变重，
          DeFi 合约交互正在深化。
        </p>
      </section>

      {/* 关键指标卡 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="当月 Gas 消耗"
          sub="Latest Month"
          value={`${formatCompactNumber(stats.latest, 1)} GGas`}
          deltaLabel={`${stats.latest >= stats.earliest ? "+" : ""}${formatCompactNumber(
            stats.latest - stats.earliest,
            1,
          )} GGas`}
          deltaPct={
            stats.earliest !== 0 ? ((stats.latest - stats.earliest) / stats.earliest) * 100 : 0
          }
          invertColor
          delay={1}
        />
        <StatCard
          label="月均 Gas 消耗"
          sub="Monthly Average"
          value={`${formatCompactNumber(stats.avgMonthly, 1)} GGas`}
          deltaLabel={`累计 ${formatCompactNumber(stats.totalGas, 1)}`}
          forceTone="neutral"
          footerLabel={`${stats.fullMonthCount} 个完整月`}
          delay={2}
        />
        <StatCard
          label="单笔交易复杂度"
          sub="Gas per Tx"
          value={`${formatCompactNumber(avgGasPerTxLatest, 1)} GGas`}
          deltaLabel={`${formatPct(complexityChangePct)} vs 起始`}
          forceTone={complexityChangePct > 0 ? "good" : "neutral"}
          footerLabel="Gas / 交易数"
          delay={3}
        />
        <StatCard
          label="Gas 波动性"
          sub="Volatility (CV)"
          value={`${stats.volatility.toFixed(1)}%`}
          deltaLabel={volLevel.label}
          forceTone={volLevel.tone}
          footerLabel="变异系数"
          delay={4}
        />
      </section>

      {/* 双趋势图：月度 Gas 走势 + 环比变化 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-2 lg:grid-cols-2">
        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow" style={{ color: "rgb(var(--rose))" }}>
                Monthly Gas Consumption
              </div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                月度 Gas 消耗走势
              </h3>
            </div>
            <TrendBadge trend={stats.trend} color="rose" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={gasSeries}
              yUnit="GGas"
              valueUnit="GGas"
              valueDecimals={1}
              yFormat={(v) => formatCompactNumber(v, 1)}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: ROSE }} /> 月度 Gas
            </span>
            <span>
              {formatCompactNumber(stats.earliest, 1)} → {formatCompactNumber(stats.latest, 1)}
            </span>
            <span style={{ color: "rgb(var(--rose))" }}>
              峰值 {formatCompactNumber(stats.peakCount, 1)}（{stats.peakLabel}）
            </span>
          </div>
        </div>

        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-cyan">Month-over-Month Change</div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">环比变化量</h3>
            </div>
            <TrendBadge trend={stats.trend} color="cyan" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={changeSeries}
              yUnit="GGas"
              valueUnit="GGas"
              valueDecimals={1}
              yFormat={(v) => (v > 0 ? `+${formatCompactNumber(v, 1)}` : formatCompactNumber(v, 1))}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: CYAN }} /> 环比变化
            </span>
            <span>负值 = 消耗萎缩</span>
            <span className="text-cyan">最近 {fullDeltas.length} 个完整月</span>
          </div>
        </div>
      </section>

      {/* 计算资源消耗诊断 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-3">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full blur-3xl"
          style={{ background: "rgb(var(--rose) / 0.1)" }}
        />
        <SectionTitle
          eyebrow="Compute Consumption"
          title="FEVM 计算资源消耗诊断"
          desc="Gas 消耗的阶段性与单笔复杂度，反映链上合约交互的真实深度。"
          right={
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider"
              style={{
                borderColor: "rgb(var(--rose) / 0.4)",
                background: "rgb(var(--rose) / 0.1)",
                color: "rgb(var(--rose))",
              }}
            >
              <Flame className="h-3.5 w-3.5" />
              {phaseLabels[stats.trendPhase]}
            </span>
          }
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <MechanismCard
            step="01"
            title="高消耗启动"
            value={`${formatCompactNumber(stats.earliest, 1)} GGas`}
            tone="neutral"
            desc={`2025.08 Gas 消耗 ${formatCompactNumber(
              stats.earliest,
              1,
            )} GGas，FEVM 生态启动初期存在大量计算密集型操作（部署 + 复杂初始化调用），单笔复杂度处于高位。`}
          />
          <MechanismCard
            step="02"
            title="脉冲式回落"
            value={`${formatCompactNumber(stats.peakCount, 1)} GGas`}
            tone="good"
            desc={`峰值出现在 ${stats.peakLabel}（${formatCompactNumber(
              stats.peakCount,
              1,
            )} GGas），但月度波动性高达 ${stats.volatility.toFixed(
              0,
            )}%，说明计算消耗由事件驱动（如复杂 DeFi 协议调用），缺乏稳定负载。`}
          />
          <MechanismCard
            step="03"
            title="当前态势"
            value={`${formatCompactNumber(stats.latest, 1)} GGas`}
            tone={complexityChangePct > 0 ? "good" : stats.trend === "falling" ? "bad" : "neutral"}
            desc={`最近完整月消耗 ${formatCompactNumber(
              stats.latest,
              1,
            )} GGas，单笔交易复杂度 ${formatCompactNumber(
              avgGasPerTxLatest,
              1,
            )} GGas/笔（${formatPct(
              complexityChangePct,
            )}）。${complexityChangePct > 0 ? "交易笔数虽降但单笔变重，DeFi 交互深化。" : "消耗与笔数同步变化，复杂度未明显提升。"}`}
          />
        </div>
      </section>

      {/* 交叉验证 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-4">
        <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Cross Validation"
          title="与网络指标的交叉验证"
          desc="Gas 消耗与交易数 / 算力 / 节点的关系，识别「单笔复杂度深化 vs 整体萎缩」。"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-800 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-mist-200">
              <GitCompareArrows className="h-3.5 w-3.5" />
              多维共振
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
                      : "border-rose-600/40 bg-rose-600/10 text-rose-600"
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
                          : "text-rose-600"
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
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider"
              style={{
                borderColor: "rgb(var(--rose) / 0.4)",
                background: "rgb(var(--rose) / 0.1)",
                color: "rgb(var(--rose))",
              }}
            >
              <Flame className="h-3.5 w-3.5" />
              计算消耗信号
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
            <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
              月度 Gas 消耗环比明细
            </h3>
          </div>
          <span className="font-mono text-xs text-mist-500">{deltas.length} 个观测周期</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="border-b border-ink-700/60 font-mono text-[11px] uppercase tracking-wider text-mist-500">
                <th className="px-6 py-3 text-left font-normal lg:px-8">月份</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">Gas 消耗 (GGas)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">环比变化</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">环比</th>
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
                  <td
                    className="px-6 py-3 text-right font-mono tabular-nums lg:px-8"
                    style={{ color: "rgb(var(--rose))" }}
                  >
                    {formatCompactNumber(d.gas, 1)}
                  </td>
                  <td
                    className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${
                      d.change < 0 ? "text-amber" : "text-cyan"
                    }`}
                  >
                    {d.change >= 0 ? "+" : ""}
                    {formatCompactNumber(d.change, 1)}
                  </td>
                  <td
                    className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${
                      d.changePct < 0 ? "text-amber" : "text-cyan"
                    }`}
                  >
                    {formatPct(d.changePct)}
                  </td>
                  <td className="px-6 py-3 lg:px-8">
                    {d.isPartial ? (
                      <span className="rounded-full border border-amber/40 bg-amber/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber">
                        不足月
                      </span>
                    ) : d.gas === stats.peakCount ? (
                      <span
                        className="rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                        style={{
                          borderColor: "rgb(var(--rose) / 0.4)",
                          background: "rgb(var(--rose) / 0.1)",
                          color: "rgb(var(--rose))",
                        }}
                      >
                        峰值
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

function TrendBadge({ trend, color }: { trend: Trend; color: "cyan" | "rose" }) {
  const Icon = trend === "rising" ? TrendingUp : trend === "falling" ? TrendingDown : Gauge;
  const colorClass =
    color === "rose"
      ? "border-rose-600/40 bg-rose-600/10 text-rose-600"
      : "text-cyan border-cyan/40 bg-cyan/10";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider ${colorClass}`}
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
    tone === "good"
      ? "text-cyan text-glow-cyan"
      : tone === "bad"
        ? "text-amber"
        : "text-mist-200";
  return (
    <div className="relative rounded-md border border-ink-700/60 bg-ink-800/40 p-5">
      <span className="absolute right-4 top-3 font-mono text-[10px] text-mist-500">{step}</span>
      <div className="text-[13px] font-medium text-mist-200">{title}</div>
      <div className={`mt-2 stat-value text-2xl ${valueColor}`}>{value}</div>
      <p className="mt-2 text-xs leading-relaxed text-mist-400">{desc}</p>
    </div>
  );
}

function buildSignals(stats: EvmGasStats, complexityChangePct: number): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 单笔交易复杂度深化（核心洞察）
  if (complexityChangePct > 20) {
    signals.push({
      tone: "bullish",
      strength: "strong",
      title: "单笔交易复杂度深化",
      highlight: `复杂度 +${complexityChangePct.toFixed(0)}%`,
      detail: `单笔交易平均 gas 消耗较起始上升 ${complexityChangePct.toFixed(
        0,
      )}%，说明交易笔数虽降但单笔变重——DeFi 合约调用更深入、交互更复杂。这是生态从「浅层转账」向「深度 DeFi」演进的信号，应用层价值密度提升。`,
      icon: <TrendingUp className="h-4 w-4" />,
    });
  } else if (complexityChangePct < -20) {
    signals.push({
      tone: "bearish",
      strength: "strong",
      title: "单笔交易复杂度下降",
      highlight: `复杂度 ${complexityChangePct.toFixed(0)}%`,
      detail: `单笔交易平均 gas 消耗较起始下降 ${Math.abs(
        complexityChangePct,
      ).toFixed(0)}%，交易趋于简单化（多为转账类），DeFi 深度交互减少，应用层价值密度走弱。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  }

  // 趋势方向
  if (stats.trend === "rising") {
    signals.push({
      tone: "bullish",
      title: "Gas 消耗回升",
      highlight: `近3月均值 ${formatCompactNumber(stats.recent3Avg, 1)}`,
      detail: `近 3 月月均 gas 消耗回升，链上计算负载修复，合约交互活跃度改善。`,
      icon: <Activity className="h-4 w-4" />,
    });
  } else if (stats.trend === "falling") {
    signals.push({
      tone: "bearish",
      title: "Gas 消耗整体回落",
      highlight: `近3月均值 ${formatCompactNumber(stats.recent3Avg, 1)}`,
      detail: `近 3 月月均 gas 消耗 ${formatCompactNumber(
        stats.recent3Avg,
        1,
      )} GGas，较最早 3 月均值回落，链上计算负载整体走弱。需结合单笔复杂度判断是「萎缩」还是「深化」。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  }

  // 高波动性
  if (stats.volatility > 60) {
    signals.push({
      tone: "bearish",
      title: "Gas 消耗高度波动",
      highlight: `CV ${stats.volatility.toFixed(0)}%`,
      detail: `月度 gas 变异系数高达 ${stats.volatility.toFixed(
        0,
      )}%，计算负载由离散事件驱动（如复杂 DeFi 协议爆发），缺乏稳定用户基数。`,
      icon: <Flame className="h-4 w-4" />,
    });
  }

  // 早期阶段（中性 · 强信号）
  signals.push({
    tone: "neutral",
    strength: "strong",
    title: "计算负载规模偏低",
    highlight: `日均约 ${formatCompactNumber(stats.dailyAvgLatest, 1)} GGas`,
    detail: `最新完整月日均仅约 ${formatCompactNumber(
      stats.dailyAvgLatest,
      1,
    )} GGas，绝对值偏低，FEVM 计算负载距成熟 EVM 公链仍有数量级差距。`,
    icon: <Flame className="h-4 w-4" />,
  });

  return signals;
}

function buildNotes(
  stats: EvmGasStats,
  txs: { latest: number; earliest: number },
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  contract: { latest: number; totalChangePct: number },
  complexityChangePct: number,
): string[] {
  const txsChangePct =
    txs.earliest !== 0 ? ((txs.latest - txs.earliest) / txs.earliest) * 100 : 0;
  return [
    `Gas 消耗与交易笔数背离：交易 ${formatPct(
      txsChangePct,
      false,
    )} 而 Gas 单笔复杂度 ${formatPct(
      complexityChangePct,
    )}。${complexityChangePct > 0 ? "笔数降但单笔变重，DeFi 交互深化，应用层价值密度提升。" : "笔数与复杂度同步走弱，链上活动整体萎缩。"}`,
    `Gas 消耗（${phaseLabels[stats.trendPhase]}）与算力（${formatPct(
      power.totalChangePct,
      false,
    )}）、节点数（${formatPct(
      miner.totalChangePct,
      false,
    )}）背离，计算层独立于矿工基本面。`,
    `合约余额 ${formatPct(
      contract.totalChangePct,
      false,
    )} 持续增长而 Gas 消耗波动，资金沉淀与计算消耗未同步——锁仓资金未被活跃调用，生态「锁仓繁荣」需打问号。`,
    `峰值月 ${stats.peakLabel}（${formatCompactNumber(
      stats.peakCount,
      1,
    )} GGas）建议回溯当时的链上事件（复杂 DeFi 协议上线 / 大批量合约部署），判断计算脉冲是否可复制。`,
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
  stats: EvmGasStats,
  txs: { latest: number; earliest: number },
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  complexityChangePct: number,
): CrossValidation[] {
  const txsChangePct =
    txs.earliest !== 0 ? ((txs.latest - txs.earliest) / txs.earliest) * 100 : 0;
  const txsFalling = txsChangePct < 0;
  const complexityRising = complexityChangePct > 0;
  return [
    {
      icon: Flame,
      title: "Gas ↑ vs 交易数 ↓",
      tag: complexityRising && txsFalling ? "DeFi 深化" : "同步变化",
      tone: complexityRising && txsFalling ? "good" : "neutral",
      desc:
        complexityRising && txsFalling
          ? `交易笔数 ${formatPct(
              txsChangePct,
              false,
            )} 而单笔 gas 复杂度 ${formatPct(
              complexityChangePct,
            )}，交易变少但变重。这是 DeFi 合约交互深化的标志——应用层从「高频浅交互」转向「低频深交互」，价值密度提升。`
          : `Gas 与交易笔数同步变化，单笔复杂度未明显提升，链上活动方向一致。`,
    },
    {
      icon: Activity,
      title: "Gas vs 算力 ↓",
      tag: "独立计算",
      tone: "good",
      desc: `算力 ${formatPct(
        power.totalChangePct,
        false,
      )} 而链上仍有 gas 消耗，计算层不依赖矿工规模，网络应用层具备独立性。`,
    },
    {
      icon: Activity,
      title: "Gas vs 节点数 ↓",
      tag: "脱钩运行",
      tone: "good",
      desc: `节点数 ${formatPct(
        miner.totalChangePct,
        false,
      )} 但 gas 消耗仍在低位维持，计算层与挖矿层趋于独立运行。`,
    },
    {
      icon: GitCompareArrows,
      title: "Gas 波动性 vs 生态成熟度",
      tag: stats.volatility > 60 ? "未成熟" : "趋稳",
      tone: stats.volatility > 60 ? "bad" : "good",
      desc: `月度 gas 变异系数 ${stats.volatility.toFixed(
        0,
      )}%。${
        stats.volatility > 60
          ? "高波动意味着计算负载由事件驱动，缺乏稳定的链上应用负载基数。"
          : "波动可控，链上计算负载趋于稳定。"
      }`,
    },
  ];
}
