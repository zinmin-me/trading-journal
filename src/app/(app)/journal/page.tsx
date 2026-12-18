import Decimal from 'decimal.js';
import {format} from 'date-fns';
import {BookOpen, CalendarDays, CheckCircle2, Clock3, FileText, History, Save, Search, Target, TrendingUp} from 'lucide-react';
import Link from 'next/link';
import {saveJournal} from '@/app/actions';
import {DateTimeField} from '@/components/date-time-field';
import {SelectControl} from '@/components/select-control';
import {PageHead, Pnl} from '@/components/ui';
import {currencyOf} from '@/lib/currency';
import {getContext, getJournals, getTrades} from '@/lib/data';
import {dateKey} from '@/lib/format';
import type {Journal} from '@/lib/types';

const preSessionFields: {label: string; name: keyof Journal; placeholder: string}[] = [
  {label: 'Market context', name: 'market_context', placeholder: 'Trend, range, volatility, and the bigger picture…'},
  {label: 'Bias', name: 'bias', placeholder: 'Bullish, bearish, or neutral — and why…'},
  {label: 'Important levels', name: 'important_levels', placeholder: 'Key support, resistance, liquidity, and invalidation…'},
  {label: 'Trading plan', name: 'plan', placeholder: 'The conditions that must be present before you enter…'},
  {label: 'Setups to watch', name: 'setups_to_watch', placeholder: 'Your highest-quality setups for this session…'},
  {label: 'Risk limits', name: 'risk_limits', placeholder: 'Maximum risk, attempts, and daily stop…'},
];

const postSessionFields: {label: string; name: keyof Journal; placeholder: string}[] = [
  {label: 'Session result', name: 'review', placeholder: 'Summarize the session and your execution…'},
  {label: 'What went well', name: 'what_went_well', placeholder: 'Decisions and habits worth repeating…'},
  {label: 'What went wrong', name: 'what_went_wrong', placeholder: 'Execution gaps or conditions you misread…'},
  {label: 'Mistakes', name: 'mistakes', placeholder: 'Specific rule breaks or avoidable errors…'},
  {label: 'Lessons', name: 'lessons', placeholder: 'The clearest takeaway for your next session…'},
  {label: 'Emotion', name: 'emotion', placeholder: 'How you felt before, during, and after trading…'},
  {label: 'Additional notes', name: 'content', placeholder: 'Anything else worth carrying forward…'},
];

