import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Gauge,
  GitCompareArrows,
  ArrowLeftRight,
  Lightbulb,
  Activity,
  Flame,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  computeEvmTxsDeltas,
  toEvmTxsSeries,
  type EvmTxsStats,
} from "@/utils/evmTxsAnalytics";
import { formatInt, formatPct, formatCompactNumber } from "@/utils/format";
import StatCard from "@/components/ui/StatCard";
import SectionTitle from "@/components/ui/SectionTitle";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";
import MultiLineChart, { type ChartSeries } from "@/components/charts/MultiLineChart";

const EMERALD = "rgb(var(--emerald))";
const CYAN = "rgb(var(--cyan))";

type Trend = "rising" | "falling" | "stable";
const trendLabel: Record<Trend, string> = {
  rising: "上升",
  falling: "下降",
  stable: "平稳",
};

// 流量指标的 phase 语义
const phaseLabels: Record<EvmTxsStats["trendPhase"], string> = {
  stable: "平稳运行",
  accelerating: "活跃度回升",
  decelerating: "活跃度放缓",
};

// 波动性评估阈值（变异系数 %）
function volatilityLevel(cv: number): { label: string; tone: "good" | "bad" | "neutral" } {
  if (cv < 30) return { label: "低波动", tone: "good" };
  if (cv < 60) return { label: "中等波动", tone: "neutral" };
  return { label: "高波动", tone: "bad" };
}

