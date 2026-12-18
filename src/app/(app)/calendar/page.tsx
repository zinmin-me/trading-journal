import Decimal from 'decimal.js';
import {addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subMonths} from 'date-fns';
import {Activity, CalendarDays, ChevronLeft, ChevronRight, FileText} from 'lucide-react';
import Link from 'next/link';
import {PageHead, Pnl} from '@/components/ui';
import {analysisScope} from '@/lib/currency';
import {metrics} from '@/lib/finance';
import {dateKey, money, number} from '@/lib/format';
import {getContext, getJournals, getTrades} from '@/lib/data';

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default async function Calendar({searchParams}: {searchParams: Promise<{month?: string; date?: string}>}) {
  const [context, trades, journals, params] = await Promise.all([getContext(), getTrades(), getJournals(), searchParams]);
  const scope = analysisScope(trades, context.accounts, context.profile.default_currency);
  const today = dateKey(new Date().toISOString(), context.profile.timezone);
  const monthKey = /^\d{4}-\d{2}$/.test(params.month ?? '') ? params.month! : today.slice(0, 7);
  const month = new Date(`${monthKey}-01T12:00:00`);
  const days = eachDayOfInterval({start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month))});
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(params.date ?? '')
    ? params.date!
    : monthKey === today.slice(0, 7) ? today : `${monthKey}-01`;

  const grouped = new Map<string, typeof scope.trades>();
  scope.trades.filter(trade => trade.status === 'CLOSED').forEach(trade => {
    const key = dateKey(trade.closed_at ?? trade.opened_at, context.profile.timezone);
    grouped.set(key, [...(grouped.get(key) ?? []), trade]);
  });

  const monthTrades = scope.trades.filter(trade => trade.status === 'CLOSED' && dateKey(trade.closed_at ?? trade.opened_at, context.profile.timezone).slice(0, 7) === monthKey);
  const monthMetrics = metrics(monthTrades);
  const monthTone = Number(monthMetrics.netPnl) > 0 ? 'calendar-overview-positive' : Number(monthMetrics.netPnl) < 0 ? 'calendar-overview-negative' : 'calendar-overview-neutral';
  const tradingDays = [...grouped].filter(([key]) => key.startsWith(monthKey));
  const greenDays = tradingDays.filter(([, dayTrades]) => Number(metrics(dayTrades).netPnl) > 0).length;
  const redDays = tradingDays.filter(([, dayTrades]) => Number(metrics(dayTrades).netPnl) < 0).length;
  const selectedTrades = grouped.get(selected) ?? [];
  const selectedMetrics = metrics(selectedTrades);
  const journal = journals.find(entry => entry.date === selected);
  const journalDates = new Set(journals.map(entry => entry.date));
  const averageDailyPnl = tradingDays.length ? new Decimal(monthMetrics.netPnl).div(tradingDays.length).toString() : '0';
  const previousMonth = format(subMonths(month, 1), 'yyyy-MM');
  const nextMonth = format(addMonths(month, 1), 'yyyy-MM');

  return (
    <>
      <PageHead eyebrow="Calendar" title="Trading calendar" description="See the rhythm of your results, one day at a time." />

      {scope.excluded > 0 && (
        <div className="panel panel-pad muted calendar-currency-note">
          Showing {scope.currency} performance. Trades in other currencies are excluded.
        </div>
      )}

      <div className="calendar-page-controls">
        <Link className="button calendar-today-button" href={`/calendar?month=${today.slice(0, 7)}&date=${today}`}>
          <CalendarDays aria-hidden="true" /> Today
        </Link>
        <div className="calendar-month-switcher">
          <Link className="calendar-nav-button" href={`/calendar?month=${previousMonth}`} aria-label={`View ${format(subMonths(month, 1), 'MMMM yyyy')}`}>
            <ChevronLeft aria-hidden="true" />
            <span>Prev</span>
          </Link>
          <div className="calendar-month-title">
            <span>Performance calendar</span>
            <h2>{format(month, 'MMMM yyyy')}</h2>
          </div>
          <Link className="calendar-nav-button" href={`/calendar?month=${nextMonth}`} aria-label={`View ${format(addMonths(month, 1), 'MMMM yyyy')}`}>
            <span>Next</span>
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>
      </div>

      <section className={`panel calendar-overview ${monthTone}`}>
        <div className="calendar-summary">
          <div className="calendar-primary-metric">
            <span className="calendar-primary-icon" aria-hidden="true"><Activity /></span>
            <div>
              <span>Monthly net P&amp;L</span>
              <strong><Pnl value={monthMetrics.netPnl} currency={context.profile.default_currency} /></strong>
              <small>{monthMetrics.total} closed trade{monthMetrics.total === 1 ? '' : 's'} across {tradingDays.length} trading day{tradingDays.length === 1 ? '' : 's'}</small>
            </div>
          </div>
          <div className="calendar-summary-metrics">
            <div><span>Win rate</span><strong>{number(monthMetrics.winRate, 1)}%</strong></div>
            <div><span>Avg daily</span><strong className={Number(averageDailyPnl) > 0 ? 'positive' : Number(averageDailyPnl) < 0 ? 'negative' : ''}>{money(averageDailyPnl, context.profile.default_currency)}</strong></div>
            <div><span>Green days</span><strong className="positive">{greenDays}</strong></div>
            <div><span>Red days</span><strong className="negative">{redDays}</strong></div>
          </div>
        </div>
      </section>

      <section className="panel calendar-panel">
        <div className="calendar-panel-head">
          <div>
            <h2>Month overview</h2>
            <p>Select a day to inspect its trades and journal.</p>
          </div>
          <div className="calendar-legend" aria-label="Calendar legend">
            <span><i className="profit" /> Profit</span>
            <span><i className="loss" /> Loss</span>
            <span><i className="journal" /> Journal</span>
          </div>
        </div>
        <div className="calendar">
          {weekdays.map(day => (
            <div key={day} className="calendar-weekday">
              <span className="calendar-weekday-long">{day}</span>
              <span className="calendar-weekday-short">{day.slice(0, 3)}</span>
            </div>
          ))}
          {days.map(day => {
            const key = format(day, 'yyyy-MM-dd');
            const dayTrades = grouped.get(key) ?? [];
            const pnl = Number(metrics(dayTrades).netPnl);
            const inMonth = day.getMonth() === month.getMonth();
            const isSelected = selected === key;
            const isToday = today === key;
            const hasJournal = journalDates.has(key);
            const tone = pnl > 0 ? 'green-day' : pnl < 0 ? 'red-day' : dayTrades.length ? 'flat-day' : '';

            return (
              <Link
                key={key}
                href={`/calendar?month=${format(day, 'yyyy-MM')}&date=${key}`}
                className={`calendar-day ${!inMonth ? 'muted-day' : tone} ${isSelected ? 'selected-day' : ''} ${isToday ? 'today' : ''}`}
                aria-current={isSelected ? 'date' : undefined}
                aria-label={`${format(day, 'EEEE, MMMM d')}${dayTrades.length ? `, ${money(pnl, context.profile.default_currency)}, ${dayTrades.length} trades` : ', no trades'}${hasJournal ? ', journal entry' : ''}`}
              >
                <span className="calendar-day-top">
                  <strong className="calendar-date">{format(day, 'd')}</strong>
                  {isToday && <span className="calendar-today-label">Today</span>}
                  {hasJournal && <span className="calendar-journal-dot" title="Journal entry"><FileText aria-hidden="true" /></span>}
                </span>
                {dayTrades.length > 0 ? (
                  <span className="calendar-day-result">
                    <Pnl value={pnl} currency={context.profile.default_currency} />
                    <small>{dayTrades.length} trade{dayTrades.length === 1 ? '' : 's'}</small>
                  </span>
                ) : inMonth ? <span className="calendar-no-trades">—</span> : null}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid grid-2 section-gap calendar-details">
        <section className="panel calendar-trades-panel">
          <div className="panel-header calendar-detail-head">
            <div>
              <span>Selected day</span>
              <h2>{format(new Date(`${selected}T12:00:00`), 'EEEE, MMMM d')}</h2>
            </div>
            <div className="calendar-selected-result">
              <Pnl value={selectedMetrics.netPnl} currency={context.profile.default_currency} />
              <small>{selectedTrades.length} closed · {number(selectedMetrics.winRate, 1)}% win</small>
            </div>
          </div>
          {selectedTrades.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Symbol</th><th>Side</th><th>Result</th></tr></thead>
                <tbody>{selectedTrades.map(trade => (
                  <tr key={trade.id}>
                    <td><Link href={`/trades/${trade.id}`}><strong>{trade.symbol}</strong></Link></td>
                    <td>{trade.direction}</td>
                    <td><Pnl value={trade.net_pnl} currency={context.profile.default_currency} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <div className="empty calendar-empty-day">No closed trades on this day.</div>}
        </section>

        <section className="panel panel-pad calendar-journal-card">
          <span className="calendar-journal-icon" aria-hidden="true"><FileText /></span>
          <div className="calendar-journal-copy">
            <span>Daily journal</span>
            <h2>{journal?.title || 'No journal entry yet'}</h2>
            <p>{journal ? journal.lessons || journal.review || journal.plan || 'Journal entry recorded.' : 'Capture your plan, execution, and lessons for this session.'}</p>
          </div>
          <Link className={`button ${journal ? '' : 'primary'}`} href={`/journal?date=${selected}`}>
            {journal ? 'Open journal' : 'Write journal'}
          </Link>
        </section>
      </div>
    </>
  );
}
