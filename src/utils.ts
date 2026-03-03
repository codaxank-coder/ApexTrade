import { Trade, TradeStats } from './types';

export function calculateStats(trades: Trade[]): TradeStats {
  if (trades.length === 0) {
    return {
      totalTrades: 0,
      winRate: 0,
      totalPnL: 0,
      avgProfit: 0,
      avgLoss: 0,
      profitFactor: 0,
      maxDrawdown: 0,
      bestTrade: 0,
      worstTrade: 0,
    };
  }

  const winningTrades = trades.filter(t => t.pnl > 0);
  const losingTrades = trades.filter(t => t.pnl <= 0);
  
  const totalPnL = trades.reduce((sum, t) => sum + t.pnl, 0);
  const totalProfit = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
  const totalLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0));

  // Calculate Max Drawdown (simplified)
  let maxPnL = 0;
  let currentPnL = 0;
  let maxDD = 0;
  
  // Sort by date to calculate drawdown correctly
  const sortedTrades = [...trades].sort((a, b) => new Date(a.exit_date).getTime() - new Date(b.exit_date).getTime());
  
  for (const trade of sortedTrades) {
    currentPnL += trade.pnl;
    if (currentPnL > maxPnL) maxPnL = currentPnL;
    const dd = maxPnL - currentPnL;
    if (dd > maxDD) maxDD = dd;
  }

  return {
    totalTrades: trades.length,
    winRate: (winningTrades.length / trades.length) * 100,
    totalPnL,
    avgProfit: winningTrades.length > 0 ? totalProfit / winningTrades.length : 0,
    avgLoss: losingTrades.length > 0 ? totalLoss / losingTrades.length : 0,
    profitFactor: totalLoss === 0 ? totalProfit : totalProfit / totalLoss,
    maxDrawdown: maxDD,
    bestTrade: Math.max(...trades.map(t => t.pnl)),
    worstTrade: Math.min(...trades.map(t => t.pnl)),
  };
}
