import React, { useState } from 'react';
import { Search, Loader2, Star, Trash2, MessageCircle } from 'lucide-react';
import { analyzeToken, addToWatchlist, getWatchlist, removeFromWatchlist, sendChatMessage, isValidBSCAddress } from './api';
import TokenCard from './components/TokenCard';
import './App.css';

function App() {
  const [address, setAddress] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [tokenData, setTokenData] = useState(null);
  const [error, setError] = useState('');
  const [watchlist, setWatchlist] = useState(getWatchlist());
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!address.trim()) {
      setError('Введите адрес токена');
      return;
    }

    if (!isValidBSCAddress(address)) {
      setError('Неверный формат адреса BSC');
      return;
    }

    setLoading(true);
    setError('');
    setTokenData(null);

    try {
      const data = await analyzeToken(address, websiteUrl);
      setTokenData(data);
    } catch (err) {
      setError(err.message || 'Ошибка при анализе токена');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToWatchlist = () => {
    try {
      addToWatchlist(tokenData);
      setWatchlist(getWatchlist());
      alert('Токен добавлен в Watchlist!');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRemoveFromWatchlist = (addr) => {
    removeFromWatchlist(addr);
    setWatchlist(getWatchlist());
  };

  const handleChat = async () => {
    if (!chatMessage.trim()) return;

    setChatLoading(true);
    const userMsg = chatMessage;
    setChatMessage('');
    setChatHistory([...chatHistory, { role: 'user', content: userMsg }]);

    try {
      const response = await sendChatMessage(userMsg, { tokenData });
      setChatHistory(prev => [...prev, { role: 'assistant', content: response.response }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'assistant', content: 'Ошибка: ' + err.message }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>��� Four Vision</h1>
        <p>Анализатор токенов Binance Smart Chain</p>
      </header>

      <div className="container">
        {/* Input Section */}
        <div className="input-card">
          <div className="input-group">
            <input
              type="text"
              placeholder="Введите Contract Address (0x...)"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
            />
            <input
              type="text"
              placeholder="URL сайта проекта (опционально)"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
            />
            <button onClick={handleAnalyze} disabled={loading} className="analyze-btn">
              {loading ? <Loader2 className="spin" size={20} /> : <Search size={20} />}
              {loading ? 'Анализируем...' : 'Анализировать'}
            </button>
          </div>

          {error && <div className="error">{error}</div>}

          <div className="examples">
            <p>Пример:</p>
            <button 
              onClick={() => setAddress('0x55d398326f99059fF775485246999027B3197955')}
              className="example-btn"
            >
              USDT на BSC
            </button>
          </div>
        </div>

        {/* Results */}
        {tokenData && (
          <TokenCard 
            tokenData={tokenData} 
            onAddToWatchlist={handleAddToWatchlist}
          />
        )}

        {/* Watchlist */}
        {watchlist.length > 0 && (
          <div className="watchlist-card">
            <h2><Star size={24} /> Watchlist</h2>
            <div className="watchlist-items">
              {watchlist.map((token) => (
                <div key={token.address} className="watchlist-item">
                  <div>
                    <strong>{token.name} ({token.symbol})</strong>
                    <p>Score: {token.buyScore.score} - {token.buyScore.verdict}</p>
                  </div>
                  <button 
                    onClick={() => handleRemoveFromWatchlist(token.address)}
                    className="remove-btn"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat */}
        <div className="chat-card">
          <h2><MessageCircle size={24} /> ИИ Помощник</h2>
          <div className="chat-history">
            {chatHistory.length === 0 && (
              <p className="chat-empty">Задайте вопрос о токенах или Buy Score</p>
            )}
            {chatHistory.map((msg, i) => (
              <div key={i} className={`chat-message ${msg.role}`}>
                {msg.content}
              </div>
            ))}
          </div>
          <div className="chat-input">
            <input
              type="text"
              placeholder="Спросите что-нибудь..."
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleChat()}
            />
            <button onClick={handleChat} disabled={chatLoading}>
              {chatLoading ? <Loader2 className="spin" size={18} /> : 'Отправить'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
