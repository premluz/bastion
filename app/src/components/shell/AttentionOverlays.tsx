import { alertTopUp } from '../../engine/mortgageTopUpScenes';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import type { AttentionQueue } from './useAttentionQueue';
import { PaneStage } from './PaneStage';
import { PaymentConfirmStep } from './PaymentConfirmStep';
import { ResolutionSheet } from './ResolutionSheet';

/** The full-screen confirmation's header, as a chat transfer's (useConfirmationStage). */
const REVIEW_TITLE = 'Review payment';

// What the attention queue opens over the whole phone: an item's sheet of choices, and the mortgage banner's own top-up
// (useAlertTopUp, 2026-12-06) — its sheet asking where from (unless the banner asks it itself, DockAlertQuestion), then its
// transfer full screen, grown out of the banner.
export function AttentionOverlays({ queue }: { queue: AttentionQueue }) {
  const { openItem, topUp } = queue;
  const spendingCents = useLedgerStore((store) => store.ledger.cashCents);
  if (openItem) return <ResolutionSheet key={openItem.id} item={openItem} onClose={queue.close} onConfirm={queue.confirm} />;
  if (!topUp.item) return null;
  if (topUp.isAsking) return null;
  if (topUp.phase === 'choosing') return <ResolutionSheet key={topUp.item.id} item={topUp.item} onClose={topUp.cancel} onConfirm={topUp.choose} />;
  if (!topUp.source || (topUp.phase !== 'review' && topUp.phase !== 'closing')) return null;
  const { confirmation, command } = alertTopUp(topUp.source, spendingCents);
  return <PaneStage aria-label={REVIEW_TITLE} source={() => topUp.bannerRef.current} isOpen={topUp.phase === 'review'}
    onOpened={() => undefined} onClosed={topUp.closed}>
    <PaymentConfirmStep name={REVIEW_TITLE} confirmation={confirmation} command={command} leading="close"
      onBack={() => topUp.close(false)} onDone={() => topUp.close(true)} />
  </PaneStage>;
}
