'use client';

import React, { useState, useEffect } from 'react';
import { Activity, MonitorEntry, BoostHistory, MonitorResponse } from '@/types';
import { mockActivities } from '@/lib/mockData';
import { 
  Activity as ActivityIcon, 
  LayoutDashboard, 
  ExternalLink, 
  Search, 
  RefreshCcw,
  Bell,
  Settings,
  ChevronRight,
  Copy,
  Check,
  Zap,
  History
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Dashboard() {
  const [entries, setEntries] = useState<MonitorEntry[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [boostHistory, setBoostHistory] = useState<BoostHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const fetchData = async () => {
    try {
      const response = await fetch('/api/monitor');
      const data: MonitorResponse = await response.json();
      setEntries(data.entries);
      setActivities(data.activities);
      setBoostHistory(data.boostHistory);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const refreshData = () => {
    setLoading(true);
    fetchData();
  };

  const getChainColor = (chain: string) => {
    switch (chain.toUpperCase()) {
      case 'BASE': return 'bg-blue-600';
      case 'BSC': return 'bg-yellow-500';
      case 'ARBITRUM': return 'bg-blue-400';
      case 'AVALANCHE': return 'bg-red-500';
      case 'ETH': return 'bg-purple-600';
      default: return 'bg-gray-600';
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-gray-200 font-sans">
      {/* Mobile Nav */}
      <div className="lg:hidden bg-[#141414] border-b border-gray-800 p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-blue-500 rounded flex items-center justify-center">
            <ActivityIcon className="text-white w-4 h-4" />
          </div>
          <h1 className="text-lg font-bold text-white">OKX监控</h1>
        </div>
        <button className="p-2 text-gray-400">
          <RefreshCcw className="w-5 h-5" onClick={refreshData} />
        </button>
      </div>

      {/* Sidebar / Nav */}
      <div className="fixed left-0 top-0 h-full w-64 bg-[#141414] border-r border-gray-800 p-6 hidden lg:block">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <ActivityIcon className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">OKX监控系统</h1>
        </div>

        <nav className="space-y-2">
          <a href="#" className="flex items-center gap-3 px-4 py-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">仪表盘</span>
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:bg-gray-800/50 rounded-xl transition-all">
            <Zap className="w-5 h-5" />
            <span>Boost 监控</span>
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:bg-gray-800/50 rounded-xl transition-all">
            <History className="w-5 h-5" />
            <span>历史记录</span>
          </a>
        </nav>
      </div>

      {/* Main Content */}
      <main className="lg:ml-64 p-4 lg:p-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">实时监控仪表盘</h2>
            <p className="text-gray-500 text-sm mt-1">实时追踪链上分发器动态与 Boost 历史</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={refreshData}
              className={cn(
                "p-2 bg-[#1a1a1a] border border-gray-800 rounded-lg text-gray-400 hover:text-white transition-all hidden sm:block",
                loading && "animate-spin"
              )}
            >
              <RefreshCcw className="w-5 h-5" />
            </button>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input 
                type="text" 
                placeholder="搜索合约或代币..." 
                className="bg-[#1a1a1a] border border-gray-800 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-blue-500 transition-all text-sm w-full sm:w-64"
              />
            </div>
          </div>
        </header>

        {/* Activities Section */}
        <section className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">🔥</span>
            <h3 className="text-lg font-semibold text-white">正在进行的活动</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activities.length > 0 ? activities.map(activity => (
              <a 
                key={activity.id} 
                href={activity.link || '#'} 
                target="_blank"
                className="bg-[#141414] border border-gray-800 p-4 rounded-xl hover:border-blue-500/30 transition-all cursor-pointer group block"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={cn(
                    "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider",
                    activity.status === '进行中' ? "bg-green-500/10 text-green-500" : "bg-gray-800 text-gray-500"
                  )}>
                    {activity.status}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-blue-500 transition-all" />
                </div>
                <h4 className="font-medium text-gray-100 group-hover:text-white transition-all">{activity.title}</h4>
              </a>
            )) : (
              <div className="col-span-full p-8 text-center text-gray-600 bg-[#141414] rounded-xl border border-dashed border-gray-800">
                暂无正在进行的活动
              </div>
            )}
          </div>
        </section>

        {/* Monitoring Table Section */}
        <section className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">📡</span>
            <h3 className="text-lg font-semibold text-white">链上新分发器监控</h3>
          </div>
          
          <div className="bg-[#141414] border border-gray-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#1a1a1a] border-b border-gray-800">
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">所属公链</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">代币 / 合约地址 / Token地址</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">数量</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">创建分发器时间</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">领奖时间</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {loading && entries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        <div className="flex flex-col items-center gap-2">
                          <RefreshCcw className="w-6 h-6 animate-spin text-blue-500" />
                          <span>正在获取实时数据...</span>
                        </div>
                      </td>
                    </tr>
                  ) : entries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        暂无监控数据
                      </td>
                    </tr>
                  ) : (
                    entries.map(entry => (
                      <tr key={entry.id} className="hover:bg-gray-800/30 transition-all group">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={cn("w-2 h-2 rounded-full", getChainColor(entry.chain))}></span>
                            <span className="font-medium text-gray-300">{entry.chain}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white">{entry.tokenSymbol}</span>
                              <a href={`https://oklink.com/${entry.chain.toLowerCase()}/address/${entry.contractAddress}`} target="_blank" className="text-gray-500 hover:text-blue-400 transition-all">
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            <div className="text-[10px] text-gray-500 font-mono flex flex-col">
                              <div className="flex items-center gap-1 group/addr">
                                <span className="truncate w-40 opacity-60 hover:opacity-100 transition-all cursor-pointer" title={`Contract: ${entry.contractAddress}`}>
                                  C: {entry.contractAddress.slice(0, 8)}...{entry.contractAddress.slice(-6)}
                                </span>
                                <button 
                                  onClick={() => copyToClipboard(entry.contractAddress, `${entry.id}-c`)}
                                  className="opacity-0 group-hover/addr:opacity-100 transition-all hover:text-blue-400"
                                >
                                  {copiedId === `${entry.id}-c` ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                                </button>
                              </div>
                              <div className="flex items-center gap-1 group/addr">
                                <span className="truncate w-40 opacity-60 hover:opacity-100 transition-all cursor-pointer" title={`Token: ${entry.tokenAddress}`}>
                                  T: {entry.tokenAddress.slice(0, 8)}...{entry.tokenAddress.slice(-6)}
                                </span>
                                <button 
                                  onClick={() => copyToClipboard(entry.tokenAddress, `${entry.id}-t`)}
                                  className="opacity-0 group-hover/addr:opacity-100 transition-all hover:text-blue-400"
                                >
                                  {copiedId === `${entry.id}-t` ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="font-mono text-blue-400 font-medium">{entry.amount}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                          {entry.createdAt}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                          {entry.claimAt}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className="px-3 py-1 bg-yellow-500/10 text-yellow-500 text-xs rounded-full border border-yellow-500/20">
                            {entry.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Boost History Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Zap className="text-yellow-400 w-5 h-5" />
            <h3 className="text-lg font-semibold text-white">Boost 历史</h3>
          </div>
          <div className="bg-[#141414] border border-gray-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#1a1a1a] border-b border-gray-800">
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">公链</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">项目</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">代币</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Boost 数量</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">日期</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {boostHistory.length > 0 ? boostHistory.map(item => (
                    <tr key={item.id} className="hover:bg-gray-800/30 transition-all group">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-gray-300 font-medium">{item.chain}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-white font-medium">{item.project}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-blue-400 font-mono">{item.token}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-green-400 font-medium">{item.amount}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                        {item.date}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] rounded-md border border-blue-500/20">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        暂无 Boost 历史记录
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
