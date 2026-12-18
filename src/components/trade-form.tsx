import Link from 'next/link';
import {SlidersHorizontal} from 'lucide-react';
import {saveTrade} from '@/app/actions';
import {DateTimeField} from '@/components/date-time-field';
import {SelectControl, SuggestionControl} from '@/components/select-control';
import {decimalInput} from '@/lib/format';
import {toLocalInput} from '@/lib/timezone';
import type {Account, Setup, Strategy, Tag, Trade} from '@/lib/types';

const dateTime = (value: string | null | undefined, timezone: string) => value ? toLocalInput(value, timezone) : '';

function Field({label, name, value, type = 'text', placeholder, required = false, list}: {label: string; name: string; value?: string | number | null; type?: string; placeholder?: string; required?: boolean; list?: string}) {
  const props = {id: name, name, type, step: type === 'number' ? 'any' : undefined, defaultValue: type === 'number' ? decimalInput(value) : value ?? '', placeholder, required, list};
  return <div className="field"><label htmlFor={name}>{label}</label>{list ? <SuggestionControl {...props} /> : <input className="input" {...props} />}</div>;
}

function Text({label, name, value, placeholder}: {label: string; name: string; value?: string | null; placeholder?: string}) {
  return <div className="field"><label htmlFor={name}>{label}</label><textarea className="textarea" id={name} name={name} defaultValue={value ?? ''} placeholder={placeholder} /></div>;
}

function Select({label, name, value, options, required = false}: {label: string; name: string; value?: string | null; options: {value: string; label: string}[]; required?: boolean}) {
  return <div className="field"><label htmlFor={name}>{label}</label><SelectControl id={name} name={name} defaultValue={value ?? ''} required={required}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</SelectControl></div>;
}

