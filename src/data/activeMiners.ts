// 活跃节点数 Mock 数据
// 来源：用户提供样本（2025-08 ~ 2026-08，共 14 个时序点）
// 后续接入真实链上 API 时，仅需替换该文件为 fetch 调用即可

export interface ActiveMinerPoint {
  /** 区块时间戳（秒） */
  block_time: number;
  /** 活跃矿工数量 */
  active_miner_count: number;
}

export interface ActiveMinerResponse {
  result: {
    epoch: number;
    block_time: number;
    items: ActiveMinerPoint[];
  };
}

export const activeMinerData: ActiveMinerResponse = {
  result: {
    epoch: 6241800,
    block_time: 1785560400,
    items: [
      { block_time: 1753977600, active_miner_count: 1390 },
      { block_time: 1756569600, active_miner_count: 1327 },
      { block_time: 1759161600, active_miner_count: 1281 },
      { block_time: 1761753600, active_miner_count: 1201 },
      { block_time: 1764345600, active_miner_count: 1093 },
      { block_time: 1766937600, active_miner_count: 1031 },
      { block_time: 1769529600, active_miner_count: 961 },
      { block_time: 1772121600, active_miner_count: 907 },
      { block_time: 1774713600, active_miner_count: 781 },
      { block_time: 1777305600, active_miner_count: 738 },
      { block_time: 1779897600, active_miner_count: 667 },
      { block_time: 1782489600, active_miner_count: 606 },
      { block_time: 1785081600, active_miner_count: 558 },
      { block_time: 1785513600, active_miner_count: 539 },
    ],
  },
};

export const activeMinerPoints: ActiveMinerPoint[] = activeMinerData.result.items;
