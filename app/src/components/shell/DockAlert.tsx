import { useState } from 'react';
import type { AttentionItem } from '../../engine/attentionQueue';
import type { AttentionQueue } from './useAttentionQueue';
import { config } from '../../config';
import { MagicBorder } from './MagicBorder';
import { ParticleDissolve } from './ParticleDissolve';
import { DockAlertLine } from './DockAlertLine';
import { DockAlertQuestion } from './DockAlertQuestion';
import { DockAlertScrim } from './DockAlertScrim';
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
  // Some items are not the banner's to show (config.attention.dockHiddenIds): the first one it may show is its item.
  const item = queue.items.find((candidate) => !config.attention.dockHiddenIds.includes(candidate.id));
  // The first item arrives with the dock (GlowDock's .alert); one that follows a resolved item comes in on its own.
  const [firstId] = useState(item?.id);
  if (!item) return null;
  const topUp = queue.topUp.item?.id === item.id ? queue.topUp : null;
  const isProcessing = queue.processing.includes(item.id) || Boolean(topUp);
  // Asking, the banner is the question (2026-12-06, the fluidity law in DECISIONS): its line clears (DockAlertLine) and the
  // one surface grows around DockAlertQuestion; answered, it folds back onto the line and the status writes in.
  const isAsking = Boolean(topUp?.isAsking);
  const open = () => (item.scenario ? onScenario(item) : queue.open(item.id));
  // The top-up's banner is the active component (2026-12-06); once the transfer is done it turns to dust (same day, direct
  // request: "the banner dissolves particle") before the next item comes forward.
  return <>
    {item.scenario && <DockAlertScrim isOpen={isAsking} onClose={queue.topUp.cancel} />}
    <div key={item.id} ref={topUp ? topUp.bannerRef : null} className={isAsking ? styles.press : `${styles.press} ${pressStyles.press}`}
      data-alert-next={item.id === firstId ? undefined : ''} data-alert-asking={isAsking ? '' : undefined}>
      <ParticleDissolve dissolved={topUp?.phase === 'leaving'} settings={config.attention.dissolve} onDone={queue.topUp.left}>
      <MagicBorder isActive={isProcessing && !isAsking} variant="bottom" className={styles.frame}>
        <div className={styles.surface} data-alert-kind={topUp?.isSent ? 'sent' : topUp ? undefined : item.kind}>
          <div className={styles.line} inert={isAsking} data-busy={topUp ? '' : undefined}>
            <DockAlertLine item={item} topUp={topUp} isProcessing={isProcessing} onOpen={open} />
          </div>
          {item.scenario && <DockAlertQuestion item={item} isOpen={isAsking} onConfirm={queue.topUp.choose} onCancel={queue.topUp.cancel} />}
        </div>
      </MagicBorder>
      </ParticleDissolve>
    </div>
  </>;
}
