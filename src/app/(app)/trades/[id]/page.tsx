import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Brain,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Crosshair,
  FileText,
  Layers3,
  Pencil,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import {AttachmentUpload} from '@/components/attachment-upload';
import {DateTimeField} from '@/components/date-time-field';
import {SelectControl} from '@/components/select-control';
import {Pnl} from '@/components/ui';
import {
  deleteAttachment,
  deleteExecution,
  deleteTrade,
  saveExecution,
  savePsychology,
  saveReview,
} from '@/app/actions';
import {ApiError} from '@/lib/api';
import {currencyOf} from '@/lib/currency';
import {getContext, getTrade} from '@/lib/data';
import {day, money, number} from '@/lib/format';
import {toLocalInput} from '@/lib/timezone';

const score = (value: number | null | undefined) => value == null ? '—' : `${value}/5`;
const scoreWidth = (value: number | null | undefined) => `${Math.max(0, Math.min(5, value ?? 0)) * 20}%`;

function ScoreRow({label, value}: {label: string; value: number | null | undefined}) {
  return (
    <div className="trade-score-row">
      <div className="trade-score-label"><span>{label}</span><strong>{score(value)}</strong></div>
      <div className="trade-score-track" aria-hidden="true"><span style={{width: scoreWidth(value)}} /></div>
    </div>
  );
}

function Narrative({icon, label, value, empty}: {icon: React.ReactNode; label: string; value: string | null; empty: string}) {
  return (
    <div className="trade-narrative-card">
      <span className="trade-narrative-icon" aria-hidden="true">{icon}</span>
      <div>
        <span className="kicker">{label}</span>
        <p>{value || empty}</p>
      </div>
    </div>
  );
}

