import Decimal from 'decimal.js';
import Link from 'next/link';
import {Eye} from 'lucide-react';
import {getContext, getTrades} from '@/lib/data';
import {day, number} from '@/lib/format';
import {currencyOf} from '@/lib/currency';
import {PageHead, Empty, Pnl} from '@/components/ui';
import {FilterBar} from '@/components/filter-bar';
import {filtered, type Filters} from '@/components/filters';

type Params = Filters & {page?: string};

export default async function Trades({searchParams}: {searchParams: Promise<Params>}) {
  const [ctx, all, p] = await Promise.all([getContext(), getTrades(), searchParams]);
  let rows = filtered(all, p, ctx.profile.timezone);
  if (p.sort === 'pnl') rows = [...rows].sort((a, b) => new Decimal(b.net_pnl ?? 0).cmp(a.net_pnl ?? 0));
  if (p.sort === 'oldest') rows = [...rows].reverse();

  const page = Math.max(1, Number(p.page) || 1);
  const size = 25;
  const paged = rows.slice((page - 1) * size, page * size);
  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    Object.entries(p).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    query.set('page', String(nextPage));
    return `/trades?${query}`;
  };

  return <>
    <PageHead eyebrow="Trade log" title="Trades" description="The full record of your decisions, executions, and outcomes." action="Add trade" href="/trades/new" />
    <FilterBar action="/trades" filters={p} accounts={ctx.accounts} strategies={ctx.strategies} setups={ctx.setups} trades={all} tradeMode />
    <p className="muted" style={{marginBottom: 14}}>{rows.length} trades</p>
    <div className="panel trades-panel">
      {!rows.length
        ? <Empty title="No trades found" description={all.length ? 'Try adjusting your filters to see more trades.' : 'Record a trade to start building your performance history.'} action={!all.length ? 'Add first trade' : undefined} href="/trades/new" />
        : <>
          <div className="table-wrap trade-table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Symbol</th><th>Side</th><th>Account</th><th>Setup</th><th>Entry</th><th>Exit</th><th>Net P&amp;L</th><th>R</th><th>Status</th><th>Details</th></tr></thead>
              <tbody>{paged.map(trade => <tr key={trade.id}>
                <td>{day(trade.opened_at, ctx.profile.timezone)}</td>
                <td><Link href={`/trades/${trade.id}`}><strong>{trade.symbol}</strong></Link></td>
                <td><span className={`badge ${trade.direction === 'LONG' ? 'green' : 'red'}`}>{trade.direction}</span></td>
                <td>{ctx.accounts.find(account => account.id === trade.account_id)?.name}</td>
                <td>{ctx.setups.find(setup => setup.id === trade.setup_id)?.name ?? '—'}</td>
                <td>{number(trade.entry_price)}</td>
                <td>{number(trade.exit_price)}</td>
                <td><Pnl value={trade.net_pnl} currency={currencyOf(trade, ctx.accounts, ctx.profile.default_currency)} /></td>
                <td>{trade.r_multiple ? `${number(trade.r_multiple)}R` : '—'}</td>
                <td><span className={`badge ${trade.outcome === 'WIN' ? 'green' : trade.outcome === 'LOSS' ? 'red' : trade.outcome === 'BREAK_EVEN' ? 'amber' : ''}`}>{trade.outcome === 'BREAK_EVEN' ? 'BE' : trade.outcome ?? trade.status}</span></td>
                <td><Link className="trade-detail-button" href={`/trades/${trade.id}`} aria-label={`View ${trade.symbol} trade details`}><Eye aria-hidden="true" /><span>View details</span></Link></td>
              </tr>)}</tbody>
            </table>
          </div>
          <div className="trade-mobile-list">
            {paged.map(trade => {
              const account = ctx.accounts.find(item => item.id === trade.account_id)?.name ?? 'No account';
              const setup = ctx.setups.find(item => item.id === trade.setup_id)?.name;
              return <Link className="trade-mobile-card" href={`/trades/${trade.id}`} key={trade.id} aria-label={`View ${trade.symbol} trade details`}>
                <span className="trade-mobile-card-head">
                  <span className="trade-mobile-symbol"><strong>{trade.symbol}</strong><span className={`badge ${trade.direction === 'LONG' ? 'green' : 'red'}`}>{trade.direction}</span></span>
                  <Pnl value={trade.net_pnl} currency={currencyOf(trade, ctx.accounts, ctx.profile.default_currency)} />
                </span>
                <span className="trade-mobile-meta">
                  <span>{day(trade.opened_at, ctx.profile.timezone)}</span>
                  <span>{account}</span>
                  <span>{setup ?? trade.session ?? 'No setup'}</span>
                </span>
                <span className="trade-mobile-card-foot">
                  <span className={`badge ${trade.outcome === 'WIN' ? 'green' : trade.outcome === 'LOSS' ? 'red' : trade.outcome === 'BREAK_EVEN' ? 'amber' : ''}`}>{trade.outcome === 'BREAK_EVEN' ? 'BE' : trade.outcome ?? trade.status}</span>
                  <span className="trade-mobile-detail"><Eye aria-hidden="true" /> View details</span>
                </span>
              </Link>;
            })}
          </div>
          <div className="panel-header trades-pagination">
            <small>Showing {(page - 1) * size + 1}–{Math.min(page * size, rows.length)} of {rows.length}</small>
            <div className="actions">
              {page > 1 && <Link className="button" href={pageHref(page - 1)}>Previous</Link>}
              {page * size < rows.length && <Link className="button" href={pageHref(page + 1)}>Next</Link>}
            </div>
          </div>
        </>}
    </div>
  </>;
}
