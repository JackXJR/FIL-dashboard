import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Gauge,
  GitCompareArrows,
  FileCode2,
  Lightbulb,
  Activity,
  Flame,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  computeContractCountDeltas,
  toContractCountSeries,
  type ContractCountStats,
} from "@/utils/contractCountAnalytics";
import { formatInt, formatPct } from "@/utils/format";
import StatCard from "@/components/ui/StatCard";
import SectionTitle from "@/components/ui/SectionTitle";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";
import MultiLineChart, { type ChartSeries } from "@/components/charts/MultiLineChart";

const BLUE = "rgb(var(--blue))";
const CYAN = "rgb(var(--cyan))";

type Trend = "rising" | "falling" | "stable";
const trendLabel: Record<Trend, string> = {
  rising: "上升",
  falling: "下降",
  stable: "平稳",
};

// 流量指标的 phase 语义（与节点流失的 phase 语义不同）
const phaseLabels: Record<ContractCountStats["trendPhase"], string> = {
  stable: "平稳运行",
  accelerating: "部署加速",
  decelerating: "部署放缓",
};

// 波动性评估阈值（变异系数 %）
function volatilityLevel(cv: number): { label: string; tone: "good" | "bad" | "neutral" } {
  if (cv < 30) return { label: "低波动", tone: "good" };
  if (cv < 60) return { label: "中等波动", tone: "neutral" };
  return { label: "高波动", tone: "bad" };
}

