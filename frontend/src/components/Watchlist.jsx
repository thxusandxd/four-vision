import React from 'react';
import { Trash2, RefreshCw } from 'lucide-react';

function Watchlist({ watchlist, onRemove, onAnalyze }) {
  if (!watchlist || watchlist.length === 0) {
    return (
      <div style={{
        padding:'clamp(40px, 10vw, 60px) 20px',
        textAlign:'center',
        background:'linear-gradient(135deg, #0a0e27 0%, #1a1a2e 100%)',
        borderRadius:'16px',
        border:'1px solid #222222',
        margin:'0 16px'
      }}>
        <div style={{
          fontSize:'48px',
          marginBottom:'16px',
          opacity:'0.3'
        }}>
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <h2 style={{
          color:'#e2e8f0',
          marginBottom:'12px',
          fontSize:'clamp(20px, 5vw, 24px)',
          fontWeight:'700'
        }}>
          No tokens in watchlist
        </h2>
        <p style={{
          color:'#94a3b8',
          fontSize:'clamp(14px, 3vw, 15px)',
          lineHeight:'1.6',
          maxWidth:'400px',
          margin:'0 auto'
        }}>
          Add tokens from the Analyze tab to track them here
        </p>
      </div>
    );
  }

  return (
    <div style={{padding:'clamp(16px, 4vw, 20px)',maxWidth:'1400px',margin:'0 auto'}}>
      <div style={{marginBottom:'24px',padding:'0 4px'}}>
        <h2 style={{
          margin:'0 0 8px 0',
          color:'#e2e8f0',
          fontSize:'clamp(22px, 5vw, 28px)',
          fontWeight:'700'
        }}>
          Your Watchlist ({watchlist.length})
        </h2>
        <p style={{color:'#94a3b8',fontSize:'clamp(13px, 3vw, 14px)'}}>
          Track and re-analyze your favorite tokens
        </p>
      </div>

      <div style={{
        display:'grid',
        gridTemplateColumns:'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
        gap:'clamp(16px, 4vw, 20px)'
      }}>
        {watchlist.map((token) => {
          const score = token.buyScore?.score || 0;
          const verdict = token.buyScore?.verdict || 'Watch';
          const color = verdict === 'Buy' ? '#10b981' : verdict === 'Watch' ? '#f59e0b' : '#ef4444';
          const price = token.price || 0;
          const priceChange = token.data?.gmgn?.price_change_24h || 0;

          return (
            <div 
              key={token.address} 
              style={{
                background:'linear-gradient(135deg, #111111 0%, #0a0a0a 100%)',
                padding:'clamp(18px, 5vw, 24px)',
                borderRadius:'14px',
                border:'1px solid #222222',
                boxShadow:'0 8px 24px rgba(0,0,0,0.6)',
                position:'relative',
                overflow:'hidden',
                transition:'transform 0.2s, box-shadow 0.2s'
              }}
            >
              <div style={{
                position:'absolute',
                top:0,
                left:0,
                right:0,
                height:'3px',
                background:`linear-gradient(90deg, ${color}, transparent)`
              }}></div>

              {/* Header */}
              <div style={{
                display:'flex',
                justifyContent:'space-between',
                alignItems:'start',
                marginBottom:'14px',
                gap:'12px'
              }}>
                <div style={{flex:1,minWidth:0}}>
                  <h3 style={{
                    margin:0,
                    fontSize:'clamp(17px, 4vw, 20px)',
                    color:'#ffffff',
                    fontWeight:'700',
                    marginBottom:'6px',
                    wordBreak:'break-word'
                  }}>
                    {token.info?.name || 'Unknown'}
                  </h3>
                  <p style={{
                    margin:0,
                    color:'#94a3b8',
                    fontSize:'clamp(13px, 3vw, 14px)',
                    fontWeight:'600'
                  }}>
                    ${token.info?.symbol || 'N/A'}
                  </p>
                </div>

                {/* Score Badge */}
                <div style={{
                  background:color,
                  color:'#ffffff',
                  padding:'8px 14px',
                  borderRadius:'10px',
                  fontSize:'clamp(16px, 4vw, 18px)',
                  fontWeight:'700',
                  boxShadow:`0 4px 12px ${color}40`,
                  minWidth:'55px',
                  textAlign:'center',
                  flexShrink:0
                }}>
                  {score}
                </div>
              </div>

              {/* Price Info */}
              <div style={{
                background:'#0a0a0a',
                padding:'10px 14px',
                borderRadius:'10px',
                marginBottom:'14px',
                border:'1px solid #1a1a1a'
              }}>
                <div style={{
                  display:'grid',
                  gridTemplateColumns:'1fr auto',
                  gap:'12px',
                  alignItems:'center'
                }}>
                  <div>
                    <div style={{fontSize:'10px',color:'#666666',marginBottom:'4px'}}>
                      Price
                    </div>
                    <div style={{
                      fontSize:'clamp(14px, 3.5vw, 16px)',
                      fontWeight:'700',
                      color:'#ffffff',
                      wordBreak:'break-all'
                    }}>
                      ${price.toFixed(8)}
                    </div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontSize:'10px',color:'#666666',marginBottom:'4px'}}>
                      24h
                    </div>
                    <div style={{
                      fontSize:'clamp(13px, 3vw, 14px)',
                      fontWeight:'700',
                      color: priceChange >= 0 ? '#10b981' : '#ef4444'
                    }}>
                      {priceChange > 0 ? '+' : ''}{priceChange.toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Verdict */}
              <div style={{marginBottom:'14px'}}>
                <div style={{fontSize:'11px',color:'#94a3b8',marginBottom:'6px'}}>
                  Verdict:
                </div>
                <div style={{
                  display:'inline-block',
                  padding:'6px 12px',
                  background:`${color}20`,
                  color:color,
                  borderRadius:'8px',
                  fontSize:'13px',
                  fontWeight:'700',
                  border:`1px solid ${color}40`
                }}>
                  {verdict}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{display:'flex',gap:'10px'}}>
                <button
                  onClick={() => onAnalyze(token.address)}
                  style={{
                    flex:1,
                    display:'flex',
                    alignItems:'center',
                    justifyContent:'center',
                    gap:'6px',
                    padding:'12px',
                    background:'linear-gradient(135deg, #3b82f6, #6366f1)',
                    color:'#ffffff',
                    border:'none',
                    borderRadius:'10px',
                    fontSize:'13px',
                    fontWeight:'600',
                    cursor:'pointer',
                    transition:'all 0.2s',
                    boxShadow:'0 4px 12px rgba(59,130,246,0.3)',
                    touchAction:'manipulation'
                  }}
                >
                  <RefreshCw size={14} />
                  <span>Re-analyze</span>
                </button>
                
                <button
                  onClick={() => onRemove(token.address)}
                  style={{
                    padding:'12px 16px',
                    background:'#1a1a1a',
                    color:'#ef4444',
                    border:'1px solid #ef444420',
                    borderRadius:'10px',
                    cursor:'pointer',
                    transition:'all 0.2s',
                    display:'flex',
                    alignItems:'center',
                    justifyContent:'center',
                    touchAction:'manipulation'
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Added timestamp */}
              <div style={{
                marginTop:'12px',
                paddingTop:'12px',
                borderTop:'1px solid #1a1a1a',
                fontSize:'10px',
                color:'#666666',
                textAlign:'center'
              }}>
                Added: {new Date(token.addedAt).toLocaleDateString()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Watchlist;
