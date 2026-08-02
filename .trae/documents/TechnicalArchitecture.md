## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层 Frontend"
        "React 18 + TS" --> "Zustand 状态管理"
        "Zustand 状态管理" --> "页面组件"
        "页面组件" --> "图表与卡片组件"
    end
    subgraph "数据层 Data"
        "Mock 数据模块" --> "活跃节点数时序数据"
        "Mock 数据模块" --> "网络算力 CC/DC 时序数据"
        "Mock 数据模块" --> "产出效率区块奖励时序数据"
    end
    "Mock 数据模块" --> "Zustand 状态管理"
```

本期为纯前端项目，使用内置 Mock 数据驱动界面。后续接入真实链上 API 时，仅需替换数据层实现，上层组件保持不变。

## 2. 技术栈说明

- **前端**：React@18 + TypeScript + Vite
- **样式**：Tailwind CSS@3
- **状态管理**：Zustand
- **路由**：react-router-dom@6
- **图标**：lucide-react
- **图表**：自研轻量 SVG 折线图组件（无外部图表库依赖，便于完全控制视觉风格）
- **初始化工具**：vite-init（react-ts 模板）
- **后端**：无（首期 Mock 数据）
- **数据库**：无

## 3. 路由定义

| 路由 | 用途 |
|-------|---------|
| `/` | 概览首页：项目定位与指标导航 |
| `/active-miners` | 活跃节点数分析页 |
| `/network-power` | 网络算力（CC/DC）分析页 |
| `/mining-yield` | 产出效率（区块奖励）分析页 |

## 4. 数据模型

### 4.1 活跃节点数数据结构

```typescript
// 单个时序数据点
interface ActiveMinerPoint {
  /** 区块时间戳（秒） */
  block_time: number;
  /** 活跃矿工数量 */
  active_miner_count: number;
}

// 接口返回结构
interface ActiveMinerResponse {
  result: {
    epoch: number;
    block_time: number;
    items: ActiveMinerPoint[];
  };
}
```

### 4.2 派生统计指标

```typescript
interface MinerStats {
  latest: number;            // 最新节点数
  earliest: number;          // 起始节点数
  totalChange: number;       // 累计变化量
  totalChangePct: number;    // 累计变化百分比
  lastMonthChange: number;   // 最近一月环比变化
  lastMonthChangePct: number;// 最近一月环比百分比
  monthlyDecayRate: number;  // 月均衰减率
  trendPhase: 'stable' | 'accelerating' | 'decelerating';
  riskLevel: 'low' | 'medium' | 'high';
}
```

### 4.3 网络算力数据结构

```typescript
// 单个算力时序数据点（原始字节，超过 Number.MAX_SAFE_INTEGER，须用 BigInt）
interface PowerPoint {
  epoch: number;
  block_time: number;
  /** DC 算力（已验证客户数据，bytes，BigInt 字符串） */
  dc: string;
  /** CC 算力（承诺容量，bytes，BigInt 字符串） */
  cc: string;
}

interface PowerResponse {
  result: {
    epoch: number;
    block_time: number;
    items: PowerPoint[];
  };
}
```

### 4.4 算力派生统计指标

```typescript
interface PowerStats {
  latestTotal: number;   // 最新总算力（EiB）
  latestDC: number;      // 最新 DC 算力（EiB）
  latestCC: number;      // 最新 CC 算力（EiB）
  totalChangePct: number;
  dcChangePct: number;
  ccChangePct: number;
  dcShareLatest: number;    // DC 占比（%）
  dcShareEarliest: number;
  dcShareChange: number;    // 占比变化（百分点）
  totalMonthlyDecayRate: number;
  trendPhase: 'stable' | 'accelerating' | 'decelerating';
  riskLevel: 'low' | 'medium' | 'high';
}
```

> 说明：算力数值远超 `Number.MAX_SAFE_INTEGER`，数据层以 `bigint` 存储；派生指标统一换算为 EiB（`1 EiB = 1024^6 bytes`）后再以 `Number` 参与统计，避免精度问题。

### 4.5 产出效率数据结构

```typescript
// 单个区块奖励时序数据点
interface RewardPoint {
  /** 区块时间戳（秒） */
  block_time: number;
  /** 累计区块奖励（attoFIL，10^-18 FIL，须用 bigint） */
  acc_block_rewards: bigint;
  /** 单位算力产出（attoFIL/TiB，Number 可承载） */
  block_reward_per_tib: number;
}

interface RewardResponse {
  result: {
    epoch: number;
    block_time: number;
    items: RewardPoint[];
  };
}
```

### 4.6 产出效率派生统计指标

```typescript
interface RewardStats {
  latestPerTiB: number;        // 最新单位产出（FIL/TiB）
  earliestPerTiB: number;
  perTiBChangePct: number;     // 单位产出变化（%）
  latestMonthlyIssuance: number; // 最近一个完整月的产出（FIL）
  earliestMonthlyIssuance: number;
  issuanceChangePct: number;   // 月度产出变化（%）
  cumulativeFILLatest: number; // 累计已产出 FIL
  perTiBTrend: 'rising' | 'falling' | 'stable';
  issuanceTrend: 'rising' | 'falling' | 'stable';
  count: number;
}
```

> 说明：`acc_block_rewards` 为累计值（attoFIL，~10^26 量级），以 `bigint` 存储；月度产出由相邻两点差值换算为 FIL。`block_reward_per_tib` 在 10^15 量级，可安全用 `Number` 承载，换算为 FIL/TiB（除以 10^18）。最后一个采样点为不足月（约 5 天），统计趋势时排除，明细表中标注「部分」。

### 4.7 Mock 数据源

Mock 数据分别存放于 `src/data/activeMiners.ts`、`src/data/networkPower.ts` 与 `src/data/miningRewards.ts`，均使用用户提供的 14 个月时序样本。后续接入真实链上 API 时，将对应文件替换为 fetch 调用即可。

## 5. 项目结构

```
src/
├── components/
│   ├── layout/           # 布局组件（侧边栏、主容器）
│   ├── charts/           # SVG 图表组件（LineChart、MultiLineChart）
│   └── ui/               # 通用 UI 组件（StatCard、RiskBadge、SectionTitle）
├── pages/
│   ├── Overview.tsx      # 概览首页
│   ├── ActiveMiners.tsx  # 活跃节点数分析页
│   ├── NetworkPower.tsx  # 网络算力分析页
│   └── MiningYield.tsx   # 产出效率分析页
├── data/
│   ├── activeMiners.ts   # 活跃节点数 Mock 数据
│   ├── networkPower.ts   # 网络算力 Mock 数据（BigInt bytes）
│   └── miningRewards.ts  # 产出效率 Mock 数据（BigInt attoFIL）
├── utils/
│   ├── analytics.ts      # 节点统计指标计算
│   ├── powerAnalytics.ts # 算力统计指标计算
│   ├── rewardAnalytics.ts# 产出效率统计指标计算
│   └── format.ts         # 数字 / 日期 / 字节 / FIL 格式化
├── store/
│   └── useAppStore.ts    # Zustand 全局状态
└── App.tsx
```
