'use client';

import Link from 'next/link';
import {RotateCcw, SlidersHorizontal} from 'lucide-react';
import {useRouter} from 'next/navigation';
import {useState, useTransition} from 'react';
import {SelectControl} from '@/components/select-control';
import type {Filters} from '@/components/filters';
import type {Account, Setup, Strategy, Trade} from '@/lib/types';

export function FilterBar({action, filters, accounts, strategies, setups, trades, tradeMode = false}: {action: string; filters: Filters; accounts: Account[]; strategies: Strategy[]; setups: Setup[]; trades: Trade[]; tradeMode?: boolean}) {
  const router = useRouter();
  const sessions = [...new Set(trades.map(t => t.session).filter((session): session is string => !!session))];
  const assets = [...new Set(trades.map(t => t.asset_class))];
  const advancedKeys = new Set(['from', 'to', 'symbol', 'asset', 'strategy', 'setup', 'session', 'direction', 'preset', 'q', 'result', 'sort']);
  const activeCount = Object.entries(filters).filter(([key, value]) => value && advancedKeys.has(key)).length;
  const [open, setOpen] = useState(activeCount > 0);
  const [isPending, startTransition] = useTransition();
  const controlId = action.slice(1);

  const changeAccount = (accountId: string) => {
    const query = new URLSearchParams(window.location.search);
    if (accountId) query.set('account', accountId);
    else query.delete('account');
    query.delete('page');
    const nextUrl = query.size ? `${action}?${query.toString()}` : action;
    startTransition(() => router.replace(nextUrl, {scroll: false}));
  };

  return <form action={action} className="filter-panel">
    <div className="filter-toolbar">
      <div className="filter-toolbar-copy"><strong>Filter view</strong><small>Refine the data in this workspace</small></div>
      <div className={`filter-toolbar-actions${isPending ? ' is-loading' : ''}`} aria-busy={isPending}>
        <label className="sr-only" htmlFor={`${controlId}-account-filter`}>Filter by account</label>
        <SelectControl
          key={filters.account ?? 'all'}
          className="filter-account-select"
          id={`${controlId}-account-filter`}
          aria-label="Filter by account"
          name="account"
          defaultValue={filters.account ?? ''}
          disabled={isPending}
          onChange={event => changeAccount(event.currentTarget.value)}
        >
          <option value="">All Accounts</option>
          {accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
        </SelectControl>
        <button
          className={`button filter-toggle${open ? ' is-open' : ''}`}
          type="button"
          aria-controls={`${controlId}-advanced-filters`}
          aria-expanded={open}
          aria-label={open ? 'Close filters' : 'Open filters'}
          title={open ? 'Close filters' : 'Open filters'}
          disabled={isPending}
          onClick={() => setOpen(value => !value)}
        >
          <SlidersHorizontal aria-hidden="true" />
          {activeCount > 0 && <span className="filter-toggle-count">{activeCount}</span>}
        </button>
        <span className="sr-only" aria-live="polite">{isPending ? 'Updating account data' : ''}</span>
      </div>
    </div>
    <div className="filters" id={`${controlId}-advanced-filters`} hidden={!open}>
      {tradeMode && <label className="filter-control filter-search"><span className="filter-label">Search</span><input aria-label="Search trades" className="input" name="q" placeholder="Symbol, thesis, or notes" defaultValue={filters.q} /></label>}
      <label className="filter-control"><span className="filter-label">Period</span><SelectControl aria-label="Date preset" name="preset" defaultValue={filters.preset ?? ''}><option value="">All time</option><option value="today">Today</option><option value="week">This week</option><option value="month">This month</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="year">This year</option></SelectControl></label>
      <label className="filter-control"><span className="filter-label">From</span><input aria-label="From date" className="input" type="date" name="from" defaultValue={filters.from} /></label>
      <label className="filter-control"><span className="filter-label">To</span><input aria-label="To date" className="input" type="date" name="to" defaultValue={filters.to} /></label>
      <label className="filter-control"><span className="filter-label">Symbol</span><input aria-label="Symbol" className="input" name="symbol" placeholder="e.g. NQ" defaultValue={filters.symbol} /></label>
      <label className="filter-control"><span className="filter-label">Asset</span><SelectControl aria-label="Asset class" name="asset" defaultValue={filters.asset ?? ''}><option value="">All assets</option>{assets.map(asset => <option key={asset}>{asset}</option>)}</SelectControl></label>
      <label className="filter-control"><span className="filter-label">Strategy</span><SelectControl aria-label="Strategy" name="strategy" defaultValue={filters.strategy ?? ''}><option value="">All strategies</option>{strategies.map(strategy => <option key={strategy.id} value={strategy.id}>{strategy.name}</option>)}</SelectControl></label>
      <label className="filter-control"><span className="filter-label">Setup</span><SelectControl aria-label="Setup" name="setup" defaultValue={filters.setup ?? ''}><option value="">All setups</option>{setups.map(setup => <option key={setup.id} value={setup.id}>{setup.name}</option>)}</SelectControl></label>
      <label className="filter-control"><span className="filter-label">Session</span><SelectControl aria-label="Session" name="session" defaultValue={filters.session ?? ''}><option value="">All sessions</option>{sessions.map(session => <option key={session}>{session}</option>)}</SelectControl></label>
      <label className="filter-control"><span className="filter-label">Direction</span><SelectControl aria-label="Direction" name="direction" defaultValue={filters.direction ?? ''}><option value="">Both sides</option><option>LONG</option><option>SHORT</option></SelectControl></label>
      {tradeMode && <>
        <label className="filter-control"><span className="filter-label">Result</span><SelectControl aria-label="Result" name="result" defaultValue={filters.result ?? ''}><option value="">All results</option><option value="WIN">Wins</option><option value="LOSS">Losses</option><option value="BE">Breakeven</option></SelectControl></label>
        <label className="filter-control"><span className="filter-label">Sort</span><SelectControl aria-label="Sort" name="sort" defaultValue={filters.sort ?? ''}><option value="">Newest first</option><option value="oldest">Oldest first</option><option value="pnl">Highest P&amp;L</option></SelectControl></label>
      </>}
      <button className="button primary filter-submit">Apply filters</button>
      {activeCount > 0 && <Link href={action} className="filter-reset"><RotateCcw aria-hidden="true" /> Reset</Link>}
    </div>
  </form>;
}