export default function EvmTxs() {
  const { evmTxsPoints, evmTxsStats, powerStats, minerStats, contractStats, contractCountStats } =
    useAppStore();
  const series = useMemo(() => toEvmTxsSeries(evmTxsPoints), [evmTxsPoints]);
  const deltas = useMemo(() => computeEvmTxsDeltas(evmTxsPoints), [evmTxsPoints]);

  const stats = evmTxsStats;

  // 月度交易走势图（全部点）
  const txsSeries: ChartSeries[] = [
    {
      key: "txs",
      label: "月度交易数",
      color: EMERALD,
      points: series.map((s) => ({ ts: s.ts, value: s.txs })),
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
  const signals = buildSignals(stats);
  const notes = buildNotes(stats, powerStats, minerStats, contractStats, contractCountStats);
  const crossValidations = buildCrossValidation(
    stats,
    powerStats,
    minerStats,
    contractStats,
    contractCountStats,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8" style={{ background: "rgb(var(--emerald))" }} />
          <span className="eyebrow" style={{ color: "rgb(var(--emerald))" }}>
            FEVM Transaction Volume
          </span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          FEVM 合约交易走势分析
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          月度 EVM 交易笔数衡量 FEVM 生态的<span style={{ color: "rgb(var(--emerald))" }}>真实使用活跃度</span>
          ——合约被部署后是否被实际调用。交易持续增长意味着应用有真实用户，是判断生态
          「真在用」而非「只在建」的核心验证指标。
        </p>
      </section>

      {/* 关键指标卡 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="当月交易数"
          sub="Latest Month"
          value={formatCompactNumber(stats.latest, 1)}
          delta={stats.latest - stats.earliest}
          deltaPct={
            stats.earliest !== 0 ? ((stats.latest - stats.earliest) / stats.earliest) * 100 : 0
          }
          invertColor
          delay={1}
        />
        <StatCard
          label="月均交易数"
          sub="Monthly Average"
          value={formatCompactNumber(stats.avgMonthly, 1)}
          deltaLabel={`累计 ${formatCompactNumber(stats.totalTxs, 1)}`}
          forceTone="neutral"
          footerLabel={`${stats.fullMonthCount} 个完整月`}
          delay={2}
        />
        <StatCard
          label="峰值交易月"
          sub="Peak Month"
          value={formatCompactNumber(stats.peakCount, 1)}
          deltaLabel={stats.peakLabel}
          forceTone="good"
          footerLabel="历史峰值"
          delay={3}
        />
        <StatCard
          label="交易波动性"
          sub="Volatility (CV)"
          value={`${stats.volatility.toFixed(1)}%`}
          deltaLabel={volLevel.label}
          forceTone={volLevel.tone}
          footerLabel="变异系数"
          delay={4}
        />
      </section>

      {/* 双趋势图：月度交易走势 + 环比变化 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-2 lg:grid-cols-2">
        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow" style={{ color: "rgb(var(--emerald))" }}>
                Monthly Transactions
              </div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                月度交易笔数走势
              </h3>
            </div>
            <TrendBadge trend={stats.trend} color="emerald" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={txsSeries}
              yUnit="笔"
              valueUnit="笔"
              valueDecimals={0}
              yFormat={(v) => formatCompactNumber(v, 1)}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: EMERALD }} /> 月度交易数
            </span>
            <span>
              {formatCompactNumber(stats.earliest, 1)} → {formatCompactNumber(stats.latest, 1)}
            </span>
            <span style={{ color: "rgb(var(--emerald))" }}>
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
              yUnit="笔"
              valueUnit="笔"
              valueDecimals={0}
              yFormat={(v) => (v > 0 ? `+${formatCompactNumber(v, 1)}` : formatCompactNumber(v, 1))}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: CYAN }} /> 环比变化
            </span>
            <span>负值 = 交易萎缩</span>
            <span className="text-cyan">最近 {fullDeltas.length} 个完整月</span>
          </div>
        </div>
      </section>

      {/* 使用活跃度诊断 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-3">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full blur-3xl"
          style={{ background: "rgb(var(--emerald) / 0.1)" }}
        />
        <SectionTitle
          eyebrow="Usage Activity"
          title="FEVM 使用活跃度诊断"
          desc="交易笔数的阶段性与波动性，反映链上应用是否被真实调用。"
          right={
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider"
              style={{
                borderColor: "rgb(var(--emerald) / 0.4)",
                background: "rgb(var(--emerald) / 0.1)",
                color: "rgb(var(--emerald))",
              }}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {phaseLabels[stats.trendPhase]}
            </span>
          }
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <MechanismCard
            step="01"
            title="启动爆发"
            value={formatCompactNumber(stats.earliest, 1)}
            tone="neutral"
            desc={`2025.08 交易 ${formatCompactNumber(stats.earliest, 1)} 笔，FEVM 生态启动初期，早期应用与用户开始接入，交易量基数较低。`}
          />
          <MechanismCard
            step="02"
            title="脉冲峰值"
            value={formatCompactNumber(stats.peakCount, 1)}
            tone="good"
            desc={`峰值出现在 ${stats.peakLabel}（${formatCompactNumber(stats.peakCount, 1)} 笔），但月度波动性高达 ${stats.volatility.toFixed(0)}%，说明交易由事件驱动（如空投、某 DeFi 协议爆发），缺乏稳定用户基数。`}
          />
          <MechanismCard
            step="03"
            title="当前态势"
            value={formatCompactNumber(stats.latest, 1)}
            tone={stats.trend === "falling" ? "bad" : "good"}
            desc={`最近完整月交易 ${formatCompactNumber(stats.latest, 1)} 笔（日均约 ${formatInt(
              stats.dailyAvgLatest,
            )} 笔），近 3 月均值 ${formatCompactNumber(
              stats.recent3Avg,
              1,
            )}，较最早 3 月均值 ${formatCompactNumber(
              stats.first3Avg,
              1,
            )}${stats.trend === "rising" ? "回升" : stats.trend === "falling" ? "明显回落" : "持平"}，${phaseLabels[stats.trendPhase]}。`}
          />
        </div>
      </section>

      {/* 交叉验证 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-4">
        <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Cross Validation"
          title="与网络指标的交叉验证"
          desc="交易活跃度与算力 / 节点 / 合约余额 / 合约部署的关系，识别「资金沉淀 vs 真实使用」剪刀差。"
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
                      : "border-emerald-600/40 bg-emerald-600/10 text-emerald-600"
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
                          : "text-emerald-600"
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
                borderColor: "rgb(var(--emerald) / 0.4)",
                background: "rgb(var(--emerald) / 0.1)",
                color: "rgb(var(--emerald))",
              }}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              使用度信号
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
              月度交易笔数环比明细
            </h3>
          </div>
          <span className="font-mono text-xs text-mist-500">{deltas.length} 个观测周期</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-ink-700/60 font-mono text-[11px] uppercase tracking-wider text-mist-500">
                <th className="px-6 py-3 text-left font-normal lg:px-8">月份</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">交易数 (笔)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">日均 (笔)</th>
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
                    style={{ color: "rgb(var(--emerald))" }}
                  >
                    {formatInt(d.txs)}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-mist-400 lg:px-8">
                    {formatInt(Math.round(d.txs / 30))}
                  </td>
                  <td
                    className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${
                      d.change < 0 ? "text-amber" : "text-cyan"
                    }`}
                  >
                    {d.change >= 0 ? "+" : ""}
                    {formatInt(d.change)}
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
                    ) : d.txs === stats.peakCount ? (
                      <span
                        className="rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                        style={{
                          borderColor: "rgb(var(--emerald) / 0.4)",
                          background: "rgb(var(--emerald) / 0.1)",
                          color: "rgb(var(--emerald))",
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

function TrendBadge({ trend, color }: { trend: Trend; color: "cyan" | "emerald" }) {
  const Icon = trend === "rising" ? TrendingUp : trend === "falling" ? TrendingDown : Gauge;
  const colorClass =
    color === "emerald"
      ? "border-emerald-600/40 bg-emerald-600/10 text-emerald-600"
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

function buildSignals(stats: EvmTxsStats): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 趋势方向（核心信号）
  if (stats.trend === "falling") {
    signals.push({
      tone: "bearish",
      strength: "strong",
      title: "交易活跃度持续衰减",
      highlight: `近3月均值 ${formatCompactNumber(stats.recent3Avg, 1)}`,
      detail: `近 3 月月均交易 ${formatCompactNumber(stats.recent3Avg, 1)} 笔，较最早 3 月均值（${formatCompactNumber(
        stats.first3Avg,
        1,
      )} 笔）大幅回落。FEVM 应用层使用活跃度走弱，链上 DeFi 可能陷入「部署多、调用少」的僵尸状态，是生态健康的警示信号。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  } else if (stats.trend === "rising") {
    signals.push({
      tone: "bullish",
      strength: "strong",
      title: "交易活跃度回升",
      highlight: `近3月均值 ${formatCompactNumber(stats.recent3Avg, 1)}`,
      detail: `近 3 月月均交易 ${formatCompactNumber(stats.recent3Avg, 1)} 笔，较最早 3 月均值回升，FEVM 应用被真实调用，使用活跃度修复。`,
      icon: <TrendingUp className="h-4 w-4" />,
    });
  } else {
    signals.push({
      tone: "neutral",
      strength: "strong",
      title: "交易节奏平稳",
      highlight: `近3月均值 ${formatCompactNumber(stats.recent3Avg, 1)}`,
      detail: `近 3 月与最早 3 月月均交易数基本持平，FEVM 使用活跃度平稳，无明显加速或衰退。`,
      icon: <Gauge className="h-4 w-4" />,
    });
  }

  // 趋势阶段
  if (stats.trendPhase === "decelerating") {
    signals.push({
      tone: "bearish",
      title: "后半段活跃度放缓",
      detail: `后半段月均交易低于前半段，应用使用节奏走弱，需警惕生态陷入「有部署无使用」的空转。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  } else if (stats.trendPhase === "accelerating") {
    signals.push({
      tone: "bullish",
      title: "后半段活跃度回升",
      detail: `后半段月均交易高于前半段，应用使用节奏走强，用户真实接入改善。`,
      icon: <Activity className="h-4 w-4" />,
    });
  }

  // 高波动性警示
  if (stats.volatility > 60) {
    signals.push({
      tone: "bearish",
      title: "交易节奏高度波动",
      highlight: `CV ${stats.volatility.toFixed(0)}%`,
      detail: `月度交易变异系数高达 ${stats.volatility.toFixed(
        0,
      )}%，说明交易由离散事件驱动（如空投、单一协议爆发），缺乏稳定用户基数，活跃度不可持续。`,
      icon: <Flame className="h-4 w-4" />,
    });
  }

  // 早期阶段（中性 · 强信号）
  signals.push({
    tone: "neutral",
    strength: "strong",
    title: "生态使用规模偏低",
    highlight: `日均约 ${formatInt(stats.dailyAvgLatest)} 笔`,
    detail: `最新完整月日均仅约 ${formatInt(
      stats.dailyAvgLatest,
    )} 笔交易，绝对值偏低，FEVM 距成熟 EVM 公链（日均百万笔级）仍有数量级差距，当前更适合观察「方向」而非「规模」。`,
    icon: <ArrowLeftRight className="h-4 w-4" />,
  });

  return signals;
}

function buildNotes(
  stats: EvmTxsStats,
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  contract: { latest: number; totalChangePct: number },
  contractCount: { avgMonthly: number; trend: string },
): string[] {
  return [
    `交易数下滑而合约余额 ${formatPct(
      contract.totalChangePct,
      false,
    )} 持续增长，形成「资金沉淀 ↑ vs 真实使用 ↓」剪刀差——资金可能锁在存量协议（如流动性质押）而非活跃流转，生态「锁仓繁荣」需打问号。`,
    `交易活跃度（${phaseLabels[stats.trendPhase]}）与算力（${formatPct(
      power.totalChangePct,
      false,
    )}）、节点数（${formatPct(
      miner.totalChangePct,
      false,
    )}）背离，使用层独立于矿工基本面，但方向偏弱。`,
    `合约月均部署 ${contractCount.avgMonthly.toFixed(
      0,
    )} 个而交易下滑，说明部署的合约未转化为实际调用，「僵尸合约」占比可能偏高，开发者建设未匹配用户需求。`,
    `峰值月 ${stats.peakLabel}（${formatCompactNumber(
      stats.peakCount,
      1,
    )} 笔）建议回溯当时的链上事件（空投 / 激励活动 / 某 DeFi 协议爆发），判断脉冲是否可复制，以及回落是否代表用户留存失败。`,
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
  stats: EvmTxsStats,
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  contract: { latest: number; totalChangePct: number },
  contractCount: { avgMonthly: number; trend: string },
): CrossValidation[] {
  return [
    {
      icon: ArrowLeftRight,
      title: "交易数 ↓ vs 合约余额 ↑",
      tag: "剪刀差警示",
      tone: "bad",
      desc: `合约余额 ${formatPct(
        contract.totalChangePct,
        false,
      )} 而交易活跃度回落，资金沉淀快于真实使用。余额增长若由流动性质押等「被动锁仓」驱动而非 DeFi 活跃调用，生态繁荣含水量存疑。`,
    },
    {
      icon: ArrowLeftRight,
      title: "交易数 ↓ vs 合约部署",
      tag: "部署未转化",
      tone: "bad",
      desc: `合约月均部署 ${contractCount.avgMonthly.toFixed(
        0,
      )} 个但交易下滑，部署的合约未产生对应交易量，「僵尸合约」占比可能偏高，开发者建设未匹配真实用户需求。`,
    },
    {
      icon: Activity,
      title: "交易数 vs 算力 ↓",
      tag: "独立运行",
      tone: "good",
      desc: `算力 ${formatPct(
        power.totalChangePct,
        false,
      )} 而交易仍在低位维持，使用层不依赖矿工规模，网络应用层具备独立性。`,
    },
    {
      icon: GitCompareArrows,
      title: "交易波动性 vs 生态成熟度",
      tag: stats.volatility > 60 ? "未成熟" : "趋稳",
      tone: stats.volatility > 60 ? "bad" : "good",
      desc: `月度交易变异系数 ${stats.volatility.toFixed(
        0,
      )}%。${
        stats.volatility > 60
          ? "高波动意味着用户基数小、事件驱动为主，活跃度不可持续。"
          : "波动可控，用户基数趋于稳定。"
      }`,
    },
  ];
}
