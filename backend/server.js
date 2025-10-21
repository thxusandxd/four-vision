import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { ethers } from 'ethers';
import axios from 'axios';
import NodeCache from 'node-cache';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// OpenAI инициализация
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const cache = new NodeCache({
  stdTTL: 300,
  checkperiod: 60
});

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));

app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const WATCHLIST_FILE = path.join(DATA_DIR, 'watchlist.json');
const TOKENS_FILE = path.join(DATA_DIR, 'tokens.json');

await fs.mkdir(DATA_DIR, { recursive: true }).catch(() => {});

async function initDataFiles() {
  try {
    await fs.access(WATCHLIST_FILE);
  } catch {
    await fs.writeFile(WATCHLIST_FILE, JSON.stringify([], null, 2));
  }

  try {
    await fs.access(TOKENS_FILE);
  } catch {
    await fs.writeFile(TOKENS_FILE, JSON.stringify({}, null, 2));
  }
}

await initDataFiles();

const RPC_ENDPOINTS = [
  process.env.BSC_RPC_URL || 'https://bsc-dataseed1.binance.org',
  process.env.BSC_RPC_BACKUP_1 || 'https://bsc-dataseed2.binance.org',
  process.env.BSC_RPC_BACKUP_2 || 'https://bsc-dataseed3.binance.org',
  process.env.BSC_RPC_BACKUP_3 || 'https://bsc-dataseed4.binance.org'
].filter(url => url && url !== 'undefined');

let currentRpcIndex = 0;

class RateLimiter {
  constructor(maxRequests = 4, timeWindow = 1000) {
    this.maxRequests = maxRequests;
    this.timeWindow = timeWindow;
    this.requests = [];
  }

  async waitForSlot() {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.timeWindow);

    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = this.requests[0];
      const waitTime = this.timeWindow - (now - oldestRequest);
      await new Promise(resolve => setTimeout(resolve, waitTime + 100));
      return this.waitForSlot();
    }

    this.requests.push(now);
  }
}

const rpcLimiter = new RateLimiter(4, 1000);

function getProvider() {
  const endpoint = RPC_ENDPOINTS[currentRpcIndex];
  currentRpcIndex = (currentRpcIndex + 1) % RPC_ENDPOINTS.length;
  return new ethers.JsonRpcProvider(endpoint, { chainId: 56, name: 'bsc' });
}

async function retryWithBackoff(fn, maxRetries = 5, initialDelay = 2000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await rpcLimiter.waitForSlot();
      return await fn();
    } catch (error) {
      const isRateLimit = error.message?.includes('rate limit') ||
                         error.code === 'RATE_LIMIT' ||
                         error.code === -32005;

      if (i === maxRetries - 1 || !isRateLimit) throw error;

      const delay = initialDelay * Math.pow(2, i);
      console.log(`Retry in ${delay}ms... (${i + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
      currentRpcIndex = (currentRpcIndex + 1) % RPC_ENDPOINTS.length;
    }
  }
}

async function cachedCall(cacheKey, fn, ttl = 300) {
  const cached = cache.get(cacheKey);
  if (cached !== undefined) return cached;

  const result = await retryWithBackoff(fn);
  cache.set(cacheKey, result, ttl);
  return result;
}

async function getTokenInfo(tokenAddress) {
  const cacheKey = `token_info_${tokenAddress}`;

  return cachedCall(cacheKey, async () => {
    const provider = getProvider();
    const tokenContract = new ethers.Contract(
      tokenAddress,
      [
        'function name() view returns (string)',
        'function symbol() view returns (string)',
        'function decimals() view returns (uint8)',
        'function totalSupply() view returns (uint256)'
      ],
      provider
    );

    const [name, symbol, decimals, totalSupply] = await Promise.all([
      tokenContract.name().catch(() => 'Unknown Token'),
      tokenContract.symbol().catch(() => 'UNKNOWN'),
      tokenContract.decimals().catch(() => 18),
      tokenContract.totalSupply().catch(() => 0n)
    ]);

    return {
      name,
      symbol,
      decimals: Number(decimals),
      totalSupply: ethers.formatUnits(totalSupply, decimals),
      address: tokenAddress
    };
  }, 7200);
}

async function getTokenPrice(tokenAddress) {
  const cacheKey = `token_price_${tokenAddress}`;

  return cachedCall(cacheKey, async () => {
    try {
      const response = await axios.get(
        `https://api.pancakeswap.info/api/v2/tokens/${tokenAddress}`,
        { timeout: 5000 }
      );
      return parseFloat(response.data.data.price) || 0;
    } catch {
      try {
        const response = await axios.get(
          `https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`,
          { timeout: 5000 }
        );
        const bscPair = response.data.pairs?.find(p => p.chainId === 'bsc');
        return bscPair ? parseFloat(bscPair.priceUsd) : 0;
      } catch {
        return 0;
      }
    }
  }, 120);
}

