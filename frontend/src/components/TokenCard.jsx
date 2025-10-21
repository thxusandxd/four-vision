import React, { useState } from 'react';
import { ExternalLink, Copy, Check, TrendingUp, TrendingDown, Plus } from 'lucide-react';

function TokenCard({ data, onAddToWatchlist }) {
  const [copied, setCopied] = useState(false);

  if (!data || !data.buyScore || !data.info) {
    return (
      <div style={{background:'#111111',padding:'40px 20px',borderRadius:'12px',textAlign:'center',border:'1px solid #222222',margin:'0 16px'}}>
        <div style={{fontSize:'14px',color:'#666666'}}>Loading token data...</div>
      </div>
    );
  }

  const { info, price, buyScore, data: tokenData } = data;
  const verdictColor = buyScore.verdict === 'Buy' ? '#10b981' : buyScore.verdict === 'Watch' ? '#f59e0b' : '#ef4444';
  const priceChange = tokenData?.gmgn?.price_change_24h || 0;
  const marketCap = tokenData?.gmgn?.market_cap || 0;
  const liquidity = tokenData?.gmgn?.liquidityUsd || 0;
  const volume24h = tokenData?.gmgn?.volume_24h || 0;

  const formatNumber = (num) => {
    if (!num || num === 0) return 'N/A';
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
    return `$${num.toFixed(2)}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(info.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback для мобильных браузеров
      const textArea = document.createElement('textarea');
      textArea.value = info.address;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err2) {
        console.error('Copy failed:', err2);
      }
      
      document.body.removeChild(textArea);
    }
  };

  return (
    <div style={{
      background:'#111111',
      borderRadius:'16px',
      padding:'clamp(20px, 5vw, 32px)',
      border:'1px solid #222222',
      boxShadow:'0 8px 32px rgba(0,0,0,0.8)',
      position:'relative',
      overflow:'hidden',
      margin:'0 16px'
    }}>
      <div style={{position:'absolute',top:0,left:0,right:0,height:'4px',background:`linear-gradient(90deg, ${verdictColor}, transparent)`}}></div>

      {/* Header - Mobile Optimized */}
      <div style={{
        display:'flex',
        flexDirection:'column',
        gap:'16px',
        marginBottom:'24px'
      }}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'start'}}>
          <div style={{flex:1,minWidth:0}}>
            <h2 style={{
              margin:0,
              fontSize:'clamp(20px, 5vw, 28px)',
              color:'#ffffff',
              fontWeight:'700',
              wordBreak:'break-word'
            }}>
              {info.name}
            </h2>
            <div style={{display:'flex',alignItems:'center',gap:'10px',marginTop:'8px',flexWrap:'wrap'}}>
              <span style={{fontSize:'clamp(16px, 4vw, 18px)',color:'#666666',fontWeight:'600'}}>
                ${info.symbol}
              </span>
              <button 
                onClick={handleCopy} 
                style={{
                  display:'flex',
                  alignItems:'center',
                  gap:'6px',
                  padding:'6px 10px',
                  background:'#1a1a1a',
                  border:'1px solid #333333',
                  borderRadius:'6px',
                  color:'#a0a0a0',
                  fontSize:'11px',
                  cursor:'pointer',
                  whiteSpace:'nowrap'
                }}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span style={{display:'inline-block',maxWidth:'80px',overflow:'hidden',textOverflow:'ellipsis'}}>
                  {copied ? 'Copied!' : (info.address ? info.address.slice(0, 6) + '...' + info.address.slice(-4) : 'N/A')}
                </span>
              </button>
            </div>
          </div>

          {/* Score Circle */}
          <div style={{textAlign:'center',flexShrink:0,marginLeft:'12px'}}>
            <div style={{
              width:'clamp(80px, 20vw, 100px)',
              height:'clamp(80px, 20vw, 100px)',
              borderRadius:'50%',
              background:`conic-gradient(${verdictColor} ${buyScore.score}%, #1a1a1a 0)`,
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              boxShadow:`0 4px 16px ${verdictColor}40`
            }}>
              <div style={{
                width:'calc(100% - 16px)',
                height:'calc(100% - 16px)',
                borderRadius:'50%',
                background:'#111111',
                display:'flex',
                flexDirection:'column',
                alignItems:'center',
                justifyContent:'center'
              }}>
                <div style={{fontSize:'clamp(24px, 6vw, 32px)',fontWeight:'700',color:verdictColor}}>
                  {buyScore.score}
                </div>
                <div style={{fontSize:'9px',color:'#666666',fontWeight:'600',textTransform:'uppercase'}}>
                  Score
                </div>
              </div>
            </div>
            <div style={{
              marginTop:'8px',
              padding:'6px 12px',
              background:verdictColor,
              color:'#ffffff',
              borderRadius:'6px',
              fontSize:'12px',
              fontWeight:'700',
              textTransform:'uppercase'
            }}>
              {buyScore.verdict}
            </div>
          </div>
        </div>
      </div>

      {/* Price Info */}
      <div style={{background:'#0a0a0a',padding:'16px',borderRadius:'12px',marginBottom:'20px',border:'1px solid #1a1a1a'}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr auto',gap:'16px',alignItems:'center'}}>
          <div>
            <div style={{fontSize:'11px',color:'#666666',marginBottom:'4px'}}>Current Price</div>
            <div style={{fontSize:'clamp(18px, 5vw, 24px)',fontWeight:'700',color:'#ffffff',wordBreak:'break-all'}}>
              ${price.toFixed(8)}
            </div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:'11px',color:'#666666',marginBottom:'4px'}}>24h</div>
            <div style={{display:'flex',alignItems:'center',gap:'4px',fontSize:'clamp(16px, 4vw, 20px)',fontWeight:'700',color:priceChange >= 0 ? '#10b981' : '#ef4444',justifyContent:'flex-end'}}>
              {priceChange >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              <span>{priceChange > 0 ? '+' : ''}{priceChange.toFixed(2)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bundle and Sniper - Mobile Optimized */}
      <div style={{
        display:'grid',
        gridTemplateColumns:'1fr 1fr',
        gap:'12px',
        marginBottom:'20px'
      }}>
        <div style={{background:'#0a0a0a',padding:'14px',borderRadius:'10px',border:'1px solid #1a1a1a'}}>
          <div style={{fontSize:'11px',color:'#94a3b8',marginBottom:'6px',fontWeight:'600'}}>
            Bundled
          </div>
          {tokenData?.gmgn?.bundled ? (
            <div style={{
              color:'#ef4444',
              fontWeight:'700',
              fontSize:'14px',
              background:'#ef444420',
              padding:'6px 10px',
              borderRadius:'6px',
              border:'1px solid #ef444440',
              display:'inline-block'
            }}>
              ⚠️ Yes
            </div>
          ) : (
            <div style={{
              color:'#10b981',
              fontWeight:'700',
              fontSize:'14px',
              background:'#10b98120',
              padding:'6px 10px',
              borderRadius:'6px',
              border:'1px solid #10b98140',
              display:'inline-block'
            }}>
              ✓ No
            </div>
          )}
        </div>
        
        <div style={{background:'#0a0a0a',padding:'14px',borderRadius:'10px',border:'1px solid #1a1a1a'}}>
          <div style={{fontSize:'11px',color:'#94a3b8',marginBottom:'6px',fontWeight:'600'}}>
            Snipers
          </div>
          <div style={{
            fontSize:'clamp(20px, 5vw, 24px)',
            fontWeight:'700',
            color: (tokenData?.gmgn?.snipers || 0) === 0 ? '#10b981' : 
                   (tokenData?.gmgn?.snipers || 0) < 5 ? '#f59e0b' : '#ef4444'
          }}>
            {tokenData?.gmgn?.snipers || 0}
          </div>
        </div>
      </div>

      {/* Market Stats - Mobile Optimized */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(100px, 1fr))',gap:'12px',marginBottom:'20px'}}>
        <div style={{background:'#0a0a0a',padding:'14px',borderRadius:'10px',border:'1px solid #1a1a1a'}}>
          <div style={{fontSize:'11px',color:'#666666',marginBottom:'4px'}}>Market Cap</div>
          <div style={{fontSize:'clamp(14px, 4vw, 18px)',fontWeight:'700',color:'#ffffff'}}>
            {formatNumber(marketCap)}
          </div>
        </div>
        <div style={{background:'#0a0a0a',padding:'14px',borderRadius:'10px',border:'1px solid #1a1a1a'}}>
          <div style={{fontSize:'11px',color:'#666666',marginBottom:'4px'}}>Liquidity</div>
          <div style={{fontSize:'clamp(14px, 4vw, 18px)',fontWeight:'700',color:'#ffffff'}}>
            {formatNumber(liquidity)}
          </div>
        </div>
        <div style={{background:'#0a0a0a',padding:'14px',borderRadius:'10px',border:'1px solid #1a1a1a'}}>
          <div style={{fontSize:'11px',color:'#666666',marginBottom:'4px'}}>24h Vol</div>
          <div style={{fontSize:'clamp(14px, 4vw, 18px)',fontWeight:'700',color:'#ffffff'}}>
            {formatNumber(volume24h)}
          </div>
        </div>
      </div>

      {/* Score Breakdown - Mobile Fixed */}
      <div style={{background:'#0a0a0a',padding:'16px',borderRadius:'12px',marginBottom:'20px',border:'1px solid #1a1a1a'}}>
        <h3 style={{margin:'0 0 14px 0',fontSize:'15px',color:'#ffffff',fontWeight:'700'}}>
          Score Breakdown
        </h3>
        <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
          {/* GMGN */}
          <div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:'6px'}}>
              <span style={{color:'#a0a0a0',fontSize:'13px'}}>GMGN</span>
              <span style={{fontSize:'14px',fontWeight:'700',color:'#3b82f6'}}>
                {buyScore.breakdown.gmgn}/40
              </span>
            </div>
            <div style={{height:'6px',background:'#1a1a1a',borderRadius:'3px',overflow:'hidden'}}>
              <div style={{
                height:'100%',
                width:`${(buyScore.breakdown.gmgn/40)*100}%`,
                background:'linear-gradient(90deg, #3b82f6, #6366f1)',
                borderRadius:'3px'
              }}></div>
            </div>
          </div>

          {/* Website */}
          <div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:'6px'}}>
              <span style={{color:'#a0a0a0',fontSize:'13px'}}>Website</span>
              <span style={{fontSize:'14px',fontWeight:'700',color:'#8b5cf6'}}>
                {buyScore.breakdown.website}/30
              </span>
            </div>
            <div style={{height:'6px',background:'#1a1a1a',borderRadius:'3px',overflow:'hidden'}}>
              <div style={{
                height:'100%',
                width:`${(buyScore.breakdown.website/30)*100}%`,
                background:'linear-gradient(90deg, #8b5cf6, #a855f7)',
                borderRadius:'3px'
              }}></div>
            </div>
          </div>

          {/* Buyback */}
          <div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:'6px'}}>
              <span style={{color:'#a0a0a0',fontSize:'13px'}}>Buyback</span>
              <span style={{fontSize:'14px',fontWeight:'700',color:'#10b981'}}>
                {buyScore.breakdown.buyback}/30
              </span>
            </div>
            <div style={{height:'6px',background:'#1a1a1a',borderRadius:'3px',overflow:'hidden'}}>
              <div style={{
                height:'100%',
                width:`${(buyScore.breakdown.buyback/30)*100}%`,
                background:'linear-gradient(90deg, #10b981, #059669)',
                borderRadius:'3px'
              }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons - Mobile Optimized */}
      <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
        <button 
          onClick={onAddToWatchlist} 
          style={{
            flex:1,
            minWidth:'150px',
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            gap:'8px',
            padding:'14px 16px',
            background:'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            color:'#ffffff',
            border:'none',
            borderRadius:'10px',
            fontSize:'14px',
            fontWeight:'700',
            cursor:'pointer',
            boxShadow:'0 6px 20px rgba(59,130,246,0.4)',
            touchAction:'manipulation'
          }}
        >
          <Plus size={18} />
          <span>Add to Watchlist</span>
        </button>
        <button 
          onClick={() => window.open(`https://bscscan.com/address/${info.address}`, '_blank')} 
          style={{
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            padding:'14px 20px',
            background:'#1a1a1a',
            color:'#ffffff',
            border:'1px solid #333333',
            borderRadius:'10px',
            fontSize:'15px',
            fontWeight:'600',
            cursor:'pointer',
            touchAction:'manipulation'
          }}
        >
          <ExternalLink size={18} />
        </button>
      </div>
    </div>
  );
}

export default TokenCard;
