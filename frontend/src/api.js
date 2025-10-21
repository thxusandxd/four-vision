import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export async function analyzeToken(address, websiteUrl = '') {
  const response = await api.post('/tokens/analyze', { address, websiteUrl });
  return response.data;
}

export async function sendChatMessage(message, context = {}) {
  const response = await api.post('/chat', { message, context });
  return response.data;
}

export function getWatchlist() {
  try {
    const watchlist = localStorage.getItem('four-vision-watchlist');
    return watchlist ? JSON.parse(watchlist) : [];
  } catch (error) {
    return [];
  }
}

export function addToWatchlist(tokenData) {
  const watchlist = getWatchlist();
  const exists = watchlist.find(t => t.address === tokenData.address);
  if (exists) throw new Error('Токен уже в Watchlist');
  
  watchlist.push({ ...tokenData, addedAt: new Date().toISOString() });
  localStorage.setItem('four-vision-watchlist', JSON.stringify(watchlist));
  return watchlist;
}

export function removeFromWatchlist(address) {
  const watchlist = getWatchlist();
  const filtered = watchlist.filter(t => t.address !== address);
  localStorage.setItem('four-vision-watchlist', JSON.stringify(filtered));
  return filtered;
}

export function isValidBSCAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}
