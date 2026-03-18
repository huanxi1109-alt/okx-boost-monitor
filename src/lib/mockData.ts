import { MonitorEntry, Activity } from '@/types';

export const mockMonitorEntries: MonitorEntry[] = [
  {
    id: 'm1',
    chain: 'BASE',
    tokenSymbol: 'KAT',
    contractAddress: '0xc5aB64C5a80eb65cd42561Ff0385b52cE8db0156',
    tokenAddress: '0xD5390300c5DB71F80d46f0fA9983Fc72D4d1e3da',
    amount: '25,000,000',
    createdAt: '2026-03-17 00:47',
    claimAt: '-- : --',
    status: '待公布 ⏳',
  },
  {
    id: 'm2',
    chain: 'Avalanche',
    tokenSymbol: 'YOM',
    contractAddress: '0x2BfeEDBe5Becac90eb0e9267A38320885868c9C4',
    tokenAddress: '0xb6314518b61b4864162c7aE7fdc36261e0A14C4b',
    amount: '2,475,000',
    createdAt: '2026-03-16 23:08',
    claimAt: '-- : --',
    status: '待公布 ⏳',
  },
  {
    id: 'm3',
    chain: 'Arbitrum',
    tokenSymbol: 'USDC',
    contractAddress: '0x7d2Bf0CD1608a24FE0A2681166f9061f126F65aC',
    tokenAddress: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    amount: '100,000',
    createdAt: '2026-03-03 17:54',
    claimAt: '-- : --',
    status: '待公布 ⏳',
  }
];

export const mockActivities: Activity[] = [
  { 
    id: 'a1', 
    title: 'Cryptopedia 第 31 期 - YOM', 
    status: '进行中',
    link: 'https://www.okx.com/web3/discover/cryptopedia/event/31'
  },
  { 
    id: 'a2', 
    title: 'Cryptopedia 第 30 期 - KAT', 
    status: '进行中',
    link: 'https://www.okx.com/web3/discover/cryptopedia/event/30'
  }
];
