import {notFound} from 'next/navigation';
import {StrategyForm} from '@/components/playbook-form';
import {PageHead} from '@/components/ui';
import {getContext} from '@/lib/data';

export default async function EditStrategy({params}: {params: Promise<{id: string}>}) {
  const [{id}, context] = await Promise.all([params, getContext()]);
  const strategy = context.strategies.find(item => item.id === id);

  if (!strategy) notFound();

  return <>
    <PageHead
      eyebrow="Playbook / Strategies"
      title={`Edit ${strategy.name}`}
      description="Refine the market thesis, execution rules, and availability of this strategy."
    />
    <StrategyForm strategy={strategy} />
  </>;
}
