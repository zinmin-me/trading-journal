import {notFound} from 'next/navigation';
import {SetupForm} from '@/components/playbook-form';
import {PageHead} from '@/components/ui';
import {getContext} from '@/lib/data';

export default async function EditSetup({params}: {params: Promise<{id: string}>}) {
  const [{id}, context] = await Promise.all([params, getContext()]);
  const setup = context.setups.find(item => item.id === id);

  if (!setup) notFound();

  return <>
    <PageHead
      eyebrow="Playbook / Setups"
      title={`Edit ${setup.name}`}
      description="Refine the entry criteria, invalidation conditions, and management plan for this setup."
    />
    <SetupForm setup={setup} strategies={context.strategies} />
  </>;
}