// НОВАЯ ФУНКЦИЯ: Детект бандла и снайперов через анализ первых транзакций
async function detectBundleAndSnipers(tokenAddress) {
  const cacheKey = `bundle_sniper_${tokenAddress}`;
  const cached = cache.get(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const provider = getProvider();
    
    // Получаем блок создания токена
    const code = await provider.getCode(tokenAddress);
    if (code === '0x') {
      return { bundled: false, snipers: 0, error: 'Invalid token address' };
    }

    // Получаем первые 50 транзакций через DexScreener (у них есть данные о первых buyах)
    const dexResponse = await axios.get(
      `https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`,
      { timeout: 8000 }
    );

    const bscPair = dexResponse.data.pairs?.find(p => p.chainId === 'bsc');
    
    if (!bscPair) {
      return { bundled: false, snipers: 0, error: 'No pair found' };
    }

    // Анализ через BSCScan API (если доступен)
    let bundled = false;
    let sniperCount = 0;

    if (process.env.BSCSCAN_API_KEY && process.env.BSCSCAN_API_KEY !== '****') {
      try {
        const bscscanResponse = await axios.get(
          `https://api.bscscan.com/api`,
          {
            params: {
              module: 'account',
              action: 'tokentx',
              contractaddress: tokenAddress,
              page: 1,
              offset: 50,
              sort: 'asc',
              apikey: process.env.BSCSCAN_API_KEY
            },
            timeout: 5000
          }
        );

        if (bscscanResponse.data.status === '1' && bscscanResponse.data.result) {
          const transactions = bscscanResponse.data.result;
          
          if (transactions.length >= 3) {
            // Проверка на bundle: несколько покупок в одном блоке
            const firstBlock = transactions[0].blockNumber;
            const sameBlockTxs = transactions.filter(tx => 
              tx.blockNumber === firstBlock && tx.from !== tx.to
            );
            
            if (sameBlockTxs.length >= 3) {
              bundled = true;
            }

            // Подсчет снайперов (первые 10 транзакций в течение первых 3 блоков)
            const firstBlockNum = parseInt(firstBlock);
            const earlyTxs = transactions.filter(tx => 
              parseInt(tx.blockNumber) <= firstBlockNum + 3
            );
            
            sniperCount = new Set(earlyTxs.map(tx => tx.from.toLowerCase())).size;
          }
        }
      } catch (error) {
        console.log('BSCScan API unavailable, using estimation');
      }
    }

    // Если BSCScan недоступен, используем эвристику на основе DexScreener данных
    if (!bundled && !sniperCount) {
      const txnCount = (bscPair.txns?.m5?.buys || 0) + (bscPair.txns?.m5?.sells || 0);
      const volume5m = bscPair.volume?.m5 || 0;
      
      // Эвристика: много транзакций + большой объем в первые 5 минут = возможно bundled
      if (txnCount > 20 && volume5m > 10000) {
        bundled = true;
        sniperCount = Math.min(Math.floor(txnCount / 3), 15);
      }
    }

    const result = {
      bundled,
      snipers: sniperCount,
      method: process.env.BSCSCAN_API_KEY ? 'bscscan' : 'estimated',
      pairAge: bscPair.pairCreatedAt || null
    };

    cache.set(cacheKey, result, 1800); // 30 минут кеш
    return result;

  } catch (error) {
    console.log('Bundle/Sniper detection failed:', error.message);
    return { bundled: false, snipers: 0, error: error.message };
  }
}

