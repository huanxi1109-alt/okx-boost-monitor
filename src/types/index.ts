export type Chain = 'Arbitrum' | 'BSC' | 'BASE' | 'Avalanche' | 'ETH' | 'Polygon' | 'OP' | string;

export interface MonitorEntry {
  id: string;
  chain: Chain;
  tokenSymbol: string;
  contractAddress: string;
  tokenAddress: string;
  amount: string;
  createdAt: string;
  claimAt: string;
  status: '待公布 ⏳' | '进行中 🔥' | '已结束 ✅' | string;
}

export interface Activity {
  id: string;
  title: string;
  logo?: string;
  status: string;
  startTime?: string;
  rewardTime?: string;
  endTime?: string;
  threshold?: string;
  poolSize?: string;
  tokenSymbol?: string;
  totalPoints?: string;
  pointValue?: string;
  link?: string;
  countdownTarget?: number;
}

export interface BoostHistory {
  id: string;
  chain: string;
  project: string;
  token: string;
  amount: string;
  date: string;
  status: string;
}

export interface MonitorResponse {
  entries: MonitorEntry[];
  activities: Activity[];
  boostHistory: BoostHistory[];
}
