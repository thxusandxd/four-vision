import React, { useState, useEffect, useRef } from 'react';
import { Send, Loader2, Bot, User, Sparkles } from 'lucide-react';
import axios from 'axios';

function AIChat({ tokenData }) {
  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      content: 'Hello! I\'m your Four Vision AI assistant. Ask me about Buy Score, token analysis, risk indicators, or any crypto questions!' 
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post('/api/chat', { 
        message: userMessage, 
        tokenData 
      });
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: response.data.response,
        source: response.data.source 
      }]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error. Please try again or rephrase your question.',
        error: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    "What is Buy Score?",
    "How to analyze tokens?",
    "What are risk indicators?",
    "Explain bundling"
  ];

  const handleQuickQuestion = (question) => {
    setInput(question);
  };

  return (
    <div style={{
      padding:'clamp(16px, 4vw, 20px)',
      maxWidth:'1200px',
      margin:'0 auto'
    }}>
      {/* Header */}
      <div style={{marginBottom:'24px'}}>
        <div style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'8px'}}>
          <div style={{
            width:'clamp(36px, 8vw, 40px)',
            height:'clamp(36px, 8vw, 40px)',
            background:'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            borderRadius:'10px',
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            boxShadow:'0 4px 12px rgba(59,130,246,0.4)',
            flexShrink:0
          }}>
            <Sparkles size={20} color="white" />
          </div>
          <div>
            <h2 style={{
              margin:0,
              color:'#e2e8f0',
              fontSize:'clamp(20px, 5vw, 24px)',
              fontWeight:'700'
            }}>
              AI Assistant
            </h2>
            <p style={{
              margin:'4px 0 0 0',
              color:'#94a3b8',
              fontSize:'clamp(11px, 2.5vw, 13px)'
            }}>
              Powered by OpenAI
            </p>
          </div>
        </div>
      </div>

      {/* Token Context Card */}
      {tokenData && tokenData.info && (
        <div style={{
          background:'linear-gradient(135deg, #1a2332 0%, #0f1729 100%)',
          padding:'clamp(14px, 4vw, 16px) clamp(16px, 4vw, 20px)',
          borderRadius:'12px',
          marginBottom:'20px',
          border:'1px solid #1e293b',
          boxShadow:'0 4px 12px rgba(0,0,0,0.5)'
        }}>
          <div style={{fontSize:'11px',color:'#94a3b8',marginBottom:'8px',fontWeight:'600'}}>
            Current Token Context
          </div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'8px'}}>
            <div>
              <div style={{color:'#e2e8f0',fontWeight:'600',fontSize:'clamp(14px, 3.5vw, 15px)'}}>
                {tokenData.info.name} (${tokenData.info.symbol})
              </div>
              <div style={{color:'#64748b',fontSize:'clamp(11px, 2.5vw, 12px)',marginTop:'4px'}}>
                Buy Score: {tokenData.buyScore?.score}/100 • {tokenData.buyScore?.verdict}
              </div>
            </div>
            <div style={{
              padding:'6px 14px',
              background: tokenData.buyScore?.verdict === 'Buy' ? '#10b98120' : 
                         tokenData.buyScore?.verdict === 'Watch' ? '#f59e0b20' : '#ef444420',
              color: tokenData.buyScore?.verdict === 'Buy' ? '#10b981' : 
                    tokenData.buyScore?.verdict === 'Watch' ? '#f59e0b' : '#ef4444',
              borderRadius:'8px',
              fontWeight:'700',
              fontSize:'13px',
              flexShrink:0
            }}>
              {tokenData.buyScore?.verdict}
            </div>
          </div>
        </div>
      )}

      {/* Quick Questions - No question marks */}
      {messages.length === 1 && (
        <div style={{marginBottom:'20px'}}>
          <div style={{fontSize:'12px',color:'#94a3b8',marginBottom:'10px',fontWeight:'600'}}>
            Quick Questions:
          </div>
          <div style={{display:'flex',flexWrap:'wrap',gap:'8px'}}>
            {quickQuestions.map((q, i) => (
              <button 
                key={i} 
                onClick={() => handleQuickQuestion(q)} 
                style={{
                  padding:'8px 14px',
                  background:'#111111',
                  border:'1px solid #1e293b',
                  borderRadius:'8px',
                  fontSize:'clamp(12px, 3vw, 13px)',
                  color:'#e2e8f0',
                  cursor:'pointer',
                  transition:'all 0.2s',
                  fontWeight:'500',
                  touchAction:'manipulation'
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages Container - Wider on mobile */}
      <div style={{
        height:'clamp(400px, 60vh, 480px)',
        overflowY:'auto',
        padding:'clamp(16px, 4vw, 20px)',
        background:'linear-gradient(135deg, #0a0e27 0%, #0a0a0a 100%)',
        borderRadius:'12px',
        marginBottom:'16px',
        border:'1px solid #1e293b',
        boxShadow:'inset 0 2px 8px rgba(0,0,0,0.3)'
      }}>
        {messages.map((msg, i) => (
          <div 
            key={i} 
            style={{
              marginBottom:'16px',
              display:'flex',
              gap:'12px',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              animation: 'fadeIn 0.3s ease-in'
            }}
          >
            {msg.role === 'assistant' && (
              <div style={{
                width:'36px',
                height:'36px',
                borderRadius:'10px',
                background:'linear-gradient(135deg, #3b82f6, #6366f1)',
                display:'flex',
                alignItems:'center',
                justifyContent:'center',
                flexShrink:0,
                boxShadow:'0 4px 12px rgba(59,130,246,0.3)'
              }}>
                <Bot size={20} color="white" />
              </div>
            )}
            
            <div style={{
              maxWidth:'75%',
              padding:'14px 18px',
              borderRadius:'12px',
              background: msg.role === 'user' 
                ? 'linear-gradient(135deg, #3b82f6, #6366f1)' 
                : msg.error 
                ? '#ef444420' 
                : '#111111',
              color: msg.role === 'user' ? 'white' : '#e2e8f0',
              whiteSpace:'pre-line',
              fontSize:'14px',
              lineHeight:'1.6',
              border: msg.role === 'user' ? 'none' : '1px solid #1e293b',
              boxShadow: msg.role === 'user' 
                ? '0 4px 12px rgba(59,130,246,0.3)' 
                : '0 2px 8px rgba(0,0,0,0.3)'
            }}>
              {msg.content}
              {msg.source === 'openai' && (
                <div style={{
                  marginTop:'8px',
                  paddingTop:'8px',
                  borderTop:'1px solid #1e293b',
                  fontSize:'11px',
                  color:'#64748b',
                  fontStyle:'italic'
                }}>
                  ✨ Powered by OpenAI
                </div>
              )}
            </div>
            
            {msg.role === 'user' && (
              <div style={{
                width:'36px',
                height:'36px',
                borderRadius:'10px',
                background:'linear-gradient(135deg, #10b981, #059669)',
                display:'flex',
                alignItems:'center',
                justifyContent:'center',
                flexShrink:0,
                boxShadow:'0 4px 12px rgba(16,185,129,0.3)'
              }}>
                <User size={20} color="white" />
              </div>
            )}
          </div>
        ))}
        
        {loading && (
          <div style={{
            display:'flex',
            gap:'12px',
            alignItems:'center',
            color:'#94a3b8'
          }}>
            <div style={{
              width:'36px',
              height:'36px',
              borderRadius:'10px',
              background:'linear-gradient(135deg, #3b82f6, #6366f1)',
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              boxShadow:'0 4px 12px rgba(59,130,246,0.3)'
            }}>
              <Bot size={20} color="white" />
            </div>
            <div style={{
              padding:'14px 18px',
              background:'#111111',
              borderRadius:'12px',
              border:'1px solid #1e293b',
              display:'flex',
              alignItems:'center',
              gap:'8px'
            }}>
              <Loader2 className="spin" size={16} />
              <span style={{fontSize:'14px'}}>Thinking...</span>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{display:'flex',gap:'10px'}}>
        <input 
          type="text" 
          placeholder="Ask me anything about token analysis..." 
          value={input} 
          onChange={(e) => setInput(e.target.value)} 
          onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()} 
          disabled={loading} 
          style={{
            flex:1,
            padding:'14px 18px',
            border:'2px solid #1e293b',
            borderRadius:'12px',
            fontSize:'14px',
            background:'#0a0e27',
            color:'#e2e8f0',
            outline:'none',
            transition:'border-color 0.2s'
          }} 
          onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
          onBlur={(e) => e.target.style.borderColor = '#1e293b'}
        />
        <button 
          onClick={handleSend} 
          disabled={loading || !input.trim()} 
          style={{
            padding:'14px 24px',
            background: loading || !input.trim() 
              ? '#475569' 
              : 'linear-gradient(135deg, #3b82f6, #6366f1)',
            color:'white',
            border:'none',
            borderRadius:'12px',
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            display:'flex',
            alignItems:'center',
            gap:'8px',
            fontWeight:'600',
            fontSize:'14px',
            transition:'all 0.2s',
            boxShadow: loading || !input.trim() 
              ? 'none' 
              : '0 4px 12px rgba(59,130,246,0.4)'
          }}
        >
          {loading ? <Loader2 className="spin" size={18} /> : <Send size={18} />}
          Send
        </button>
      </div>

      {/* Animation CSS */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default AIChat;
