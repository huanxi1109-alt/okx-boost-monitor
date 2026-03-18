import { NextResponse } from 'next/server';
import { createPublicClient, http, parseAbiItem } from 'viem';
import { bsc, base, arbitrum, avalanche, mainnet } from 'viem/chains';
import { MonitorEntry, Activity, BoostHistory, MonitorResponse } from '@/types';
import { format } from 'date-fns';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { mockMonitorEntries, mockActivities } from '@/lib/mockData';

const FACTORY_ADDRESS = '0x7d2Bf0CD1608a24FE0A2681166f9061f126F65aC';
const NEW_DISTRIBUTOR_EVENT = parseAbiItem(
  'event NewDistributor(address indexed distributor, address indexed creator, address indexed token, uint256 amount, uint256 startTime, uint256 endTime, bytes32 merkleRoot)'
);

const chainsConfig = [
  { name: 'Arbitrum', chain: arbitrum, rpc: 'https://arb1.arbitrum.io/rpc' },
  { name: 'BSC', chain: bsc, rpc: 'https://binance.llamarpc.com' },
  { name: 'Base', chain: base, rpc: 'https://base.llamarpc.com' },
  { name: 'Avalanche', chain: avalanche, rpc: 'https://avalanche.drpc.org' },
  { name: 'ETH', chain: mainnet, rpc: 'https://eth.drpc.org' },
];

async function fetchChainLogsWithTimeout(config: typeof chainsConfig[0]): Promise<MonitorEntry[]> {
  const timeoutPromise = new Promise<MonitorEntry[]>((resolve) => {
    setTimeout(() => {
      console.warn(`On-chain logs timed out for ${config.name}`);
      resolve([]);
    }, 5000); // 5s timeout per chain
  });

  const fetchPromise = (async () => {
    try {
      const client = createPublicClient({
        chain: config.chain,
        transport: http(config.rpc, { timeout: 3000 }),
      });
      const currentBlock = await client.getBlockNumber();
      // Use a very small lookback to avoid RPC 413 error
      const fromBlock = currentBlock - 1000n > 0n ? currentBlock - 1000n : 0n;

      const logs = await client.getLogs({
        address: FACTORY_ADDRESS as `0x${string}`,
        event: NEW_DISTRIBUTOR_EVENT,
        fromBlock,
        toBlock: 'latest',
      });

      return logs.map((log, index) => {
        // @ts-ignore
        const { distributor, token, amount, startTime, endTime } = log.args;
        const createdAt = startTime ? format(new Date(Number(startTime) * 1000), 'yyyy-MM-dd HH:mm') : 'Unknown';
        const claimAt = endTime ? format(new Date(Number(endTime) * 1000), 'yyyy-MM-dd HH:mm') : '-- : --';
        
        return {
          id: `${config.name}-${log.transactionHash}-${index}`,
          chain: config.name,
          tokenSymbol: 'TOKEN',
          contractAddress: (distributor as string) || '',
          tokenAddress: (token as string) || '',
          amount: amount ? (Number(amount) / 1e18).toLocaleString() : '0',
          createdAt,
          claimAt,
          status: Number(endTime) * 1000 > Date.now() ? '进行中 🔥' : '待公布 ⏳',
        };
      });
    } catch (error) {
      // Quietly handle errors to avoid terminal clutter
      return [];
    }
  })();

  return Promise.race([fetchPromise, timeoutPromise]);
}

