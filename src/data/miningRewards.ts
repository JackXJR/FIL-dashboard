// 产出效率（区块奖励）Mock 数据
// 来源：用户提供样本（2025-08 ~ 2026-08，共 14 个时序点）
// acc_block_rewards 为累计 attoFIL（10^-18 FIL），数值约 10^26，须用 bigint
// block_reward_per_tib 为单位算力产出（attoFIL/TiB），以字符串保存避免字面量精度丢失

export interface RewardPoint {
  /** 区块时间戳（秒） */
  block_time: number;
  /** 累计区块奖励（attoFIL） */
  acc_block_rewards: bigint;
  /** 单位算力产出（attoFIL/TiB，字符串以保精度，使用时 Number() 转换） */
  block_reward_per_tib: string;
}

export interface RewardResponse {
  result: {
    epoch: number;
    block_time: number;
    items: RewardPoint[];
  };
}

export const miningRewardData: RewardResponse = {
  result: {
    epoch: 6242130,
    block_time: 1785513600,
    items: [
      { block_time: 1753977600, acc_block_rewards: 380412144292157912113218477n, block_reward_per_tib: "3251261559112080.2872022151989707" },
      { block_time: 1756569600, acc_block_rewards: 382732451170264611003346113n, block_reward_per_tib: "3136022407733370.4177718002468585" },
      { block_time: 1759161600, acc_block_rewards: 385017203042143312351771026n, block_reward_per_tib: "3076914287031355.0526589838452233" },
      { block_time: 1761753600, acc_block_rewards: 387249701642763336989764692n, block_reward_per_tib: "3146471450445492.7834464262311614" },
      { block_time: 1764345600, acc_block_rewards: 389424201531455015190440374n, block_reward_per_tib: "3350435986487801.1113822055815093" },
      { block_time: 1766937600, acc_block_rewards: 391552874567572095427482893n, block_reward_per_tib: "3417644087984894.5682800762450016" },
      { block_time: 1769529600, acc_block_rewards: 393615911533738831630773221n, block_reward_per_tib: "3500497282046328.6878814972554793" },
      { block_time: 1772121600, acc_block_rewards: 395628457210726237430684074n, block_reward_per_tib: "3495367873866795.0503062190805329" },
      { block_time: 1774713600, acc_block_rewards: 397591345870746544103406169n, block_reward_per_tib: "3660457104766629.8953916428038545" },
      { block_time: 1777305600, acc_block_rewards: 399547404418447609744396653n, block_reward_per_tib: "3729187847251394.5630036758446354" },
      { block_time: 1779897600, acc_block_rewards: 401460751191066192372838479n, block_reward_per_tib: "3916240461126810.6908781653558517" },
      { block_time: 1782489600, acc_block_rewards: 403316889376344871249819769n, block_reward_per_tib: "4036092320460695.485766420989394" },
      { block_time: 1785081600, acc_block_rewards: 405158285069533873197215530n, block_reward_per_tib: "4312584337944054.3837996262512251" },
      { block_time: 1785513600, acc_block_rewards: 405456746181316858887772791n, block_reward_per_tib: "4447468439495101.1427094319978768" },
    ],
  },
};

export const rewardPoints: RewardPoint[] = miningRewardData.result.items;
