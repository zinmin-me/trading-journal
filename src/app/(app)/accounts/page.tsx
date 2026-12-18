import Decimal from 'decimal.js';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {Activity, ArrowRight, ChartNoAxesCombined, Pencil, TrendingUp, Wallet} from 'lucide-react';
import {getContext, getTrades} from '@/lib/data';
import {metrics} from '@/lib/finance';
import {money, number} from '@/lib/format';
import {Empty, PageHead, Pnl} from '@/components/ui';

export default async function Accounts({searchParams}: {searchParams: Promise<{add?: string; edit?: string}>}) {
  const params = await searchParams;
  if (params.add === '1') redirect('/accounts/new');
  if (params.edit) redirect(`/accounts/${params.edit}/edit`);

  const [context, trades] = await Promise.all([getContext(), getTrades()]);
  const accountViews = context.accounts
    .map(account => {
      const performance = metrics(trades.filter(trade => trade.account_id === account.id));
      const startingBalance = new Decimal(account.starting_balance);
      const equity = startingBalance.plus(performance.netPnl);
      const returnPercent = startingBalance.isZero() ? null : new Decimal(performance.netPnl).div(startingBalance).mul(100).toString();
      return {account, performance, equity: equity.toString(), returnPercent};
    })
    .sort((a, b) => Number(b.account.status === 'ACTIVE') - Number(a.account.status === 'ACTIVE'));
  const activeAccounts = accountViews.filter(({account}) => account.status === 'ACTIVE').length;
  const closedTrades = accountViews.reduce((total, {performance}) => total + performance.total, 0);
  const wins = accountViews.reduce((total, {performance}) => total + performance.wins, 0);
  const portfolioWinRate = closedTrades ? wins / closedTrades * 100 : 0;
  const profitableAccounts = accountViews.filter(({performance}) => new Decimal(performance.netPnl).gt(0)).length;
  const currencies = new Set(context.accounts.map(account => account.currency)).size;

  return <div className="accounts-page">
    <PageHead eyebrow="Accounts" title="Trading accounts" description="See capital, performance, and account health in one focused workspace." action="Add account" href="/accounts/new" />

    {accountViews.length ? <>
      <section className="panel account-overview" aria-label="Account portfolio overview">
        <div className="account-overview-primary">
          <span className="account-overview-icon" aria-hidden="true"><Wallet /></span>
          <div>
            <span>Trading portfolio</span>
            <strong>{accountViews.length}</strong>
            <small>{activeAccounts} active · {currencies} {currencies === 1 ? 'currency' : 'currencies'} tracked</small>
          </div>
        </div>
        <div className="account-overview-metrics">
          <div><span aria-hidden="true"><Activity /></span><p>Active accounts<small>Ready for new trades</small></p><strong>{activeAccounts}</strong></div>
          <div><span aria-hidden="true"><ChartNoAxesCombined /></span><p>Closed trades<small>Across all accounts</small></p><strong>{closedTrades}</strong></div>
          <div><span aria-hidden="true"><TrendingUp /></span><p>Portfolio win rate<small>{wins} winning trades</small></p><strong>{number(portfolioWinRate, 1)}%</strong></div>
          <div><span aria-hidden="true"><Wallet /></span><p>Profitable accounts<small>Positive net P&amp;L</small></p><strong>{profitableAccounts}</strong></div>
        </div>
      </section>

      <div className="account-section-head section-gap">
        <div><span>Account performance</span><h2>Your trading accounts</h2></div>
        <small>{accountViews.length} total</small>
      </div>

      <div className="accounts-grid">
        {accountViews.map(({account, performance, equity, returnPercent}) => {
          const returnValue = Number(returnPercent ?? 0);
          const returnTone = returnValue > 0 ? 'positive' : returnValue < 0 ? 'negative' : 'neutral';

          return <article className={`panel account-card is-${returnTone}${account.status === 'ARCHIVED' ? ' is-archived' : ''}`} key={account.id}>
            <header className="account-card-head">
              <span className="account-card-icon" aria-hidden="true"><Wallet /></span>
              <div>
                <span>{account.account_type}</span>
                <h2>{account.name}</h2>
              </div>
              <span className={`account-status ${account.status === 'ACTIVE' ? 'active' : ''}`}><i />{account.status === 'ACTIVE' ? 'Active' : 'Archived'}</span>
            </header>

            <div className="account-card-meta">
              <span>{account.broker || 'Broker not set'}</span>
              <strong>{account.currency}</strong>
            </div>

            <div className="account-equity">
              <div>
                <span>Derived equity</span>
                <strong>{money(equity, account.currency)}</strong>
                <small>Starting balance + closed P&amp;L</small>
              </div>
              <div className={`account-return ${returnTone}`}>
                <Activity aria-hidden="true" />
                <strong>{returnPercent == null ? '—' : `${returnValue > 0 ? '+' : ''}${number(returnPercent, 2)}%`}</strong>
                <small>Account return</small>
              </div>
            </div>

            <div className="account-card-metrics">
              <div><span>Starting balance</span><strong>{money(account.starting_balance, account.currency)}</strong></div>
              <div><span>Net P&amp;L</span><strong><Pnl value={performance.netPnl} currency={account.currency} /></strong></div>
              <div><span>Closed trades</span><strong>{performance.total}</strong></div>
              <div><span>Win rate</span><strong>{number(performance.winRate, 1)}%</strong></div>
            </div>

            <footer className="account-card-footer">
              <div className="account-card-insights">
                <div><span>Profit factor</span><strong>{number(performance.profitFactor)}</strong></div>
                <div><span>Average R</span><strong>{performance.averageR ? `${number(performance.averageR)}R` : '—'}</strong></div>
                <div><span>Max drawdown</span><strong>{money(performance.maximumDrawdown, account.currency)}</strong></div>
              </div>
              <Link className="button account-edit-button" href={`/accounts/${account.id}/edit`}><Pencil aria-hidden="true" /> Edit account <ArrowRight aria-hidden="true" /></Link>
            </footer>
          </article>;
        })}
      </div>
    </> : <div className="panel"><Empty title="Build your account workspace" description="Add a trading account to track equity, performance, and risk in one place." action="Add account" href="/accounts/new" /></div>}
  </div>;
}
