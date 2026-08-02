import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Activity, Boxes, Coins, Zap, DollarSign, Code2, FileCode2, ArrowLeftRight, Flame, Scale } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  online: boolean;
}

const navItems: NavItem[] = [
  { to: "/", label: "概览", sub: "Overview", icon: LayoutDashboard, online: true },
  { to: "/base-data", label: "基础数据", sub: "Base Data", icon: DollarSign, online: true },
  { to: "/active-miners", label: "活跃节点数", sub: "Active Miners", icon: Activity, online: true },
  { to: "/network-power", label: "网络算力", sub: "Network Power", icon: Boxes, online: true },
  { to: "/mining-yield", label: "产出效率", sub: "Mining Yield", icon: Zap, online: true },
  { to: "/contract-balance", label: "合约余额", sub: "FEVM Balance", icon: Code2, online: true },
  { to: "/contract-count", label: "合约部署", sub: "FEVM Deployment", icon: FileCode2, online: true },
  { to: "/evm-txs", label: "合约交易", sub: "FEVM Transactions", icon: ArrowLeftRight, online: true },
  { to: "/evm-gas", label: "Gas 消耗", sub: "FEVM Gas", icon: Flame, online: true },
  { to: "/investment-verdict", label: "投资建议", sub: "Investment Verdict", icon: Scale, online: true },
  { to: "/pledge", label: "质押量", sub: "Pledge", icon: Coins, online: false },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="hidden lg:flex w-[248px] shrink-0 flex-col border-r border-ink-700/70 bg-ink-900/40 backdrop-blur-md">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-7">
        <div className="relative flex h-9 w-9 items-center justify-center">
          <span className="absolute inset-0 rounded-md border border-cyan/60" />
          <span className="absolute inset-0 rounded-md border border-cyan/40 animate-pulse-ring" />
          <span className="font-display text-lg font-semibold text-cyan text-glow-cyan">F</span>
        </div>
        <div className="leading-tight">
          <div className="font-display text-[15px] font-semibold tracking-wide text-mist-50">
            FIL 链上洞察
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist-500">
            On-Chain Terminal
          </div>
        </div>
      </div>

      {/* 导航 */}
      <nav className="flex-1 px-3 py-2">
        <div className="eyebrow px-3 py-3">指标导航</div>
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.online ? item.to : "#"}
                  className={cn(
                    "group flex items-center gap-3 rounded-md px-3 py-2.5 transition-all",
                    !item.online && "cursor-not-allowed",
                    active
                      ? "bg-gradient-to-r from-cyan/15 to-cyan/5 text-cyan border-l-2 border-cyan"
                      : item.online
                        ? "text-mist-400 hover:bg-ink-800/80 hover:text-mist-50"
                        : "text-mist-500/60 hover:bg-ink-800/40",
                  )}
                  onClick={(e) => {
                    if (!item.online) e.preventDefault();
                  }}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", active && "text-cyan")} />
                  <div className="flex flex-1 flex-col leading-tight">
                    <span className="text-[13px] font-medium">{item.label}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider opacity-60">
                      {item.sub}
                    </span>
                  </div>
                  {item.online ? (
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        active ? "bg-cyan shadow-[0_0_8px_2px_rgba(0,210,195,0.6)]" : "bg-ink-600",
                      )}
                    />
                  ) : (
                    <span className="font-mono text-[9px] uppercase tracking-wider text-mist-500/60">
                      待上线
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* 底部状态 */}
      <div className="border-t border-ink-700/70 px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-400">
            Mock 数据 · 实时同步中
          </span>
        </div>
      </div>
    </aside>
  );
}
