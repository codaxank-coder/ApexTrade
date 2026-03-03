export interface Trade {
  id: number;
  symbol: string;
  type: 'LONG' | 'SHORT';
  entry_price: number;
  exit_price: number;
  tp?: number;
  sl?: number;
  quantity: number;
  entry_date: string;
  exit_date: string;
  pnl: number;
  strategy?: string;
  notes?: string;
  created_at: string;
}

export interface TradeStats {
  totalTrades: number;
  winRate: number;
  totalPnL: number;
  avgProfit: number;
  avgLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  bestTrade: number;
  worstTrade: number;
}
