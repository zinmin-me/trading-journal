import Link from 'next/link';
import {ArrowRight, Inbox, Plus} from 'lucide-react';
import {money, number} from '@/lib/format';

export function PageHead({eyebrow, title, description, action, href}: {eyebrow: string; title: string; description?: string; action?: string; href?: string}) {
  return (
    <div className="page-head">
      <div className="page-title-block">
        <div className="eyebrow"><span aria-hidden="true" />{eyebrow}</div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && href && <Link className="button primary page-action" href={href}><Plus aria-hidden="true" /> {action}</Link>}
    </div>
  );
}

export function Empty({title, description, action, href}: {title: string; description: string; action?: string; href?: string}) {
  return (
    <div className="empty">
      <span className="empty-icon"><Inbox aria-hidden="true" /></span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action && href && <Link className="button primary" href={href}>{action}<ArrowRight aria-hidden="true" /></Link>}
    </div>
  );
}

export function Stat({label, value, note, tone}: {label: string; value: string; note?: string; tone?: 'positive' | 'negative' | 'neutral'}) {
  return (
    <div className={`panel stat ${tone ? `stat-${tone}` : ''}`}>
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${tone ?? ''}`}>{value}</div>
      {note && <div className="stat-note">{note}</div>}
    </div>
  );
}

export function Pnl({value, currency = 'USD'}: {value: string | number | null | undefined; currency?: string}) {
  return <span className={`pnl ${value == null ? 'muted' : Number(value) > 0 ? 'positive' : Number(value) < 0 ? 'negative' : ''}`}>{money(value, currency)}</span>;
}

export function MetricTable({rows, currency = 'USD'}: {rows: {name: string; total: number; winRate: string; netPnl: string; averageR: string | null; profitFactor: string | null}[]; currency?: string}) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Segment</th><th>Trades</th><th>Win rate</th><th>Net P&amp;L</th><th>Avg R</th><th>Profit factor</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.name}><td><strong>{row.name}</strong></td><td>{row.total}</td><td>{number(row.winRate, 1)}%</td><td><Pnl value={row.netPnl} currency={currency} /></td><td>{row.averageR == null ? '—' : `${number(row.averageR)}R`}</td><td>{row.profitFactor == null ? '—' : number(row.profitFactor)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
