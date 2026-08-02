import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Boxes,
  DollarSign,
  Shield,
  Zap,
  Code2,
  FileCode2,
  ArrowLeftRight,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  Gauge,
  Scale,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  formatInt,
  formatPct,
  formatEiB,
  formatFIL,
  formatCompactFIL,
  formatCompactNumber,
  formatYearMonth,
} from "@/utils/format";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { computeVerdict, type VerdictResult } from "@/utils/investmentVerdict";
import { cn } from "@/lib/utils";

interface MetricCard {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  sub: string;
  desc: string;
  online: boolean;
  value?: string;
  delta?: string;
  tone?: "good" | "bad";
  /** 卡片强调色（用于图标背景与左侧色条） */
  accent?: "cyan" | "amber" | "violet" | "blue" | "emerald" | "rose";
}

export default function Overview() {
  const {
    minerStats,
    powerStats,
    rewardStats,
    contractStats,
    contractCountStats,
    evmTxsStats,
    evmGasStats,
    activeMinerPoints,
    baseData,
  } = useAppStore();
  const latestTs = activeMinerPoints[activeMinerPoints.length - 1].block_time;

  const verdict = useMemo(
    () =>
      computeVerdict({
        minerStats,
        powerStats,
        rewardStats,
        contractStats,
        contractCountStats,
        evmTxsStats,
        evmGasStats,
        baseData,
      }),
    [minerStats, powerStats, rewardStats, contractStats, contractCountStats, evmTxsStats, evmGasStats, baseData],
  );

  const metrics: MetricCard[] = [
    {
      to: "/active-miners",
      icon: Activity,
      label: "活跃节点数",
      sub: "Active Miners",
      desc: "Filecoin 网络中保持出块 / 处于有效算力状态的矿工数量",
      online: true,
      value: formatInt(minerStats.latest),
      delta: formatPct(minerStats.totalChangePct),
      tone: "bad",
      accent: "amber",
    },
    {
      to: "/network-power",
      icon: Boxes,
      label: "网络算力",
      sub: "Network Power",
      desc: "全网有效存储算力规模（DC 已验证数据 + CC 承诺容量，EiB）",
      online: true,
      value: formatEiB(powerStats.latestTotal),
      delta: formatPct(powerStats.totalChangePct),
      tone: "bad",
      accent: "blue",
    },
    {
      to: "/mining-yield",
      icon: Zap,
      label: "产出效率",
      sub: "Mining Yield",
      desc: "单位算力产出（FIL/TiB）与月度区块奖励产出效率",
      online: true,
      value: formatFIL(rewardStats.latestPerTiB, 6),
      delta: formatPct(rewardStats.perTiBChangePct),
      tone: "good",
      accent: "violet",
    },
    {
      to: "/base-data",
      icon: DollarSign,
      label: "基础数据",
      sub: "Base Data",
      desc: "FIL 价格、市值、流通供应结构、销毁量与交易活跃度快照",
      online: true,
      value: `$${baseData.price.toFixed(3)}`,
      delta: formatPct(baseData.price_change_rate),
      tone: baseData.price_change_rate > 0 ? "good" : "bad",
      accent: "cyan",
    },
    {
      to: "/contract-balance",
      icon: Code2,
      label: "合约余额",
      sub: "FEVM Balance",
      desc: "FEVM 合约总余额，衡量链上 DeFi / 智能合约生态的资金沉淀规模",
      online: true,
      value: formatCompactFIL(contractStats.latest),
      delta: formatPct(contractStats.totalChangePct),
      tone: "good",
      accent: "violet",
    },
    {
      to: "/contract-count",
      icon: FileCode2,
      label: "合约部署",
      sub: "FEVM Deployment",
      desc: "月度合约部署数量，衡量 FEVM 开发者活跃度与应用层建设节奏",
      online: true,
      value: formatInt(contractCountStats.latest),
      delta: formatPct(
        contractCountStats.earliest !== 0
          ? ((contractCountStats.latest - contractCountStats.earliest) /
              contractCountStats.earliest) *
            100
          : 0,
      ),
      tone: contractCountStats.trend === "falling" ? "bad" : "good",
      accent: "blue",
    },
    {
      to: "/evm-txs",
      icon: ArrowLeftRight,
      label: "合约交易",
      sub: "FEVM Transactions",
      desc: "月度 EVM 交易笔数，衡量 FEVM 生态真实使用活跃度",
      online: true,
      value: formatCompactNumber(evmTxsStats.latest, 1),
      delta: formatPct(
        evmTxsStats.earliest !== 0
          ? ((evmTxsStats.latest - evmTxsStats.earliest) / evmTxsStats.earliest) * 100
          : 0,
      ),
      tone: evmTxsStats.trend === "falling" ? "bad" : "good",
      accent: "emerald",
    },
    {
      to: "/evm-gas",
      icon: Gauge,
      label: "Gas 消耗",
      sub: "FEVM Gas Consumption",
      desc: "月度 EVM Gas 消耗量，衡量 FEVM 计算资源消耗与交易复杂度",
      online: true,
      value: formatCompactNumber(evmGasStats.latest, 1),
      delta: formatPct(
        evmGasStats.earliest !== 0
          ? ((evmGasStats.latest - evmGasStats.earliest) / evmGasStats.earliest) * 100
          : 0,
      ),
      tone: evmGasStats.trend === "falling" ? "bad" : "good",
      accent: "rose",
    },
    {
      to: "/investment-verdict",
      icon: Scale,
      label: "投资建议",
      sub: "Investment Verdict",
      desc: "综合五大维度链上指标，量化评分并给出仓位、风控与操作策略建议",
      online: true,
      value: "综合评估",
      delta: "查看结论",
      tone: "good",
      accent: "cyan",
    },
    {
      to: "/pledge",
      icon: Shield,
      label: "质押量",
      sub: "Pledge",
      desc: "矿工为维持扇区所锁定的 FIL 总量",
      online: false,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-lg border border-ink-700/70 bg-ink-900/60 px-8 py-12 lg:px-12 lg:py-16">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-amber/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-1/4 h-56 w-56 rounded-full bg-violet-600/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-3 opacity-0 animate-fade-up">
            <span className="h-px w-8 bg-gradient-to-r from-cyan to-blue-600" />
            <span className="eyebrow text-cyan">FIL On-Chain Insight Terminal</span>
          </div>

          <h1 className="mt-5 max-w-3xl font-display text-4xl font-medium leading-[1.1] text-mist-50 opacity-0 animate-fade-up delay-1 lg:text-5xl">
            看懂 Filecoin 链上数据，
            <br />
            <span className="text-gradient-cyan">判断 FIL 的投资价值</span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-mist-400 opacity-0 animate-fade-up delay-2">
            将复杂的链上时序指标转化为直观趋势洞察与风险信号。已上线
            <span className="font-medium text-cyan">「活跃节点数」</span>、
            <span className="font-medium text-blue-600">「网络算力」</span>、
            <span className="font-medium text-violet-600">「产出效率」</span>、
            <span className="font-medium text-amber">「基础数据」</span>、
            <span className="font-medium text-violet-600">「合约余额」</span>、
            <span className="font-medium text-blue-600">「合约部署」</span>、
            <span className="font-medium text-emerald-600">「合约交易」</span>、
            <span className="font-medium text-rose-600">「Gas 消耗」</span>
            八项核心指标，并新增
            <span className="font-medium text-cyan">「投资建议」</span>
            综合评估页，基于五大维度量化评分给出仓位与操作策略；基础数据页含代币用途分布、释放节奏与网络采用度分析，通过多指标共振分析追踪 Filecoin 网络健康度。
          </p>

          {/* 健康度快览 */}
          <div className="mt-9 grid grid-cols-2 gap-4 opacity-0 animate-fade-up delay-3 md:grid-cols-4">
            <HealthStat
              label="当前节点数"
              value={formatInt(minerStats.latest)}
              tone="bad"
              hint={`截至 ${formatYearMonth(latestTs)}`}
            />
            <HealthStat
              label="总算力"
              value={formatEiB(powerStats.latestTotal)}
              tone="bad"
              hint={`较起始 ${formatPct(powerStats.totalChangePct, false)}`}
            />
            <HealthStat
              label="单位产出变化"
              value={formatPct(rewardStats.perTiBChangePct, false)}
              tone="good"
              hint="FIL/TiB · 自我修正"
            />
            <HealthStat
              label="FIL 单价"
              value={`$${baseData.price.toFixed(3)}`}
              tone={baseData.price_change_rate > 0 ? "good" : "bad"}
              hint={`24h ${formatPct(baseData.price_change_rate)}`}
            />
          </div>

          {/* 综合评估速览条 */}
          <VerdictStrip verdict={verdict} />
        </div>
      </section>

      {/* 指标导航 */}
      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="eyebrow mb-2">Metrics</div>
            <h2 className="font-display text-2xl font-medium text-mist-50">指标导航</h2>
          </div>
          <span className="font-mono text-xs text-mist-500">
            已上线 <span className="text-cyan">9</span> / 10
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {metrics.map((m, i) => (
            <MetricCardItem key={m.to} metric={m} delay={((i % 4) + 1) as 1 | 2 | 3 | 4} />
          ))}
        </div>
      </section>

      {/* 风险提示横幅 */}
      <section className="mt-10 overflow-hidden rounded-lg border border-amber/30 bg-amber/5 opacity-0 animate-fade-up delay-5">
        <div className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:gap-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-amber/40 bg-amber/10">
            <AlertTriangle className="h-5 w-5 text-amber" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <span className="font-display text-base font-medium text-mist-50">
                链上数据共振 · 基本面交叉验证
              </span>
              <RiskBadge level={minerStats.riskLevel} />
            </div>
            <p className="mt-1 text-sm leading-relaxed text-mist-400">
              活跃矿工 {formatInt(minerStats.latest)}（{formatPct(minerStats.totalChangePct, false)}）、
              总算力 {formatEiB(powerStats.latestTotal)}（{formatPct(powerStats.totalChangePct, false)}）同步下行；
              但单位产出 {formatFIL(rewardStats.latestPerTiB, 6)}（{formatPct(rewardStats.perTiBChangePct, false)}）回升，
              FIL 单价 ${baseData.price.toFixed(3)}（{formatPct(baseData.price_change_rate)}），
              <span className="text-cyan">自我修正机制启动，锁仓占比 {baseData.locked_rate.toFixed(1)}% 构成底部支撑</span>，
              <span className="text-amber">建议结合基础数据页交叉验证供应结构</span>。
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link
              to="/base-data"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-cyan/40 px-4 py-2 font-mono text-xs uppercase tracking-wider text-cyan transition-colors hover:bg-cyan hover:text-ink-950"
            >
              基础数据 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/mining-yield"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-amber/40 px-4 py-2 font-mono text-xs uppercase tracking-wider text-amber transition-colors hover:bg-amber hover:text-ink-950"
            >
              产出效率 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function HealthStat({
  label,
  value,
  tone,
  hint,
}: {
  label: string;
  value: string;
  tone: "good" | "bad";
  hint: string;
}) {
  return (
    <div className="rounded-md border border-ink-700/70 bg-ink-800/50 px-4 py-3">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">{label}</div>
      <div
        className={`mt-2 stat-value text-2xl ${tone === "good" ? "text-cyan text-glow-cyan" : "text-amber"}`}
      >
        {value}
      </div>
      <div className="mt-1 font-mono text-[10px] text-mist-500">{hint}</div>
    </div>
  );
}

function VerdictStrip({ verdict }: { verdict: VerdictResult }) {
  const score = Math.round(verdict.totalScore);
  const toneCfg = {
    bullish: { ring: "stroke-cyan", text: "text-cyan", chip: "border-cyan/40 bg-cyan/10 text-cyan", dot: "bg-cyan" },
    bearish: { ring: "stroke-amber", text: "text-amber", chip: "border-amber/40 bg-amber/10 text-amber", dot: "bg-amber" },
    neutral: { ring: "stroke-blue-500", text: "text-blue-400", chip: "border-blue-500/40 bg-blue-500/10 text-blue-400", dot: "bg-blue-500" },
  }[verdict.tone];
  // 圆周长（r=16）：2πr ≈ 100.5
  const circ = 100.5;
  const dash = (score / 100) * circ;

  return (
    <Link
      to="/investment-verdict"
      className="group mt-5 flex items-center gap-4 rounded-md border border-ink-700/70 bg-ink-900/60 px-5 py-4 opacity-0 animate-fade-up delay-4 transition-colors hover:border-cyan/40 hover:bg-ink-800/60"
    >
      {/* 迷你评分环 */}
      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
        <svg className="h-14 w-14 -rotate-90" viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="16" className="fill-none stroke-ink-700/70" strokeWidth="3.5" />
          <circle
            cx="20"
            cy="20"
            r="16"
            className={cn("fill-none transition-all duration-700", toneCfg.ring)}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            style={{ filter: "drop-shadow(0 0 4px currentColor)" }}
          />
        </svg>
        <span className={cn("absolute stat-value text-lg", toneCfg.text)}>{score}</span>
      </div>

      {/* 评级 + 结论 */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">综合评估</span>
          <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider", toneCfg.chip)}>
            <span className={cn("h-1.5 w-1.5 rounded-full", toneCfg.dot)} />
            {verdict.rating}
          </span>
        </div>
        <p className="mt-1.5 truncate text-sm text-mist-300">{verdict.ratingDesc}</p>
      </div>

      {/* CTA */}
      <div className="hidden shrink-0 items-center gap-1.5 font-mono text-xs text-cyan transition-transform group-hover:translate-x-0.5 sm:flex">
        查看完整评估 <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </Link>
  );
}

function MetricCardItem({ metric, delay }: { metric: MetricCard; delay: 1 | 2 | 3 | 4 }) {
  const Icon = metric.icon;
  // 根据 accent 色映射图标背景与左侧色条样式
  const accentMap = {
    cyan: { icon: "border-cyan/40 bg-cyan/10 text-cyan", bar: "accent-card-cyan" },
    amber: { icon: "border-amber/40 bg-amber/10 text-amber", bar: "accent-card-amber" },
    violet: { icon: "border-violet-600/40 bg-violet-600/10 text-violet-600", bar: "accent-card-violet" },
    blue: { icon: "border-blue-600/40 bg-blue-600/10 text-blue-600", bar: "accent-card-cyan" },
    emerald: { icon: "border-emerald-600/40 bg-emerald-600/10 text-emerald-600", bar: "accent-card-cyan" },
    rose: { icon: "border-rose-600/40 bg-rose-600/10 text-rose-600", bar: "accent-card-cyan" },
  } as const;
  const accent = metric.online && metric.accent ? accentMap[metric.accent] : null;

  const content = (
    <div
      className={`card group relative h-full overflow-hidden p-6 opacity-0 animate-fade-up delay-${delay} ${
        metric.online ? `card-hover ${accent?.bar ?? ""}` : "opacity-70"
      }`}
    >
      <div className="flex items-start justify-between">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-md border ${
            metric.online
              ? accent?.icon ?? "border-cyan/40 bg-cyan/10 text-cyan"
              : "border-ink-600 bg-ink-800 text-mist-500"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
        {metric.online ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
            在线
          </span>
        ) : (
          <span className="rounded-full border border-ink-600 bg-ink-800 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-mist-500">
            待上线
          </span>
        )}
      </div>

      <div className="mt-5">
        <div className="font-display text-xl font-medium text-mist-50">{metric.label}</div>
        <div className="eyebrow mt-0.5">{metric.sub}</div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-mist-400">{metric.desc}</p>

      {metric.online && metric.value && (
        <div className="mt-5 flex items-end justify-between border-t border-ink-700/60 pt-4">
          <div>
            <div className="stat-value text-2xl text-mist-50">{metric.value}</div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-mist-500">
              当前值
            </div>
          </div>
          {metric.delta && (
            <div
              className={`flex items-center gap-1.5 ${
                metric.tone === "good" ? "text-cyan" : "text-amber"
              }`}
            >
              {metric.tone === "good" ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              <span className="font-mono text-sm tabular-nums">{metric.delta}</span>
            </div>
          )}
        </div>
      )}

      {metric.online && (
        <div className="mt-4 flex items-center gap-1.5 font-mono text-xs text-cyan opacity-0 transition-opacity group-hover:opacity-100">
          进入分析 <ArrowRight className="h-3.5 w-3.5" />
        </div>
      )}
    </div>
  );

  if (!metric.online) return content;
  return <Link to={metric.to}>{content}</Link>;
}
