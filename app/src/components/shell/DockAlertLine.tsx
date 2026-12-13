import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import type { AttentionItem } from '../../engine/attentionQueue';
import type { AlertTopUp } from './useAlertTopUp';
import { ATTENTION_ICON } from './attentionIcons';
import { ActivityOrb } from '../trail/ActivityOrb';
import { ReplacingText } from '../trail/ReplacingText';
import '../../theme/sending.css';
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

// The banner's slim line (DockAlert): the kind's mark and the message, nothing more (2026-12-07, direct feedback: no action
// pill — it is clearly an alert, and the whole banner is the tap). While the top-up runs the whole line says what the
// assistant is doing (2026-12-06, direct feedback): the warning sinks and the chat's thinking orb rises in its place, the
// alert unwrites itself into the status. Asking, it unwrites to nothing and no orb
// rises: the banner's surface is the question then (DockAlertQuestion). Sent, the orb gives its place to the transfer's own
// check (2026-12-08): the closing screen carries it down into this slot (PaneStage's shared part), so the screen is seen to
// become the banner.
export function DockAlertLine({ item, topUp, isProcessing, onOpen }: DockAlertLineProps) {
  const isAsking = Boolean(topUp?.isAsking);
  const name = topUp?.label ?? item.headline ?? item.title;
  return <ClickableCard key={item.id} className={styles.root} padding={0} onClick={onOpen} data-attention-kind={topUp ? undefined : item.kind}
    data-attention-item={item.id} label={`${name}${isProcessing ? ', in progress' : ''}`}>
    <span className={styles.mark} data-thinking={topUp ? '' : undefined}>
      <span className={styles.warning}><Icon icon={ATTENTION_ICON[item.kind]} size="sm" /></span>
      {topUp && !isAsking && !topUp.isSent && <span className={styles.orb}><ActivityOrb variant="S2" size="sm" label={name} /></span>}
      {topUp?.isSent && <span className={styles.done} data-pane-part="check" data-pane-fit="box">
        <svg viewBox="0 0 24 24" className={styles.check} aria-hidden="true"><path d="M6.5 12.5l3.5 3.5 7.5-8" /></svg>
      </span>}
    </span>
    <Text type="body" className={styles.title}>
      <ReplacingText text={isAsking ? '' : name} speed={isAsking ? ASKING_STREAM_SPEED : STATUS_STREAM_SPEED} settledClassName={topUp?.isWorking ? styles.busy : undefined} />
    </Text>
    {!topUp && <span className={styles.chevron}><Icon icon={ChevronRightIcon} size="sm" color="secondary" /></span>}
  </ClickableCard>;
}
