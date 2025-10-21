import React, { useState } from 'react';
import { Search, Loader2, X, TrendingUp, TrendingDown } from 'lucide-react';
import axios from 'axios';

function CompareTokens() {
  const [tokens, setTokens] = useState([
    { address: '', website: '' },
    { address: '', website: '' },
    { address: '', website: '' }
  ]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');

  const handleTokenChange = (index, field, value) => {
    const newTokens = [...tokens];
    newTokens[index][field] = value;
    setTokens(newTokens);
  };

  const handleCompare = async () => {
    const validTokens = tokens.filter(t => t.address.trim());

    if (validTokens.length < 2) {
      setError('Please enter at least 2 token addresses');
      return;
    }

    setLoading(true);
    setError('');
    setResults([]);

    try {
      const promises = validTokens.map(token =>
        axios.post('/api/tokens/analyze', {
          address: token.address,
          websiteUrl: token.website || undefined
        })
      );

      const responses = await Promise.all(promises);
      setResults(responses.map(r => r.data));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to compare tokens');
      console.error('Compare error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num) => {
    if (!num || num === 0) return '—';
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
    return `$${num.toFixed(2)}`;
  };

  const getVerdictColor = (verdict) => {
    if (verdict === 'Buy') return '#10b981';
    if (verdict === 'Watch') return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div style={{padding:'20px',maxWidth:'1400px',margin:'0 auto'}}>
      <div style={{marginBottom:'28px'}}>
        <h2 style={{margin:'0 0 8px 0',color:'#e2e8f0',fontSize:'28px',fontWeight:'700'}}>
          Compare Tokens
        </h2>
        <p style={{color:'#94a3b8',fontSize:'14px'}}>
          Enter 2-3 token addresses and optional website URLs to compare
        </p>
      </div>

      <div style={{display:'flex',flexDirection:'column',gap:'16px',marginBottom:'20px'}}>
        {tokens.map((token, index) => (
          <div key={index} style={{
            background:'linear-gradient(135deg, #111111 0%, #0a0a0a 100%)',
            border:'1px solid #222222',
            padding:'20px',
            borderRadius:'12px',
            boxShadow:'0 4px 12px rgba(0,0,0,0.5)'
          }}>
            <div style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'12px'}}>
              <span style={{
                fontSize:'14px',
                fontWeight:'700',
                color:'#3b82f6',
                minWidth:'70px',
                padding:'6px 12px',
                background:'#3b82f620',
                borderRadius:'6px',
                border:'1px solid #3b82f640'
              }}>
                Token {index + 1}
              </span>
              {token.address && (
                <button
                  onClick={() => handleTokenChange(index, 'address', '')}
                  style={{
                    marginLeft:'auto',
                    padding:'8px',
                    background:'#1a1a1a',
                    color:'#ef4444',
                    border:'1px solid #ef444420',
                    borderRadius:'8px',
                    cursor:'pointer',
                    display:'flex',
                    alignItems:'center',
                    transition:'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#ef444410';
                    e.currentTarget.style.borderColor = '#ef444440';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#1a1a1a';
                    e.currentTarget.style.borderColor = '#ef444420';
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <input
              type="text"
              placeholder="Contract Address (0x...)"
              value={token.address}
              onChange={(e) => handleTokenChange(index, 'address', e.target.value)}
              style={{
                width:'100%',
                padding:'12px 16px',
                border:'2px solid #1e293b',
                borderRadius:'10px',
                fontSize:'14px',
                background:'#0a0e27',
                color:'#e2e8f0',
                outline:'none',
                marginBottom:'10px',
                transition:'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = '#1e293b'}
            />
            <input
              type="text"
              placeholder="Website URL (optional)"
              value={token.website}
              onChange={(e) => handleTokenChange(index, 'website', e.target.value)}
              style={{
                width:'100%',
                padding:'12px 16px',
                border:'2px solid #1e293b',
                borderRadius:'10px',
                fontSize:'14px',
                background:'#0a0e27',
                color:'#e2e8f0',
                outline:'none',
                transition:'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = '#1e293b'}
            />
          </div>
        ))}
      </div>

      <button
        onClick={handleCompare}
        disabled={loading}
        style={{
          width:'100%',
          padding:'16px',
          background: loading ? '#475569' : 'linear-gradient(135deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%)',
          color:'white',
          border:'none',
          borderRadius:'12px',
          fontSize:'16px',
          fontWeight:'700',
          cursor: loading ? 'not-allowed' : 'pointer',
          display:'flex',
          alignItems:'center',
          justifyContent:'center',
          gap:'10px',
          marginBottom:'24px',
          boxShadow: loading ? 'none' : '0 8px 24px rgba(59,130,246,0.5)',
          transition:'all 0.3s'
        }}
      >
        {loading ? <Loader2 className="spin" size={20} /> : <Search size={20} />}
        {loading ? 'Analyzing & Comparing...' : 'Compare Tokens'}
      </button>

      {error && (
        <div style={{
          padding:'16px 20px',
          background:'linear-gradient(135deg, rgba(239,68,68,0.1), rgba(239,68,68,0.05))',
          color:'#ef4444',
          borderRadius:'12px',
          marginBottom:'24px',
          fontSize:'14px',
          fontWeight:'600',
          border:'1px solid rgba(239,68,68,0.2)',
          display:'flex',
          alignItems:'center',
          gap:'10px'
        }}>
          <span style={{fontSize:'18px'}}>⚠️</span>
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div style={{overflowX:'auto',marginTop:'24px',borderRadius:'12px',border:'1px solid #222222'}}>
          <table style={{
            width:'100%',
            minWidth:'800px',
            borderCollapse:'collapse',
            background:'#0a0a0a',
            borderRadius:'12px',
            overflow:'hidden'
          }}>
            <thead>
              <tr style={{background:'#111111',borderBottom:'2px solid #1e293b'}}>
                <th style={{
                  padding:'18px 20px',
                  textAlign:'left',
                  color:'#e2e8f0',
                  fontWeight:'700',
                  fontSize:'15px',
                  minWidth:'200px',
                  position:'sticky',
                  left:0,
                  background:'#111111',
                  zIndex:10,
                  borderRight:'1px solid #1e293b'
                }}>
                  Metric
                </th>
                {results.map((token, i) => (
                  <th key={i} style={{
                    padding:'18px 16px',
                    textAlign:'center',
                    color:'#94a3b8',
                    fontWeight:'600',
                    fontSize:'14px',
                    minWidth:'200px'
                  }}>
                    Token {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr style={{borderBottom:'1px solid #1e293b',background:'#0a0a0a'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#0a0a0a',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Name / Symbol
                </td>
                {results.map((token, i) => (
                  <td key={i} style={{padding:'16px 16px',textAlign:'center'}}>
                    <div style={{fontWeight:'600',color:'#ffffff',fontSize:'15px'}}>
                      {token.info?.name || 'Unknown'}
                    </div>
                    <div style={{fontSize:'13px',color:'#94a3b8',marginTop:'4px'}}>
                      ${token.info?.symbol || '???'}
                    </div>
                  </td>
                ))}
              </tr>

              <tr style={{background:'#111111',borderBottom:'1px solid #1e293b'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#111111',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Buy Score
                </td>
                {results.map((token, i) => {
                  const score = token.buyScore?.score || 0;
                  const verdict = token.buyScore?.verdict || 'Watch';
                  const color = getVerdictColor(verdict);
                  return (
                    <td key={i} style={{padding:'16px 16px',textAlign:'center'}}>
                      <div style={{fontSize:'36px',fontWeight:'700',color,lineHeight:'1'}}>
                        {score}
                      </div>
                      <div style={{
                        fontSize:'12px',
                        fontWeight:'700',
                        color,
                        textTransform:'uppercase',
                        letterSpacing:'1px',
                        marginTop:'8px'
                      }}>
                        {verdict}
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr style={{borderBottom:'1px solid #1e293b',background:'#0a0a0a'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#0a0a0a',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Current Price
                </td>
                {results.map((token, i) => (
                  <td key={i} style={{
                    padding:'16px 16px',
                    textAlign:'center',
                    fontSize:'14px',
                    fontWeight:'600',
                    color:'#ffffff'
                  }}>
                    ${(token.price || 0).toFixed(8)}
                  </td>
                ))}
              </tr>

              <tr style={{background:'#111111',borderBottom:'1px solid #1e293b'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#111111',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Market Cap
                </td>
                {results.map((token, i) => {
                  const mc = token.data?.gmgn?.market_cap || 0;
                  return (
                    <td key={i} style={{
                      padding:'16px 16px',
                      textAlign:'center',
                      fontSize:'16px',
                      fontWeight:'600',
                      color:'#ffffff'
                    }}>
                      {formatNumber(mc)}
                    </td>
                  );
                })}
              </tr>

              <tr style={{borderBottom:'1px solid #1e293b',background:'#0a0a0a'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#0a0a0a',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Liquidity
                </td>
                {results.map((token, i) => {
                  const liq = token.data?.gmgn?.liquidityUsd || 0;
                  return (
                    <td key={i} style={{
                      padding:'16px 16px',
                      textAlign:'center',
                      fontSize:'16px',
                      fontWeight:'600',
                      color:'#ffffff'
                    }}>
                      {formatNumber(liq)}
                    </td>
                  );
                })}
              </tr>

              <tr style={{background:'#111111',borderBottom:'1px solid #1e293b'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#111111',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  24h Volume
                </td>
                {results.map((token, i) => {
                  const vol = token.data?.gmgn?.volume_24h || 0;
                  return (
                    <td key={i} style={{
                      padding:'16px 16px',
                      textAlign:'center',
                      fontSize:'16px',
                      fontWeight:'600',
                      color:'#ffffff'
                    }}>
                      {formatNumber(vol)}
                    </td>
                  );
                })}
              </tr>

              <tr style={{borderBottom:'1px solid #1e293b',background:'#0a0a0a'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#0a0a0a',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Price Change (24h)
                </td>
                {results.map((token, i) => {
                  const change = token.data?.gmgn?.price_change_24h || 0;
                  const isPositive = change >= 0;
                  return (
                    <td key={i} style={{padding:'16px 16px',textAlign:'center'}}>
                      <div style={{
                        display:'inline-flex',
                        alignItems:'center',
                        gap:'6px',
                        color:isPositive?'#10b981':'#ef4444',
                        fontWeight:'700',
                        fontSize:'15px'
                      }}>
                        {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                        {isPositive ? '+' : ''}{change.toFixed(2)}%
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr style={{background:'#111111',borderBottom:'1px solid #1e293b'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#f59e0b',
                  position:'sticky',
                  left:0,
                  background:'#111111',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Bundled Launch
                </td>
                {results.map((token, i) => {
                  const bundled = token.data?.gmgn?.bundled;
                  return (
                    <td key={i} style={{padding:'16px 16px',textAlign:'center',fontSize:'14px'}}>
                      {bundled ? (
                        <span style={{
                          color:'#ef4444',
                          fontWeight:'700',
                          background:'#ef444420',
                          padding:'6px 12px',
                          borderRadius:'6px',
                          border:'1px solid #ef444440'
                        }}>
                          ⚠️ Yes
                        </span>
                      ) : (
                        <span style={{
                          color:'#10b981',
                          fontWeight:'700',
                          background:'#10b98120',
                          padding:'6px 12px',
                          borderRadius:'6px',
                          border:'1px solid #10b98140'
                        }}>
                          ✓ No
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr style={{borderBottom:'1px solid #1e293b',background:'#0a0a0a'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#f59e0b',
                  position:'sticky',
                  left:0,
                  background:'#0a0a0a',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Snipers Detected
                </td>
                {results.map((token, i) => {
                  const snipers = token.data?.gmgn?.snipers || 0;
                  const color = snipers === 0 ? '#10b981' : snipers < 5 ? '#f59e0b' : '#ef4444';
                  return (
                    <td key={i} style={{padding:'16px 16px',textAlign:'center'}}>
                      <span style={{
                        fontSize:'18px',
                        fontWeight:'700',
                        color,
                        background:`${color}20`,
                        padding:'6px 12px',
                        borderRadius:'6px',
                        border:`1px solid ${color}40`
                      }}>
                        {snipers}
                      </span>
                    </td>
                  );
                })}
              </tr>

              <tr style={{background:'#111111',borderBottom:'1px solid #1e293b'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#3b82f6',
                  position:'sticky',
                  left:0,
                  background:'#111111',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  GMGN/DexScreener Score
                </td>
                {results.map((token, i) => (
                  <td key={i} style={{
                    padding:'16px 16px',
                    textAlign:'center',
                    fontSize:'18px',
                    color:'#3b82f6',
                    fontWeight:'700'
                  }}>
                    {token.buyScore?.breakdown?.gmgn || 0}/40
                  </td>
                ))}
              </tr>

              <tr style={{borderBottom:'1px solid #1e293b',background:'#0a0a0a'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#8b5cf6',
                  position:'sticky',
                  left:0,
                  background:'#0a0a0a',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Website Score
                </td>
                {results.map((token, i) => {
                  const wsScore = token.buyScore?.breakdown?.website || 0;
                  return (
                    <td key={i} style={{
                      padding:'16px 16px',
                      textAlign:'center',
                      fontSize:'18px',
                      color:wsScore>0?'#8b5cf6':'#64748b',
                      fontWeight:'700'
                    }}>
                      {wsScore}/30
                    </td>
                  );
                })}
              </tr>

              <tr style={{background:'#111111'}}>
                <td style={{
                  padding:'16px 20px',
                  fontWeight:'600',
                  fontSize:'14px',
                  color:'#e2e8f0',
                  position:'sticky',
                  left:0,
                  background:'#111111',
                  zIndex:5,
                  borderRight:'1px solid #1e293b'
                }}>
                  Website Status
                </td>
                {results.map((token, i) => {
                  const ws = token.data?.website;
                  return (
                    <td key={i} style={{padding:'16px 16px',textAlign:'center',fontSize:'13px'}}>
                      {ws?.available ? (
                        <span style={{
                          color:'#10b981',
                          fontWeight:'600',
                          background:'#10b98120',
                          padding:'6px 12px',
                          borderRadius:'6px',
                          border:'1px solid #10b98140'
                        }}>
                          ✓ Available
                        </span>
                      ) : ws?.checked ? (
                        <span style={{
                          color:'#ef4444',
                          fontWeight:'600',
                          background:'#ef444420',
                          padding:'6px 12px',
                          borderRadius:'6px',
                          border:'1px solid #ef444440'
                        }}>
                          ✗ Not accessible
                        </span>
                      ) : (
                        <span style={{color:'#64748b',fontWeight:'500'}}>— Not checked</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CompareTokens;
