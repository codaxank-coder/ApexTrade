import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Trade } from './types';
import { 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  History, 
  BrainCircuit,
  Trash2,
  X,
  Loader2,
  Upload,
  Camera,
  Image as ImageIcon,
  Zap,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Settings,
  Globe,
  PlusCircle,
  LayoutDashboard,
  LineChart,
  Terminal,
  Cpu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';

// --- Types & Constants ---

interface PriceAlert {
  id: string;
  pair: string;
  targetPrice: number;
  condition: 'ABOVE' | 'BELOW';
  active: boolean;
}

interface MarketNotification {
  id: string;
  message: string;
  timestamp: Date;
}

const POPULAR_PAIRS = [
  { label: 'EUR/USD', value: 'FX:EURUSD', tp: 1.1050, sl: 1.0920 },
  { label: 'GBP/USD', value: 'FX:GBPUSD', tp: 1.2850, sl: 1.2680 },
  { label: 'USD/JPY', value: 'FX:USDJPY', tp: 152.50, sl: 149.80 },
  { label: 'AUD/USD', value: 'FX:AUDUSD', tp: 0.6750, sl: 0.6580 },
  { label: 'BTC/USDT', value: 'BINANCE:BTCUSDT', tp: 68500, sl: 63200 },
  { label: 'GOLD', value: 'OANDA:XAUUSD', tp: 2450, sl: 2380 }
];

// --- Components ---

const MarketDataWidget = ({ 
  onSelect, 
  selectedPair, 
  prices 
}: { 
  onSelect: (val: string) => void, 
  selectedPair: string,
  prices: Record<string, { price: number; change: number }>
}) => {
  return (
    <div className="futuristic-card overflow-hidden">
      <div className="flex items-center gap-2 mb-4">
        <Globe className="text-indigo-400" size={18} />
        <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Live Market Feed & Targets</h3>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {POPULAR_PAIRS.map(pair => (
          <motion.div 
            key={pair.label} 
            onClick={() => onSelect(pair.value)}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            className={`cursor-pointer p-3 rounded-2xl border transition-all ${selectedPair === pair.value ? 'bg-white/10 border-white shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'bg-white/5 border-white/5 hover:border-white/20'}`}
          >
            <div className="flex justify-between items-start mb-1">
              <p className="text-[10px] font-bold text-gray-500">{pair.label}</p>
              <span className={`text-[8px] font-bold px-1 rounded ${prices[pair.label]?.change >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                {prices[pair.label]?.change >= 0 ? '+' : ''}{prices[pair.label]?.change.toFixed(2)}%
              </span>
            </div>
            <div className="mb-2">
              <span className="text-sm font-mono font-bold">
                {prices[pair.label]?.price.toLocaleString(undefined, { minimumFractionDigits: pair.label.includes('BTC') ? 2 : pair.label.includes('GOLD') ? 2 : 5 })}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 border-t border-white/5 pt-2">
              <div>
                <p className="text-[8px] text-gray-500 uppercase">TP</p>
                <p className="text-[9px] font-mono text-emerald-400 font-bold">{pair.tp}</p>
              </div>
              <div>
                <p className="text-[8px] text-gray-500 uppercase">SL</p>
                <p className="text-[9px] font-mono text-rose-400 font-bold">{pair.sl}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const TradingViewWidget = ({ symbol }: { symbol: string }) => {
  const tvSymbol = symbol.includes(':') ? symbol.split(':')[1] : symbol.replace('/', '');
  const url = `https://s.tradingview.com/widgetembed/?frameElementId=tradingview_apex&symbol=${tvSymbol}&interval=1&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=f1f3f6&studies=MACD%40tv-basicstudies%1fRSI%40tv-basicstudies&theme=dark&style=1&timezone=Etc%2FUTC&studies_overrides=%7B%7D&overrides=%7B%7D&enabled_features=%5B%5D&disabled_features=%5B%5D&locale=en`;

  return (
    <div className="futuristic-card h-[400px] sm:h-[500px] lg:h-[600px] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="text-indigo-400" size={20} />
          <h3 className="text-lg font-bold tracking-tighter uppercase">{symbol} Real-Time Terminal</h3>
        </div>
        <div className="flex gap-2">
          <span className="px-2 py-1 bg-white/5 rounded text-[10px] font-bold text-gray-400 uppercase tracking-widest">Live Stream</span>
          <span className="px-2 py-1 bg-emerald-500/10 rounded text-[10px] font-bold text-emerald-400 uppercase tracking-widest animate-pulse">Connected</span>
        </div>
      </div>
      <div className="flex-grow w-full overflow-hidden rounded-2xl border border-white/5 bg-[#050505]">
        <iframe
          src={url}
          style={{ width: '100%', height: '100%', border: 'none' }}
          allowFullScreen
          title="TradingView Chart"
        />
      </div>
    </div>
  );
};

const ApexAnalyzer = ({ onTradeLogged }: { onTradeLogged: () => void }) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPair, setSelectedPair] = useState('FX:EURUSD');
  const [showLogForm, setShowLogForm] = useState(false);
  const [prices, setPrices] = useState<Record<string, { price: number; change: number }>>({});
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [notifications, setNotifications] = useState<MarketNotification[]>([]);
  const [showAlertModal, setShowAlertModal] = useState(false);

  // Price Simulation & Alert Checking
  useEffect(() => {
    const interval = setInterval(() => {
      setPrices(prev => {
        const next = { ...prev };
        POPULAR_PAIRS.forEach(pair => {
          const key = pair.label;
          const current = prev[key] || { price: key.includes('BTC') ? 65000 : key.includes('GOLD') ? 2400 : 1.1, change: 0 };
          const movement = (Math.random() - 0.5) * (key.includes('BTC') ? 50 : key.includes('GOLD') ? 2 : 0.0005);
          const newPrice = current.price + movement;
          next[key] = {
            price: newPrice,
            change: ((newPrice - (key.includes('BTC') ? 65000 : key.includes('GOLD') ? 2400 : 1.1)) / (key.includes('BTC') ? 65000 : key.includes('GOLD') ? 2400 : 1.1)) * 100
          };

          // Check Alerts
          alerts.forEach(alert => {
            if (alert.active && alert.pair === key) {
              const triggered = alert.condition === 'ABOVE' 
                ? newPrice >= alert.targetPrice 
                : newPrice <= alert.targetPrice;
              
              if (triggered) {
                // Trigger notification
                const newNotif: MarketNotification = {
                  id: Math.random().toString(36).substr(2, 9),
                  message: `ALERT: ${key} has reached ${alert.targetPrice.toFixed(5)} (${alert.condition})`,
                  timestamp: new Date()
                };
                setNotifications(prevNotifs => [newNotif, ...prevNotifs].slice(0, 5));
                
                // Deactivate alert to prevent multiple triggers
                setAlerts(prevAlerts => prevAlerts.map(a => a.id === alert.id ? { ...a, active: false } : a));
              }
            }
          });
        });
        return next;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [alerts]);

  const analyzeChart = async () => {
    setLoading(true);
    setAnalysis(null);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("Gemini API Key is missing in environment.");
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = "gemini-3.1-pro-preview";
      
      const currentPairLabel = POPULAR_PAIRS.find(p => p.value === selectedPair)?.label || selectedPair;

      const prompt = `
        Forex Scalper AI. Asset: ${currentPairLabel}. 1-15m Scalp.
        Analyze: Structure, Trend, S&R, RSI, MACD.
        Rules: No fluff. No disclaimers. Signal only if >60% prob.

        Output Format:
        * SIGNAL: [BUY/SELL/NO TRADE]
        * CONFIDENCE: [Low/Mod/High/Max]
        * TP/SL: [Specific Levels]
        * RISK/REWARD: [e.g. 1:2 or 1:3]
        * STRATEGIES: [Indicators used]
        * ANALYSIS: [Short, high-impact summary of market conditions and AI reasoning]
      `;

      const response = await ai.models.generateContent({
        model,
        contents: { parts: [{ text: prompt }] },
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      if (!response.text) {
        throw new Error("Model returned an empty response.");
      }

      setAnalysis(response.text);
    } catch (error: any) {
      console.error("Neural Scan Error:", error);
      setAnalysis(`Error: ${error.message || "Failed to initiate neural scan."} Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1">
          <MarketDataWidget onSelect={setSelectedPair} selectedPair={selectedPair} prices={prices} />
        </div>
        <div className="lg:w-80 space-y-4">
          <div className="futuristic-card h-full">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Zap className="text-amber-400" size={16} />
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Price Alerts</h3>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowAlertModal(true)}
                className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all"
              >
                <Plus size={14} />
              </motion.button>
            </div>
            
            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
              {alerts.length === 0 ? (
                <p className="text-[10px] text-gray-600 uppercase text-center py-4">No Active Alerts</p>
              ) : (
                alerts.map(alert => (
                  <div key={alert.id} className={`p-2 rounded-xl border flex items-center justify-between ${alert.active ? 'bg-white/5 border-white/10' : 'bg-black/40 border-white/5 opacity-50'}`}>
                    <div>
                      <p className="text-[10px] font-bold">{alert.pair}</p>
                      <p className="text-[8px] text-gray-500 uppercase">{alert.condition} {alert.targetPrice.toFixed(5)}</p>
                    </div>
                    <button 
                      onClick={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))}
                      className="p-1 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications Overlay */}
      <div className="fixed top-24 right-6 z-50 space-y-3 pointer-events-none">
        <AnimatePresence>
          {notifications.map(notif => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.9 }}
              className="pointer-events-auto bg-black border border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.2)] p-4 rounded-2xl flex items-start gap-3 max-w-xs"
            >
              <div className="p-2 bg-amber-500/20 rounded-lg">
                <Zap className="text-amber-400" size={16} />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-white leading-tight">{notif.message}</p>
                <p className="text-[8px] text-gray-500 mt-1 uppercase">{format(notif.timestamp, 'HH:mm:ss')}</p>
              </div>
              <button 
                onClick={() => setNotifications(prev => prev.filter(n => n.id !== notif.id))}
                className="text-gray-500 hover:text-white transition-colors"
              >
                <X size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Alert Creation Modal */}
      <AnimatePresence>
        {showAlertModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold uppercase tracking-tighter">Set Price Alert</h3>
                <motion.button 
                  onClick={() => setShowAlertModal(false)} 
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 hover:bg-white/5 rounded-full transition-all"
                >
                  <X size={20} />
                </motion.button>
              </div>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const newAlert: PriceAlert = {
                  id: Math.random().toString(36).substr(2, 9),
                  pair: formData.get('pair') as string,
                  targetPrice: parseFloat(formData.get('price') as string),
                  condition: formData.get('condition') as 'ABOVE' | 'BELOW',
                  active: true
                };
                setAlerts(prev => [newAlert, ...prev]);
                setShowAlertModal(false);
              }} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Asset Pair</label>
                  <select name="pair" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20">
                    {POPULAR_PAIRS.map(p => (
                      <option key={p.label} value={p.label}>{p.label}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Condition</label>
                    <select name="condition" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20">
                      <option value="ABOVE">Price Above</option>
                      <option value="BELOW">Price Below</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Target Price</label>
                    <input name="price" type="number" step="0.00001" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20" />
                  </div>
                </div>

                <motion.button 
                  type="submit" 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 glow-button text-sm mt-4"
                >
                  Activate Alert
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TradingViewWidget symbol={selectedPair} />
        </div>
        <div className="space-y-4">
          <div className="futuristic-card">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Select Asset</h3>
            <div className="grid grid-cols-2 gap-2">
              {POPULAR_PAIRS.map(pair => (
                <motion.button 
                  key={pair.value}
                  onClick={() => setSelectedPair(pair.value)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-tighter transition-all border ${selectedPair === pair.value ? 'bg-white text-black border-white shadow-[0_0_10px_white]' : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/20'}`}
                >
                  {pair.label}
                </motion.button>
              ))}
            </div>
          </div>
          
          <div className="futuristic-card">
            <div className="flex items-center gap-2 mb-4">
              <Cpu className="text-indigo-400" size={16} />
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Neural Controller</h3>
            </div>
            <p className="text-[10px] text-gray-400 mb-6 uppercase tracking-tight">
              Initiate neural scan for {POPULAR_PAIRS.find(p => p.value === selectedPair)?.label}
            </p>
            
            <motion.button 
              onClick={analyzeChart}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 glow-button text-xs"
            >
              {loading ? <Loader2 className="animate-spin" size={16} /> : <BrainCircuit size={16} />}
              {loading ? 'Scanning...' : 'Initiate Analysis'}
            </motion.button>
          </div>

          <div className="futuristic-card">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Market Sentiment</h3>
            <div className="space-y-4">
              {[
                { label: 'EUR/USD', value: 72, color: 'emerald' },
                { label: 'GBP/USD', value: 45, color: 'rose' },
                { label: 'USD/JPY', value: 58, color: 'amber' }
              ].map(item => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-tighter">
                    <span className="text-gray-400">{item.label}</span>
                    <span className={item.value > 50 ? 'text-emerald-400' : 'text-rose-400'}>{item.value}% Bullish</span>
                  </div>
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-${item.color}-500 shadow-[0_0_8px_${item.color}]`} 
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SYSTEM READY / NEURAL OUTPUT SECTION */}
      <div className="bg-black border border-white/10 rounded-3xl p-4 sm:p-8 text-white font-mono relative overflow-hidden min-h-[400px]">
        <div className="absolute top-0 right-0 p-4 opacity-5">
          <Zap size={120} />
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${loading ? 'bg-indigo-400 animate-pulse' : analysis ? 'bg-emerald-400 shadow-[0_0_10px_#10b981]' : 'bg-white/20'}`} />
              <span className="text-xs font-bold tracking-widest uppercase text-white/60 flex items-center gap-2">
                <Terminal size={14} /> System Terminal Output
              </span>
            </div>
            {analysis && !loading && (
              <motion.button 
                onClick={() => setShowLogForm(true)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-3 sm:px-4 py-1.5 bg-emerald-500/10 text-emerald-400 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-emerald-500/20 hover:bg-emerald-500/20 transition-all"
              >
                <PlusCircle size={12} /> 
                <span className="hidden sm:inline">Log Trade to Ledger</span>
                <span className="sm:hidden">Log Trade</span>
              </motion.button>
            )}
          </div>

          {analysis || loading ? (
            <div className="space-y-6">
              {loading ? (
                <div className="space-y-4 py-10">
                  <div className="flex items-center gap-4 text-indigo-400/60">
                    <Loader2 className="animate-spin" size={24} />
                    <p className="text-sm animate-pulse uppercase tracking-widest">Decoding Market...</p>
                  </div>
                  <div className="space-y-2">
                    <div className="h-1 bg-white/5 rounded w-full animate-pulse" />
                    <div className="h-1 bg-white/5 rounded w-5/6 animate-pulse" />
                    <div className="h-1 bg-white/5 rounded w-4/6 animate-pulse" />
                  </div>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {/* Fast Recognition Signal Badge */}
                  {(() => {
                    const signalMatch = analysis?.match(/SIGNAL:\s*\[?(BUY|SELL|NO TRADE)\]?/i);
                    const signal = signalMatch ? signalMatch[1].toUpperCase() : null;
                    if (!signal) return null;
                    
                    const colors = {
                      'BUY': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.2)]',
                      'SELL': 'bg-red-500/20 text-red-400 border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.2)]',
                      'NO TRADE': 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                    };
                    
                    return (
                      <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-2xl border ${colors[signal as keyof typeof colors] || colors['NO TRADE']}`}>
                        <div className={`w-3 h-3 rounded-full animate-pulse ${signal === 'BUY' ? 'bg-emerald-400' : signal === 'SELL' ? 'bg-red-400' : 'bg-amber-400'}`} />
                        <span className="text-2xl font-black tracking-tighter uppercase">{signal}</span>
                      </div>
                    );
                  })()}

                  <div className="markdown-body text-sm leading-relaxed text-white/80 border-t border-white/5 pt-6">
                    <Markdown>{analysis}</Markdown>
                  </div>
                </motion.div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center py-24 text-center space-y-6">
              <div className="p-6 bg-white/5 rounded-3xl border border-white/5">
                <Activity className="text-white/10" size={64} />
              </div>
              <div className="space-y-2">
                <p className="text-lg font-bold text-white/40 uppercase tracking-widest">System Ready</p>
                <p className="text-[10px] text-gray-600 uppercase tracking-tight">
                  Awaiting Scan Initiation
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Log Trade Modal */}
      <AnimatePresence>
        {showLogForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold uppercase tracking-tighter">Log New Trade</h3>
                <motion.button 
                  onClick={() => setShowLogForm(false)} 
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 hover:bg-white/5 rounded-full transition-all"
                >
                  <X size={20} />
                </motion.button>
              </div>
              
              <form onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const tradeData = {
                  symbol: POPULAR_PAIRS.find(p => p.value === selectedPair)?.label || selectedPair,
                  type: formData.get('type'),
                  entry_price: parseFloat(formData.get('entry_price') as string),
                  exit_price: parseFloat(formData.get('exit_price') as string),
                  quantity: parseFloat(formData.get('quantity') as string),
                  entry_date: new Date().toISOString(),
                  exit_date: new Date().toISOString(),
                  tp: parseFloat(formData.get('tp') as string) || null,
                  sl: parseFloat(formData.get('sl') as string) || null,
                  strategy: 'Apex Neural Scan',
                  notes: analysis?.substring(0, 500)
                };

                try {
                  const res = await fetch('/api/trades', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(tradeData)
                  });
                  if (res.ok) {
                    onTradeLogged();
                    setShowLogForm(false);
                  }
                } catch (err) {
                  console.error(err);
                }
              }} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Type</label>
                    <select name="type" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20">
                      <option value="LONG">LONG</option>
                      <option value="SHORT">SHORT</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Quantity</label>
                    <input name="quantity" type="number" step="0.01" defaultValue="1" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Entry Price</label>
                    <input name="entry_price" type="number" step="0.00001" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Exit Price</label>
                    <input name="exit_price" type="number" step="0.00001" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">TP (Optional)</label>
                    <input name="tp" type="number" step="0.00001" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">SL (Optional)</label>
                    <input name="sl" type="number" step="0.00001" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/20" />
                  </div>
                </div>

                <motion.button 
                  type="submit" 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 glow-button text-sm mt-4"
                >
                  Confirm Ledger Entry
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrades();
  }, []);

  const fetchTrades = async () => {
    try {
      const res = await fetch('/api/trades');
      const data = await res.json();
      setTrades(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Loader2 className="animate-spin text-white" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-[#050505]">
      {/* Navigation */}
      <nav className="sticky top-0 z-40 bg-black/80 backdrop-blur-md border-b border-white/5 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.3)]">
              <Zap className="text-black" size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tighter uppercase">Apex</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="px-3 py-1 bg-white/5 rounded-lg border border-white/10 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Neural Terminal v1.0
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 mt-8">
        <ApexAnalyzer onTradeLogged={fetchTrades} />
      </main>
    </div>
  );
}
