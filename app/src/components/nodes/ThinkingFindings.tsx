import { SparklesIcon } from '@heroicons/react/24/outline';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import type { ThinkingFindingsProps } from '../../contracts/props/thinking-findings';
import { ActivityOrb } from '../trail/ActivityOrb';
import shimmer from '../trail/ThinkingTrail.module.css';
import styles from './ThinkingFindings.module.css';
import { thoughtForLabel } from '../trail/thoughtFor';

export function ThinkingFindings({ label, steps, activeIndex, isComplete }: ThinkingFindingsProps) {
  const visible = isComplete ? steps : steps.slice(0, activeIndex + 1);
  const seconds = steps.reduce((total, step) => total + step.durationMs, 0) / 1000;
  return <section aria-label={label} data-thinking-complete={isComplete}>
    <Collapsible key={isComplete ? 'settled' : 'active'} defaultIsOpen={false}
      trigger={<span className={styles.trigger}>
        {/* While it works, the activity orb (2026-10-28, direct request: S2); once done, the sparkle. */}
        {isComplete ? <Icon icon={SparklesIcon} size="sm" /> : <ActivityOrb variant="S2" size="sm" label={label} />}
        <Text color="secondary" className={isComplete ? '' : shimmer.shimmerText}>
          {isComplete ? thoughtForLabel(seconds * 1000) : label}</Text></span>}>
      <ol className={styles.rail} aria-live={isComplete ? 'off' : 'polite'}>
        {visible.map((step, index) => {
          const active = !isComplete && index === activeIndex;
          return <li key={step.id} className={styles.row} data-finding-state={active ? 'working' : 'resolved'}>
            <Icon icon={active ? 'wrench' : 'check'} size="sm" color="secondary" />
            <Text color="secondary" className={active ? shimmer.shimmerText : ''}>{active ? step.label : step.detail ?? step.label}</Text>
          </li>;
        })}
      </ol>
    </Collapsible>
  </section>;
}
