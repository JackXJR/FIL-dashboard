// FIL 用途分布统计数据
// 来源：FilCompose.json（2026-08-01）
// 数据单位：attoFIL（1 FIL = 10^18 attoFIL），使用 bigint 避免精度丢失
// 覆盖：已释放 FIL 用途统计、代币分配细则、释放节奏等

/** 1 FIL = 10^18 attoFIL（Filecoin 原生最小单位） */
const ATTO = 10n ** 18n;

/** attoFIL bigint → FIL number，保留指定小数位
 *  关键：先除后乘，避免中间乘积溢出 Number.MAX_SAFE_INTEGER（2^53）
 */
export function attoToFIL(atto: bigint, decimals = 2): number {
  const scale = 10n ** BigInt(decimals);
  const fil = atto / ATTO;
  const remainder = atto % ATTO;
  const decPart = (remainder * scale) / ATTO;
  return Number(fil) + Number(decPart) / Number(scale);
}

/** 紧凑 FIL 格式化（基于 bigint）：如 "405.51M FIL" */
export function formatCompactFILFromBigint(atto: bigint, decimals = 2): string {
  const fil = attoToFIL(atto, decimals);
  if (fil >= 1e9) return `${(fil / 1e9).toFixed(decimals)}B FIL`;
  if (fil >= 1e6) return `${(fil / 1e6).toFixed(decimals)}M FIL`;
  if (fil >= 1e3) return `${(fil / 1e3).toFixed(decimals)}K FIL`;
  return `${fil.toFixed(decimals)} FIL`;
}

/** 原始 FilCompose 数据（bigint，单位：attoFIL） */
export interface FilComposeResult {
  /** 已挖出的 FIL（attoFIL） */
  mined: bigint;
  /** 剩余可挖 FIL（attoFIL） */
  remaining_mined: bigint;
  /** 已解锁释放 FIL（attoFIL） */
  vested: bigint;
  /** 剩余待解锁 FIL（attoFIL） */
  remaining_vested: bigint;
  /** 基金会已支出 FIL（attoFIL） */
  reserve_disbursed: bigint;
  /** 基金会剩余 FIL（attoFIL） */
  remaining_reserved: bigint;
  /** 扇区抵押 FIL（attoFIL） */
  locked: bigint;
  /** 已销毁 FIL（attoFIL） */
  burnt: bigint;
  /** 可交易流通 FIL（attoFIL） */
  circulating: bigint;
  /** 总已释放 FIL（attoFIL） */
  total_released: bigint;
}

export interface FilComposeResponse {
  result: {
    fil_compose: FilComposeResult;
  };
}

const raw: FilComposeResponse = {
  result: {
    fil_compose: {
      mined: 405508753565757573556415207n,
      remaining_mined: 694491246434242426443584793n,
      vested: 585959799120437912227426878n,
      remaining_vested: 14040200879562087772573122n,
      reserve_disbursed: 17066618961773405230063046n,
      remaining_reserved: 282933381038226594769936954n,
      locked: 67183056325561206812541738n,
      burnt: 42832170050780329586337017n,
      circulating: 898519945271627354615026376n,
      total_released: 1008535171647968891013905131n,
    },
  },
};

export const filCompose: FilComposeResult = raw.result.fil_compose;

/** FIL 总供应：2,000,000,000 FIL */
export const TOTAL_SUPPLY_FIL = 2_000_000_000;

/** 派生：已释放 FIL 用途统计 */
export function getReleasedUsage() {
  const total = filCompose.total_released;
  return {
    total,
    /** 扇区抵押：67.18M FIL */
    locked: filCompose.locked,
    lockedRatio: Number((filCompose.locked * 10000n) / total) / 100,
    /** 已销毁：42.83M FIL */
    burnt: filCompose.burnt,
    burntRatio: Number((filCompose.burnt * 10000n) / total) / 100,
    /** 可交易流通：898.52M FIL */
    circulating: filCompose.circulating,
    circulatingRatio: Number((filCompose.circulating * 10000n) / total) / 100,
    /** 其他（基金会支出等） */
    other: total - filCompose.locked - filCompose.burnt - filCompose.circulating,
    otherRatio: Number(
      ((total - filCompose.locked - filCompose.burnt - filCompose.circulating) * 10000n) / total,
    ) / 100,
  };
}