export default function ContractCount() {
  const { contractCountPoints, contractCountStats, powerStats, minerStats, contractStats } =
    useAppStore();
  const series = useMemo(
    () => toContractCountSeries(contractCountPoints),
    [contractCountPoints],
  );
  const deltas = useMemo(
    () => computeContractCountDeltas(contractCountPoints),
    [contractCountPoints],
  );

  const stats = contractCountStats;

  // 月度部署走势图（全部点）
  const countSeries: ChartSeries[] = [
    {
      key: "count",
      label: "月度部署数",
      color: BLUE,
      points: series.map((s) => ({ ts: s.ts, value: s.count })),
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
  const notes = buildNotes(stats, powerStats, minerStats, contractStats);
  const crossValidations = buildCrossValidation(stats, powerStats, minerStats, contractStats);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-blue-600" />
          <span className="eyebrow" style={{ color: "rgb(var(--blue))" }}>
            FEVM Contract Deployment
          </span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          FEVM 合约部署走势分析
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          月度合约部署数量衡量 FEVM 生态的<span style={{ color: "rgb(var(--blue))" }}>开发者活跃度</span>
          与应用层建设节奏。部署持续增长意味着链上 DeFi / 智能合约应用正在被实际构建，
          是判断生态是否「真在用」的先行指标。
        </p>
      </section>

      {/* 关键指标卡 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="当月合约部署"
          sub="Latest Month"
          value={formatInt(stats.latest)}
          delta={stats.latest - stats.earliest}
          deltaPct={stats.earliest !== 0 ? ((stats.latest - stats.earliest) / stats.earliest) * 100 : 0}
          invertColor
          delay={1}
        />
        <StatCard
          label="月均部署数"
          sub="Monthly Average"
          value={formatInt(Math.round(stats.avgMonthly))}
          deltaLabel={`累计 ${formatInt(stats.totalDeployed)} 个`}
          forceTone="neutral"
          footerLabel={`${stats.fullMonthCount} 个完整月`}
          delay={2}
        />
        <StatCard
          label="峰值部署月"
          sub="Peak Month"
          value={formatInt(stats.peakCount)}
          deltaLabel={stats.peakLabel}
          forceTone="good"
          footerLabel="历史峰值"
          delay={3}
        />
        <StatCard
          label="部署波动性"
          sub="Volatility (CV)"
          value={`${stats.volatility.toFixed(1)}%`}
          deltaLabel={volLevel.label}
          forceTone={volLevel.tone}
          footerLabel="变异系数"
          delay={4}
        />
      </section>

      {/* 双趋势图：月度部署走势 + 环比变化 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-2 lg:grid-cols-2">
        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow" style={{ color: "rgb(var(--blue))" }}>
                Monthly Deployment
              </div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                月度合约部署走势
              </h3>
            </div>
            <TrendBadge trend={stats.trend} color="blue" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={countSeries}
              yUnit="个"
              valueUnit="个"
              valueDecimals={0}
              yFormat={(v) => formatInt(v)}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: BLUE }} /> 月度部署数
            </span>
            <span>
              {stats.earliest} → {stats.latest}
            </span>
            <span style={{ color: "rgb(var(--blue))" }}>
              峰值 {stats.peakCount}（{stats.peakLabel}）
            </span>
          </div>
        </div>

        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-cyan">Month-over-Month Change</div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                环比变化量
              </h3>
            </div>
            <TrendBadge trend={stats.trend} color="cyan" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={changeSeries}
              yUnit="个"
              valueUnit="个"
              valueDecimals={0}
              yFormat={(v) => (v > 0 ? `+${formatInt(v)}` : formatInt(v))}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: CYAN }} /> 环比变化
            </span>
            <span>正值 = 部署加速</span>
            <span className="text-cyan">最近 {fullDeltas.length} 个完整月</span>
          </div>
        </div>
      </section>

      {/* 生态活跃度诊断 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-3">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full blur-3xl"
          style={{ background: "rgb(var(--blue) / 0.1)" }}
        />
        <SectionTitle
          eyebrow="Developer Activity"
          title="FEVM 开发者活跃度诊断"
          desc="合约部署的阶段性与波动性，反映链上应用层建设的真实节奏。"
          right={
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider"
              style={{
                borderColor: "rgb(var(--blue) / 0.4)",
                background: "rgb(var(--blue) / 0.1)",
                color: "rgb(var(--blue))",
              }}
            >
              <Activity className="h-3.5 w-3.5" />
              {phaseLabels[stats.trendPhase]}
            </span>
          }
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <MechanismCard
            step="01"
            title="早期试探"
            value={formatInt(stats.earliest)}
            tone="neutral"
            desc={`2025.08 部署 ${stats.earliest} 个合约，FEVM 生态尚处试探期，开发者主要做概念验证与基础设施搭建。`}
          />
          <MechanismCard
            step="02"
            title="脉冲式增长"
            value={formatInt(stats.peakCount)}
            tone="good"
            desc={`峰值出现在 ${stats.peakLabel}（${stats.peakCount} 个），但月度波动性高达 ${stats.volatility.toFixed(0)}%，说明部署由事件驱动（如某 DeFi 协议上线），尚未形成稳定开发节奏。`}
          />
          <MechanismCard
            step="03"
            title="当前态势"
            value={formatInt(stats.latest)}
            tone={stats.trend === "falling" ? "bad" : "good"}
            desc={`最近完整月部署 ${stats.latest} 个，近 3 月均值 ${stats.recent3Avg.toFixed(0)} 个，较最早 3 月均值 ${stats.first3Avg.toFixed(0)} 个${stats.trend === "rising" ? "回升" : stats.trend === "falling" ? "回落" : "持平"}，趋势${phaseLabels[stats.trendPhase]}。`}
          />
        </div>
      </section>

      {/* 交叉验证 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-4">
        <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Cross Validation"
          title="与网络指标的交叉验证"
          desc="部署活跃度与算力 / 节点 / 合约余额的关系，判断开发者生态是否独立于矿工基本面。"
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
                      : "border-blue-600/40 bg-blue-600/10 text-blue-600"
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
                          : "text-blue-600"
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
                borderColor: "rgb(var(--blue) / 0.4)",
                background: "rgb(var(--blue) / 0.1)",
                color: "rgb(var(--blue))",
              }}
            >
              <FileCode2 className="h-3.5 w-3.5" />
              开发者信号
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
              月度合约部署环比明细
            </h3>
          </div>
          <span className="font-mono text-xs text-mist-500">{deltas.length} 个观测周期</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-ink-700/60 font-mono text-[11px] uppercase tracking-wider text-mist-500">
                <th className="px-6 py-3 text-left font-normal lg:px-8">月份</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">部署数 (个)</th>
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
                    style={{ color: "rgb(var(--blue))" }}
                  >
                    {formatInt(d.count)}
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
                    ) : d.count === stats.peakCount ? (
                      <span
                        className="rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                        style={{
                          borderColor: "rgb(var(--blue) / 0.4)",
                          background: "rgb(var(--blue) / 0.1)",
                          color: "rgb(var(--blue))",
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

function TrendBadge({ trend, color }: { trend: Trend; color: "cyan" | "blue" }) {
  const Icon = trend === "rising" ? TrendingUp : trend === "falling" ? TrendingDown : Gauge;
  const colorClass =
    color === "blue"
      ? "border-blue-600/40 bg-blue-600/10 text-blue-600"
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

function buildSignals(stats: ContractCountStats): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 趋势方向（核心信号）
  if (stats.trend === "rising") {
    signals.push({
      tone: "bullish",
      strength: "strong",
      title: "开发者活跃度回升",
      highlight: `近3月均值 ${stats.recent3Avg.toFixed(0)} 个`,
      detail: `近 3 月月均部署 ${stats.recent3Avg.toFixed(0)} 个，较最早 3 月均值（${stats.first3Avg.toFixed(0)} 个）回升，FEVM 开发者生态出现修复迹象，应用层建设重新提速。`,
      icon: <TrendingUp className="h-4 w-4" />,
    });
  } else if (stats.trend === "falling") {
    signals.push({
      tone: "bearish",
      strength: "strong",
      title: "开发者活跃度回落",
      highlight: `近3月均值 ${stats.recent3Avg.toFixed(0)} 个`,
      detail: `近 3 月月均部署 ${stats.recent3Avg.toFixed(0)} 个，较最早 3 月均值（${stats.first3Avg.toFixed(0)} 个）回落，FEVM 应用层建设节奏放缓，需关注是否有开发者流失或迁移至其他链。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  } else {
    signals.push({
      tone: "neutral",
      strength: "strong",
      title: "部署节奏平稳",
      highlight: `近3月均值 ${stats.recent3Avg.toFixed(0)} 个`,
      detail: `近 3 月与最早 3 月月均部署数基本持平，FEVM 开发者生态处于平稳运行状态，无明显加速或衰退信号。`,
      icon: <Gauge className="h-4 w-4" />,
    });
  }

  // 趋势阶段
  if (stats.trendPhase === "accelerating") {
    signals.push({
      tone: "bullish",
      title: "后半段部署加速",
      detail: `后半段月均部署高于前半段，开发者生态进入正反馈：应用增多 → 用户增多 → 更多开发者入场。`,
      icon: <Activity className="h-4 w-4" />,
    });
  } else if (stats.trendPhase === "decelerating") {
    signals.push({
      tone: "bearish",
      title: "后半段部署放缓",
      detail: `后半段月均部署低于前半段，开发者建设节奏走弱，需警惕生态动力衰减。`,
      icon: <TrendingDown className="h-4 w-4" />,
    });
  }

  // 高波动性警示（中性/利空）
  if (stats.volatility > 60) {
    signals.push({
      tone: "bearish",
      title: "部署节奏高度波动",
      highlight: `CV ${stats.volatility.toFixed(0)}%`,
      detail: `月度部署变异系数高达 ${stats.volatility.toFixed(0)}%，说明部署由离散事件驱动（如单一协议上线脉冲），缺乏稳定的开发者社区基数，趋势可预测性低。`,
      icon: <Flame className="h-4 w-4" />,
    });
  }

  // 早期阶段（中性 · 强信号）
  signals.push({
    tone: "neutral",
    strength: "strong",
    title: "生态仍处早期阶段",
    highlight: `月均仅 ${stats.avgMonthly.toFixed(0)} 个`,
    detail: `月均部署 ${stats.avgMonthly.toFixed(0)} 个、累计 ${stats.totalDeployed} 个，绝对值偏低，FEVM 开发者生态距成熟 EVM 公链仍有数量级差距，当前数据更适合观察「方向」而非「规模」。`,
    icon: <FileCode2 className="h-4 w-4" />,
  });

  return signals;
}

function buildNotes(
  stats: ContractCountStats,
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  contract: { latest: number; totalChangePct: number },
): string[] {
  return [
    `部署数是先行指标，合约余额是滞后结果。当前部署月均 ${stats.avgMonthly.toFixed(0)} 个而合约余额持续增长（${formatPct(contract.totalChangePct, false)}），说明存量资金沉淀快于新增应用建设，需关注二者是否出现剪刀差。`,
    `部署节奏（${phaseLabels[stats.trendPhase]}）与算力（${formatPct(power.totalChangePct, false)}）、节点数（${formatPct(miner.totalChangePct, false)}）背离，开发者活动独立于矿工基本面，是网络应用层独立性的证据。`,
    `峰值月 ${stats.peakLabel}（${stats.peakCount} 个）建议回溯当时的链上事件（如 DeFi 协议上线、黑客松、激励计划），判断脉冲是否可复制。`,
    "关注部署合约的类型分布（ERC-20 / DEX / 借贷 / NFT），若集中于单一类型则生态多样性不足；同时跟踪合约调用次数，部署 ≠ 真实使用。",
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
  stats: ContractCountStats,
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  contract: { latest: number; totalChangePct: number },
): CrossValidation[] {
  return [
    {
      icon: Activity,
      title: "部署数 vs 算力 ↓",
      tag: "独立建设",
      tone: "good",
      desc: `算力 ${formatPct(power.totalChangePct, false)} 而合约部署仍在持续，开发者生态建设不依赖矿工规模，网络正从「挖矿驱动」向「应用驱动」转型。`,
    },
    {
      icon: Activity,
      title: "部署数 vs 节点数 ↓",
      tag: "脱钩运行",
      tone: "good",
      desc: `节点数 ${formatPct(miner.totalChangePct, false)} 但开发者持续部署合约，应用层与挖矿层趋于独立运行，长期利好 FIL 生态多样性。`,
    },
    {
      icon: FileCode2,
      title: "部署数 vs 合约余额 ↑",
      tag: stats.trend === "rising" ? "量价齐升" : "剪刀差",
      tone: stats.trend === "rising" ? "good" : "neutral",
      desc: `合约余额 ${formatPct(contract.totalChangePct, false)} 而部署趋势${stats.trend === "rising" ? "回升" : "未同步加速"}。${stats.trend === "rising" ? "量价齐升，生态健康扩张。" : "余额增长若主要由存量协议沉淀而非新协议驱动，长期增长动能存疑。"}`,
    },
    {
      icon: GitCompareArrows,
      title: "部署波动性 vs 生态成熟度",
      tag: stats.volatility > 60 ? "未成熟" : "趋稳",
      tone: stats.volatility > 60 ? "bad" : "good",
      desc: `月度部署变异系数 ${stats.volatility.toFixed(0)}%。${stats.volatility > 60 ? "高波动意味着开发者基数小、事件驱动为主，生态尚未形成自循环。" : "波动可控，开发者社区趋于稳定，生态进入可持续建设阶段。"}`,
    },
  ];
}
