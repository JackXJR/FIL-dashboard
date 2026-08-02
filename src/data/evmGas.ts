// FEVM 合约 Gas 消耗走势数据
// 来源：用户提供样本（2025-08 ~ 2026-08，共 13 个时序点）
// txs_gas 为当月所有 EVM 交易的 gas 消耗总量（字符串形式的大整数，须用 bigint）

export interface EvmGasPoint {
  /** 时间戳（秒） */
  timestamp: number;
  /** 当月 EVM 交易 gas 消耗总量（gas 单位，bigint 避免精度丢失） */
  txs_gas: bigint;
}

export interface EvmGasResponse {
  result: {
    Epoch: number;
    BlockTime: number;
    points: EvmGasPoint[];
  };
}

export const evmGasData: EvmGasResponse = {
  result: {
    Epoch: 6242675,
    BlockTime: 1785586650,
    points: [
      { timestamp: 1756569600, txs_gas: 1090155030876443338304n },
      { timestamp: 1759161600, txs_gas: 603418207980424728213n },
      { timestamp: 1761753600, txs_gas: 593553111439340290730n },
      { timestamp: 1764345600, txs_gas: 579155153190773212791n },
      { timestamp: 1766937600, txs_gas: 127956457268750087602n },
      { timestamp: 1769529600, txs_gas: 67225754977818825604n },
      { timestamp: 1772121600, txs_gas: 211110454169049843544n },
      { timestamp: 1774713600, txs_gas: 185908111728002922210n },
      { timestamp: 1777305600, txs_gas: 52686728346631980845n },
      { timestamp: 1779897600, txs_gas: 109627076147380317473n },
      { timestamp: 1782489600, txs_gas: 276179735398515522229n },
      { timestamp: 1785081600, txs_gas: 764211726255632766088n },
      { timestamp: 1785513600, txs_gas: 317663460338400202561n },
    ],
  },
};

export const evmGasPoints: EvmGasPoint[] = evmGasData.result.points;
