import Link from 'next/link';
import {Activity, ArrowRight, BookOpen, Layers, ListChecks, Pencil, Plus, ShieldCheck, Target, TrendingUp, Trophy} from 'lucide-react';
import {Empty, Pnl} from '@/components/ui';
import {analysisScope} from '@/lib/currency';
import {getContext, getTrades} from '@/lib/data';
import {groupMetrics, metrics} from '@/lib/finance';
import {money, number} from '@/lib/format';

type Params = {strategy?: string; setup?: string};

export default async function Playbook({searchParams}: {searchParams: Promise<Params>}) {
  const [context, allTrades, params] = await Promise.all([getContext(), getTrades(), searchParams]);
  const scope = analysisScope(allTrades, context.accounts, context.profile.default_currency);
  const trades = scope.trades;
  const selectedSetup = context.setups.find(setup => setup.id === params.setup);
  const selectedStrategy = selectedSetup ? undefined : context.strategies.find(strategy => strategy.id === params.strategy) ?? (!params.strategy && !params.setup ? context.strategies[0] : undefined);
  const selected = selectedSetup ?? selectedStrategy;
  const selectedTrades = selected ? trades.filter(trade => selectedSetup ? trade.setup_id === selected.id : trade.strategy_id === selected.id) : [];
  const performance = metrics(selectedTrades);
  const strategyRows = groupMetrics(trades, trade => context.strategies.find(strategy => strategy.id === trade.strategy_id)?.name ?? 'Unassigned');
  const plannedTrades = trades.filter(trade => trade.strategy_id || trade.setup_id).length;
  const coverage = trades.length ? plannedTrades / trades.length * 100 : 0;
  const activeStrategies = context.strategies.filter(strategy => strategy.active).length;
  const activeSetups = context.setups.filter(setup => setup.active).length;
  const bestStrategy = strategyRows.find(row => row.name !== 'Unassigned');
  const parentStrategy = selectedSetup ? context.strategies.find(strategy => strategy.id === selectedSetup.strategy_id) : undefined;
  const newSetupHref = `/playbook/setups/new${selectedStrategy ? `?strategy=${selectedStrategy.id}` : ''}`;

  return <>
    <div className="page-head playbook-page-head">
      <div className="page-title-block">
        <div className="eyebrow"><span aria-hidden="true" />Playbook</div>
        <h1>Strategies &amp; setups</h1>
        <p>Turn your best decisions into a repeatable trading system.</p>
      </div>
      <div className="actions playbook-head-actions">
        <Link className="button" href="/playbook/strategies/new"><Plus aria-hidden="true" /> New strategy</Link>
        <Link className="button primary" href={newSetupHref}><Plus aria-hidden="true" /> New setup</Link>
      </div>
    </div>

    {scope.excluded > 0 && <div className="panel panel-pad muted playbook-currency-note">Playbook performance uses {scope.currency} trades. Other currencies are excluded.</div>}

    <section className="panel playbook-command-center">
      <div className="playbook-command-primary">
        <span className="playbook-command-icon" aria-hidden="true"><BookOpen /></span>
        <div>
          <span>Playbook coverage</span>
          <strong>{number(coverage, 0)}%</strong>
          <small>{plannedTrades} of {trades.length} trades followed a documented plan</small>
        </div>
      </div>
      <div className="playbook-command-metrics">
        <div><span aria-hidden="true"><Target /></span><p>Strategies<small>{activeStrategies} active</small></p><strong>{context.strategies.length}</strong></div>
        <div><span aria-hidden="true"><Layers /></span><p>Setups<small>{activeSetups} active</small></p><strong>{context.setups.length}</strong></div>
        <div className="playbook-top-strategy"><span aria-hidden="true"><Trophy /></span><p>Top strategy<strong className="playbook-best-name">{bestStrategy?.name ?? '—'}</strong><small>{bestStrategy ? `${number(bestStrategy.winRate, 1)}% win rate` : 'No results yet'}</small></p></div>
      </div>
    </section>

    {strategyRows.length > 0 && <section className="panel section-gap playbook-ranking">
      <div className="playbook-ranking-head"><span aria-hidden="true"><Trophy /></span><div><small>Performance board</small><h2>Strategy ranking</h2></div><strong>{scope.currency}</strong></div>
      <div className="table-wrap"><table className="table"><thead><tr><th>Rank</th><th>Strategy</th><th>Trades</th><th>Win rate</th><th>Net P&amp;L</th><th>Profit factor</th></tr></thead><tbody>
        {strategyRows.map((row, index) => <tr key={row.name}><td><span className={`playbook-rank ${index === 0 ? 'top' : ''}`}>{index + 1}</span></td><td><strong>{row.name}</strong></td><td>{row.total}</td><td>{number(row.winRate, 1)}%</td><td><Pnl value={row.netPnl} currency={scope.currency} /></td><td>{number(row.profitFactor)}</td></tr>)}
      </tbody></table></div>
    </section>}

    <div className="playbook-layout section-gap">
      <aside className="panel playbook-library" aria-label="Playbook entries">
        <div className="playbook-library-head">
          <span aria-hidden="true"><BookOpen /></span>
          <div><small>Your system</small><h2>Playbook library</h2></div>
          <strong>{context.strategies.length + context.setups.length}</strong>
        </div>

        <section className="playbook-library-group">
          <div className="playbook-library-label"><span>Strategies</span><small>{context.strategies.length}</small></div>
          {context.strategies.length ? <div className="playbook-list">
            {context.strategies.map(strategy => {
              const result = metrics(trades.filter(trade => trade.strategy_id === strategy.id));
              const active = selectedStrategy?.id === strategy.id;
              return <Link key={strategy.id} href={`/playbook?strategy=${strategy.id}`} className={`playbook-item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
                <span className="playbook-item-icon" aria-hidden="true"><Target /></span>
                <span className="playbook-item-copy">
                  <strong>{strategy.name}</strong>
                  <small><i className={strategy.active ? 'active' : ''} />{strategy.active ? 'Active' : 'Inactive'} · {result.total} trades · {number(result.winRate, 1)}% win</small>
                </span>
                <Pnl value={result.netPnl} currency={scope.currency} />
              </Link>;
            })}
          </div> : <p className="playbook-list-empty">Add a strategy to define your trading rules.</p>}
        </section>

        <section className="playbook-library-group">
          <div className="playbook-library-label"><span>Setups</span><small>{context.setups.length}</small></div>
          {context.setups.length ? <div className="playbook-list">
            {context.setups.map(setup => {
              const result = metrics(trades.filter(trade => trade.setup_id === setup.id));
              const active = selectedSetup?.id === setup.id;
              const parent = context.strategies.find(strategy => strategy.id === setup.strategy_id);
              return <Link key={setup.id} href={`/playbook?setup=${setup.id}`} className={`playbook-item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
                <span className="playbook-item-icon setup" aria-hidden="true"><Layers /></span>
                <span className="playbook-item-copy">
                  <strong>{setup.name}</strong>
                  <small><i className={setup.active ? 'active' : ''} />{parent?.name ?? 'Independent'} · {result.total} trades · {number(result.winRate, 1)}% win</small>
                </span>
                <Pnl value={result.netPnl} currency={scope.currency} />
              </Link>;
            })}
          </div> : <p className="playbook-list-empty">Add a setup to record entry and management criteria.</p>}
        </section>
      </aside>

      <section className="panel playbook-detail" aria-label="Selected playbook entry">
        {selected ? <>
          <div className="playbook-detail-header">
            <div className={`playbook-detail-icon ${selectedSetup ? 'setup' : ''}`} aria-hidden="true">{selectedSetup ? <Layers /> : <Target />}</div>
            <div className="playbook-detail-copy">
              <div className="playbook-detail-kicker">
                <span>{selectedSetup ? 'Setup' : 'Strategy'}</span>
                <i className={selected.active ? 'active' : ''} />
                <small>{selected.active ? 'Active' : 'Inactive'}</small>
              </div>
              <h2>{selected.name}</h2>
              <p>{selected.description || 'No description recorded yet.'}</p>
              {parentStrategy && <Link className="playbook-parent-link" href={`/playbook?strategy=${parentStrategy.id}`}><Target aria-hidden="true" /> Part of {parentStrategy.name}</Link>}
            </div>
            <Link className="button playbook-edit-button" href={selectedSetup ? `/playbook/setups/${selected.id}/edit` : `/playbook/strategies/${selected.id}/edit`}><Pencil aria-hidden="true" /> Edit</Link>
          </div>

          <div className="playbook-metrics">
            <div><span className="kicker">Closed trades</span><strong>{performance.total}</strong><small>Sample size</small></div>
            <div><span className="kicker">Win rate</span><strong>{number(performance.winRate, 1)}%</strong><small>{performance.wins} wins · {performance.losses} losses</small></div>
            <div><span className="kicker">Net P&amp;L</span><strong><Pnl value={performance.netPnl} currency={scope.currency} /></strong><small>{scope.currency} performance</small></div>
            <div><span className="kicker">Average R</span><strong>{performance.averageR ? `${number(performance.averageR)}R` : '—'}</strong><small>Per rated trade</small></div>
          </div>

          <div className="playbook-detail-body">
            <div className="playbook-insights">
              <div><span aria-hidden="true"><Activity /></span><p>Profit factor<small>Gross profit ÷ gross loss</small></p><strong>{number(performance.profitFactor)}</strong></div>
              <div><span aria-hidden="true"><TrendingUp /></span><p>Expectancy<small>Average result per trade</small></p><strong className={Number(performance.expectancy) > 0 ? 'positive' : Number(performance.expectancy) < 0 ? 'negative' : ''}>{money(performance.expectancy, scope.currency)}</strong></div>
            </div>

            {selectedStrategy ? <>
              <div className="playbook-content-heading"><span aria-hidden="true"><ListChecks /></span><div><small>Execution framework</small><h3>Trading rules</h3></div></div>
              <div className="playbook-rule-card featured"><p className="prose">{selectedStrategy.rules || 'No rules defined yet. Edit this strategy to record the conditions and risk boundaries that make it repeatable.'}</p></div>

              <div className="playbook-section-heading"><div><small>Pattern library</small><h3>Associated setups</h3></div><span>{context.setups.filter(setup => setup.strategy_id === selectedStrategy.id).length}</span></div>
              <div className="playbook-related">
                {context.setups.filter(setup => setup.strategy_id === selectedStrategy.id).map(setup => <Link key={setup.id} href={`/playbook?setup=${setup.id}`} className="playbook-related-link"><span><strong>{setup.name}</strong><small>{setup.description || 'View setup criteria'}</small></span><ArrowRight aria-hidden="true" /></Link>)}
                {!context.setups.some(setup => setup.strategy_id === selectedStrategy.id) && <p className="muted">No setups linked to this strategy yet.</p>}
              </div>
            </> : <>
              <div className="playbook-content-heading"><span aria-hidden="true"><ListChecks /></span><div><small>Execution framework</small><h3>Setup rules</h3></div></div>
              <div className="playbook-rules-grid">
                <div className="playbook-rule-card"><span aria-hidden="true"><Target /></span><h3>Entry criteria</h3><p className="prose">{selectedSetup?.entry_criteria || 'Not recorded yet.'}</p></div>
                <div className="playbook-rule-card"><span aria-hidden="true"><ShieldCheck /></span><h3>Invalidation</h3><p className="prose">{selectedSetup?.invalidation_criteria || 'Not recorded yet.'}</p></div>
                <div className="playbook-rule-card"><span aria-hidden="true"><TrendingUp /></span><h3>Management plan</h3><p className="prose">{selectedSetup?.management_rules || 'Not recorded yet.'}</p></div>
              </div>
            </>}

            {selectedTrades.length > 0 && <>
              <div className="playbook-section-heading"><div><small>Evidence</small><h3>Recent trades</h3></div><span>{selectedTrades.length}</span></div>
              <div className="playbook-related">
                {selectedTrades.slice(0, 5).map(trade => <Link key={trade.id} href={`/trades/${trade.id}`} className="playbook-related-link playbook-trade-link"><span><strong>{trade.symbol}</strong><small>{trade.opened_at.slice(0, 10)} · {trade.direction}</small></span><Pnl value={trade.net_pnl} currency={scope.currency} /></Link>)}
              </div>
            </>}
          </div>
        </> : <Empty title="Build your playbook" description="Select a strategy or setup to inspect its rules and trading results." />}
      </section>
    </div>

  </>;
}
