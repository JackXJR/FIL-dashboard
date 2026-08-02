// FIL 基础数据（单时点快照）
// 来源：CoinMarketCap 风格快照（2026-08-01）
// 覆盖价格、市值、流通、质押、销毁、成交等维度

export interface BaseDataResult {
  /** 锁仓量（FIL） */
  locked: number;
  /** 24h FIL 成交量 */
  changed_amount: number;
  /** 24h 成交额（USD） */
  vol: number;
  /** 交易笔数变化率 */
  txs_rate: number;
  /** 流通占总供应比（%） */
  circulating_rate: number;
  /** 销毁量（FIL） */
  burn: number;
  /** 锁仓占总供应比（%） */
  locked_rate: number;
  /** 最大供应量 */
  max_supply: number;
  /** 销毁占总供应比（%） */
  burn_rate: number;
  /** 流通市值（USD） */
  circulating: number;
  /** 24h 成交额（USD） */
  changed_vol: number;
  /** 换手率（%） */
  change_rate: number;
  /** 流通 FIL 数量 */
  circulating_amount: number;
  /** 单价（USD） */
  price: number;
  /** 24h 价格变动率（%） */
  price_change_rate: number;
  /** 市值排名 */
  rank: number;
  /** 单价（RMB） */
  rmb_price: number;
}

export interface BaseDataResponse {
  result: BaseDataResult;
}

const raw: BaseDataResponse = {
  result: {
    locked: 364195543.66444343,
    changed_amount: 64494710.71022638,
    vol: 1413075655.3339922,
    txs_rate: 0,
    circulating_rate: 44.92350559824103,
    burn: 42831607.738059565,
    locked_rate: 18.20977718322217,
    max_supply: 2000000000,
    burn_rate: 2.14158038690298,
    circulating: 648695455.7831296,
    changed_vol: 46565183.64119999,
    change_rate: 0.07178281152745976,
    circulating_amount: 898470111.9648207,
    price: 0.7220000388933684,
    price_change_rate: 0.70430068,
    rank: 58,
    rmb_price: 4.8446202609745015,
  },
};

export const baseData: BaseDataResult = raw.result;

/** 派生：总市值（USD）= 单价 × 最大供应 */
export function totalMarketCap(): number {
  return baseData.price * baseData.max_supply;
}

/** 派生：已释放供应 = 流通 + 锁仓 + 销毁 */
export function releasedSupply(): number {
  return baseData.circulating_amount + baseData.locked + baseData.burn;
}

/** 派生：待释放供应 = 最大供应 - 已释放 */
export function unreleasedSupply(): number {
  return baseData.max_supply - releasedSupply();
}

/** 派生：待释放占比 */
export function unreleasedRate(): number {
  return (unreleasedSupply() / baseData.max_supply) * 100;
}
