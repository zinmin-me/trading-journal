import {notFound} from 'next/navigation';
import {AccountForm} from '@/components/account-form';
import {PageHead} from '@/components/ui';
import {getContext} from '@/lib/data';

export default async function EditAccount({params}: {params: Promise<{id: string}>}) {
  const [{id}, context] = await Promise.all([params, getContext()]);
  const account = context.accounts.find(item => item.id === id);
  if (!account) notFound();

  return <>
    <PageHead eyebrow="Accounts" title={`Edit ${account.name}`} description="Update this trading account and its display settings." />
    <AccountForm account={account} defaultCurrency={context.profile.default_currency} />
  </>;
}
