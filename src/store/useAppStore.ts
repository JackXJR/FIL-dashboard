import { create } from "zustand";
import { activeMinerPoints } from "@/data/activeMiners";
import { powerPoints } from "@/data/networkPower";
import { rewardPoints } from "@/data/miningRewards";
import { contractBalancePoints } from "@/data/contractBalance";
import { contractCountPoints } from "@/data/contractCount";
import { evmTxsPoints } from "@/data/evmTxs";
import { evmGasPoints } from "@/data/evmGas";
import { baseData, type BaseDataResult } from "@/data/baseData";
import { computeMinerStats, type MinerStats } from "@/utils/analytics";
import { computePowerStats, type PowerStats } from "@/utils/powerAnalytics";
import { computeRewardStats, type RewardStats } from "@/utils/rewardAnalytics";
import { computeContractStats, type ContractStats } from "@/utils/contractAnalytics";
import {
  computeContractCountStats,
  type ContractCountStats,
} from "@/utils/contractCountAnalytics";
import { computeEvmTxsStats, type EvmTxsStats } from "@/utils/evmTxsAnalytics";
import { computeEvmGasStats, type EvmGasStats } from "@/utils/evmGasAnalytics";

interface AppState {
  activeMinerPoints: typeof activeMinerPoints;
  minerStats: MinerStats;
  powerPoints: typeof powerPoints;
  powerStats: PowerStats;
  rewardPoints: typeof rewardPoints;
  rewardStats: RewardStats;
  contractBalancePoints: typeof contractBalancePoints;
  contractStats: ContractStats;
  contractCountPoints: typeof contractCountPoints;
  contractCountStats: ContractCountStats;
  evmTxsPoints: typeof evmTxsPoints;
  evmTxsStats: EvmTxsStats;
  evmGasPoints: typeof evmGasPoints;
  evmGasStats: EvmGasStats;
  baseData: BaseDataResult;
}

const minerStats = computeMinerStats(activeMinerPoints);
const powerStats = computePowerStats(powerPoints);
const rewardStats = computeRewardStats(rewardPoints);
const contractStats = computeContractStats(contractBalancePoints);
const contractCountStats = computeContractCountStats(contractCountPoints);
const evmTxsStats = computeEvmTxsStats(evmTxsPoints);
const evmGasStats = computeEvmGasStats(evmGasPoints);

export const useAppStore = create<AppState>(() => ({
  activeMinerPoints,
  minerStats,
  powerPoints,
  powerStats,
  rewardPoints,
  rewardStats,
  contractBalancePoints,
  contractStats,
  contractCountPoints,
  contractCountStats,
  evmTxsPoints,
  evmTxsStats,
  evmGasPoints,
  evmGasStats,
  baseData,
}));
