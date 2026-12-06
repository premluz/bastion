import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { ArrowDownIcon, ArrowUpIcon } from '@heroicons/react/24/outline';
import type { TimeSeriesProps } from '../../contracts/props/time-series';
import { SubtleMoney } from '../trail/SubtleMoney';
import { deltaTone } from './TrendDelta';
import styles from './StatStrip.module.css';

type StatStripEntry = NonNullable<TimeSeriesProps['statStrip']>[number];

// A chart's summary figures in even columns at body size (2026-12-01, direct feedback: the hero-size figures read
// too dense, the start and end crowded together, and the change had no direction).
export function StatStrip({ entries }: { entries: readonly StatStripEntry[] }) {
  return (
    <dl className={styles.strip}>
      {entries.map((entry) => {
        const tone = entry.deltaPercent === undefined ? undefined : deltaTone(entry.deltaPercent);
        return (
          <div key={entry.label} className={styles.entry}>
            <dt><Text type="supporting" color="secondary">{entry.label}</Text></dt>
            <dd className={styles.value} {...(tone ? { 'data-tone': tone } : {})}>
              {tone === 'up' && <Icon icon={ArrowUpIcon} size="sm" color="inherit" />}
              {tone === 'down' && <Icon icon={ArrowDownIcon} size="sm" color="inherit" />}
              <Text type="body" weight="semibold" hasTabularNumbers color="inherit"><SubtleMoney text={String(entry.value)} /></Text>
            </dd>
            {entry.detail && <dd><Text type="supporting" color="secondary" hasTabularNumbers>{entry.detail}</Text></dd>}
          </div>
        );
      })}
    </dl>
  );
}
