import {format, startOfMonth, startOfWeek, startOfYear, subDays} from 'date-fns';
import {dateKey} from '@/lib/format';
import type {Trade} from '@/lib/types';

export type Filters = {account?: string; from?: string; to?: string; symbol?: string; asset?: string; strategy?: string; setup?: string; session?: string; direction?: string; preset?: string; q?: string; result?: string; sort?: string};

export function resolveRange(f: Filters, timezone = 'UTC') {
  const today = new Date(`${dateKey(new Date().toISOString(), timezone)}T12:00:00`);
  let from = f.from, to = f.to;
  if (f.preset) {
    to = format(today, 'yyyy-MM-dd');
    if (f.preset === 'today') from = to;
    if (f.preset === 'week') from = format(startOfWeek(today), 'yyyy-MM-dd');
    if (f.preset === 'month') from = format(startOfMonth(today), 'yyyy-MM-dd');
    if (f.preset === '30') from = format(subDays(today, 29), 'yyyy-MM-dd');
    if (f.preset === '90') from = format(subDays(today, 89), 'yyyy-MM-dd');
    if (f.preset === 'year') from = format(startOfYear(today), 'yyyy-MM-dd');
  }
  return {from, to};
}

export function filtered(trades: Trade[], f: Filters, timezone = 'UTC') {
  const {from, to} = resolveRange(f, timezone);
  return trades.filter(t =>
    (!f.account || t.account_id === f.account) &&
    (!f.symbol || t.symbol.toLowerCase().includes(f.symbol.toLowerCase())) &&
    (!f.asset || t.asset_class === f.asset) &&
    (!f.strategy || t.strategy_id === f.strategy) &&
    (!f.setup || t.setup_id === f.setup) &&
    (!f.session || t.session === f.session) &&
    (!f.direction || t.direction === f.direction) &&
    (!from || dateKey(t.opened_at, timezone) >= from) &&
    (!to || dateKey(t.opened_at, timezone) <= to) &&
    (!f.q || [t.symbol, t.notes, t.trade_thesis, t.entry_reason, t.exit_reason].some(v => v?.toLowerCase().includes(f.q!.toLowerCase()))) &&
    (!f.result || t.status === 'CLOSED' && t.outcome === (f.result === 'BE' ? 'BREAK_EVEN' : f.result))
  );
}
