import Decimal from 'decimal.js';

export type MetricTrade = {
  id?: string;
  status: string;
  net_pnl: string | null;
  r_multiple: string | null;
  outcome?: 'WIN' | 'LOSS' | 'BREAK_EVEN' | null;
  closed_at: Date | null;
  opened_at: Date;
  account_id?: string;
  symbol?: string;
  asset_class?: string;
  direction?: string;
  strategy_id?: string | null;
  setup_id?: string | null;
  session?: string | null;
};

const D = (value: Decimal.Value | null | undefined) => new Decimal(value ?? 0);
const outcomeOf = (trade: MetricTrade) => trade.outcome;

export function calculateMetrics(input: MetricTrade[]) {
  const trades = input
    .filter(trade => trade.status === 'CLOSED' && trade.outcome != null)
    .sort((a, b) => (a.closed_at?.getTime() ?? 0) - (b.closed_at?.getTime() ?? 0));
  const wins = trades.filter(trade => outcomeOf(trade) === 'WIN');
  const losses = trades.filter(trade => outcomeOf(trade) === 'LOSS');
  const breakeven = trades.filter(trade => outcomeOf(trade) === 'BREAK_EVEN').length;
  const total = trades.length;
  const sum = (items: MetricTrade[]) => Decimal.sum(0, ...items.map(trade => D(trade.net_pnl)));
  const grossProfit = sum(wins);
  const grossLoss = sum(losses);
  const net = sum(trades);
  const averageWin = wins.length ? grossProfit.div(wins.length) : null;
  const averageLoss = losses.length ? grossLoss.div(losses.length) : null;
  const rs = trades.filter(trade => trade.r_multiple != null);
  let equity = D(0);
  let peak = D(0);
  let maxDrawdown = D(0);
  let winsNow = 0;
  let lossesNow = 0;
  let maxWins = 0;
  let maxLosses = 0;
  const curve = trades.map(trade => {
    equity = equity.plus(trade.net_pnl ?? 0);
    peak = Decimal.max(peak, equity);
    const drawdown = peak.minus(equity);
    maxDrawdown = Decimal.max(maxDrawdown, drawdown);
    const outcome = outcomeOf(trade);
    if (outcome === 'WIN') {
      winsNow++;
      lossesNow = 0;
      maxWins = Math.max(maxWins, winsNow);
    } else if (outcome === 'LOSS') {
      lossesNow++;
      winsNow = 0;
      maxLosses = Math.max(maxLosses, lossesNow);
    } else {
      winsNow = lossesNow = 0;
    }
    return {date: trade.closed_at?.toISOString() ?? '', pnl: D(trade.net_pnl).toFixed(8), equity: equity.toFixed(8), drawdown: drawdown.toFixed(8)};
  });
  const sorted = [...trades].sort((a, b) => D(a.net_pnl).cmp(D(b.net_pnl)));
  const ratio = (a: Decimal, b: Decimal) => b.isZero() ? null : a.div(b).toFixed(8);

  return {
    total,
    wins: wins.length,
    losses: losses.length,
    breakeven,
    winRate: total ? D(wins.length).div(total).mul(100).toFixed(2) : '0.00',
    lossRate: total ? D(losses.length).div(total).mul(100).toFixed(2) : '0.00',
    grossProfit: grossProfit.toFixed(8),
    grossLoss: grossLoss.toFixed(8),
    netPnl: net.toFixed(8),
    averageWin: averageWin?.toFixed(8) ?? null,
    averageLoss: averageLoss?.toFixed(8) ?? null,
    averageTrade: total ? net.div(total).toFixed(8) : null,
    payoffRatio: averageWin && averageLoss ? ratio(averageWin, averageLoss.abs()) : null,
    profitFactor: ratio(grossProfit, grossLoss.abs()),
    expectancy: total ? net.div(total).toFixed(8) : null,
    averageR: rs.length ? Decimal.sum(...rs.map(trade => D(trade.r_multiple))).div(rs.length).toFixed(8) : null,
    bestTrade: sorted.at(-1)?.net_pnl ?? null,
    worstTrade: sorted[0]?.net_pnl ?? null,
    largestWin: wins.length ? Decimal.max(...wins.map(trade => D(trade.net_pnl))).toFixed(8) : null,
    largestLoss: losses.length ? Decimal.min(...losses.map(trade => D(trade.net_pnl))).toFixed(8) : null,
    consecutiveWins: maxWins,
    consecutiveLosses: maxLosses,
    currentStreak: winsNow || (lossesNow ? -lossesNow : 0),
    maximumDrawdown: maxDrawdown.toFixed(8),
    currentDrawdown: peak.minus(equity).toFixed(8),
    recoveryFactor: ratio(net, maxDrawdown),
    equity: curve,
  };
}

export function grouped(trades: MetricTrade[], key: (trade: MetricTrade) => string) {
  const map = new Map<string, MetricTrade[]>();
  for (const trade of trades) {
    const name = key(trade) || 'Unassigned';
    map.set(name, [...(map.get(name) ?? []), trade]);
  }
  return [...map].map(([name, rows]) => ({name, ...calculateMetrics(rows)})).sort((a, b) => D(b.netPnl).cmp(a.netPnl));
}
