// FEVM 合约部署数量走势数据
// 来源：用户提供样本（2025-08 ~ 2026-08，共 13 个时序点）
// contract_counts 为当月新部署合约数（整数流量指标，非累计存量）

export interface ContractCountPoint {
  /** 区块时间戳（秒） */
  block_time: number;
  /** 当月合约部署数量（整数） */
  contract_counts: number;
}

export interface ContractCountResponse {
  result: {
    epoch: number;
    block_time: number;
    items: ContractCountPoint[];
  };
}

export const contractCountData: ContractCountResponse = {
  result: {
    epoch: 6242664,
    block_time: 1785586320,
    items: [
      { block_time: 1756569600, contract_counts: 23 },
      { block_time: 1759161600, contract_counts: 54 },
      { block_time: 1761753600, contract_counts: 40 },
      { block_time: 1764345600, contract_counts: 63 },
      { block_time: 1766937600, contract_counts: 16 },
      { block_time: 1769529600, contract_counts: 56 },
      { block_time: 1772121600, contract_counts: 35 },
      { block_time: 1774713600, contract_counts: 19 },
      { block_time: 1777305600, contract_counts: 23 },
      { block_time: 1779897600, contract_counts: 24 },
      { block_time: 1782489600, contract_counts: 33 },
      { block_time: 1785081600, contract_counts: 37 },
      { block_time: 1785513600, contract_counts: 5 },
    ],
  },
};

export const contractCountPoints: ContractCountPoint[] = contractCountData.result.items;
