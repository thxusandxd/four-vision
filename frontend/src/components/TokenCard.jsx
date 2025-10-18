import React from 'react';
import { TrendingUp, TrendingDown, CheckCircle, AlertCircle, XCircle, ExternalLink } from 'lucide-react';

function TokenCard({ tokenData, onAddToWatchlist }) {
  const { buyScore, name, symbol, address, gmgn, website, buyback } = tokenData;
  
  const getVerdictStyle = (verdict) => {
    const styles = {
      Buy: { color: '#10b981', icon: CheckCircle },
      Watch: { color: '#f59e0b', icon: AlertCircle },
      Avoid: { color: '#ef4444', icon: XCircle }
    };
    return styles[verdict] || styles.Watch;
  };

  const verdictStyle = getVerdictStyle(buyScore.verdict);
  const VerdictIcon = verdictStyle.icon;
  const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;

  return (
    <div className="token-card">
      <div className="token-header">
        <div>
          <h2>{name}</h2>
          <p className="symbol">${symbol}</p>
          <div className="address">
            <span>{shortAddress}</span>
            <a href={`https://bscscan.com/address/${address}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={16} />
            </a>
          </div>
        </div>
        <div className="score-badge">
          <div className="score-number">{buyScore.score}</div>
          <div className="score-label">Buy Score</div>
        </div>
      </div>

      <div className="verdict-section" style={{ borderLeftColor: verdictStyle.color }}>
        <VerdictIcon size={32} style={{ color: verdictStyle.color }} />
        <div>
          <h3 style={{ color: verdictStyle.color }}>{buyScore.verdict}</h3>
          <p>
            {buyScore.verdict === 'Buy' && 'Хорошие показатели, рекомендуется'}
            {buyScore.verdict === 'Watch' && 'Средние показатели, наблюдайте'}
            {buyScore.verdict === 'Avoid' && 'Плохие показатели, избегайте'}
          </p>
        </div>
      </div>

      <div className="breakdown">
        <div className="breakdown-item">
          <span>GMGN</span>
          <strong>{buyScore.breakdown.gmgn}</strong>
        </div>
        <div className="breakdown-item">
          <span>Website</span>
          <strong>{buyScore.breakdown.website}</strong>
        </div>
        <div className="breakdown-item">
          <span>Buyback</span>
          <strong>{buyScore.breakdown.buyback}</strong>
        </div>
      </div>

      <div className="metrics">
        <h3>��� GMGN Metrics</h3>
        <div className="metric-row">
          <span>Market Cap</span>
          <strong>${(gmgn.market_cap / 1000).toFixed(1)}K</strong>
        </div>
        <div className="metric-row">
          <span>Liquidity</span>
          <strong>${(gmgn.liquidity / 1000).toFixed(1)}K</strong>
        </div>
        <div className="metric-row">
          <span>24h Volume</span>
          <strong>${(gmgn.volume_24h / 1000).toFixed(1)}K</strong>
        </div>
        <div className="metric-row">
          <span>Price Change (1h)</span>
          <strong style={{ color: parseFloat(gmgn.price_change_1h) >= 0 ? '#10b981' : '#ef4444' }}>
            {parseFloat(gmgn.price_change_1h) >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {gmgn.price_change_1h}%
          </strong>
        </div>
      </div>

      {website && website.available && (
        <div className="metrics">
          <h3>��� Website Analysis</h3>
          <div className="metric-row">
            <span>SSL Certificate</span>
            <strong style={{ color: website.ssl ? '#10b981' : '#ef4444' }}>
              {website.ssl ? 'Yes' : 'No'}
            </strong>
          </div>
          <div className="metric-row">
            <span>Social Media</span>
            <strong>{website.hasSocials ? 'Found' : 'Not Found'}</strong>
          </div>
        </div>
      )}

      <button onClick={onAddToWatchlist} className="add-watchlist-btn">
        Add to Watchlist
      </button>
    </div>
  );
}

export default TokenCard;
