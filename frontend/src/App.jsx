import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart3, List, GitCompare, MessageSquare, CheckCircle, XCircle } from 'lucide-react';
import TokenCard from './components/TokenCard';
import Watchlist from './components/Watchlist';
import CompareTokens from './components/CompareTokens';
import AIChat from './components/AIChat';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('analyze');
  const [address, setAddress] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [watchlist, setWatchlist] = useState([]);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem('watchlist');
    if (saved) {
      try {
        setWatchlist(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load watchlist:', e);
      }
    }
  }, []);

  const saveWatchlist = (newWatchlist) => {
    setWatchlist(newWatchlist);
    localStorage.setItem('watchlist', JSON.stringify(newWatchlist));
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleAnalyze = async (tokenAddress = address) => {
    if (!tokenAddress || !tokenAddress.trim()) {
      setError('Please enter a token address');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await axios.post('/api/tokens/analyze', {
        address: tokenAddress.trim(),
        websiteUrl: websiteUrl.trim() || undefined
      });
      setResult(response.data);
      setAddress('');
      setWebsiteUrl('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to analyze token');
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToWatchlist = () => {
    if (!result) return;

    const exists = watchlist.some(t => t.address.toLowerCase() === result.address.toLowerCase());
    if (exists) {
      showNotification('Token already in watchlist', 'error');
      return;
    }

    const newWatchlist = [...watchlist, {
      address: result.address,
      info: result.info,
      price: result.price,
      buyScore: result.buyScore,
      data: result.data,
      addedAt: new Date().toISOString()
    }];

    saveWatchlist(newWatchlist);
    showNotification(`${result.info.symbol} added to watchlist!`, 'success');
  };

  const handleRemoveFromWatchlist = async (addr) => {
    const token = watchlist.find(t => t.address.toLowerCase() === addr.toLowerCase());
    const newWatchlist = watchlist.filter(t => t.address.toLowerCase() !== addr.toLowerCase());
    saveWatchlist(newWatchlist);
    
    showNotification(`${token?.info?.symbol || 'Token'} removed from watchlist`, 'success');
    
    try {
      await axios.delete(`/api/watchlist/${addr}`);
    } catch (error) {
      console.log('Server watchlist sync failed:', error);
    }
  };

  const handleWatchlistAnalyze = async (addr) => {
    setActiveTab('analyze');
    setLoading(true);
    setError('');
    
    try {
      const response = await axios.post('/api/tokens/analyze', {
        address: addr.trim()
      });
      
      const updatedWatchlist = watchlist.map(token => 
        token.address.toLowerCase() === addr.toLowerCase() 
          ? { ...response.data, addedAt: token.addedAt }
          : token
      );
      saveWatchlist(updatedWatchlist);
      
      setResult(response.data);
      showNotification('Token analysis updated!', 'success');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to analyze token');
      showNotification('Failed to re-analyze token', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Notification Toast */}
      {notification && (
        <div style={{
          position:'fixed',
          top:'20px',
          right:'20px',
          zIndex:9999,
          padding:'16px 20px',
          background: notification.type === 'success' 
            ? 'linear-gradient(135deg, #10b981, #059669)' 
            : 'linear-gradient(135deg, #ef4444, #dc2626)',
          color:'white',
          borderRadius:'12px',
          boxShadow:'0 8px 24px rgba(0,0,0,0.5)',
          display:'flex',
          alignItems:'center',
          gap:'12px',
          fontSize:'14px',
          fontWeight:'600',
          animation:'slideIn 0.3s ease-out',
          maxWidth:'90vw'
        }}>
          {notification.type === 'success' ? <CheckCircle size={20} /> : <XCircle size={20} />}
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="header">
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
            <div style={{
              width:'40px',
              height:'40px',
              background:'linear-gradient(135deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%)',
              borderRadius:'10px',
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              fontSize:'18px',
              fontWeight:'700',
              color:'white',
              boxShadow:'0 4px 12px rgba(59, 130, 246, 0.5)',
              flexShrink:0
            }}>
              4V
            </div>
            <div>
              <h1 style={{
                margin:0,
                fontSize:'clamp(20px, 5vw, 28px)',
                fontWeight:'700',
                background:'linear-gradient(135deg, #e2e8f0, #94a3b8)',
                WebkitBackgroundClip:'text',
                WebkitTextFillColor:'transparent',
                backgroundClip:'text'
              }}>
                Four Vision
              </h1>
              <p style={{margin:'4px 0 0 0',fontSize:'clamp(11px, 2.5vw, 13px)',color:'#64748b',fontWeight:'500'}}>
                BSC Token Analysis
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="nav-tabs" style={{
        display:'grid',
        gridTemplateColumns:'repeat(4, 1fr)',
        gap:'8px',
        overflowX:'auto'
      }}>
        <button
          className={activeTab === 'analyze' ? 'active' : ''}
          onClick={() => setActiveTab('analyze')}
          style={{minWidth:'80px'}}
        >
          <BarChart3 size={18} />
          <span style={{fontSize:'clamp(12px, 2.5vw, 14px)'}}>Analyze</span>
        </button>
        <button
          className={activeTab === 'watchlist' ? 'active' : ''}
          onClick={() => setActiveTab('watchlist')}
          style={{minWidth:'80px'}}
        >
          <List size={18} />
          <span style={{fontSize:'clamp(12px, 2.5vw, 14px)'}}>List ({watchlist.length})</span>
        </button>
        <button
          className={activeTab === 'compare' ? 'active' : ''}
          onClick={() => setActiveTab('compare')}
          style={{minWidth:'80px'}}
        >
          <GitCompare size={18} />
          <span style={{fontSize:'clamp(12px, 2.5vw, 14px)'}}>Compare</span>
        </button>
        <button
          className={activeTab === 'ai' ? 'active' : ''}
          onClick={() => setActiveTab('ai')}
          style={{minWidth:'80px'}}
        >
          <MessageSquare size={18} />
          <span style={{fontSize:'clamp(12px, 2.5vw, 14px)'}}>AI</span>
        </button>
      </div>

      {/* Content Area */}
      <div className="content">
        {activeTab === 'analyze' && (
          <div style={{maxWidth:'900px',margin:'0 auto',padding:'0 16px'}}>
            <div style={{
              background:'linear-gradient(135deg, #1a2332 0%, #0f1729 100%)',
              padding:'clamp(20px, 5vw, 32px)',
              borderRadius:'16px',
              marginBottom:'24px',
              border:'1px solid #1e293b',
              boxShadow:'0 8px 32px rgba(0,0,0,0.5)'
            }}>
              <h2 style={{
                margin:'0 0 8px 0',
                color:'#e2e8f0',
                fontSize:'clamp(20px, 5vw, 24px)',
                fontWeight:'700'
              }}>
                Analyze BSC Token
              </h2>
              <p style={{
                margin:'0 0 20px 0',
                color:'#94a3b8',
                fontSize:'clamp(13px, 3vw, 14px)',
                lineHeight:'1.6'
              }}>
                Enter token address and optional website URL
              </p>

              <input
                type="text"
                placeholder="Token Address (0x...)"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
                style={{
                  width:'100%',
                  padding:'14px 16px',
                  marginBottom:'12px',
                  border:'2px solid #1e293b',
                  borderRadius:'10px',
                  fontSize:'14px',
                  background:'#0a0e27',
                  color:'#e2e8f0',
                  outline:'none',
                  boxSizing:'border-box'
                }}
              />

              <input
                type="text"
                placeholder="Website URL (optional)"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
                style={{
                  width:'100%',
                  padding:'14px 16px',
                  marginBottom:'16px',
                  border:'2px solid #1e293b',
                  borderRadius:'10px',
                  fontSize:'14px',
                  background:'#0a0e27',
                  color:'#e2e8f0',
                  outline:'none',
                  boxSizing:'border-box'
                }}
              />

              <button
                onClick={() => handleAnalyze()}
                disabled={loading}
                style={{
                  width:'100%',
                  padding:'16px',
                  background: loading ? '#475569' : 'linear-gradient(135deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%)',
                  color:'white',
                  border:'none',
                  borderRadius:'10px',
                  fontSize:'15px',
                  fontWeight:'700',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: loading ? 'none' : '0 8px 24px rgba(59, 130, 246, 0.5)'
                }}
              >
                {loading ? 'Analyzing...' : 'Analyze Token'}
              </button>
            </div>

            {error && (
              <div style={{
                padding:'16px',
                background:'linear-gradient(135deg, rgba(239,68,68,0.1), rgba(239,68,68,0.05))',
                color:'#ef4444',
                borderRadius:'10px',
                marginBottom:'20px',
                fontSize:'14px',
                fontWeight:'600',
                border:'1px solid rgba(239,68,68,0.2)',
                display:'flex',
                alignItems:'center',
                gap:'10px',
                margin:'0 16px 20px 16px'
              }}>
                <span>⚠️</span>
                {error}
              </div>
            )}

            {result && (
              <TokenCard
                data={result}
                onAddToWatchlist={handleAddToWatchlist}
              />
            )}
          </div>
        )}

        {activeTab === 'watchlist' && (
          <Watchlist
            watchlist={watchlist}
            onRemove={handleRemoveFromWatchlist}
            onAnalyze={handleWatchlistAnalyze}
          />
        )}

        {activeTab === 'compare' && (
          <CompareTokens />
        )}

        {activeTab === 'ai' && (
          <AIChat tokenData={result} />
        )}
      </div>

      {/* Animations */}
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        @media (max-width: 768px) {
          .app-container {
            padding: 0;
          }
          .header {
            padding: 16px;
          }
          .nav-tabs {
            padding: 12px;
            gap: 6px;
          }
          .nav-tabs button {
            padding: 10px 8px;
            font-size: 12px;
          }
          .content {
            padding: 12px;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