export default async function JournalPage({searchParams}: {searchParams: Promise<{date?: string; q?: string}>}) {
  const [context, journals, trades, params] = await Promise.all([getContext(), getJournals(), getTrades(), searchParams]);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.date ?? '') ? params.date! : dateKey(new Date().toISOString(), context.profile.timezone);
  const journal = journals.find(entry => entry.date === date);
  const dayTrades = trades.filter(trade => dateKey(trade.opened_at, context.profile.timezone) === date);
  const history = journals.filter(entry => !params.q || [entry.title, entry.content, entry.lessons, entry.market_context].some(value => value?.toLowerCase().includes(params.q!.toLowerCase())));
  const selectedDate = new Date(`${date}T12:00:00`);
  const dailyPnl = Decimal.sum(0, ...dayTrades
    .filter(trade => trade.net_pnl != null && currencyOf(trade, context.accounts, context.profile.default_currency) === context.profile.default_currency)
    .map(trade => new Decimal(trade.net_pnl!)))
    .toString();
  const resultTone = Number(dailyPnl) > 0 ? 'positive' : Number(dailyPnl) < 0 ? 'negative' : 'neutral';

  const textField = ({label, name, placeholder}: {label: string; name: keyof Journal; placeholder: string}) => (
    <div className={`field journal-field ${name === 'content' ? 'journal-field-wide' : ''}`} key={name}>
      <label htmlFor={String(name)}>{label}</label>
      <textarea className="textarea" id={String(name)} name={String(name)} placeholder={placeholder} defaultValue={journal?.[name] ?? ''} />
    </div>
  );

  return (
    <>
      <PageHead eyebrow="Journal" title="Session journal" description="Plan with intention. Review with honesty. Improve one session at a time." />

      <div className="journal-layout">
        <main className="panel journal-editor">
          <form action={saveJournal}>
            <section className="journal-entry-meta">
              <div className="journal-entry-heading">
                <span className="journal-heading-icon" aria-hidden="true"><BookOpen /></span>
                <div>
                  <span>Daily entry</span>
                  <h2>{journal ? 'Refine this session' : 'Start a new session'}</h2>
                  <p>Keep the date, intention, and review together in one focused record.</p>
                </div>
                <span className={`journal-entry-state ${journal ? 'saved' : ''}`}>
                  {journal ? <CheckCircle2 aria-hidden="true" /> : <Clock3 aria-hidden="true" />}
                  {journal ? 'Saved entry' : 'New entry'}
                </span>
              </div>
              <div className="form-grid journal-meta-grid">
                <DateTimeField label="Journal date" name="date" value={date} timezone={context.profile.timezone} required dateOnly />
                <div className="field">
                  <label htmlFor="title">Session title</label>
                  <input className="input" id="title" name="title" defaultValue={journal?.title ?? ''} placeholder="London session review" />
                </div>
              </div>
            </section>

            <section className="journal-form-section">
              <div className="journal-section-heading">
                <span className="journal-section-icon" aria-hidden="true"><Target /></span>
                <div>
                  <span>01 · Pre-market plan</span>
                  <h2>Before the session</h2>
                  <p>Define the market context and the exact conditions you are willing to trade.</p>
                </div>
              </div>
              <div className="form-grid journal-fields-grid">{preSessionFields.map(textField)}</div>
            </section>

            <section className="journal-form-section">
              <div className="journal-section-heading">
                <span className="journal-section-icon review" aria-hidden="true"><TrendingUp /></span>
                <div>
                  <span>02 · Session review</span>
                  <h2>After the session</h2>
                  <p>Review execution, psychology, and lessons while the decisions are still fresh.</p>
                </div>
              </div>
              <div className="form-grid journal-fields-grid">{postSessionFields.map(textField)}</div>

              <div className="journal-score-panel">
                <div className="journal-score-copy">
                  <span>Session scorecard</span>
                  <h3>Rate the quality of your process</h3>
                  <p>Score the process, not just the P&amp;L.</p>
                </div>
                <div className="journal-score-grid">
                  {(['discipline', 'focus', 'rating'] as const).map(key => (
                    <div className="field" key={key}>
                      <label htmlFor={key}>{key} <span>1–5</span></label>
                      <SelectControl id={key} name={key} defaultValue={journal?.[key] ?? ''}>
                        <option value="">Not rated</option>
                        {[1, 2, 3, 4, 5].map(value => <option key={value}>{value}</option>)}
                      </SelectControl>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <div className="journal-form-actions">
              <div>
                <CheckCircle2 aria-hidden="true" />
                <span>Your entry can be updated anytime.</span>
              </div>
              <button className="button primary" type="submit"><Save aria-hidden="true" /> Save journal</button>
            </div>
          </form>
        </main>

        <aside className="journal-sidebar">
          <section className={`panel journal-snapshot journal-snapshot-${resultTone}`}>
            <div className="journal-snapshot-head">
              <span className="journal-snapshot-icon" aria-hidden="true"><TrendingUp /></span>
              <div>
                <span>Daily snapshot</span>
                <strong>{format(selectedDate, 'EEEE, MMM d')}</strong>
              </div>
            </div>
            <div className="journal-snapshot-value"><Pnl value={dailyPnl} currency={context.profile.default_currency} /></div>
            <div className="journal-snapshot-metrics">
              <div><span>Trades</span><strong>{dayTrades.length}</strong></div>
              <div><span>Journal</span><strong>{journal ? 'Complete' : 'Not started'}</strong></div>
            </div>
            <Link href={`/calendar?month=${date.slice(0, 7)}&date=${date}`} className="journal-calendar-link">
              <CalendarDays aria-hidden="true" /> View on calendar
            </Link>
          </section>

          <section className="panel journal-side-panel">
            <div className="journal-side-heading">
              <span aria-hidden="true"><TrendingUp /></span>
              <div><small>Execution</small><h2>Trades on this day</h2></div>
              <strong>{dayTrades.length}</strong>
            </div>
            {dayTrades.length ? (
              <div className="journal-trade-list">
                {dayTrades.map(trade => (
                  <Link className="journal-trade-item" key={trade.id} href={`/trades/${trade.id}`}>
                    <span><strong>{trade.symbol}</strong><small>{trade.direction}</small></span>
                    <Pnl value={trade.net_pnl} currency={currencyOf(trade, context.accounts, context.profile.default_currency)} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="journal-side-empty"><span aria-hidden="true"><FileText /></span><p>No trades recorded for this date.</p></div>
            )}
          </section>

          <section className="panel journal-side-panel journal-history-panel">
            <div className="journal-side-heading">
              <span aria-hidden="true"><History /></span>
              <div><small>Past sessions</small><h2>Journal history</h2></div>
              <strong>{history.length}</strong>
            </div>
            <form className="journal-history-search" action="/journal">
              <Search aria-hidden="true" />
              <input className="input" name="q" aria-label="Search journal" placeholder="Search journal…" defaultValue={params.q} />
              <input type="hidden" name="date" value={date} />
            </form>
            <div className="journal-history-list">
              {history.length ? history.map(entry => {
                const entryDate = new Date(`${entry.date}T12:00:00`);
                return (
                  <Link href={`/journal?date=${entry.date}`} className={`journal-history-item ${entry.date === date ? 'active' : ''}`} key={entry.id}>
                    <time dateTime={entry.date}><strong>{format(entryDate, 'd')}</strong><span>{format(entryDate, 'MMM')}</span></time>
                    <span><strong>{entry.title || 'Session notes'}</strong><small>{entry.lessons || entry.review || entry.market_context || 'Open journal entry'}</small></span>
                  </Link>
                );
              }) : <div className="journal-side-empty compact"><p>No entries found.</p></div>}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
