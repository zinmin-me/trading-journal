import {SelectControl, SuggestionControl} from '@/components/select-control';
import Link from 'next/link';
import {saveAccount} from '@/app/actions';
import type {Account} from '@/lib/types';
import {decimalInput} from '@/lib/format';

export function AccountForm({account, defaultCurrency}: {account?: Account; defaultCurrency: string}) {
  return <div id="account-form" className="panel section-gap" style={{maxWidth: 740}}>
    <div className="panel-header"><h2>{account ? 'Edit account' : 'Add account'}</h2></div>
    <form action={saveAccount} className="form-section">
      {account && <input type="hidden" name="id" value={account.id} />}
      <div className="form-grid">
        <div className="field"><label htmlFor="name">Account name</label><input className="input" id="name" name="name" defaultValue={account?.name} required /></div>
        <div className="field"><label htmlFor="broker">Broker</label><input className="input" id="broker" name="broker" defaultValue={account?.broker ?? ''} /></div>
        <div className="field"><label htmlFor="account_type">Type</label><SuggestionControl id="account_type" name="account_type" list="account-types" defaultValue={account?.account_type ?? 'Personal'} required /><datalist id="account-types">{['Personal', 'Demo', 'Prop Challenge', 'Funded'].map(type => <option key={type} value={type} />)}</datalist></div>
        <div className="field"><label htmlFor="currency">Currency</label><input className="input" id="currency" name="currency" maxLength={3} defaultValue={account?.currency ?? defaultCurrency} required /></div>
        <div className="field"><label htmlFor="starting_balance">Starting balance</label><input className="input" id="starting_balance" name="starting_balance" type="number" step="any" defaultValue={decimalInput(account?.starting_balance ?? '0')} required /></div>
        <div className="field"><label htmlFor="status">Status</label><SelectControl id="status" name="status" defaultValue={account?.status ?? 'ACTIVE'}><option>ACTIVE</option><option>ARCHIVED</option></SelectControl></div>
      </div>
      <div className="actions section-gap"><Link className="button" href="/accounts">Cancel</Link><button className="button primary">{account ? 'Save changes' : 'Add account'}</button></div>
    </form>
  </div>;
}
