// FEVM 合约交易笔数走势数据
// 来源：用户提供样本（2025-08 ~ 2026-08，共 13 个时序点）
// txs_count 为当月 EVM 交易笔数（整数流量指标，非累计存量）

export interface EvmTxsPoint {
  /** 时间戳（秒） */
  timestamp: number;
  /** 当月 EVM 交易笔数 */
  txs_count: number;
}

export interface EvmTxsResponse {
  result: {
    points: EvmTxsPoint[];
  };
}

export const evmTxsData: EvmTxsResponse = {
  result: {
    points: [
      { timestamp: 1756569600, txs_count: 251081 },
      { timestamp: 1759161600, txs_count: 737443 },
      { timestamp: 1761753600, txs_count: 780767 },
      { timestamp: 1764345600, txs_count: 697764 },
      { timestamp: 1766937600, txs_count: 1029906 },
      { timestamp: 1769529600, txs_count: 276415 },
      { timestamp: 1772121600, txs_count: 683133 },
      { timestamp: 1774713600, txs_count: 514716 },
      { timestamp: 1777305600, txs_count: 382633 },
      { timestamp: 1779897600, txs_count: 234369 },
      { timestamp: 1782489600, txs_count: 210084 },
      { timestamp: 1785081600, txs_count: 181381 },
      { timestamp: 1785513600, txs_count: 28492 },
    ],
  },
};

export const evmTxsPoints: EvmTxsPoint[] = evmTxsData.result.points;