export function TradeForm({trade, accounts, strategies, setups, tags, tagIds = [], defaultAccountId, defaultSession, defaultRiskPercent, timezone = 'UTC'}: {trade?: Trade; accounts: Account[]; strategies: Strategy[]; setups: Setup[]; tags: Tag[]; tagIds?: string[]; defaultAccountId?: string | null; defaultSession?: string | null; defaultRiskPercent?: string | null; timezone?: string}) {
  return (
    <form action={saveTrade} className="panel">
      {trade && <input type="hidden" name="id" value={trade.id} />}

      <div className="form-section">
        <h2>Trade basics</h2>
        <p>What did you trade, and where?</p>
        <div className="form-grid">
          <Select label="Account" name="account_id" value={trade?.account_id ?? defaultAccountId ?? accounts[0]?.id} options={accounts.filter(account => account.status === 'ACTIVE' || account.id === trade?.account_id).map(account => ({value: account.id, label: account.name}))} />
          <Field label="Symbol" name="symbol" value={trade?.symbol} placeholder="EURUSD, NQ, BTCUSD…" required />
          <Field label="Asset class" name="asset_class" value={trade?.asset_class} placeholder="Choose or enter an asset class" list="asset-classes" required />
          <datalist id="asset-classes">{['Forex', 'Futures', 'Gold', 'Stocks', 'Crypto', 'Options', 'Other'].map(value => <option key={value} value={value} />)}</datalist>
          <Select label="Direction" name="direction" value={trade?.direction ?? 'LONG'} options={['LONG', 'SHORT'].map(value => ({value, label: value}))} />
          <Select label="Status" name="status" value={trade?.status ?? 'OPEN'} options={['OPEN', 'CLOSED', 'CANCELLED'].map(value => ({value, label: value}))} />
          <Field label="Session" name="session" value={trade?.session ?? defaultSession} list="sessions" placeholder="Asia, London, custom…" />
          <datalist id="sessions">{['Asia', 'London', 'New York AM', 'New York PM', 'Other'].map(value => <option key={value} value={value} />)}</datalist>
        </div>
      </div>

      <div className="form-section">
        <h2>Position &amp; outcome</h2>
        <p>Record the entry, exit, size, fees, and final result.</p>
        <div className="form-grid">
          <DateTimeField label="Opened at" name="opened_at" value={dateTime(trade?.opened_at, timezone) || toLocalInput(new Date().toISOString(), timezone)} timezone={timezone} required />
          <DateTimeField label="Closed at" name="closed_at" value={dateTime(trade?.closed_at, timezone)} timezone={timezone} />
          <Field label="Entry price" name="entry_price" type="number" value={trade?.entry_price} />
          <Field label="Exit price" name="exit_price" type="number" value={trade?.exit_price} />
          <Field label="Quantity" name="quantity" type="number" value={trade?.quantity} />
          <Field label="Fees" name="fees" type="number" value={trade?.manual_fees ?? '0'} />
        </div>

        <div className="manual-result-panel">
          <div className="manual-result-heading">
            <span aria-hidden="true"><SlidersHorizontal /></span>
            <div><strong>Manual result</strong><p>Enter P&amp;L before fees, R multiple, and outcome manually. Fees are deducted from P&amp;L.</p></div>
          </div>
          <div className="form-grid manual-result-fields">
            <Field label="P&L before fees" name="manual_net_pnl" type="number" value={trade?.manual_net_pnl} placeholder="e.g. 125.50" required />
            <Field label="RR / R multiple" name="manual_r_multiple" type="number" value={trade?.manual_r_multiple} placeholder="e.g. 2.5" required />
            <Select label="Win / Loss / BE" name="outcome" value={trade?.outcome} required options={[
              {value: '', label: 'Select result'},
              {value: 'WIN', label: 'Win'},
              {value: 'LOSS', label: 'Loss'},
              {value: 'BREAK_EVEN', label: 'Break-even'},
            ]} />
          </div>
        </div>
      </div>

      <div className="form-section">
        <h2>Risk &amp; plan</h2>
        <p>Risk is calculated from stop distance and quantity unless an amount is provided.</p>
        <div className="form-grid">
          <Field label="Stop loss" name="stop_loss" type="number" value={trade?.stop_loss} />
          <Field label="Take profit" name="take_profit" type="number" value={trade?.take_profit} />
          <Field label="Risk amount" name="risk_amount" type="number" value={trade?.risk_amount} />
          <Field label="Risk percent" name="risk_percent" type="number" value={trade?.risk_percent ?? defaultRiskPercent} />
          <Select label="Strategy" name="strategy_id" value={trade?.strategy_id} options={[{value: '', label: 'No strategy'}, ...strategies.map(strategy => ({value: strategy.id, label: strategy.name}))]} />
          <Select label="Setup" name="setup_id" value={trade?.setup_id} options={[{value: '', label: 'No setup'}, ...setups.map(setup => ({value: setup.id, label: setup.name}))]} />
        </div>
        <div className="form-grid section-gap">
          <Text label="Trade thesis" name="trade_thesis" value={trade?.trade_thesis} placeholder="What was the market doing?" />
          <Text label="Entry reason" name="entry_reason" value={trade?.entry_reason} placeholder="What triggered entry?" />
        </div>
      </div>

      <div className="form-section">
        <h2>Review context</h2>
        <p>Capture the decision quality behind the result.</p>
        <div className="form-grid">
          <Text label="Exit reason" name="exit_reason" value={trade?.exit_reason} />
          <Text label="Notes" name="notes" value={trade?.notes} />
          {([
            ['confidence_score', 'Trade confidence'],
            ['execution_score', 'Execution quality'],
            ['discipline_score', 'Plan discipline'],
          ] as const).map(([name, label]) => (
            <Select key={name} label={`${label} (1–5)`} name={name} value={trade?.[name]?.toString()} options={[{value: '', label: 'Not rated'}, ...Array.from({length: 5}, (_, index) => ({value: String(index + 1), label: String(index + 1)}))]} />
          ))}
        </div>
        {tags.length > 0 && <div className="field section-gap"><label>Tags</label><div className="actions">{tags.map(tag => <label key={tag.id} className="badge" style={{borderLeft: `3px solid ${tag.color}`, cursor: 'pointer', padding: 8}}><input type="checkbox" name="tag_ids" value={tag.id} defaultChecked={tagIds.includes(tag.id)} /> {tag.name}</label>)}</div></div>}
      </div>

      <div className="form-section">
        <h2>Chart screenshot</h2>
        <p>Add an optional image now. You can add more screenshots on the trade detail page.</p>
        <div className="field"><label htmlFor="trade_screenshot">PNG, JPEG, or WebP · max 10 MB</label><input className="input" id="trade_screenshot" name="file" type="file" accept="image/png,image/jpeg,image/webp" /></div>
        <div className="form-grid section-gap">
          <Select label="Category" name="attachment_type" value="ENTRY" options={['PRE_TRADE', 'ENTRY', 'MANAGEMENT', 'EXIT', 'POST_TRADE', 'OTHER'].map(value => ({value, label: value.replaceAll('_', ' ')}))} />
          <Field label="Timeframe" name="timeframe" placeholder="15m" />
          <Field label="Caption" name="caption" />
        </div>
      </div>

      <div className="form-actions"><Link className="button" href={trade ? `/trades/${trade.id}` : '/trades'}>Cancel</Link><button className="button primary" type="submit">{trade ? 'Save changes' : 'Create trade'}</button></div>
    </form>
  );
}