async function getGMGNData(tokenAddress) {
  const cacheKey = `metrics_${tokenAddress}`;
  const cached = cache.get(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const gmgnResponse = await axios.get(
      `https://gmgn.ai/defi/quotation/v1/tokens/bsc/${tokenAddress}`,
      {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          'Accept-Language': 'en-US,en;q=0.9',
          'Referer': 'https://gmgn.ai/',
          'Origin': 'https://gmgn.ai'
        }
      }
    );

    if (gmgnResponse.data?.data && Object.keys(gmgnResponse.data.data).length > 0) {
      const data = gmgnResponse.data.data;
      cache.set(cacheKey, data, 600);
      console.log('✅ GMGN API success:', tokenAddress.slice(0, 10) + '...');
      return data;
    }
  } catch (gmgnError) {
    if (gmgnError.response?.status === 403) {
      console.log('⚠️ GMGN API: 403 Forbidden - using fallback');
    } else {
      console.log('⚠️ GMGN unavailable:', gmgnError.message);
    }
  }

  console.log('→ Using DexScreener fallback for', tokenAddress.slice(0, 10) + '...');

  try {
    const dexResponse = await axios.get(
      `https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`,
      { timeout: 8000 }
    );

    const bscPair = dexResponse.data.pairs?.find(p => p.chainId === 'bsc');

    if (!bscPair) {
      console.log('❌ Token not found on DexScreener');
      return null;
    }

    // Получаем bundle/sniper данные
    const bundleData = await detectBundleAndSnipers(tokenAddress);

    let trustScore = 50;

    if (bscPair.liquidity?.usd > 100000) trustScore += 10;
    if (bscPair.liquidity?.usd > 500000) trustScore += 5;
    if (bscPair.volume?.h24 > 50000) trustScore += 10;
    if ((bscPair.txns?.h24?.buys || 0) + (bscPair.txns?.h24?.sells || 0) > 100) trustScore += 5;
    
    // Снижаем trust score если есть bundle или много снайперов
    if (bundleData.bundled) trustScore -= 15;
    if (bundleData.snipers > 5) trustScore -= 10;

    const fallbackData = {
      is_bundled: bundleData.bundled,
      sniper_count: bundleData.snipers,
      insider_count: Math.floor(bundleData.snipers / 2), // Примерная оценка
      trust_score: Math.max(Math.min(trustScore, 70), 20),
      holder_count: 0,
      liquidity_usd: bscPair.liquidity?.usd || 0,
      market_cap: bscPair.fdv || bscPair.marketCap || 0,
      volume_24h: bscPair.volume?.h24 || 0,
      price_change_24h: bscPair.priceChange?.h24 || 0,
      price_change_1h: bscPair.priceChange?.h1 || 0,
      price_change_6h: bscPair.priceChange?.h6 || 0,
      _source: 'dexscreener',
      _bundle_method: bundleData.method,
      _note: 'GMGN data unavailable - using market-based estimation'
    };

    cache.set(cacheKey, fallbackData, 600);
    console.log('✅ DexScreener fallback success');
    return fallbackData;

  } catch (dexError) {
    console.log('❌ Both GMGN and DexScreener failed:', dexError.message);
    return null;
  }
}

function parseGMGNMetrics(gmgnData) {
  if (!gmgnData) {
    return {
      bundled: false,
      snipers: 0,
      insiders: 0,
      trustScore: 50,
      holderCount: 0,
      liquidityUsd: 0,
      market_cap: 0,
      volume_24h: 0,
      price_change_24h: 0,
      price_change_1h: 0,
      price_change_6h: 0,
      source: 'none'
    };
  }

  return {
    bundled: gmgnData.is_bundled || false,
    snipers: gmgnData.sniper_count || 0,
    insiders: gmgnData.insider_count || 0,
    trustScore: gmgnData.trust_score || 50,
    holderCount: gmgnData.holder_count || 0,
    liquidityUsd: gmgnData.liquidity_usd || 0,
    market_cap: gmgnData.market_cap || 0,
    volume_24h: gmgnData.volume_24h || 0,
    price_change_24h: gmgnData.price_change_24h || 0,
    price_change_1h: gmgnData.price_change_1h || 0,
    price_change_6h: gmgnData.price_change_6h || 0,
    source: gmgnData._source || 'gmgn',
    bundleMethod: gmgnData._bundle_method || null
  };
}

