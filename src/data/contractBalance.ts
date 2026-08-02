// FEVM 合约余额走势 Mock 数据
// 来源：用户提供样本（2025-08 ~ 2026-08，共 14 个时序点）
// contract_total_balance 为 attoFIL（10^-18 FIL），数值约 10^25，须用 bigint

export interface ContractBalancePoint {
  /** 区块时间戳（秒） */
  block_time: number;
  /** 合约总余额（attoFIL，字符串以保精度） */
  contract_total_balance: bigint;
}

export interface ContractBalanceResponse {
  result: {
    epoch: number;
    block_time: number;
    items: ContractBalancePoint[];
  };
}

export const contractBalanceData: ContractBalanceResponse = {
  result: {
    epoch: 6242664,
    block_time: 1785586320,
    items: [
      { block_time: 1753977600, contract_total_balance: 7511384364450015429904672n },
      { block_time: 1756569600, contract_total_balance: 6287712336783021803660275n },
      { block_time: 1759161600, contract_total_balance: 6026434894523012393083403n },
      { block_time: 1761753600, contract_total_balance: 9759155363062251712710531n },
      { block_time: 1764345600, contract_total_balance: 9589019855731201682623777n },
      { block_time: 1766937600, contract_total_balance: 9054370811273185822933774n },
      { block_time: 1769529600, contract_total_balance: 9872695968853118248437269n },
      { block_time: 1772121600, contract_total_balance: 13943035149110229411443383n },
      { block_time: 1774713600, contract_total_balance: 14919552258234666891987862n },
      { block_time: 1777305600, contract_total_balance: 15936373943168710075973054n },
      { block_time: 1779897600, contract_total_balance: 16196039055704118119337082n },
      { block_time: 1782489600, contract_total_balance: 16404690749701570958555890n },
      { block_time: 1785081600, contract_total_balance: 18513729841426326744407310n },
      { block_time: 1785513600, contract_total_balance: 20422174257041753653107619n },
    ],
  },
};

export const contractBalancePoints: ContractBalancePoint[] = contractBalanceData.result.items;
