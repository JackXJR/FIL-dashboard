import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const meta = titleMap[location.pathname] ?? { eyebrow: "Insight", title: "分析" };
  const { minerStats, activeMinerPoints } = useAppStore();
  const latestPoint = activeMinerPoints[activeMinerPoints.length - 1];

  // 路由变化时关闭侧边栏
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  // ESC 键关闭侧边栏
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSidebarOpen(false);
      }
    };
    if (isSidebarOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen]);

  return (
    <div className="flex min-h-screen">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 顶部条 */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink-700/70 bg-ink-950/80 px-4 py-4 backdrop-blur-md sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 sm:gap-4">
            {/* 移动端汉堡菜单按钮 */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-md p-2 text-mist-600 hover:bg-ink-800 hover:text-mist-50 transition-colors lg:hidden"
              aria-label="打开菜单"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-baseline gap-2 sm:gap-3">
              <span className="eyebrow">{meta.eyebrow}</span>
              <span className="text-mist-500 hidden sm:inline">/</span>
              <span className="font-display text-base font-medium text-mist-50">{meta.title}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-5 font-mono text-[11px] text-mist-500">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="uppercase tracking-wider">最新区块</span>
              <span className="text-mist-200">#{latestPoint.block_time}</span>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <span className="hidden sm:inline uppercase tracking-wider">数据周期</span>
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
        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
