import { useMemo, useState } from "react";
import type { ActiveMinerPoint } from "@/data/activeMiners";
import { formatYearMonth, formatInt } from "@/utils/format";
import { cn } from "@/lib/utils";

interface LineChartProps {
  points: ActiveMinerPoint[];
  /** 整体趋势：下降用琥珀，上升用电光青 */
  declining?: boolean;
  height?: number;
}

const W = 880;
const H = 340;
const PAD = { top: 24, right: 28, bottom: 40, left: 56 };

export default function LineChart({ points, declining = true, height = 340 }: LineChartProps) {
  const [hover, setHover] = useState<number | null>(null);

  const { pathD, areaD, xFor, yFor, yTicks } = useMemo(() => {
    const xs = points.map((p) => p.block_time);
    const ys = points.map((p) => p.active_miner_count);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    // 上下留 8% 余量
    const yPad = (maxY - minY) * 0.08 || 1;
    const yMin = minY - yPad;
    const yMax = maxY + yPad;

    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;

    const xFor = (x: number) => PAD.left + ((x - minX) / (maxX - minX || 1)) * innerW;
    const yFor = (y: number) => PAD.top + (1 - (y - yMin) / (yMax - yMin || 1)) * innerH;

    const pathD = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(p.block_time)} ${yFor(p.active_miner_count)}`)
      .join(" ");

    const areaD =
      `${pathD} L ${xFor(maxX)} ${PAD.top + innerH} L ${xFor(minX)} ${PAD.top + innerH} Z`;

    // 4 条 y 轴参考线
    const yTicks = Array.from({ length: 5 }, (_, i) => {
      const v = yMin + ((yMax - yMin) * i) / 4;
      return { v: Math.round(v), y: yFor(v) };
    });

    return { pathD, areaD, xFor, yFor, yTicks };
  }, [points]);

  const strokeColor = declining ? "rgb(var(--amber))" : "rgb(var(--cyan))";
  const strokeId = declining ? "grad-amber" : "grad-cyan";
  const fillId = declining ? "fill-amber" : "fill-cyan";

  // 路径总长（用于绘制动画）— 粗略估算：每段约 80px
  const pathLen = points.length * 90;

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
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={strokeId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.5" />
            <stop offset="50%" stopColor={strokeColor} stopOpacity="1" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.5" />
          </linearGradient>
        </defs>

        {/* y 轴网格 + 刻度 */}
        {yTicks.map((t, i) => (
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
              {formatInt(t.v)}
            </text>
          </g>
        ))}

        {/* x 轴月份标签（隔点显示，避免拥挤） */}
        {points.map((p, i) => {
          const show = points.length <= 8 || i % 2 === 0 || i === points.length - 1;
          if (!show) return null;
          return (
            <text
              key={i}
              x={xFor(p.block_time)}
              y={H - 14}
              textAnchor="middle"
              className="fill-mist-500 font-mono"
              style={{ fontSize: 11 }}
            >
              {formatYearMonth(p.block_time)}
            </text>
          );
        })}

        {/* 填充区域 */}
        <path d={areaD} fill={`url(#${fillId})`} className="opacity-0 animate-fade-in" style={{ animationDelay: "0.8s" }} />

        {/* 折线 */}
        <path
          d={pathD}
          fill="none"
          stroke={`url(#${strokeId})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: pathLen,
            strokeDashoffset: pathLen,
            animation: `draw 1.6s cubic-bezier(0.65, 0, 0.35, 1) 0.2s forwards`,
          }}
        />

        {/* 数据点 + 悬停区 */}
        {points.map((p, i) => {
          const cx = xFor(p.block_time);
          const cy = yFor(p.active_miner_count);
          const isHover = hover === i;
          const isLast = i === points.length - 1;
          return (
            <g key={i}>
              {/* 透明命中区 */}
              <rect
                x={cx - (W / points.length) / 2}
                y={PAD.top}
                width={W / points.length}
                height={H - PAD.top - PAD.bottom}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
              />
              {/* 数据点 */}
              <circle
                cx={cx}
                cy={cy}
                r={isHover ? 5 : isLast ? 4 : 2.5}
                fill={isHover || isLast ? strokeColor : "rgb(var(--ink-950))"}
                stroke={strokeColor}
                strokeWidth="2"
                className="transition-all duration-200"
                style={{ opacity: isHover || isLast ? 1 : 0.7 }}
              />
              {isLast && (
                <circle cx={cx} cy={cy} r="8" fill={strokeColor} opacity="0.2">
                  <animate attributeName="r" values="6;12;6" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite" />
                </circle>
              )}
              {/* 悬停垂线 */}
              {isHover && (
                <line
                  x1={cx}
                  y1={PAD.top}
                  x2={cx}
                  y2={H - PAD.bottom}
                  stroke={strokeColor}
                  strokeWidth="1"
                  strokeDasharray="3 4"
                  opacity="0.5"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Tooltip */}
      {hover !== null && (
        <Tooltip
          point={points[hover]}
          x={xFor(points[hover].block_time) / W}
          y={yFor(points[hover].active_miner_count) / H}
          strokeColor={strokeColor}
        />
      )}
    </div>
  );
}

function Tooltip({
  point,
  x,
  y,
  strokeColor,
}: {
  point: ActiveMinerPoint;
  x: number;
  y: number;
  strokeColor: string;
}) {
  // x, y 是相对 viewBox 的比例（0~1），转换为百分比定位
  const left = `${Math.min(Math.max(x * 100, 12), 88)}%`;
  const top = `${Math.max(y * 100 - 8, 8)}%`;
  return (
    <div
      className={cn("pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full")}
      style={{ left, top }}
    >
      <div className="rounded-md border border-ink-600 bg-ink-900/95 px-3 py-2 shadow-lg backdrop-blur">
        <div className="font-mono text-[10px] uppercase tracking-wider text-mist-500">
          {formatYearMonth(point.block_time)}
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: strokeColor }} />
          <span className="stat-value text-base text-mist-50">
            {formatInt(point.active_miner_count)}
          </span>
          <span className="font-mono text-[10px] text-mist-500">矿工</span>
        </div>
      </div>
    </div>
  );
}