/** 派生：代币分配细则（基于 20 亿总供应） */
export function getDistributionSchedule() {
  const total = TOTAL_SUPPLY_FIL;
  return [
    {
      key: "foundation",
      label: "Filecoin Foundation",
      amount: total * 0.05,
      ratio: 5,
      color: "rgb(59 130 246)",
      desc: "Filecoin Foundation 运营与治理支持",
    },
    {
      key: "lab_team",
      label: "协议实验室团队和贡献者",
      amount: total * 0.045,
      ratio: 4.5,
      color: "rgb(99 102 241)",
      desc: "4.5% 给协议实验室团队和贡献者",
    },
    {
      key: "protocol_lab",
      label: "协议实验室",
      amount: total * 0.105,
      ratio: 10.5,
      color: "rgb(236 72 153)",
      desc: "协议实验室相关工作经费",
    },
    {
      key: "crowd_remaining",
      label: "募资 - 剩余通证",
      amount: total * 0.025,
      ratio: 2.5,
      color: "rgb(139 92 246)",
      desc: "用作生态发展和后续融资",
    },
    {
      key: "crowd_future",
      label: "募资 - 未来通证简单协议",
      amount: total * 0.075,
      ratio: 7.5,
      color: "rgb(245 158 11)",
      desc: "2017 年出售的通证",
    },
    {
      key: "pre_mined",
      label: "为存储服务提供者预留",
      amount: total * 0.15,
      ratio: 15,
      color: "rgb(249 115 22)",
      desc: "为未来 Filecoin 经济增长预留",
    },
    {
      key: "mining",
      label: "存储提供者通证分配",
      amount: total * 0.55,
      ratio: 55,
      color: "rgb(16 185 129)",
      desc: "通过区块奖励、网络初始化等方式分配",
    },
  ];
}

/** 派生：挖矿释放结构 */
export function getMiningSchedule() {
  return {
    /** 已挖出：405.51M FIL */
    mined: filCompose.mined,
    /** 剩余可挖：694.49M FIL */
    remaining_mined: filCompose.remaining_mined,
    /** 已挖占比 */
    minedRatio: Number((filCompose.mined * 10000n) / (filCompose.mined + filCompose.remaining_mined)) / 100,
  };
}

/** 派生：解锁释放结构 */
export function getVestingSchedule() {
  return {
    /** 已解锁：585.96M FIL */
    vested: filCompose.vested,
    /** 剩余待解锁：14.04M FIL */
    remaining_vested: filCompose.remaining_vested,
    /** 已解锁占比 */
    vestedRatio: Number((filCompose.vested * 10000n) / (filCompose.vested + filCompose.remaining_vested)) / 100,
  };
}

/** 派生：基金会资金结构 */
export function getReserveSchedule() {
  return {
    /** 已支出：17.07M FIL */
    disbursed: filCompose.reserve_disbursed,
    /** 剩余：282.93M FIL */
    remaining: filCompose.remaining_reserved,
    /** 支出占比 */
    disbursedRatio: Number((filCompose.reserve_disbursed * 10000n) / (filCompose.reserve_disbursed + filCompose.remaining_reserved)) / 100,
  };
}

/** 派生：供应结构汇总 */
export function getSupplySummary() {
  const total = TOTAL_SUPPLY_FIL;
  const releasedFIL = attoToFIL(filCompose.total_released);
  const circulatingFIL = attoToFIL(filCompose.circulating);
  const lockedFIL = attoToFIL(filCompose.locked);
  const burntFIL = attoToFIL(filCompose.burnt);

  return {
    /** 总供应：20亿 FIL */
    total,
    /** 已释放（挖矿+解锁+基金会） */
    released: releasedFIL,
    releasedRatio: (releasedFIL / total) * 100,
    /** 可交易流通 */
    circulating: circulatingFIL,
    circulatingRatio: (circulatingFIL / total) * 100,
    /** 扇区抵押 */
    locked: lockedFIL,
    lockedRatio: (lockedFIL / total) * 100,
    /** 销毁 */
    burnt: burntFIL,
    burntRatio: (burntFIL / total) * 100,
    /** 待释放（挖矿+解锁+基金会剩余） */
    unreleased: total - releasedFIL,
    unreleasedRatio: ((total - releasedFIL) / total) * 100,
  };
}
