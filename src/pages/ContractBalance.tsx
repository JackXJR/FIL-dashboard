import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Gauge,
  GitCompareArrows,
  Code2,
  Lightbulb,
  Rocket,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  computeContractDeltas,
  toContractSeries,
  type ContractStats,
} from "@/utils/contractAnalytics";
import {
  formatCompactFIL,
  formatPct,
} from "@/utils/format";
import StatCard from "@/components/ui/StatCard";
import SectionTitle from "@/components/ui/SectionTitle";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";
import MultiLineChart, { type ChartSeries } from "@/components/charts/MultiLineChart";
import { phaseConfig } from "@/components/ui/RiskBadge";

const CYAN = "rgb(var(--cyan))";
const VIOLET = "rgb(var(--violet))";

type Trend = "rising" | "falling" | "stable";
const trendLabel: Record<Trend, string> = {
  rising: "上升",
  falling: "下降",
  stable: "平稳",
};

export default function ContractBalance() {
  const { contractBalancePoints, contractStats, powerStats, minerStats, baseData } = useAppStore();
  const series = useMemo(() => toContractSeries(contractBalancePoints), [contractBalancePoints]);
  const deltas = useMemo(() => computeContractDeltas(contractBalancePoints), [contractBalancePoints]);

  // 合约余额走势图
  const balanceSeries: ChartSeries[] = [
    {
      key: "balance",
      label: "合约余额",
      color: VIOLET,
      points: series.map((s) => ({ ts: s.ts, value: s.balance })),
    },
  ];

  // 月度净流入图（仅完整月）
  const fullDeltas = deltas.filter((d) => !d.isPartial);
  const flowSeries: ChartSeries[] = [
    {
      key: "flow",
      label: "月度净流入",
      color: CYAN,
      points: fullDeltas.map((d) => ({ ts: d.ts, value: d.change })),
    },
  ];

  const signals = buildSignals(contractStats);
  const notes = buildNotes(contractStats, powerStats, minerStats, baseData.circulating);
  const crossValidations = buildCrossValidation(contractStats, powerStats, minerStats, baseData.circulating);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-violet-600" />
          <span className="eyebrow" style={{ color: "rgb(var(--violet))" }}>FEVM Contract Balance</span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          FEVM 合约余额趋势分析
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          FEVM（Filecoin EVM）合约余额反映链上 DeFi / 智能合约生态的资金沉淀规模。
          余额持续增长意味着<span style={{ color: "rgb(var(--violet))" }}>生态应用正在吸纳 FIL 流动性</span>，
          是网络从「纯存储」向「存储 + 计算平台」转型的核心观察指标。
        </p>
      </section>

      {/* 关键指标卡 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="当前合约余额"
          sub="Contract Balance"
          value={formatCompactFIL(contractStats.latest)}
          delta={contractStats.totalChange}
          deltaPct={contractStats.totalChangePct}
          forceTone="good"
          delay={1}
        />
        <StatCard
          label="月度净流入"
          sub="Monthly Net Flow"
          value={formatCompactFIL(contractStats.lastMonthChange)}
          deltaPct={contractStats.lastMonthChangePct}
          forceTone="good"
          delay={2}
        />
        <StatCard
          label="月均增长率"
          sub="Avg Monthly Growth"
          value={`${contractStats.monthlyGrowthRate.toFixed(1)}%`}
          deltaLabel={`${contractStats.count} 期观测`}
          forceTone="good"
          footerLabel="几何平均"
          delay={3}
        />
        <StatCard
          label="占流通量比"
          sub="Share of Circulation"
          value={`${((contractStats.latest / baseData.circulating_amount) * 100).toFixed(2)}%`}
          deltaLabel={`${formatCompactFIL(contractStats.latest)} / ${formatCompactFIL(baseData.circulating_amount)}`}
          forceTone="neutral"
          footerLabel="合约 / 流通"
          delay={4}
        />
      </section>

      {/* 双趋势图：余额走势 + 月度净流入 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-2 lg:grid-cols-2">
        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow" style={{ color: "rgb(var(--violet))" }}>Balance Trend</div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                合约总余额走势
              </h3>
            </div>
            <TrendBadge trend={contractStats.trend} color="violet" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={balanceSeries}
              yUnit="FIL"
              valueUnit="FIL"
              valueDecimals={0}
              yFormat={(v) => formatCompactFIL(v, 1)}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: VIOLET }} /> 合约余额
            </span>
            <span>
              {formatCompactFIL(contractStats.earliest)} → {formatCompactFIL(contractStats.latest)}
            </span>
            <span className="text-cyan">{formatPct(contractStats.totalChangePct)}</span>
          </div>
        </div>

        <div className="card overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-cyan">Monthly Net Flow</div>
              <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
                月度净流入
              </h3>
            </div>
            <TrendBadge trend={contractStats.trend} color="cyan" />
          </div>
          <div className="mt-4">
            <MultiLineChart
              series={flowSeries}
              yUnit="FIL"
              valueUnit="FIL"
              valueDecimals={0}
              yFormat={(v) => formatCompactFIL(v, 1)}
              height={300}
            />
          </div>
          <div className="mt-2 flex items-center gap-4 border-t border-ink-700/60 pt-3 font-mono text-[11px] text-mist-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: CYAN }} /> 月度净流入
            </span>
            <span>正值 = 资金流入合约</span>
            <span className="text-cyan">最近 {fullDeltas.length} 个完整月</span>
          </div>
        </div>
      </section>

      {/* 生态趋势诊断 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-3">
        <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full blur-3xl" style={{ background: "rgb(var(--violet) / 0.1)" }} />
        <SectionTitle
          eyebrow="Ecosystem Trend"
          title="FEVM 生态趋势诊断"
          desc="合约余额的增长阶段与加速度，反映链上 DeFi 应用的资金吸附能力。"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider" style={{ borderColor: "rgb(var(--violet) / 0.4)", background: "rgb(var(--violet) / 0.1)", color: "rgb(var(--violet))" }}>
              <Rocket className="h-3.5 w-3.5" />
              {phaseConfig[contractStats.trendPhase].label}
            </span>
          }
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <MechanismCard
            step="01"
            title="起步筑底"
            value={formatCompactFIL(contractStats.earliest)}
            tone="neutral"
            desc="2025.08 合约余额处于低位，FEVM 生态尚处早期，DeFi 应用稀少，资金沉淀有限。"
          />
          <MechanismCard
            step="02"
            title="加速增长"
            value={formatPct(contractStats.totalChangePct, false)}
            tone="good"
            desc={`近一年合约余额累计增长 ${formatPct(contractStats.totalChangePct, false)}，月均增速 ${contractStats.monthlyGrowthRate.toFixed(1)}%，DeFi 应用开始吸纳 FIL 流动性。`}
          />
          <MechanismCard
            step="03"
            title="当前状态"
            value={formatCompactFIL(contractStats.latest)}
            tone="good"
            desc={`趋势${contractStats.trendPhase === "accelerating" ? "加速" : contractStats.trendPhase === "decelerating" ? "减速" : "稳定"}上行，合约余额占流通量 ${((contractStats.latest / baseData.circulating_amount) * 100).toFixed(2)}%，生态仍处早期渗透阶段。`}
          />
        </div>
      </section>

      {/* 交叉验证 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-4">
        <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Cross Validation"
          title="与网络指标的交叉验证"
          desc="合约余额与算力 / 节点数 / 流通量的关系，判断生态增长是否独立于矿工出清。"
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
            <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider" style={{ borderColor: "rgb(var(--violet) / 0.4)", background: "rgb(var(--violet) / 0.1)", color: "rgb(var(--violet))" }}>
              <Code2 className="h-3.5 w-3.5" />
              生态信号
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
            <h3 className="mt-1 font-display text-lg font-medium text-mist-50">月度合约余额环比明细</h3>
          </div>
          <span className="font-mono text-xs text-mist-500">{deltas.length} 个观测周期</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-ink-700/60 font-mono text-[11px] uppercase tracking-wider text-mist-500">
                <th className="px-6 py-3 text-left font-normal lg:px-8">月份</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">合约余额 (FIL)</th>
                <th className="px-6 py-3 text-right font-normal lg:px-8">净流入 (FIL)</th>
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
                  <td className="px-6 py-3 text-right font-mono tabular-nums lg:px-8" style={{ color: "rgb(var(--violet))" }}>
                    {formatCompactFIL(d.balance)}
                  </td>
                  <td className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${d.change < 0 ? "text-amber" : "text-cyan"}`}>
                    {d.change >= 0 ? "+" : ""}{formatCompactFIL(d.change)}
                  </td>
                  <td className={`px-6 py-3 text-right font-mono tabular-nums lg:px-8 ${d.changePct < 0 ? "text-amber" : "text-cyan"}`}>
                    {formatPct(d.changePct)}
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

function TrendBadge({ trend, color }: { trend: Trend; color: "cyan" | "violet" }) {
  const Icon = trend === "rising" ? TrendingUp : trend === "falling" ? TrendingDown : Gauge;
  const colorClass = color === "violet"
    ? "border-violet-600/40 bg-violet-600/10 text-violet-600"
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

function buildSignals(stats: ContractStats): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 余额大幅增长（利好 · 强信号）
  if (stats.totalChangePct > 50) {
    signals.push({
      tone: "bullish",
      strength: "strong",
      title: "生态资金加速沉淀",
      highlight: `余额 +${formatPct(stats.totalChangePct, false)}`,
      detail: `合约余额从 ${formatCompactFIL(stats.earliest)} 增至 ${formatCompactFIL(stats.latest)}，FEVM 生态正在加速吸纳 FIL 流动性，DeFi 应用需求增长是独立于矿工基本面的正向信号。`,
      icon: <TrendingUp className="h-4 w-4" />,
    });
  }

  // 月均增长率（利好）
  if (stats.monthlyGrowthRate > 3) {
    signals.push({
      tone: "bullish",
      title: "月均增速健康",
      highlight: `${stats.monthlyGrowthRate.toFixed(1)}% 月均`,
      detail: `合约余额月均复合增长率 ${stats.monthlyGrowthRate.toFixed(1)}%，处于健康扩张区间，表明资金流入具有持续性而非单次脉冲。`,
      icon: <Gauge className="h-4 w-4" />,
    });
  }

  // 趋势加速（利好）
  if (stats.trendPhase === "accelerating") {
    signals.push({
      tone: "bullish",
      title: "增长趋势加速",
      detail: `后半段增速高于前半段，生态进入正反馈循环：更多资金 → 更多应用 → 更多资金沉淀。`,
      icon: <Rocket className="h-4 w-4" />,
    });
  }

  // 生态早期警示（中性 · 强信号）
  signals.push({
    tone: "neutral",
    strength: "strong",
    title: "生态仍处早期阶段",
    highlight: `需跟踪 TVL / 应用数`,
    detail: `合约余额绝对值（${formatCompactFIL(stats.latest)}）相对流通量占比仍低，FEVM 生态距成熟 DeFi 公链（如以太坊）仍有数量级差距，需警惕早期高增长率的基数效应。`,
    icon: <Code2 className="h-4 w-4" />,
  });

  return signals;
}

function buildNotes(
  stats: ContractStats,
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  circulating: number,
): string[] {
  return [
    `合约余额（${formatCompactFIL(stats.latest)}）占流通量 ${((stats.latest / circulating) * 100).toFixed(2)}%，该比例持续上升意味着 FIL 从投机流通转向生态沉淀。`,
    `合约余额增长（+${formatPct(stats.totalChangePct, false)}）与算力下降（${formatPct(power.totalChangePct, false)}）、节点流失（${formatPct(miner.totalChangePct, false)}）形成背离，说明生态需求独立于矿工基本面。`,
    "关注 FEVM 上 DeFi 协议（DEX、借贷、流动性质押）的 TVL 变化，合约余额增长若由单一应用驱动则集中风险较高。",
    "合约余额突然大幅下降可能预示 DeFi 协议风险事件（黑客/跑路），需结合链上转账监控预警。",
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
  stats: ContractStats,
  power: { totalChangePct: number },
  miner: { totalChangePct: number },
  circulating: number,
): CrossValidation[] {
  return [
    {
      icon: TrendingUp,
      title: "合约余额 ↑ vs 算力 ↓",
      tag: "独立增长",
      tone: "good",
      desc: `合约余额 ${formatPct(stats.totalChangePct, false)} 而总算力 ${formatPct(power.totalChangePct, false)}，二者背离说明 FEVM 生态需求不依赖矿工规模，是网络应用层独立的正向信号。`,
    },
    {
      icon: TrendingUp,
      title: "合约余额 ↑ vs 节点数 ↓",
      tag: "生态脱钩",
      tone: "good",
      desc: `节点数 ${formatPct(miner.totalChangePct, false)} 而合约余额逆势增长，矿工出清未影响 DeFi 资金沉淀，生态与挖矿经济趋于独立运行。`,
    },
    {
      icon: Code2,
      title: "合约余额 vs 流通量",
      tag: "渗透率低",
      tone: "neutral",
      desc: `合约余额占流通量 ${((stats.latest / circulating) * 100).toFixed(2)}%，相比以太坊 DeFi TVL / 市值比仍有较大空间，FEVM 生态处于早期渗透阶段。`,
    },
    {
      icon: GitCompareArrows,
      title: "合约余额 vs FIL 价格",
      tag: "需求支撑",
      tone: "good",
      desc: "合约余额增长意味着 FIL 被锁定在智能合约中，流通中的可交易 FIL 减少，从供需角度对币价构成支撑。若增速持续，可能形成「生态增长→流通减少→价格上行」正循环。",
    },
  ];
}
