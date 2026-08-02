// 网络算力（CC/DC）Mock 数据
// 来源：用户提供样本（2025-08 ~ 2026-08，共 14 个时序点）
// 数值为原始字节，超过 Number.MAX_SAFE_INTEGER，故以 bigint 存储

export interface PowerPoint {
  epoch: number;
  /** 区块时间戳（秒） */
  block_time: number;
  /** DC 算力（已验证客户数据，bytes） */
  dc: bigint;
  /** CC 算力（承诺容量，bytes） */
  cc: bigint;
}

export interface PowerResponse {
  result: {
    epoch: number;
    block_time: number;
    items: PowerPoint[];
  };
}

export const networkPowerData: PowerResponse = {
  result: {
    epoch: 6242067,
    block_time: 1785568410,
    items: [
      { epoch: 5189040, block_time: 1753977600, dc: 2531289608486806414n, cc: 1033126530970131570n },
      { epoch: 5275440, block_time: 1756569600, dc: 2612956343698467499n, cc: 927361765052765525n },
      { epoch: 5361840, block_time: 1759161600, dc: 2617928079487478443n, cc: 851708851985110357n },
      { epoch: 5448240, block_time: 1761753600, dc: 2454826582194982457n, cc: 853213372996710855n },
      { epoch: 5534640, block_time: 1764345600, dc: 2274915847750786162n, cc: 706416184436220814n },
      { epoch: 5621040, block_time: 1766937600, dc: 2230826914813662549n, cc: 616423419577543339n },
      { epoch: 5707440, block_time: 1769529600, dc: 2116976008065708487n, cc: 455464760901111353n },
      { epoch: 5793840, block_time: 1772121600, dc: 2042391878885791061n, cc: 407968980177693355n },
      { epoch: 5880240, block_time: 1774713600, dc: 1932530015103429291n, cc: 354319721014416725n },
      { epoch: 5966640, block_time: 1777305600, dc: 1871035867932320654n, cc: 318420708745092210n },
      { epoch: 6053040, block_time: 1779897600, dc: 1704261322591961088n, cc: 286507112034992128n },
      { epoch: 6139440, block_time: 1782489600, dc: 1662514059862991758n, cc: 251965172787584114n },
      { epoch: 6225840, block_time: 1785081600, dc: 1513997062817302300n, cc: 210979347921254628n },
      { epoch: 6240240, block_time: 1785513600, dc: 1461052290477027783n, cc: 210692673552027193n },
    ],
  },
};

export const powerPoints: PowerPoint[] = networkPowerData.result.items;