async function scrapeFullData(): Promise<{ entries: MonitorEntry[], activities: Activity[], boostHistory: BoostHistory[] }> {
  try {
    const response = await axios.get('https://520980.xyz/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
      timeout: 8000,
    });

    const $ = cheerio.load(response.data);
    const entries: MonitorEntry[] = [];
    const activities: Activity[] = [];
    const boostHistory: BoostHistory[] = [];

    // 1. Scrape Activities
    $('a, div, span, p').each((i, el) => {
      const text = $(el).text().trim();
      const href = $(el).attr('href');
      if (text.length > 5 && (text.includes('Cryptopedia') || text.includes('第') || text.includes('期'))) {
        if (!activities.find(a => a.title === text)) {
          activities.push({
            id: `act-${i}-${text.slice(0, 10)}`,
            title: text,
            status: '进行中',
            link: href ? (href.startsWith('http') ? href : `https://520980.xyz${href}`) : undefined
          });
        }
      }
    });

    // 2. Scrape Monitor Table
    $('tr').each((index, element) => {
      const tds = $(element).find('td');
      if (tds.length >= 5) {
        const chainText = $(tds[0]).text().trim();
        const col2Text = $(tds[1]).text().trim();
        const amount = $(tds[2]).text().trim();
        const createdAt = $(tds[3]).text().trim();
        const claimAt = $(tds[4]).text().trim();
        const status = $(tds[5]).text().trim();

        const col2Lines = col2Text.split(/\s+/).filter(Boolean);
        const tokenSymbol = col2Lines[0] || '';
        const addresses = col2Lines.filter(l => l.startsWith('0x') && l.length > 30);
        const contractAddress = addresses[0] || '0x...';
        const tokenAddress = addresses[1] || addresses[0] || '0x...';

        if (chainText && tokenSymbol && amount.length > 0) {
          entries.push({
            id: `scrape-${index}-${tokenSymbol}`,
            chain: chainText,
            tokenSymbol,
            contractAddress,
            tokenAddress,
            amount,
            createdAt,
            claimAt,
            status: status || '待公布 ⏳',
          });
        }
      }
    });

    // 3. Scrape Boost History
    try {
      const boostRes = await axios.get('https://520980.xyz/?tab=boost', { timeout: 5000 });
      const $boost = cheerio.load(boostRes.data);
      $boost('tr').each((i, el) => {
        const tds = $boost(el).find('td');
        if (tds.length >= 5) {
          boostHistory.push({
            id: `boost-${i}`,
            chain: $boost(tds[0]).text().trim(),
            project: $boost(tds[1]).text().trim(),
            token: $boost(tds[2]).text().trim(),
            amount: $boost(tds[3]).text().trim(),
            date: $boost(tds[4]).text().trim(),
            status: $boost(tds[5]).text().trim() || '已完成'
          });
        }
      });
    } catch (e) {}

    return { entries, activities, boostHistory };
  } catch (error) {
    console.error('Scraping failed, falling back to empty:', (error as Error).message);
    return { entries: [], activities: [], boostHistory: [] };
  }
}

export async function GET() {
  try {
    // Run scraping and on-chain fetching in parallel
    const [scrapedResults, onChainLogsResults] = await Promise.allSettled([
      scrapeFullData(),
      Promise.all(chainsConfig.map(fetchChainLogsWithTimeout))
    ]);

    let scrapedData = { entries: [] as MonitorEntry[], activities: [] as Activity[], boostHistory: [] as BoostHistory[] };
    let onChainEntries: MonitorEntry[] = [];

    if (scrapedResults.status === 'fulfilled') {
      scrapedData = scrapedResults.value;
    }
    if (onChainLogsResults.status === 'fulfilled') {
      onChainEntries = onChainLogsResults.value.flat();
    }

    // Merge logic
    const mergedMap = new Map<string, MonitorEntry>();
    
    // Scraped data is usually more detailed
    scrapedData.entries.forEach(entry => {
      mergedMap.set(entry.contractAddress.toLowerCase(), entry);
    });

    // On-chain logs are more real-time
    onChainEntries.forEach(entry => {
      const key = entry.contractAddress.toLowerCase();
      if (!mergedMap.has(key)) {
        mergedMap.set(key, entry);
      }
    });

    const finalEntries = Array.from(mergedMap.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const response: MonitorResponse = {
      entries: finalEntries.length > 0 ? finalEntries : mockMonitorEntries,
      activities: scrapedData.activities.length > 0 ? scrapedData.activities : mockActivities,
      boostHistory: scrapedData.boostHistory.length > 0 ? scrapedData.boostHistory : []
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Critical API Error:', error);
    return NextResponse.json({
      entries: mockMonitorEntries,
      activities: mockActivities,
      boostHistory: []
    });
  }
}
