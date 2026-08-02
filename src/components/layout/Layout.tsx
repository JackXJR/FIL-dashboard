import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import { formatYearMonth } from "@/utils/format";
import { useAppStore } from "@/store/useAppStore";

const titleMap: Record<string, { eyebrow: string; title: string }> = {
  "/": { eyebrow: "Dashboard", title: "概览" },
  "/base-data": { eyebrow: "Base Data", title: "基础数据" },
  "/active-miners": { eyebrow: "Active Miners", title: "活跃节点数" },
  "/network-power": { eyebrow: "Network Power", title: "网络算力" },
  "/mining-yield": { eyebrow: "Mining Yield", title: "产出效率" },
};

export default function Layout() {
  const location = useLocation();
  const meta = titleMap[location.pathname] ?? { eyebrow: "Insight", title: "分析" };
  const { minerStats, activeMinerPoints } = useAppStore();
  const latestPoint = activeMinerPoints[activeMinerPoints.length - 1];

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 顶部条 */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink-700/70 bg-ink-950/80 px-6 py-4 backdrop-blur-md lg:px-10">
          <div className="flex items-baseline gap-3">
            <span className="eyebrow">{meta.eyebrow}</span>
            <span className="text-mist-500">/</span>
            <span className="font-display text-base font-medium text-mist-50">{meta.title}</span>
          </div>
          <div className="flex items-center gap-5 font-mono text-[11px] text-mist-500">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="uppercase tracking-wider">最新区块</span>
              <span className="text-mist-200">#{latestPoint.block_time}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-wider">数据周期</span>
              <span className="text-cyan">
                {formatYearMonth(activeMinerPoints[0].block_time)} –{" "}
                {formatYearMonth(latestPoint.block_time)}
              </span>
            </div>
            <div className="hidden items-center gap-2 md:flex">
              <span className="uppercase tracking-wider">当前节点</span>
              <span className="stat-value text-base text-cyan text-glow-cyan">
                {minerStats.latest.toLocaleString("en-US")}
              </span>
            </div>
          </div>
        </header>

        {/* 主内容 */}
        <main className="flex-1 px-6 py-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
