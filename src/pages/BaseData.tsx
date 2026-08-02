import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  BarChart3,
  Flame,
  Lock,
  Coins,
  Activity,
  Gauge,
  Lightbulb,
  Wallet,
  Building2,
  Sparkles,
} from "lucide-react";
import { baseData, totalMarketCap } from "@/data/baseData";
import {
  formatCompactFILFromBigint,
  getReleasedUsage,
  getDistributionSchedule,
  getMiningSchedule,
  getVestingSchedule,
  getReserveSchedule,
  getSupplySummary,
  TOTAL_SUPPLY_FIL,
} from "@/data/filCompose";
import { formatUSD, formatCompactNumber, formatPct, formatInt } from "@/utils/format";
import SectionTitle from "@/components/ui/SectionTitle";
import DonutChart from "@/components/charts/DonutChart";
import { SignalList, type InvestmentSignal } from "@/components/ui/SignalCard";
import {
  computeReleasedUsageSegments,
  computeDistributionSegments,
  analyzeReleaseRhythm,
  buildStructureSignals,
} from "@/utils/filComposeAnalytics";

export default function BaseData() {
  const bd = baseData;
  const tmc = totalMarketCap();

  const priceUp = bd.price_change_rate > 0;
  const PriceIcon = priceUp ? TrendingUp : TrendingDown;

  const supply = useMemo(() => getSupplySummary(), []);
  const releasedUsage = useMemo(() => getReleasedUsage(), []);
  const distributionSchedule = useMemo(() => getDistributionSchedule(), []);
  const mining = useMemo(() => getMiningSchedule(), []);
  const vesting = useMemo(() => getVestingSchedule(), []);
  const reserve = useMemo(() => getReserveSchedule(), []);

  const supplySegments = useMemo(
    () => [
      { label: "可交易流通", value: supply.circulating, color: "rgb(245 158 11)" }, // amber
      { label: "扇区抵押", value: supply.locked, color: "rgb(16 185 129)" }, // emerald
      { label: "销毁", value: supply.burnt, color: "rgb(59 130 246)" }, // blue
      { label: "待释放", value: supply.unreleased, color: "rgb(107 114 128)" }, // gray
    ],
    [supply],
  );

  const releasedSegments = useMemo(() => computeReleasedUsageSegments(), []);
  const distributionSegments = useMemo(() => computeDistributionSegments(), []);
  const rhythm = useMemo(() => analyzeReleaseRhythm(), []);

  const signals = useMemo(() => buildSignals(bd, supply.unreleasedRatio), [bd, supply.unreleasedRatio]);
  const structureSignals = useMemo(() => buildStructureSignals(), []);
  const allSignals = useMemo(
    () => [...signals, ...mapStructureSignals(structureSignals)],
    [signals, structureSignals],
  );
  const notes = useMemo(() => buildNotes(supply, mining, vesting, reserve), [supply, mining, vesting, reserve]);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      {/* 页面标题 */}
      <section className="opacity-0 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-cyan" />
          <span className="eyebrow text-cyan">Base Data · Snapshot</span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-medium text-mist-50 lg:text-5xl">
          FIL 基础数据快照
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist-400">
          基于 CoinMarketCap 最新快照与 Filecoin 链上 FilCompose 数据，汇总 FIL 的价格、市值、供应结构、代币分配细则、释放节奏与资金流向数据，
          为投资价值分析提供基本面底盘。
        </p>
      </section>

      {/* 价格快照 Hero */}
      <section className="relative overflow-hidden rounded-lg border border-ink-700/70 bg-ink-900/60 px-8 py-8 opacity-0 animate-fade-up delay-1 lg:px-10">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-56 w-56 rounded-full bg-violet-600/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* 左侧：价格 */}
          <div className="flex items-center gap-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-cyan/40 bg-gradient-to-br from-cyan/20 to-blue-600/20">
              <span className="font-display text-2xl font-semibold text-gradient-cyan">F</span>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <span className="font-display text-lg font-medium text-mist-50">FIL</span>
                <span className="text-sm text-mist-400">filecoin</span>
                <span className="rounded-full border border-ink-600 bg-ink-800 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-mist-300">
                  NO.{bd.rank}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="stat-value text-4xl text-mist-50 text-glow-cyan lg:text-5xl">
                  ${bd.price.toFixed(3)}
                </span>
                <span className="text-lg text-mist-400">≈ ¥{bd.rmb_price.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <PriceIcon className={`h-4 w-4 ${priceUp ? "text-cyan" : "text-amber"}`} />
                <span className={`font-mono text-sm tabular-nums ${priceUp ? "text-cyan" : "text-amber"}`}>
                  {formatPct(bd.price_change_rate)}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-mist-500">
                  24h
                </span>
              </div>
            </div>
          </div>

          {/* 右侧：关键市值指标 */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <HeroMetric
              icon={DollarSign}
              label="总市值"
              value={formatUSD(tmc)}
              hint="Price × Max Supply"
            />
            <HeroMetric
              icon={BarChart3}
              label="流通市值"
              value={formatUSD(bd.circulating)}
              hint={`${bd.rank} 位`}
            />
            <HeroMetric
              icon={Activity}
              label="24h 成交额"
              value={formatUSD(bd.changed_vol)}
              hint="24h Volume"
            />
          </div>
        </div>
      </section>

      {/* 供应结构图 + 详细指标 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-2 lg:grid-cols-5">
        {/* 环形图 */}
        <div className="card overflow-hidden p-6 lg:col-span-2">
          <div className="eyebrow text-cyan">Supply Composition</div>
          <h3 className="mt-1 font-display text-lg font-medium text-mist-50">FIL 供应结构</h3>
          <div className="mt-6 flex items-center justify-center">
            <DonutChart
              segments={supplySegments}
              size={200}
              thickness={24}
              centerValue={formatCompactNumber(supply.released)}
              centerLabel="已释放 FIL"
            />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {supplySegments.map((s) => {
              const pct = ((s.value / TOTAL_SUPPLY_FIL) * 100).toFixed(1);
              return (
                <div key={s.label} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                  <span className="text-mist-300">{s.label}</span>
                  <span className="ml-auto font-mono text-xs text-mist-500">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 详细指标 */}
        <div className="space-y-4 lg:col-span-3">
          <DetailRow
            icon={Coins}
            label="总供应量"
            value={formatInt(TOTAL_SUPPLY_FIL)}
            unit="FIL"
            tone="neutral"
          />
          <DetailRow
            icon={Coins}
            label="已释放供应"
            value={formatCompactNumber(supply.released)}
            unit="FIL"
            hint={`${supply.releasedRatio.toFixed(1)}% 占比`}
            tone="neutral"
          />
          <DetailRow
            icon={Coins}
            label="待释放供应"
            value={formatCompactNumber(supply.unreleased)}
            unit="FIL"
            hint={`${supply.unreleasedRatio.toFixed(1)}% 占比`}
            tone="neutral"
          />
          <DetailRow
            icon={Lock}
            label="扇区抵押 FIL"
            value={formatCompactNumber(supply.locked)}
            unit="FIL"
            hint={`${supply.lockedRatio.toFixed(2)}% 占总供应`}
            tone="good"
          />
          <DetailRow
            icon={Flame}
            label="已销毁 FIL"
            value={formatCompactNumber(supply.burnt)}
            unit="FIL"
            hint={`${supply.burntRatio.toFixed(2)}% 占总供应`}
            tone="good"
          />
          <DetailRow
            icon={BarChart3}
            label="可交易流通"
            value={formatCompactNumber(supply.circulating)}
            unit="FIL"
            hint={`${supply.circulatingRatio.toFixed(1)}% 占总供应`}
            tone="neutral"
          />
          <DetailRow
            icon={DollarSign}
            label="流通市值"
            value={formatUSD(bd.circulating)}
            unit="USD"
            hint="单价 × 流通量"
            tone="neutral"
          />
        </div>
      </section>

      {/* 已释放 FIL 用途统计 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-3 lg:grid-cols-5">
        {/* 环形图 */}
        <div className="card overflow-hidden p-6 lg:col-span-2">
          <div className="eyebrow text-emerald-300">Released FIL Usage</div>
          <h3 className="mt-1 font-display text-lg font-medium text-mist-50">
            当前已释放的 FIL 用途统计
          </h3>
          <div className="mt-6 flex items-center justify-center">
            <DonutChart
              segments={releasedSegments}
              size={200}
              thickness={24}
              centerValue={formatCompactFILFromBigint(releasedUsage.total)}
              centerLabel="已释放 FIL"
            />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-2">
            {releasedSegments.map((s) => {
              const total = releasedSegments.reduce((sum, seg) => sum + seg.value, 0);
              const pct = ((s.value / total) * 100).toFixed(2);
              return (
                <div key={s.label} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                  <span className="text-mist-300">{s.label}</span>
                  <span className="ml-auto font-mono text-xs text-mist-500">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 详情指标 */}
        <div className="space-y-4 lg:col-span-3">
          <SectionTitle
            eyebrow="Where Released FIL Goes"
            title="已释放 FIL 用途去向"
            desc={`当前共 ${formatCompactFILFromBigint(releasedUsage.total)} 已释放 FIL，
              分布于扇区抵押、链上销毁、可交易流通及基金会支出四大去向。`}
          />

          <DetailRow
            icon={Lock}
            label="扇区抵押 FIL"
            value={formatCompactFILFromBigint(releasedUsage.locked)}
            unit="FIL"
            hint={`${releasedUsage.lockedRatio.toFixed(2)}% 占已释放`}
            tone="good"
          />
          <DetailRow
            icon={Flame}
            label="已销毁 FIL"
            value={formatCompactFILFromBigint(releasedUsage.burnt)}
            unit="FIL"
            hint={`${releasedUsage.burntRatio.toFixed(2)}% 占已释放`}
            tone="good"
          />
          <DetailRow
            icon={BarChart3}
            label="可交易流通 FIL"
            value={formatCompactFILFromBigint(releasedUsage.circulating)}
            unit="FIL"
            hint={`${releasedUsage.circulatingRatio.toFixed(2)}% 占已释放`}
            tone="neutral"
          />
          <DetailRow
            icon={Wallet}
            label="其他（基金会支出等）"
            value={formatCompactFILFromBigint(releasedUsage.other)}
            unit="FIL"
            hint={`${releasedUsage.otherRatio.toFixed(2)}% 占已释放`}
            tone="neutral"
          />
        </div>
      </section>

      {/* FIL 分配细则 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-4 lg:grid-cols-5">
        {/* 分配细则环形图 */}
        <div className="card overflow-hidden p-6 lg:col-span-2">
          <div className="eyebrow text-blue-400">FIL Distribution Schedule</div>
          <h3 className="mt-1 font-display text-lg font-medium text-mist-50">FIL 分配细则</h3>
          <div className="mt-6 flex items-center justify-center">
            <DonutChart
              segments={distributionSegments}
              size={200}
              thickness={24}
              centerValue="2,000M"
              centerLabel="FIL 总供应"
            />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-2">
            {distributionSegments.map((s) => (
              <div key={s.label} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                <span className="text-mist-300">{s.label}</span>
                <span className="ml-auto font-mono text-xs text-mist-500">
                  {((s.value / TOTAL_SUPPLY_FIL) * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 分配细则表格 */}
        <div className="space-y-4 lg:col-span-3">
          <SectionTitle
            eyebrow="Allocation Breakdown"
            title="代币分配细则详解"
            desc="基于 20 亿 FIL 总供应的分配细则，涵盖存储提供者、协议实验室、基金会与募资等渠道。"
          />
          <div className="overflow-hidden rounded-md border border-ink-700/60">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-700/60 bg-ink-800/50">
                  <th className="px-4 py-3 text-left font-display text-[13px] font-medium text-mist-200">分配项目</th>
                  <th className="px-4 py-3 text-right font-display text-[13px] font-medium text-mist-200">数额</th>
                  <th className="px-4 py-3 text-right font-display text-[13px] font-medium text-mist-200">占比</th>
                </tr>
              </thead>
              <tbody>
                {distributionSchedule.map((item) => (
                  <tr key={item.key} className="border-b border-ink-700/30 hover:bg-ink-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                        <span className="font-medium text-mist-200">{item.label}</span>
                      </div>
                      <div className="mt-0.5 pl-4.5 text-[11px] text-mist-500">{item.desc}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mist-300">
                      {formatCompactNumber(item.amount)} FIL
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center rounded-full bg-ink-700/50 px-2 py-0.5 font-mono text-xs text-mist-300">
                        {item.ratio}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 释放节奏：挖矿 / 解锁 / 基金会 */}
      <section className="grid grid-cols-1 gap-6 opacity-0 animate-fade-up delay-5 lg:grid-cols-3">
        {/* 挖矿进度 */}
        <ProgressCard
          icon={BarChart3}
          title="挖矿释放进度"
          eyebrow="Mining Schedule"
          tone="emerald"
          completed={rhythm.minedM}
          remaining={rhythm.remainingMinedM}
          completionRatio={rhythm.minedCompletionRatio}
          completedLabel="已挖出"
          remainingLabel="剩余可挖"
        />
        {/* 解锁进度 */}
        <ProgressCard
          icon={Gauge}
          title="解锁释放进度"
          eyebrow="Vesting Schedule"
          tone="blue"
          completed={rhythm.vestedM}
          remaining={rhythm.remainingVestedM}
          completionRatio={rhythm.vestedCompletionRatio}
          completedLabel="已解锁"
          remainingLabel="剩余待解锁"
        />
        {/* 基金会支出 */}
        <ProgressCard
          icon={Building2}
          title="基金会资金使用"
          eyebrow="Reserve Schedule"
          tone="amber"
          completed={rhythm.disbursedM}
          remaining={rhythm.remainingReserveM}
          completionRatio={rhythm.reserveCompletionRatio}
          completedLabel="已支出"
          remainingLabel="基金会剩余"
        />
      </section>

      {/* 投资信号 */}
      <section className="card relative overflow-hidden p-6 lg:p-8 opacity-0 animate-fade-up delay-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <SectionTitle
          eyebrow="Investment Signal"
          title="基本面投资信号"
          desc="基于供应结构、代币分配细则、释放节奏、销毁累积与质押强度维度，快速捕捉投资重点。"
          right={
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-cyan">
              <Lightbulb className="h-3.5 w-3.5" />
              基本面视角
            </span>
          }
        />
        <div className="mt-6">
          <SignalList signals={allSignals} />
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
    </div>
  );
}

function mapStructureSignals(
  raw: {
    tone: "bullish" | "bearish" | "neutral";
    title: string;
    detail: string;
    highlight?: string;
  }[],
): InvestmentSignal[] {
  const iconMap: Record<string, React.ReactNode> = {
    流通盘活跃: <BarChart3 className="h-4 w-4" />,
    挖矿释放有序: <Sparkles className="h-4 w-4" />,
    解锁释放进入尾声: <Gauge className="h-4 w-4" />,
    基金会资金使用: <Building2 className="h-4 w-4" />,
    永久销毁累积: <Flame className="h-4 w-4" />,
    扇区抵押支撑: <Lock className="h-4 w-4" />,
  };

  return raw.map((s) => ({
    tone: s.tone,
    title: s.title,
    highlight: s.highlight,
    detail: s.detail,
    icon: iconMap[s.title] || <Activity className="h-4 w-4" />,
  }));
}

function HeroMetric({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-md border border-ink-700/60 bg-ink-800/50 px-4 py-3">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-mist-500">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-2 stat-value text-xl text-mist-50">{value}</div>
      <div className="mt-0.5 font-mono text-[10px] text-mist-500">{hint}</div>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  unit,
  hint,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  unit: string;
  hint?: string;
  tone: "good" | "bad" | "neutral";
}) {
  const iconColor =
    tone === "good"
      ? "border-cyan/40 bg-cyan/10 text-cyan"
      : tone === "bad"
        ? "border-amber/40 bg-amber/10 text-amber"
        : "border-ink-600 bg-ink-800 text-mist-400";
  const valueColor =
    tone === "good" ? "text-cyan" : tone === "bad" ? "text-amber" : "text-mist-50";
  return (
    <div className="flex items-center gap-4 rounded-md border border-ink-700/60 bg-ink-800/40 px-4 py-3">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${iconColor}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-medium text-mist-200">{label}</span>
          {hint && <span className="font-mono text-[10px] text-mist-500">· {hint}</span>}
        </div>
      </div>
      <div className="text-right">
        <div className={`stat-value text-lg tabular-nums ${valueColor}`}>{value}</div>
        <div className="font-mono text-[10px] text-mist-500">{unit}</div>
      </div>
    </div>
  );
}

function ProgressCard({
  icon: Icon,
  title,
  eyebrow,
  tone,
  completed,
  remaining,
  completionRatio,
  completedLabel,
  remainingLabel,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  eyebrow: string;
  tone: "emerald" | "blue" | "amber";
  completed: number;
  remaining: number;
  completionRatio: number;
  completedLabel: string;
  remainingLabel: string;
}) {
  const toneMap = {
    emerald: {
      border: "border-emerald/40 bg-emerald/10 text-emerald-300",
      bar: "bg-emerald-400",
      value: "text-emerald-300",
      eyebrow: "text-emerald-300",
    },
    blue: {
      border: "border-blue-500/40 bg-blue-500/10 text-blue-300",
      bar: "bg-blue-400",
      value: "text-blue-300",
      eyebrow: "text-blue-300",
    },
    amber: {
      border: "border-amber/40 bg-amber/10 text-amber",
      bar: "bg-amber-400",
      value: "text-amber",
      eyebrow: "text-amber",
    },
  };
  const t = toneMap[tone];
  const pct = completionRatio;

  return (
    <div className="card relative overflow-hidden p-6">
      <div className={`eyebrow ${t.eyebrow}`}>{eyebrow}</div>
      <h3 className="mt-1 font-display text-lg font-medium text-mist-50">{title}</h3>

      <div className="mt-6 flex items-center justify-center">
        <div className="relative h-32 w-32">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="16" className="fill-none stroke-ink-700/60" strokeWidth="4" />
            <circle
              cx="18"
              cy="18"
              r="16"
              className={`fill-none ${t.bar} transition-all`}
              strokeWidth="4"
              strokeDasharray={`${pct}, 100`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`stat-value text-2xl tabular-nums ${t.value}`}>
              {pct.toFixed(1)}%
            </span>
            <span className="font-mono text-[10px] text-mist-500">完成度</span>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <div className="flex items-center gap-3">
          <div className={`flex h-8 w-8 items-center justify-center rounded-md border ${t.border}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-mist-400">{completedLabel}</span>
              <span className={`stat-value text-sm tabular-nums ${t.value}`}>
                {completed >= 1000 ? `${(completed / 1000).toFixed(2)}B` : `${completed.toFixed(2)}M`} FIL
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-700/60">
              <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-ink-600 bg-ink-800">
            <Coins className="h-3.5 w-3.5 text-mist-400" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-mist-400">{remainingLabel}</span>
              <span className="font-mono text-sm tabular-nums text-mist-300">
                {remaining >= 1000 ? `${(remaining / 1000).toFixed(2)}B` : `${remaining.toFixed(2)}M`} FIL
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-700/60">
              <div
                className="h-full rounded-full bg-ink-500"
                style={{ width: `${Math.min(100 - pct, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function buildSignals(
  bd: typeof baseData,
  unrlRate: number,
): InvestmentSignal[] {
  const signals: InvestmentSignal[] = [];

  // 锁仓占比分析（利好 · 强信号）
  if (bd.locked_rate > 15) {
    signals.push({
      tone: "bullish",
      strength: "strong",
      title: "质押锁仓支撑",
      highlight: `${bd.locked_rate.toFixed(1)}% 占总供应`,
      detail: `锁仓 FIL 达 ${formatCompactNumber(bd.locked)}，大量 FIL 被质押锁定，市场实际可流通量受限，对币价构成底部支撑。`,
      icon: <Lock className="h-4 w-4" />,
    });
  }

  // 销毁占比分析（利好）
  if (bd.burn_rate > 1) {
    signals.push({
      tone: "bullish",
      title: "通缩效应累积",
      highlight: `${formatCompactNumber(bd.burn)} FIL 已销毁`,
      detail: `占总供应 ${bd.burn_rate.toFixed(1)}% 的 FIL 被永久销毁，通缩效应持续累积，长期有利于价值发现。`,
      icon: <Flame className="h-4 w-4" />,
    });
  }

  // 待释放供应（利空 · 强信号）
  if (unrlRate > 30) {
    signals.push({
      tone: "bearish",
      strength: "strong",
      title: "未来供给压力",
      highlight: `${unrlRate.toFixed(1)}% 待释放`,
      detail: `约 ${formatCompactNumber(
        bd.max_supply - bd.circulating_amount - bd.locked - bd.burn,
      )} FIL 尚未释放，未来释放节奏将影响市场供给，需关注解锁时间表。`,
      icon: <Coins className="h-4 w-4" />,
    });
  }

  // 换手率（中性）
  if (bd.change_rate > 5) {
    signals.push({
      tone: "neutral",
      title: "市场流动性充足",
      highlight: `${bd.change_rate.toFixed(2)}% 换手率`,
      detail: `市场交易活跃度较高，流动性充足，有利于价格发现与大额资金进出。`,
      icon: <Activity className="h-4 w-4" />,
    });
  }

  // 价格信号（利好/利空）
  if (bd.price_change_rate > 0) {
    signals.push({
      tone: "bullish",
      title: "短期情绪偏暖",
      highlight: `24h ${formatPct(bd.price_change_rate)}`,
      detail: `价格上涨需结合成交量判断有效性，高换手+放量上涨更可靠。`,
      icon: <TrendingUp className="h-4 w-4" />,
    });
  }

  return signals;
}

function buildNotes(
  supply: ReturnType<typeof getSupplySummary>,
  mining: ReturnType<typeof getMiningSchedule>,
  vesting: ReturnType<typeof getVestingSchedule>,
  reserve: ReturnType<typeof getReserveSchedule>,
): string[] {
  return [
    `可交易流通 FIL（${formatCompactNumber(supply.circulating)}）是市场实际可交易的筹码，占总供应的 ${supply.circulatingRatio.toFixed(1)}%。`,
    `扇区抵押 FIL（${formatCompactNumber(supply.locked)}）代表矿工质押信心，占总供应的 ${supply.lockedRatio.toFixed(2)}%，构成价格底部支撑。`,
    `已销毁 FIL（${formatCompactNumber(supply.burnt)}）占总供应的 ${supply.burntRatio.toFixed(2)}%，持续通缩有利于长期价值支撑。`,
    `挖矿释放进度 ${mining.minedRatio.toFixed(1)}%（已挖 ${formatCompactFILFromBigint(mining.mined)}，剩余 ${formatCompactFILFromBigint(mining.remaining_mined)}）。`,
    `解锁释放进度 ${vesting.vestedRatio.toFixed(1)}%（已解锁 ${formatCompactFILFromBigint(vesting.vested)}，剩余 ${formatCompactFILFromBigint(vesting.remaining_vested)}），解锁压力逐步减轻。`,
    `基金会已支出 ${formatCompactFILFromBigint(reserve.disbursed)} FIL（占基金会 ${reserve.disbursedRatio.toFixed(1)}%），剩余 ${formatCompactFILFromBigint(reserve.remaining)} FIL 持续支持生态。`,
    `代币分配中存储提供者通证分配占 55%，协议实验室 15%，募资 10%，基金会 5%，矿工贡献与生态建设双轮驱动。`,
    `以上数据为单时点快照，建议结合产出效率与算力指标的时序趋势交叉验证，避免单点误判。`,
  ];
}
