import { useMemo, useState } from "react";
import { formatYearMonth } from "@/utils/format";

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  points: { ts: number; value: number }[];
}

interface MultiLineChartProps {
  series: ChartSeries[];
  /** y 轴数值格式化函数 */
  yFormat?: (v: number) => string;
  /** y 轴单位标签 */
  yUnit?: string;
  /** tooltip 数值单位（默认 EiB） */
  valueUnit?: string;
  /** tooltip 数值小数位（默认 3） */
  valueDecimals?: number;
  height?: number;
}

const W = 880;
const H = 360;
const PAD = { top: 24, right: 28, bottom: 40, left: 60 };

export default function MultiLineChart({
  series,
  yFormat = (v) => v.toFixed(2),
  yUnit,
  valueUnit = "EiB",
  valueDecimals = 3,
  height = 360,
}: MultiLineChartProps) {
  const [hover, setHover] = useState<number | null>(null);

  const geo = useMemo(() => {
    const xs = series.flatMap((s) => s.points.map((p) => p.ts));
    const ys = series.flatMap((s) => s.points.map((p) => p.value));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const yPad = (maxY - minY) * 0.1 || 1;
    const yMin = Math.max(0, minY - yPad);
    const yMax = maxY + yPad;

    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;

    const xFor = (x: number) => PAD.left + ((x - minX) / (maxX - minX || 1)) * innerW;
    const yFor = (y: number) => PAD.top + (1 - (y - yMin) / (yMax - yMin || 1)) * innerH;

    const yTicks = Array.from({ length: 5 }, (_, i) => {
      const v = yMin + ((yMax - yMin) * i) / 4;
      return { v, y: yFor(v) };
    });

    // 共享 x 轴时间戳（取第一个序列）
    const xLabels = series[0]?.points.map((p) => ({
      ts: p.ts,
      x: xFor(p.ts),
      label: formatYearMonth(p.ts),
    })) ?? [];

    const seriesPaths = series.map((s) => {
      const pathD = s.points
        .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(p.ts)} ${yFor(p.value)}`)
        .join(" ");
      const areaD =
        `${pathD} L ${xFor(s.points[s.points.length - 1].ts)} ${PAD.top + innerH} L ${
          xFor(s.points[0].ts)
        } ${PAD.top + innerH} Z`;
      const len = s.points.length * 90;
      return { key: s.key, pathD, areaD, len };
    });

    return { xFor, yFor, yTicks, xLabels, seriesPaths, minX, maxX };
  }, [series]);

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ height }}
        className="w-full"
        preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {/* y 轴网格 + 刻度 */}
        {geo.yTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={PAD.left}
              y1={t.y}
              x2={W - PAD.right}
              y2={t.y}
              stroke="rgb(var(--ink-700))"
              strokeWidth="1"
              strokeDasharray={i === 0 ? "0" : "3 5"}
            />
            <text
              x={PAD.left - 12}
              y={t.y + 4}
              textAnchor="end"
              className="fill-mist-500 font-mono"
              style={{ fontSize: 11 }}
            >
              {yFormat(t.v)}
            </text>
          </g>
        ))}
        {yUnit && (
          <text
            x={PAD.left - 12}
            y={PAD.top - 8}
            textAnchor="end"
            className="fill-mist-500 font-mono"
            style={{ fontSize: 10 }}
          >
            {yUnit}
          </text>
        )}

        {/* x 轴月份 */}
        {geo.xLabels.map((l, i) => {
          const show = geo.xLabels.length <= 8 || i % 2 === 0 || i === geo.xLabels.length - 1;
          if (!show) return null;
          return (
            <text
              key={i}
              x={l.x}
              y={H - 14}
              textAnchor="middle"
              className="fill-mist-500 font-mono"
              style={{ fontSize: 11 }}
            >
              {l.label}
            </text>
          );
        })}

        {/* 每条序列：填充区 + 折线 */}
        {series.map((s, si) => {
          const sp = geo.seriesPaths[si];
          return (
            <g key={s.key}>
              <path
                d={sp.areaD}
                fill={`url(#fill-${s.key})`}
                className="opacity-0 animate-fade-in"
                style={{ animationDelay: `${0.8 + si * 0.15}s` }}
              />
              <path
                d={sp.pathD}
                fill="none"
                stroke={s.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  strokeDasharray: sp.len,
                  strokeDashoffset: sp.len,
                  animation: `draw 1.6s cubic-bezier(0.65, 0, 0.35, 1) ${0.2 + si * 0.2}s forwards`,
                }}
              />
            </g>
          );
        })}

        {/* 数据点 + 悬停命中区 */}
        {series.map((s, si) =>
          s.points.map((p, i) => {
            const cx = geo.xFor(p.ts);
            const cy = geo.yFor(p.value);
            const isHover = hover === i;
            return (
              <g key={`${s.key}-${i}`}>
                {si === 0 && (
                  <rect
                    x={cx - (W / s.points.length) / 2}
                    y={PAD.top}
                    width={W / s.points.length}
                    height={H - PAD.top - PAD.bottom}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHover ? 5 : 2.5}
                  fill={isHover ? s.color : "rgb(var(--ink-950))"}
                  stroke={s.color}
                  strokeWidth="2"
                  className="transition-all duration-200"
                  style={{ opacity: isHover ? 1 : 0.65 }}
                />
              </g>
            );
          }),
        )}

        {/* 悬停垂线 */}
        {hover !== null && series[0] && (
          <line
            x1={geo.xFor(series[0].points[hover].ts)}
            y1={PAD.top}
            x2={geo.xFor(series[0].points[hover].ts)}
            y2={H - PAD.bottom}
            stroke="rgb(var(--ink-600))"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
        )}
      </svg>

      {/* Tooltip */}
      {hover !== null && series[0] && (
        <TooltipBox
          ts={series[0].points[hover].ts}
          series={series}
          index={hover}
          xRatio={geo.xFor(series[0].points[hover].ts) / W}
          valueUnit={valueUnit}
          valueDecimals={valueDecimals}
        />
      )}
    </div>
  );
}

function TooltipBox({
  ts,
  series,
  index,
  xRatio,
  valueUnit,
  valueDecimals,
}: {
  ts: number;
  series: ChartSeries[];
  index: number;
  xRatio: number;
  valueUnit: string;
  valueDecimals: number;
}) {
  const left = `${Math.min(Math.max(xRatio * 100, 14), 86)}%`;
  return (
    <div
      className="pointer-events-none absolute top-6 z-10 -translate-x-1/2"
      style={{ left }}
    >
      <div className="rounded-md border border-ink-600 bg-ink-900/95 px-3 py-2.5 shadow-lg backdrop-blur">
        <div className="font-mono text-[10px] uppercase tracking-wider text-mist-500">
          {formatYearMonth(ts)}
        </div>
        <div className="mt-1.5 space-y-1">
          {series.map((s) => (
            <div key={s.key} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              <span className="font-mono text-xs text-mist-200">{s.label}</span>
              <span className="ml-auto stat-value text-xs text-mist-50">
                {s.points[index] ? s.points[index].value.toFixed(valueDecimals) : "–"}{" "}
                {valueUnit}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

