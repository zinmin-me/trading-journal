import {AccountForm} from '@/components/account-form';
import {PageHead} from '@/components/ui';
import {getContext} from '@/lib/data';

export default async function NewAccount() {
  const {profile} = await getContext();
  return <>
    <PageHead eyebrow="Accounts" title="Add account" description="Create a trading account for your trades and performance history." />
    <AccountForm defaultCurrency={profile.default_currency} />
  </>;
}
