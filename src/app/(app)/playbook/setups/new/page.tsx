import {SetupForm} from '@/components/playbook-form';
import {PageHead} from '@/components/ui';
import {getContext} from '@/lib/data';

export default async function NewSetup({searchParams}: {searchParams: Promise<{strategy?: string}>}) {
  const [context, params] = await Promise.all([getContext(), searchParams]);
  const defaultStrategyId = context.strategies.some(strategy => strategy.id === params.strategy) ? params.strategy : undefined;

  return <>
    <PageHead eyebrow="Playbook / Setups" title="New setup" description="Document the entry, invalidation, and management criteria for a repeatable trade." />
    <SetupForm strategies={context.strategies} defaultStrategyId={defaultStrategyId} />
  </>;
}
