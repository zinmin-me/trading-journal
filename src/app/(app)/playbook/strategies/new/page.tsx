import {StrategyForm} from '@/components/playbook-form';
import {PageHead} from '@/components/ui';

export default function NewStrategy() {
  return <>
    <PageHead eyebrow="Playbook / Strategies" title="New strategy" description="Define the repeatable rules and market conditions behind your trading approach." />
    <StrategyForm />
  </>;
}