export default async function TradeDetail({
  params,
  searchParams,
}: {
  params: Promise<{id: string}>;
  searchParams: Promise<{error?: string}>;
}) {
  const {id} = await params;
  let detail;

  try {
    detail = await getTrade(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const [context, query] = await Promise.all([getContext(), searchParams]);
  const trade = detail.trade;
  const account = context.accounts.find(item => item.id === trade.account_id);
  const strategy = context.strategies.find(item => item.id === trade.strategy_id);
  const setup = context.setups.find(item => item.id === trade.setup_id);
  const tags = context.tags.filter(tag => detail.tagIds.includes(tag.id));
  const tradeCurrency = currencyOf(trade, context.accounts, context.profile.default_currency);
  const isProfit = trade.outcome === 'WIN';
  const isLoss = trade.outcome === 'LOSS';
  const outcomeTone = isProfit ? 'outcome-positive' : isLoss ? 'outcome-negative' : 'outcome-neutral';
  const recordedExecutions = [
    trade.entry_price != null ? {key: 'recorded-entry', type: 'ENTRY', price: trade.entry_price, quantity: trade.quantity} : null,
    trade.exit_price != null ? {key: 'recorded-exit', type: 'EXIT', price: trade.exit_price, quantity: trade.quantity} : null,
  ].filter((execution): execution is {key: string; type: string; price: string; quantity: string | null} => execution != null);

  return (
    <div className="trade-detail-page">
      {query.error && <div className="error">{query.error}</div>}

      <section className={`trade-hero ${outcomeTone}`}>
        <div className="trade-hero-topline">
          <Link className="trade-back-link" href="/trades"><ArrowLeft aria-hidden="true" /> Trade log</Link>
          <div className="actions trade-hero-actions">
            <Link className="button" href={`/trades/${id}/edit`}><Pencil aria-hidden="true" /> Edit trade</Link>
            <details className="trade-delete-menu">
              <summary className="button danger" aria-label="Delete trade"><Trash2 aria-hidden="true" /> Delete</summary>
              <form action={deleteTrade} className="trade-delete-confirm">
                <span className="trade-delete-icon"><Trash2 aria-hidden="true" /></span>
                <strong>Delete this trade?</strong>
                <p>The trade, executions, and screenshots will be permanently removed.</p>
                <input type="hidden" name="id" value={id} />
                <button className="button danger" type="submit">Confirm delete</button>
              </form>
            </details>
          </div>
        </div>

        <div className="trade-hero-main">
          <div className="trade-identity">
            <span className={`trade-symbol-mark ${trade.direction === 'LONG' ? 'long' : 'short'}`}>
              {trade.direction === 'LONG' ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}
            </span>
            <div className="trade-identity-copy">
              <div className="trade-badges">
                <span className={`badge ${trade.direction === 'LONG' ? 'green' : 'red'}`}>{trade.direction}</span>
                <span className="badge">{trade.status}</span>
                {trade.outcome && <span className={`badge ${trade.outcome === 'WIN' ? 'green' : trade.outcome === 'LOSS' ? 'red' : 'amber'}`}>{trade.outcome === 'BREAK_EVEN' ? 'BREAK-EVEN' : trade.outcome}</span>}
                <span className="trade-asset-label">{trade.asset_class}</span>
              </div>
              <h1>{trade.symbol}</h1>
              <div className="trade-meta-line">
                <span><CalendarDays aria-hidden="true" />{day(trade.opened_at, context.profile.timezone)}</span>
                <span><Wallet aria-hidden="true" />{account?.name ?? 'No account'}</span>
                <span><Clock3 aria-hidden="true" />{trade.session ?? 'No session'}</span>
              </div>
            </div>
          </div>

          <div className="trade-outcome">
            <span>Net P&amp;L{trade.manual_net_pnl != null ? ' · manual' : ''}</span>
            <strong><Pnl value={trade.net_pnl} currency={tradeCurrency} /></strong>
            <small>Gross {money(trade.gross_pnl, tradeCurrency)} <i /> Fees {money(trade.fees, tradeCurrency)}</small>
          </div>
        </div>

        <div className="trade-hero-metrics">
          <div>
            <span className="trade-metric-icon"><CircleDollarSign aria-hidden="true" /></span>
            <span>Entry → Exit</span>
            <strong>{number(trade.entry_price)} <i>→</i> {number(trade.exit_price)}</strong>
          </div>
          <div>
            <span className="trade-metric-icon"><Scale aria-hidden="true" /></span>
            <span>R multiple{trade.manual_r_multiple != null ? ' · manual' : ''}</span>
            <strong>{trade.r_multiple == null ? '—' : `${number(trade.r_multiple)}R`}</strong>
          </div>
          <div>
            <span className="trade-metric-icon"><ShieldCheck aria-hidden="true" /></span>
            <span>Risk committed</span>
            <strong>{money(trade.risk_amount, tradeCurrency)}</strong>
          </div>
          <div>
            <span className="trade-metric-icon"><Layers3 aria-hidden="true" /></span>
            <span>Position size</span>
            <strong>{number(trade.quantity)}</strong>
          </div>
        </div>
      </section>

      <div className="trade-overview-grid section-gap">
        <section className="panel trade-context-panel">
          <div className="trade-section-head">
            <div>
              <span className="trade-section-icon"><Crosshair aria-hidden="true" /></span>
              <div><span>Plan &amp; rationale</span><h2>Trade context</h2></div>
            </div>
          </div>

          <div className="trade-context-facts">
            <div><span className="kicker">Strategy</span><strong>{strategy?.name ?? '—'}</strong></div>
            <div><span className="kicker">Setup</span><strong>{setup?.name ?? '—'}</strong></div>
            <div><span className="kicker">Stop loss</span><strong>{number(trade.stop_loss)}</strong></div>
            <div><span className="kicker">Take profit</span><strong>{number(trade.take_profit)}</strong></div>
          </div>

          <div className="trade-tags-row">
            <span className="kicker">Tags</span>
            <div>{tags.length ? tags.map(tag => <span className="trade-tag" key={tag.id}>{tag.name}</span>) : <span className="muted">No tags added</span>}</div>
          </div>

          <div className="trade-narrative-grid">
            <Narrative icon={<Sparkles />} label="Thesis" value={trade.trade_thesis} empty="No thesis recorded." />
            <Narrative icon={<Target />} label="Entry reason" value={trade.entry_reason} empty="No entry reason recorded." />
            <Narrative icon={<Activity />} label="Exit reason" value={trade.exit_reason} empty="No exit reason recorded." />
            <Narrative icon={<FileText />} label="Notes" value={trade.notes} empty="No additional notes." />
          </div>
        </section>

        <aside className="panel trade-quality-panel">
          <div className="trade-section-head compact">
            <div>
              <span className="trade-section-icon"><BarChart3 aria-hidden="true" /></span>
              <div><span>Self assessment</span><h2>Decision quality</h2></div>
            </div>
          </div>
          <div className="trade-score-list">
            <ScoreRow label="Trade confidence" value={trade.confidence_score} />
            <ScoreRow label="Execution quality" value={trade.execution_score} />
            <ScoreRow label="Plan discipline" value={trade.discipline_score} />
          </div>
          <div className="trade-quality-note">
            <Brain aria-hidden="true" />
            <p><strong>Review the process.</strong> Scores make repeated strengths and execution gaps easier to spot.</p>
          </div>
        </aside>
      </div>

      <div className="trade-workspace-grid section-gap">
        <section className="panel trade-executions-panel">
          <div className="trade-section-head">
            <div>
              <span className="trade-section-icon"><Activity aria-hidden="true" /></span>
              <div><span>Order history</span><h2>Executions</h2></div>
            </div>
            <span className="trade-count">{detail.executions.length ? `${detail.executions.length} ${detail.executions.length === 1 ? 'fill' : 'fills'}` : recordedExecutions.length ? 'Trade summary' : '0 fills'}</span>
          </div>

          {detail.executions.length ? (
            <div className="table-wrap">
              <table className="table trade-execution-table">
                <thead><tr><th>Type</th><th>Price</th><th>Quantity</th><th>Fee</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>{detail.executions.map(execution => (
                  <tr key={execution.id}>
                    <td><span className={`execution-type ${execution.type.includes('EXIT') ? 'exit' : 'entry'}`}>{execution.type.replace('_', ' ')}</span></td>
                    <td><strong>{number(execution.price)}</strong></td>
                    <td>{number(execution.quantity)}</td>
                    <td>{money(execution.fee, tradeCurrency)}</td>
                    <td>
                      <form action={deleteExecution}>
                        <input type="hidden" name="trade_id" value={id} />
                        <input type="hidden" name="id" value={execution.id} />
                        <button className="trade-icon-button danger" aria-label="Delete execution"><Trash2 aria-hidden="true" /></button>
                      </form>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : recordedExecutions.length ? (
            <>
              <div className="table-wrap">
                <table className="table trade-execution-table">
                  <thead><tr><th>Type</th><th>Price</th><th>Quantity</th><th>Fee</th><th><span className="sr-only">Source</span></th></tr></thead>
                  <tbody>{recordedExecutions.map(execution => (
                    <tr key={execution.key}>
                      <td><span className={`execution-type ${execution.type === 'EXIT' ? 'exit' : 'entry'}`}>{execution.type}</span></td>
                      <td><strong>{number(execution.price)}</strong></td>
                      <td>{number(execution.quantity)}</td>
                      <td>—</td>
                      <td><span className="trade-summary-source">Form</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="trade-recorded-note"><FileText aria-hidden="true" /><span><strong>Recorded position</strong>These entry and exit values came from the trade form. Add fills below only when you need scaling or partial-exit history.</span></div>
            </>
          ) : (
            <div className="trade-empty-state"><Activity aria-hidden="true" /><strong>No executions yet</strong><p>Add fills to capture scale-ins and partial exits.</p></div>
          )}

          <details className="trade-add-disclosure">
            <summary><span><Plus aria-hidden="true" /> Add execution</span><ChevronDown aria-hidden="true" /></summary>
            <form action={saveExecution} className="trade-inline-form">
              <input type="hidden" name="trade_id" value={id} />
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="execution_type">Type</label>
                  <SelectControl id="execution_type" name="type">{['ENTRY', 'EXIT', 'PARTIAL_EXIT', 'SCALE_IN'].map(value => <option key={value}>{value}</option>)}</SelectControl>
                </div>
                <DateTimeField label="Executed at" name="executed_at" value={toLocalInput(new Date().toISOString(), context.profile.timezone)} timezone={context.profile.timezone} required />
                {['price', 'quantity', 'fee'].map(field => (
                  <div className="field" key={field}>
                    <label htmlFor={`ex_${field}`}>{field}</label>
                    <input className="input" id={`ex_${field}`} name={field} type="number" step="any" defaultValue={field === 'fee' ? '0' : undefined} required />
                  </div>
                ))}
              </div>
              <button className="button primary"><Plus aria-hidden="true" /> Add fill</button>
            </form>
          </details>
        </section>

        <section className="panel trade-gallery-panel">
          <div className="trade-section-head">
            <div>
              <span className="trade-section-icon"><Camera aria-hidden="true" /></span>
              <div><span>Visual evidence</span><h2>Chart screenshots</h2></div>
            </div>
            <span className="trade-count">{detail.attachments.length}</span>
          </div>

          {detail.attachments.length ? (
            <div className="trade-gallery">
              {detail.attachments.map(attachment => (
                <article className="trade-screenshot" key={attachment.id}>
                  <a className="trade-screenshot-image" href={attachment.url} target="_blank" rel="noreferrer">
                    <Image src={attachment.url} alt={attachment.caption || `${attachment.attachment_type} chart`} width={640} height={360} unoptimized />
                    <span>Open full size <ArrowUpRight aria-hidden="true" /></span>
                  </a>
                  <div className="trade-screenshot-meta">
                    <div><span className="badge">{attachment.attachment_type.replace('_', ' ')}</span>{attachment.timeframe && <small>{attachment.timeframe}</small>}</div>
                    <p>{attachment.caption || 'No caption'}</p>
                    <form action={deleteAttachment}>
                      <input type="hidden" name="trade_id" value={id} />
                      <input type="hidden" name="id" value={attachment.id} />
                      <button className="trade-icon-button danger" aria-label="Delete screenshot"><Trash2 aria-hidden="true" /></button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="trade-empty-state"><Camera aria-hidden="true" /><strong>No screenshots yet</strong><p>Save charts to review what the market looked like.</p></div>
          )}

          <details className="trade-add-disclosure">
            <summary><span><Plus aria-hidden="true" /> Add screenshot</span><ChevronDown aria-hidden="true" /></summary>
            <AttachmentUpload tradeId={id} />
          </details>
        </section>
      </div>

      <div className="trade-review-grid section-gap">
        <section className="panel trade-form-panel">
          <div className="trade-section-head">
            <div>
              <span className="trade-section-icon"><Brain aria-hidden="true" /></span>
              <div><span>State of mind</span><h2>Psychology</h2></div>
            </div>
          </div>
          <form action={savePsychology} className="trade-review-form">
            <input type="hidden" name="trade_id" value={id} />
            <div className="form-grid">
              <div className="field">
                <label htmlFor="emotion">Emotion</label>
                <input id="emotion" name="emotion" className="input" defaultValue={detail.psychology?.emotion ?? ''} placeholder="Calm, anxious, excited…" />
              </div>
              {(['stress', 'focus'] as const).map(key => (
                <div className="field" key={key}>
                  <label htmlFor={key}>{key} (1–5)</label>
                  <SelectControl id={key} name={key} defaultValue={detail.psychology?.[key] ?? ''}>
                    <option value="">Not rated</option>
                    {[1, 2, 3, 4, 5].map(value => <option key={value}>{value}</option>)}
                  </SelectControl>
                </div>
              ))}
            </div>
            <div className="field">
              <label htmlFor="psych_notes">Notes</label>
              <textarea id="psych_notes" name="notes" className="textarea" defaultValue={detail.psychology?.notes ?? ''} placeholder="What were you feeling before, during, and after the trade?" />
            </div>
            <button className="button primary"><Check aria-hidden="true" /> Save psychology</button>
          </form>
        </section>

        <section className="panel trade-form-panel">
          <div className="trade-section-head">
            <div>
              <span className="trade-section-icon"><ShieldCheck aria-hidden="true" /></span>
              <div><span>Post-trade debrief</span><h2>Trade review</h2></div>
            </div>
          </div>
          <form action={saveReview} className="trade-review-form">
            <input type="hidden" name="trade_id" value={id} />
            <div className="form-grid">
              {([
                ['what_went_well', 'What went well'],
                ['what_went_wrong', 'What went wrong'],
                ['mistakes', 'Mistakes'],
                ['lessons', 'Lessons'],
              ] as const).map(([key, label]) => (
                <div className="field" key={key}>
                  <label htmlFor={key}>{label}</label>
                  <textarea id={key} name={key} className="textarea" defaultValue={detail.review?.[key] ?? ''} />
                </div>
              ))}
            </div>
            <div className="form-grid trade-review-ratings">
              <div className="field">
                <label htmlFor="followed_plan">Followed plan?</label>
                <SelectControl id="followed_plan" name="followed_plan" defaultValue={detail.review?.followed_plan == null ? '' : detail.review.followed_plan ? 'yes' : 'no'}>
                  <option value="">Not rated</option><option value="yes">Yes</option><option value="no">No</option>
                </SelectControl>
              </div>
              <div className="field">
                <label htmlFor="rating">Review rating</label>
                <SelectControl id="rating" name="rating" defaultValue={detail.review?.rating ?? ''}>
                  <option value="">Not rated</option>{[1, 2, 3, 4, 5].map(value => <option key={value}>{value}</option>)}
                </SelectControl>
              </div>
            </div>
            <button className="button primary"><Check aria-hidden="true" /> Save review</button>
          </form>
        </section>
      </div>
    </div>
  );
}
