import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { ethers } from 'ethers';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());

// BSC Provider
const provider = new ethers.JsonRpcProvider(process.env.BSC_RPC_URL);

// Валидация адреса
function isValidAddress(address) {
  return ethers.isAddress(address);
}

// Получение базовой информации о токене
async function getTokenBasicInfo(address) {
  const tokenABI = [
    'function name() view returns (string)',
    'function symbol() view returns (string)',
    'function decimals() view returns (uint8)',
    'function totalSupply() view returns (uint256)'
  ];
  
  try {
    const contract = new ethers.Contract(address, tokenABI, provider);
    const [name, symbol, decimals, totalSupply] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.decimals(),
      contract.totalSupply()
    ]);
    
    return { 
      name, 
      symbol, 
      decimals: Number(decimals), 
      totalSupply: totalSupply.toString() 
    };
  } catch (error) {
    throw new Error('Не удалось получить информацию о токене');
  }
}

// GMGN метрики (mock для демо)
async function getGMGNMetrics(address) {
  return {
    holders: Math.floor(Math.random() * 1000) + 100,
    market_cap: Math.floor(Math.random() * 1000000) + 50000,
    liquidity: Math.floor(Math.random() * 500000) + 10000,
    volume_24h: Math.floor(Math.random() * 100000) + 5000,
    price_change_1h: (Math.random() * 20 - 10).toFixed(2)
  };
}

// Анализ сайта проекта
async function analyzeWebsite(url) {
  if (!url || !url.startsWith('http')) {
    return { available: false, score: 0 };
  }
  
  try {
    const response = await axios.get(url, { timeout: 5000 });
    const hasSSL = url.startsWith('https');
    const statusOk = response.status === 200;
    const contentLength = response.data.length;
    const hasContent = contentLength > 1000;
    
    const content = response.data.toLowerCase();
    const hasSocials = content.includes('twitter') || content.includes('telegram');
    const hasWhitepaper = content.includes('whitepaper') || content.includes('documentation');
    
    const score = [hasSSL, statusOk, hasContent, hasSocials, hasWhitepaper]
      .filter(Boolean).length * 20;
    
    return {
      available: statusOk,
      ssl: hasSSL,
      score,
      hasSocials,
      hasWhitepaper,
      contentLength
    };
  } catch (error) {
    return { available: false, score: 0, error: error.message };
  }
}

// Анализ выкупа
async function analyzeBuyback(address) {
  try {
    const filter = {
      address: address,
      topics: [ethers.id('Transfer(address,address,uint256)')],
      fromBlock: -1000,
      toBlock: 'latest'
    };
    
    const logs = await provider.getLogs(filter);
    const uniqueBuyers = new Set();
    
    const buyTransactions = logs.filter(log => {
      const to = '0x' + log.topics[2].slice(26);
      uniqueBuyers.add(to.toLowerCase());
      return to !== '0x0000000000000000000000000000000000000000';
    });
    
    const snipersCount = uniqueBuyers.size > 10 ? Math.floor(uniqueBuyers.size * 0.1) : 0;
    const bundled = buyTransactions.length > 5 && 
                    buyTransactions.slice(0, 5).every((tx, i, arr) => 
                      i === 0 || tx.blockNumber === arr[i-1].blockNumber
                    );
    
    return {
      totalTxs: buyTransactions.length,
      uniqueBuyers: uniqueBuyers.size,
      snipersCount,
      bundled,
      score: bundled ? 30 : snipersCount > 5 ? 50 : 80
    };
  } catch (error) {
    console.error('Buyback analysis error:', error);
    return { score: 50, error: error.message };
  }
}

// Расчёт Buy Score
function calculateBuyScore(gmgnData, websiteData, buybackData) {
  const weights = { gmgn: 0.4, website: 0.3, buyback: 0.3 };
  
  const gmgnScore = Math.min(100, 
    (gmgnData.liquidity / 10000) * 30 +
    (gmgnData.holders / 10) * 30 +
    (gmgnData.volume_24h / 1000) * 40
  );
  
  const websiteScore = websiteData.score || 0;
  const buybackScore = buybackData.score || 50;
  
  const totalScore = Math.round(
    gmgnScore * weights.gmgn +
    websiteScore * weights.website +
    buybackScore * weights.buyback
  );
  
  let verdict = 'Avoid';
  if (totalScore >= 70) verdict = 'Buy';
  else if (totalScore >= 40) verdict = 'Watch';
  
  return {
    score: totalScore,
    verdict,
    breakdown: {
      gmgn: Math.round(gmgnScore),
      website: websiteScore,
      buyback: buybackScore
    }
  };
}

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/tokens/:address', async (req, res) => {
  try {
    const { address } = req.params;
    const { websiteUrl } = req.body;
    
    if (!isValidAddress(address)) {
      return res.status(400).json({ error: 'Неверный адрес токена' });
    }
    
    console.log(`Анализируем токен: ${address}`);
    
    const [basicInfo, gmgnData, websiteData, buybackData] = await Promise.all([
      getTokenBasicInfo(address),
      getGMGNMetrics(address),
      websiteUrl ? analyzeWebsite(websiteUrl) : Promise.resolve({ score: 0 }),
      analyzeBuyback(address)
    ]);
    
    const scoreData = calculateBuyScore(gmgnData, websiteData, buybackData);
    
    res.json({
      address,
      ...basicInfo,
      gmgn: gmgnData,
      website: websiteData,
      buyback: buybackData,
      buyScore: scoreData,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Token analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;
    res.json({
      response: `Вы написали: "${message}". ИИ чат будет доступен после настройки API ключа.`
    });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка чата' });
  }
});

app.listen(PORT, () => {
  console.log(`��� Backend запущен на http://localhost:${PORT}`);
  console.log(`��� Health check: http://localhost:${PORT}/api/health`);
});
