import Link from 'next/link';
import {saveSetup, saveStrategy} from '@/app/actions';
import {SelectControl} from '@/components/select-control';
import type {Setup, Strategy} from '@/lib/types';

export function StrategyForm({strategy}: {strategy?: Strategy}) {
  const cancelHref = strategy ? `/playbook?strategy=${strategy.id}` : '/playbook';

  return <section className="panel playbook-form">
    <div className="panel-header"><h2>{strategy ? 'Edit strategy' : 'Strategy details'}</h2></div>
    <form action={saveStrategy}>
      {strategy && <input type="hidden" name="id" value={strategy.id} />}
      <div className="form-section">
        <div className="field"><label htmlFor="strategy_name">Name</label><input className="input" id="strategy_name" name="name" defaultValue={strategy?.name} placeholder="Breakout continuation" required autoFocus /></div>
        <div className="field section-gap"><label htmlFor="strategy_description">Description</label><textarea className="textarea" id="strategy_description" name="description" defaultValue={strategy?.description ?? ''} placeholder="What market behavior is this strategy designed to capture?" /></div>
        <div className="field section-gap"><label htmlFor="rules">Trading rules</label><textarea className="textarea" id="rules" name="rules" defaultValue={strategy?.rules ?? ''} placeholder="Define the conditions, risk limits, and rules that must be followed." /></div>
        <label className="section-gap" style={{display: 'block'}}><input type="checkbox" name="active" defaultChecked={strategy?.active ?? true} /> Active</label>
      </div>
      <div className="form-actions"><Link className="button" href={cancelHref}>Cancel</Link><button className="button primary">Save strategy</button></div>
    </form>
  </section>;
}

export function SetupForm({setup, strategies, defaultStrategyId}: {setup?: Setup; strategies: Strategy[]; defaultStrategyId?: string}) {
  const cancelHref = setup ? `/playbook?setup=${setup.id}` : '/playbook';

  return <section className="panel playbook-form">
    <div className="panel-header"><h2>{setup ? 'Edit setup' : 'Setup details'}</h2></div>
    <form action={saveSetup}>
      {setup && <input type="hidden" name="id" value={setup.id} />}
      <div className="form-section">
        <div className="form-grid">
          <div className="field"><label htmlFor="setup_name">Name</label><input className="input" id="setup_name" name="name" defaultValue={setup?.name} placeholder="Liquidity sweep reversal" required autoFocus /></div>
          <div className="field"><label htmlFor="strategy_id">Strategy</label><SelectControl id="strategy_id" name="strategy_id" defaultValue={setup?.strategy_id ?? defaultStrategyId ?? ''}><option value="">Independent setup</option>{strategies.map(strategy => <option key={strategy.id} value={strategy.id}>{strategy.name}</option>)}</SelectControl></div>
        </div>
        {([
          ['description', 'Description', 'Summarize the market structure and purpose of this setup.'],
          ['entry_criteria', 'Entry criteria', 'What must be true before entering?'],
          ['invalidation_criteria', 'Invalidation criteria', 'What conditions make this setup invalid?'],
          ['management_rules', 'Management rules', 'Define stop movement, scaling, and exit rules.'],
        ] as const).map(([key, label, placeholder]) => <div className="field section-gap" key={key}><label htmlFor={key}>{label}</label><textarea className="textarea" id={key} name={key} defaultValue={setup?.[key] ?? ''} placeholder={placeholder} /></div>)}
        <label className="section-gap" style={{display: 'block'}}><input type="checkbox" name="active" defaultChecked={setup?.active ?? true} /> Active</label>
      </div>
      <div className="form-actions"><Link className="button" href={cancelHref}>Cancel</Link><button className="button primary">Save setup</button></div>
    </form>
  </section>;
}
