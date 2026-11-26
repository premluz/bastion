import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { SubtleMoney } from '../trail/SubtleMoney';
import { Badge } from '@astryxdesign/core/Badge';
import type { HistoryEntry } from '../../contracts/props/history-item';
import { formatHistoryAmount } from './accountHistory';
import { PrototypeHint } from './PrototypeNotice';
import { historyLeading, type HistoryLeadingMode } from './HistoryLeading';
import pressStyles from '../../theme/press.module.css';
import styles from './HistoryItem.module.css';

export interface HistoryItemProps {
  entry: HistoryEntry;
  onSelect?: (entry: HistoryEntry) => void;
  /** What fills the circle (HistoryLeading.tsx). */
  leading?: HistoryLeadingMode;
}

// The title and the amount in the asset rows' weight, medium (AssetRow's name and price; 2026-10-27, direct feedback).
// Shell row with validated data props; no registry action or engine dependency.
export function HistoryItem({ entry, onSelect, leading = 'avatar' }: HistoryItemProps) {
  const amount = entry.displayAmount ?? formatHistoryAmount(entry);
  const visual = historyLeading(entry, leading);
  const item = (
    <Item className={`${styles.root} ${pressStyles.press}`} density="spacious" data-testid={`history-${entry.id}`}
      label={<Text weight="medium">{entry.title}</Text>} description={entry.detail}
      {...(onSelect ? { onClick: () => onSelect(entry) } : {})}
      startContent={<span className={styles.asset} data-icon={visual.isFilled ? '' : undefined}>{visual.content}</span>}
      endContent={<span className={styles.value}>
        {amount && <Text type="body" weight="medium" hasTabularNumbers className={entry.direction === 'in' ? styles.incoming : styles.amount}><SubtleMoney text={amount} /></Text>}
        {entry.status !== 'confirmed' && <Badge variant={entry.status === 'failed' ? 'error' : 'neutral'}
          {...(entry.status === 'failed' ? {} : { className: styles.pending })}
          label={entry.status === 'failed' ? 'Failed' : 'Pending'} />}
      </span>} />
  );
  return onSelect ? item : <PrototypeHint>{item}</PrototypeHint>;
}