async function analyzeWebsite(websiteUrl) {
  if (!websiteUrl) {
    return {
      available: false,
      score: 0,
      signals: [],
      checked: false
    };
  }

  const cacheKey = `website_${websiteUrl}`;
  const cached = cache.get(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const response = await axios.get(websiteUrl, {
      timeout: 12000,
      maxRedirects: 5,
      validateStatus: (status) => status < 500,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const html = response.data.toLowerCase();
    const signals = [];
    let score = 0;

    if (websiteUrl.startsWith('https://')) {
      signals.push('SSL Certificate');
      score += 15;
    }

    if (html.includes('whitepaper')) {
      signals.push('Whitepaper');
      score += 20;
    }

    if (html.includes('roadmap')) {
      signals.push('Roadmap');
      score += 15;
    }

    if (html.includes('team') || html.includes('about')) {
      signals.push('Team Info');
      score += 15;
    }

    const socialPlatforms = ['twitter', 'telegram', 'discord', 'github', 'medium'];
    const foundSocials = socialPlatforms.filter(platform => html.includes(platform));

    if (foundSocials.length > 0) {
      signals.push(`Social Links (${foundSocials.length})`);
      score += Math.min(foundSocials.length * 5, 20);
    }

    if (html.includes('documentation') || html.includes('docs')) {
      signals.push('Documentation');
      score += 15;
    }

    const result = {
      available: true,
      score: Math.min(score, 100),
      signals,
      status: response.status,
      hasSSL: websiteUrl.startsWith('https://'),
      checked: true,
      timestamp: new Date().toISOString()
    };

    cache.set(cacheKey, result, 3600);
    return result;

  } catch (error) {
    console.log('Website analysis failed:', error.message);
    const result = {
      available: false,
      score: 0,
      signals: [],
      checked: true,
      error: error.message
    };

    cache.set(cacheKey, result, 600);
    return result;
  }
}

function calculateBuyScore(buybackData, gmgnMetrics, websiteAnalysis) {
  let score = 0;
  const breakdown = {
    buyback: 0,
    gmgn: 0,
    website: 0
  };

  if (gmgnMetrics) {
    // Bundled check (самый важный фактор)
    if (!gmgnMetrics.bundled) {
      breakdown.gmgn += 15;
    } else {
      breakdown.gmgn += 0; // Штраф за bundle
    }

    // Snipers check
    if (gmgnMetrics.snipers === 0) {
      breakdown.gmgn += 10;
    } else if (gmgnMetrics.snipers < 3) {
      breakdown.gmgn += 5;
    } else if (gmgnMetrics.snipers > 10) {
      breakdown.gmgn -= 5; // Штраф за много снайперов
    }

    // Insiders check
    if (gmgnMetrics.insiders === 0) {
      breakdown.gmgn += 10;
    } else if (gmgnMetrics.insiders < 2) {
      breakdown.gmgn += 5;
    }

    // Holder count
    if (gmgnMetrics.holderCount > 1000) breakdown.gmgn += 5;
    else if (gmgnMetrics.holderCount > 500) breakdown.gmgn += 3;

    // Liquidity
    if (gmgnMetrics.liquidityUsd > 100000) breakdown.gmgn += 5;
    
    // Ensure GMGN score is within 0-40 range
    breakdown.gmgn = Math.max(0, Math.min(breakdown.gmgn, 40));
  } else {
    breakdown.gmgn = 20; // Default если нет данных
  }

  if (websiteAnalysis.checked) {
    breakdown.website = Math.round((websiteAnalysis.score / 100) * 30);
  }

  score = breakdown.buyback + breakdown.gmgn + breakdown.website;

  let verdict = 'Avoid';
  if (score >= 70) verdict = 'Buy';
  else if (score >= 40) verdict = 'Watch';

  return {
    score,
    verdict,
    breakdown,
    explanation: getScoreExplanation(score, verdict, breakdown, buybackData, gmgnMetrics, websiteAnalysis)
  };
}

function getScoreExplanation(score, verdict, breakdown, buybackData, gmgnMetrics, websiteAnalysis) {
  const reasons = [];

  reasons.push('Buyback analysis temporarily disabled');

  if (gmgnMetrics) {
    if (!gmgnMetrics.bundled) {
      reasons.push('✅ Not bundled - clean launch');
    } else {
      reasons.push(`⚠️ Token was bundled at launch${gmgnMetrics.bundleMethod ? ` (${gmgnMetrics.bundleMethod})` : ''}`);
    }

    if (gmgnMetrics.snipers === 0) {
      reasons.push('✅ No snipers detected');
    } else if (gmgnMetrics.snipers < 5) {
      reasons.push(`⚠️ ${gmgnMetrics.snipers} snipers detected (low risk)`);
    } else {
      reasons.push(`��� ${gmgnMetrics.snipers} snipers detected (high risk)`);
    }

    if (gmgnMetrics.insiders === 0) {
      reasons.push('✅ No insider wallets');
    } else {
      reasons.push(`⚠️ ${gmgnMetrics.insiders} insider wallets found`);
    }

    if (gmgnMetrics.source === 'dexscreener') {
      reasons.push('ℹ️ Using DexScreener data (GMGN unavailable)');
    }
  }

  if (websiteAnalysis.checked) {
    if (websiteAnalysis.available) {
      reasons.push(`✅ Website available (${websiteAnalysis.signals.length} features found)`);
      if (websiteAnalysis.signals.length > 0) {
        reasons.push(`Features: ${websiteAnalysis.signals.join(', ')}`);
      }
    } else {
      reasons.push('❌ Website not accessible or not provided');
    }
  } else {
    reasons.push('ℹ️ Website not checked (URL not provided)');
  }

  return {
    verdict,
    score,
    reasons,
    breakdown
  };
}

async function getWatchlist() {
  try {
    const data = await fs.readFile(WATCHLIST_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function saveWatchlist(watchlist) {
  await fs.writeFile(WATCHLIST_FILE, JSON.stringify(watchlist, null, 2));
}

async function addToWatchlist(tokenAddress, tokenData) {
  const watchlist = await getWatchlist();

  const existing = watchlist.find(t => t.address.toLowerCase() === tokenAddress.toLowerCase());
  if (existing) {
    return { success: false, message: 'Token already in watchlist' };
  }

  watchlist.push({
    address: tokenAddress,
    addedAt: new Date().toISOString(),
    ...tokenData
  });

  await saveWatchlist(watchlist);
  return { success: true, watchlist };
}

async function removeFromWatchlist(tokenAddress) {
  const watchlist = await getWatchlist();
  const filtered = watchlist.filter(t => t.address.toLowerCase() !== tokenAddress.toLowerCase());

  if (filtered.length === watchlist.length) {
    return { success: false, message: 'Token not found in watchlist' };
  }

  await saveWatchlist(filtered);
  return { success: true, watchlist: filtered };
}

app.get('/health', (req, res) => {
  const cacheStats = cache.getStats();
  res.json({
    status: 'ok',
    cache: {
      keys: cacheStats.keys,
      hits: cacheStats.hits,
      misses: cacheStats.misses,
      hitRate: (cacheStats.hits / (cacheStats.hits + cacheStats.misses) || 0).toFixed(2)
    },
    rpcEndpoints: RPC_ENDPOINTS.length,
    features: {
      buyback: false,
      gmgn: true,
      website: true,
      watchlist: true,
      bundleDetection: true,
      aiChat: !!process.env.OPENAI_API_KEY
    }
  });
});

app.post('/api/tokens/analyze', async (req, res) => {
  try {
    const { address, websiteUrl } = req.body;

    if (!address) {
      return res.status(400).json({ error: 'Token address is required' });
    }

    const tokenAddress = ethers.getAddress(address);
    console.log(`\n→ Analyzing token: ${tokenAddress}`);

    const [tokenInfo, price, gmgnData, websiteAnalysis] = await Promise.allSettled([
      getTokenInfo(tokenAddress),
      getTokenPrice(tokenAddress),
      getGMGNData(tokenAddress),
      analyzeWebsite(websiteUrl)
    ]);

    const buybackData = {
      totalBuyback: '0',
      eventCount: 0,
      burnPercentage: '0',
      period: 'disabled',
      hasBuyback: false,
      note: 'Buyback analysis temporarily disabled'
    };

    const gmgnMetrics = parseGMGNMetrics(gmgnData.status === 'fulfilled' ? gmgnData.value : null);
    const website = websiteAnalysis.status === 'fulfilled' ? websiteAnalysis.value : { available: false, score: 0, signals: [], checked: false };

    const buyScore = calculateBuyScore(buybackData, gmgnMetrics, website);

    const response = {
      address: tokenAddress,
      info: tokenInfo.status === 'fulfilled' ? tokenInfo.value : null,
      price: price.status === 'fulfilled' ? price.value : 0,
      buyScore,
      data: {
        buyback: buybackData,
        gmgn: gmgnMetrics,
        website
      },
      timestamp: new Date().toISOString()
    };

    console.log(`✅ Analysis complete: Score ${buyScore.score} (${buyScore.verdict})\n`);
    res.json(response);

  } catch (error) {
    console.error('❌ Analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze token',
      message: error.message
    });
  }
});

app.get('/api/watchlist', async (req, res) => {
  try {
    const watchlist = await getWatchlist();
    res.json(watchlist);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/watchlist', async (req, res) => {
  try {
    const { address, tokenData } = req.body;
    const result = await addToWatchlist(address, tokenData);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/watchlist/:address', async (req, res) => {
  try {
    const result = await removeFromWatchlist(req.params.address);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tokens/compare', async (req, res) => {
  try {
    const { addresses } = req.body;

    if (!addresses || !Array.isArray(addresses) || addresses.length > 3) {
      return res.status(400).json({ error: 'Provide 1-3 token addresses' });
    }

    const comparisons = await Promise.all(
      addresses.map(async (address) => {
        try {
          const tokenAddress = ethers.getAddress(address);
          const [tokenInfo, price, gmgnData] = await Promise.all([
            getTokenInfo(tokenAddress),
            getTokenPrice(tokenAddress),
            getGMGNData(tokenAddress)
          ]);

          const gmgnMetrics = parseGMGNMetrics(gmgnData);
          const buybackData = { hasBuyback: false, eventCount: 0, burnPercentage: '0' };
          const buyScore = calculateBuyScore(buybackData, gmgnMetrics, { available: false, score: 0, signals: [], checked: false });

          return {
            address: tokenAddress,
            info: tokenInfo,
            price,
            buyScore,
            data: {
              gmgn: gmgnMetrics
            }
          };
        } catch (error) {
          return {
            address,
            error: error.message
          };
        }
      })
    );

    res.json({ comparisons });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tokens/:address/public', async (req, res) => {
  try {
    const tokenAddress = ethers.getAddress(req.params.address);

    const [tokenInfo, price] = await Promise.all([
      getTokenInfo(tokenAddress),
      getTokenPrice(tokenAddress)
    ]);

    res.json({
      address: tokenAddress,
      info: tokenInfo,
      price,
      shareUrl: `${process.env.FRONTEND_URL || 'http://164.90.183.95'}/token/${tokenAddress}`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ОБНОВЛЕННЫЙ AI Chat endpoint с OpenAI интеграцией
app.post('/api/chat', async (req, res) => {
  try {
    const { message, tokenData } = req.body;
    
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message required' });
    }

    // Проверяем наличие API ключа
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === '****') {
      // Fallback на FAQ если нет API ключа
      const faq = {
        'buy score': 'Buy Score: 0-100 rating (GMGN 40pts + Website 30pts + Buyback 30pts). 70+=Buy, 40-69=Watch, <40=Avoid',
        'how': 'Enter address → Analyze → Review metrics',
        'risk': 'Check bundling, snipers, liquidity',
        'metrics': 'Market Cap, Liquidity, Volume, Price Change',
        'bundle': 'Bundling means multiple wallets buying in the same block at launch - usually a red flag',
        'sniper': 'Snipers are bots that buy immediately after launch - can indicate manipulation'
      };
      
      let response = 'Ask about: Buy Score, analysis, metrics, risk, bundling, snipers!';
      
      for (const [k, v] of Object.entries(faq)) {
        if (message.toLowerCase().includes(k)) {
          response = v;
          break;
        }
      }
      
      return res.json({ response, source: 'faq' });
    }

    // Формируем контекст для AI
    let systemPrompt = `You are an expert crypto token analyst assistant for Four Vision platform. You help users understand token analysis, Buy Score metrics, and investment risks on Binance Smart Chain.

Key Information:
- Buy Score Formula: GMGN Metrics (40 pts) + Website Analysis (30 pts) + Buyback (30 pts)
- Verdict: 70+ = Buy, 40-69 = Watch, <40 = Avoid
- GMGN metrics include: bundling detection, sniper count, insider wallets, liquidity, holders
- Bundling = multiple coordinated buys in same block (red flag)
- Snipers = bots buying immediately at launch (potential manipulation)
- Website score based on: SSL, whitepaper, roadmap, team info, social links, documentation

Be concise, clear, and practical. Always prioritize user safety and risk awareness.`;

    if (tokenData && tokenData.info) {
      systemPrompt += `\n\nCurrent Token Context:
- Name: ${tokenData.info.name} (${tokenData.info.symbol})
- Address: ${tokenData.address}
- Buy Score: ${tokenData.buyScore?.score}/100 (${tokenData.buyScore?.verdict})
- Price: ${tokenData.price}
- Bundled: ${tokenData.data?.gmgn?.bundled ? 'Yes ⚠️' : 'No ✅'}
- Snipers: ${tokenData.data?.gmgn?.snipers || 0}
- Insiders: ${tokenData.data?.gmgn?.insiders || 0}
- Market Cap: ${(tokenData.data?.gmgn?.market_cap || 0).toLocaleString()}
- Liquidity: ${(tokenData.data?.gmgn?.liquidityUsd || 0).toLocaleString()}
- 24h Volume: ${(tokenData.data?.gmgn?.volume_24h || 0).toLocaleString()}`;
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Используем более быструю и дешевую модель
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ],
      max_tokens: 300,
      temperature: 0.7
    });

    const aiResponse = completion.choices[0].message.content;

    res.json({ 
      response: aiResponse, 
      source: 'openai',
      model: 'gpt-4o-mini'
    });

  } catch (error) {
    console.error('AI Chat error:', error);
    
    // Fallback в случае ошибки OpenAI
    const fallbackResponse = "I'm having trouble processing your request. Please try asking about: Buy Score explanation, how to analyze tokens, risk indicators, or metrics breakdown.";
    
    res.json({ 
      response: fallbackResponse, 
      source: 'fallback',
      error: error.message 
    });
  }
});

app.post('/api/cache/clear', (req, res) => {
  const { key } = req.body;
  if (key) {
    cache.del(key);
    res.json({ message: `Cache key ${key} cleared` });
  } else {
    cache.flushAll();
    res.json({ message: 'All cache cleared' });
  }
});

app.get('/api/cache/stats', (req, res) => {
  const stats = cache.getStats();
  res.json({ stats, keys: cache.keys().slice(0, 20) });
});

app.listen(PORT, () => {
  console.log(`
��� Four Vision API Server Started
================================
Port: ${PORT}
Cache: Enabled (5-10min TTL)
RPC Endpoints: ${RPC_ENDPOINTS.length}
Rate Limiting: 4 req/sec
CORS: ${process.env.FRONTEND_URL || '*'}

Features:
✅ Token Info & Price
✅ GMGN Metrics (with DexScreener fallback)
✅ Bundle & Sniper Detection
✅ Website Analysis
✅ Watchlist
✅ AI Chat Assistant (${process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== '****' ? 'OpenAI' : 'FAQ fallback'})
⚠️  Buyback Analysis: DISABLED (upgrade QuickNode to enable)

================================
  `);
});
