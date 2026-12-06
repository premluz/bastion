import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import type { AttentionItem } from '../../engine/attentionQueue';
import type { AlertTopUp } from './useAlertTopUp';
import { ATTENTION_ICON } from './attentionIcons';
import { ActivityOrb } from '../trail/ActivityOrb';
import { ReplacingText } from '../trail/ReplacingText';
import styles from './DockAlert.module.css';

/** Units a second for the banner's status as it unwrites one line and writes the next (2026-12-06: 90 read as too fast). */
const STATUS_STREAM_SPEED = 60;
/** Faster when the line only clears to make room for the question: nothing is left to read. */
const ASKING_STREAM_SPEED = 120;

export interface DockAlertLineProps {
  item: AttentionItem;
  /** The item's own top-up while it runs, else null. */
  topUp: AlertTopUp | null;
  isProcessing: boolean;
  onOpen: () => void;
}

// The banner's slim line (DockAlert): the kind's mark, the title, the action pill. While the top-up runs the whole line
// says what the assistant is doing (2026-12-06, direct feedback): the warning sinks and the chat's thinking orb rises in
// its place, the alert unwrites itself into the status, the action folds away. Asking, it unwrites to nothing and no orb
// rises: the banner's surface is the question then (DockAlertQuestion).
export function DockAlertLine({ item, topUp, isProcessing, onOpen }: DockAlertLineProps) {
  const isAsking = Boolean(topUp?.isAsking);
  const name = topUp?.label ?? item.title;
  return <ClickableCard key={item.id} className={styles.root} padding={0} onClick={onOpen} data-attention-kind={topUp ? undefined : item.kind}
    data-attention-item={item.id} label={`${name}${item.action && !topUp ? `, ${item.action}` : ''}${isProcessing ? ', in progress' : ''}`}>
    <span className={styles.mark} data-thinking={topUp ? '' : undefined}>
      <span className={styles.warning}><Icon icon={ATTENTION_ICON[item.kind]} size="sm" /></span>
      {topUp && !isAsking && <span className={styles.orb}><ActivityOrb variant="S2" size="sm" label={name} /></span>}
    </span>
    <Text type="supporting" className={styles.title}>
      <ReplacingText text={isAsking ? '' : name} speed={isAsking ? ASKING_STREAM_SPEED : STATUS_STREAM_SPEED} settledClassName={topUp?.isWorking ? styles.busy : undefined} />
    </Text>
    {item.action && <span className={styles.actionSlot} data-folded={topUp ? '' : undefined} aria-hidden={Boolean(topUp)}>
      <span className={styles.action}>{item.action}</span>
    </span>}
  </ClickableCard>;
}
