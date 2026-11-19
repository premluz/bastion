import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import type { AttentionItem } from '../../engine/attentionQueue';
import type { AttentionQueue } from './useAttentionQueue';
import { ATTENTION_ICON } from './attentionIcons';
import { MagicBorder } from './MagicBorder';
import pressStyles from '../../theme/press.module.css';
import styles from './DockAlert.module.css';

export interface DockAlertProps {
  queue: AttentionQueue;
  /** An item with a scenario expands into the assistant; the others open the sheet of choices (as AttentionSection). */
  onScenario: (item: AttentionItem) => void;
}

// The first thing that needs the user, floating just above the dock (2026-11-14, direct request with a mock), in place of
// the home's attention card: two compact lines — the kind's mark, the title, the one thing to do under it — on a squarer pane than
// the round cards of the page. A separate component, not a restyled AttentionCard: it lives in the dock, not the page,
// and it is lower and tighter, its action under the title. Resolved, it goes and the next item takes its place.
export function DockAlert({ queue, onScenario }: DockAlertProps) {
  const item = queue.items[0];
  if (!item) return null;
  const isProcessing = queue.processing.includes(item.id);
  const open = () => (item.scenario ? onScenario(item) : queue.open(item.id));
  return <div className={`${styles.press} ${pressStyles.press}`}>
    <MagicBorder isActive={isProcessing} variant="bottom" className={styles.frame}>
      <ClickableCard key={item.id} className={styles.root} padding={0} onClick={open} data-attention-kind={item.kind} data-attention-item={item.id}
        label={`${item.title}${item.action ? `, ${item.action}` : ''}${isProcessing ? ', in progress' : ''}`}>
        <span className={styles.mark}><Icon icon={ATTENTION_ICON[item.kind]} size="sm" /></span>
        <span className={styles.text}>
          <Text type="body" className={styles.title}>{item.title}</Text>
          {item.action && <Text type="supporting" color="secondary" className={styles.action}>{item.action}</Text>}
        </span>
      </ClickableCard>
    </MagicBorder>
  </div>;
}
