import type {CSSProperties} from 'react';
import {differenceInCalendarDays, format, parseISO, subDays} from 'date-fns';
import {
  Activity,
  ArrowRight,
  Flame,
  Scale,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import {Bars, LineChart} from '@/components/charts';
import {FilterBar} from '@/components/filter-bar';
import {filtered, resolveRange, type Filters} from '@/components/filters';
import {Empty, PageHead, Pnl} from '@/components/ui';
import {analysisScope, currencyOf} from '@/lib/currency';
import {getContext, getTrades} from '@/lib/data';
import {groupMetrics, metrics} from '@/lib/finance';
import {dateKey, day, money, number} from '@/lib/format';
import styles from './page.module.css';

type Tone = 'positive' | 'negative' | 'neutral';

function toneOf(value: string | number | null | undefined): Tone {
  const numeric = Number(value ?? 0);
  return numeric > 0 ? 'positive' : numeric < 0 ? 'negative' : 'neutral';
}

function periodLabel(range: {from?: string; to?: string}) {
  if (range.from && range.to) {
    if (range.from === range.to) return format(parseISO(range.from), 'MMM d, yyyy');
    return `${format(parseISO(range.from), 'MMM d')} – ${format(parseISO(range.to), 'MMM d, yyyy')}`;
  }
  if (range.from) return `Since ${format(parseISO(range.from), 'MMM d, yyyy')}`;
  if (range.to) return `Through ${format(parseISO(range.to), 'MMM d, yyyy')}`;
  return 'All-time performance';
}

function Metric({icon: Icon, label, value, note, tone = 'neutral'}: {icon: LucideIcon; label: string; value: string; note: string; tone?: Tone}) {
  return (
    <div className={styles.metric}>
      <span className={`${styles.metricIcon} ${styles[tone]}`} aria-hidden="true"><Icon /></span>
      <div className={styles.metricCopy}>
        <span>{label}</span>
        <strong className={tone === 'neutral' ? undefined : tone}>{value}</strong>
        <small>{note}</small>
      </div>
    </div>
  );
}

function Insight({icon: Icon, label, value, note, tone = 'neutral'}: {icon: LucideIcon; label: string; value: string; note?: string; tone?: Tone}) {
  return (
    <div className={styles.insight}>
      <span className={`${styles.insightIcon} ${styles[tone]}`} aria-hidden="true"><Icon /></span>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
      </div>
    </div>
  );
}

export default async function Dashboard({searchParams}: {searchParams: Promise<Filters>}) {
  const [context, allTrades, filters] = await Promise.all([getContext(), getTrades(), searchParams]);
  const scope = analysisScope(allTrades, context.accounts, context.profile.default_currency, filters.account);
  const trades = filtered(scope.trades, filters, context.profile.timezone);
  const performance = metrics(trades);
  const range = resolveRange(filters, context.profile.timezone);

  let previous: ReturnType<typeof metrics> | null = null;
  if (range.from && range.to) {
    const start = parseISO(range.from);
    const end = parseISO(range.to);
    const days = differenceInCalendarDays(end, start) + 1;
    if (days > 0) {
      const priorTrades = filtered(scope.trades, {
        ...filters,
        preset: '',
        from: format(subDays(start, days), 'yyyy-MM-dd'),
        to: format(subDays(start, 1), 'yyyy-MM-dd'),
      }, context.profile.timezone);
      const priorMetrics = metrics(priorTrades);
      if (priorMetrics.total) previous = priorMetrics;
    }
  }

  const setupPerformance = groupMetrics(trades, trade => context.setups.find(setup => setup.id === trade.setup_id)?.name ?? 'Unassigned')
    .filter(setup => setup.name !== 'Unassigned' && setup.total);
  const sessionPerformance = groupMetrics(trades, trade => trade.session ?? 'Other').filter(session => session.total);
  const bestSetup = setupPerformance[0];
  const weakestSetup = setupPerformance.length > 1 ? setupPerformance.at(-1) : null;
  const bestSession = sessionPerformance[0];
  const currency = scope.currency;
  const daily = new Map<string, number>();
  performance.equity.forEach(point => {
    const key = dateKey(point.date, context.profile.timezone);
    daily.set(key, (daily.get(key) ?? 0) + point.pnl);
  });

  const pnlTone = toneOf(performance.netPnl);
  const change = previous ? Number(performance.netPnl) - Number(previous.netPnl) : null;
  const changeTone = toneOf(change);
  const winShare = Math.min(100, Math.max(0, Number(performance.winRate)));
  const lossShare = Math.min(100 - winShare, Math.max(0, Number(performance.lossRate)));
  const recentTrades = trades.slice(0, 6);
  const accountName = (accountId: string) => context.accounts.find(account => account.id === accountId)?.name ?? 'Unknown account';
  const streak = performance.currentStreak > 0
    ? `${performance.currentStreak} win${performance.currentStreak === 1 ? '' : 's'}`
    : performance.currentStreak < 0
      ? `${-performance.currentStreak} loss${performance.currentStreak === -1 ? '' : 'es'}`
      : 'No active streak';

  return (
    <>
      <PageHead eyebrow="Overview" title="Performance dashboard" description="Your trading edge, risk, and momentum in one focused view." action="New trade" href="/trades/new" />
      <FilterBar action="/dashboard" filters={filters} accounts={context.accounts} strategies={context.strategies} setups={context.setups} trades={allTrades} />

      {scope.excluded > 0 && (
        <div className={`panel panel-pad muted ${styles.currencyNote}`}>
          Showing {currency} performance. {scope.excluded} trade{scope.excluded === 1 ? '' : 's'} in other currencies are excluded because no exchange rates are configured.
        </div>
      )}

      {!allTrades.length ? (
        <div className="panel">
          <Empty
            title="Your trading story starts here"
            description={context.accounts.length ? 'Record your first trade to see performance insights.' : 'Create an account and record your first trade to see performance insights.'}
            action={context.accounts.length ? 'Add trade' : 'Create account'}
            href={context.accounts.length ? '/trades/new' : '/accounts/new'}
          />
        </div>
      ) : (
        <div className={styles.dashboard}>
          <section className={`panel ${styles.hero} ${styles[pnlTone]}`} aria-labelledby="performance-pulse-title">
            <div className={styles.heroPrimary}>
              <div className={styles.heroLabel} id="performance-pulse-title"><Activity aria-hidden="true" /> Performance pulse</div>
              <div className={`${styles.heroValue} ${pnlTone}`}>{money(performance.netPnl, currency)}</div>
              <div className={`${styles.comparison} ${styles[changeTone]}`}>
                {change == null ? (
                  <><Target aria-hidden="true" /> Based on closed trades in this view</>
                ) : (
                  <>{change >= 0 ? <TrendingUp aria-hidden="true" /> : <TrendingDown aria-hidden="true" />}{money(Math.abs(change), currency)} {change >= 0 ? 'ahead of' : 'behind'} prior period</>
                )}
              </div>
              <div className={styles.heroMeta}>
                <span>{periodLabel(range)}</span>
                <i aria-hidden="true" />
                <span>{performance.total} closed trade{performance.total === 1 ? '' : 's'}</span>
                <i aria-hidden="true" />
                <span>{currency}</span>
              </div>

              <div className={styles.outcome}>
                <div className={styles.outcomeHead}>
                  <span>Outcome mix</span>
                  <small>{performance.wins}W · {performance.losses}L · {performance.breakeven}BE</small>
                </div>
                <div className={styles.outcomeTrack} aria-label={`${performance.wins} wins, ${performance.losses} losses, ${performance.breakeven} breakeven`}>
                  <span className={styles.winSegment} style={{'--segment-width': `${winShare}%`} as CSSProperties} />
                  <span className={styles.lossSegment} style={{'--segment-width': `${lossShare}%`} as CSSProperties} />
                </div>
                <div className={styles.outcomeLegend}><span><i className={styles.winDot} />Wins</span><span><i className={styles.lossDot} />Losses</span><span><i className={styles.flatDot} />Breakeven</span></div>
              </div>
            </div>

            <div className={styles.heroMetrics}>
              <Metric icon={Target} label="Win rate" value={`${number(performance.winRate, 1)}%`} note={previous ? `Prior ${number(previous.winRate, 1)}%` : `${performance.wins} of ${performance.total} closed`} tone={Number(performance.winRate) >= 50 ? 'positive' : 'neutral'} />
              <Metric icon={Scale} label="Profit factor" value={number(performance.profitFactor)} note={previous ? `Prior ${number(previous.profitFactor)}` : 'Gross profit ÷ gross loss'} tone={Number(performance.profitFactor) >= 1 ? 'positive' : 'neutral'} />
              <Metric icon={TrendingUp} label="Expectancy" value={money(performance.expectancy, currency)} note={previous ? `Prior ${money(previous.expectancy, currency)}` : 'Average result per trade'} tone={toneOf(performance.expectancy)} />
              <Metric icon={Activity} label="Average R" value={performance.averageR == null ? '—' : `${number(performance.averageR)}R`} note={previous ? `Prior ${previous.averageR == null ? '—' : `${number(previous.averageR)}R`}` : 'Risk-adjusted return'} tone={toneOf(performance.averageR)} />
            </div>
          </section>

          <div className={styles.chartGrid}>
            <section className={`panel ${styles.chartPanel}`}>
              <div className="panel-header">
                <div className={styles.panelTitle}><span aria-hidden="true"><TrendingUp /></span><div><h2>Equity curve</h2><small>Cumulative closed-trade P&amp;L</small></div></div>
                <span className={`${styles.headerMetric} ${pnlTone}`}>{money(performance.netPnl, currency)}</span>
              </div>
              <LineChart data={performance.equity.map(point => ({name: day(point.date, context.profile.timezone), value: point.equity}))} currency={currency} />
            </section>

            <section className={`panel ${styles.chartPanel}`}>
              <div className="panel-header">
                <div className={styles.panelTitle}><span aria-hidden="true"><Activity /></span><div><h2>Daily P&amp;L</h2><small>Last 12 trading days</small></div></div>
              </div>
              <Bars data={[...daily].slice(-12).map(([name, value]) => ({name: name.slice(5), value}))} currency={currency} />
            </section>
          </div>

          <div className={styles.detailGrid}>
            <section className={`panel ${styles.recentPanel}`}>
              <div className="panel-header">
                <div className={styles.panelTitle}><span aria-hidden="true"><ArrowRight /></span><div><h2>Recent trades</h2><small>The latest activity in this view</small></div></div>
                <Link href="/trades" className={styles.viewAll}>View all <ArrowRight aria-hidden="true" /></Link>
              </div>
              {recentTrades.length ? (
                <>
                  <div className={`${styles.recentTable} table-wrap`}>
                    <table className="table">
                      <thead><tr><th>Date</th><th>Symbol</th><th>Side</th><th>Account</th><th>Result</th></tr></thead>
                      <tbody>{recentTrades.map(trade => (
                        <tr key={trade.id}>
                          <td>{day(trade.opened_at, context.profile.timezone)}</td>
                          <td><Link href={`/trades/${trade.id}`} className={styles.symbolLink}><strong>{trade.symbol}</strong><ArrowRight aria-hidden="true" /></Link></td>
                          <td><span className={`badge ${trade.direction === 'LONG' ? 'green' : 'red'}`}>{trade.direction}</span></td>
                          <td>{accountName(trade.account_id)}</td>
                          <td><Pnl value={trade.net_pnl} currency={currencyOf(trade, context.accounts, currency)} /></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                  <div className={styles.recentMobile}>
                    {recentTrades.map(trade => (
                      <Link href={`/trades/${trade.id}`} className={styles.tradeCard} key={trade.id}>
                        <div className={styles.tradeCardHead}><strong>{trade.symbol}</strong><Pnl value={trade.net_pnl} currency={currencyOf(trade, context.accounts, currency)} /></div>
                        <div className={styles.tradeCardMeta}><span className={`badge ${trade.direction === 'LONG' ? 'green' : 'red'}`}>{trade.direction}</span><span>{accountName(trade.account_id)}</span><span>{day(trade.opened_at, context.profile.timezone)}</span></div>
                      </Link>
                    ))}
                  </div>
                </>
              ) : <div className={styles.emptyInline}>No trades match the current filters.</div>}
            </section>

            <aside className={`panel ${styles.insightsPanel}`}>
              <div className="panel-header">
                <div className={styles.panelTitle}><span aria-hidden="true"><Trophy /></span><div><h2>Edge snapshot</h2><small>What is shaping your results</small></div></div>
                <Link href="/analytics" className={styles.iconLink} aria-label="Open analytics"><ArrowRight aria-hidden="true" /></Link>
              </div>
              <div className={styles.insightList}>
                <Insight icon={Trophy} label="Best setup" value={bestSetup?.name ?? 'Not enough data'} note={bestSetup ? money(bestSetup.netPnl, currency) : 'Tag setups to compare'} tone="positive" />
                <Insight icon={TrendingDown} label="Needs attention" value={weakestSetup?.name ?? 'No weak setup yet'} note={weakestSetup ? money(weakestSetup.netPnl, currency) : 'More setup history needed'} tone={weakestSetup ? toneOf(weakestSetup.netPnl) : 'neutral'} />
                <Insight icon={Target} label="Best session" value={bestSession?.name ?? 'Not enough data'} note={bestSession ? `${number(bestSession.winRate, 1)}% win rate` : 'Add session labels to compare'} tone="positive" />
                <Insight icon={Flame} label="Current streak" value={streak} note={`${money(performance.currentDrawdown, currency)} current drawdown`} tone={performance.currentStreak > 0 ? 'positive' : performance.currentStreak < 0 ? 'negative' : 'neutral'} />
              </div>
            </aside>
          </div>

          <section className={styles.riskGrid} aria-label="Risk and range summary">
            <Metric icon={Trophy} label="Largest win" value={money(performance.largestWin, currency)} note="Best realized result" tone="positive" />
            <Metric icon={TrendingDown} label="Largest loss" value={money(performance.largestLoss, currency)} note="Worst realized result" tone="negative" />
            <Metric icon={ShieldCheck} label="Maximum drawdown" value={money(performance.maximumDrawdown, currency)} note="Peak-to-trough decline" tone={Number(performance.maximumDrawdown) > 0 ? 'negative' : 'neutral'} />
          </section>
        </div>
      )}
    </>
  );
}
