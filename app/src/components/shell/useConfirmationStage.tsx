import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PaymentCardPropsSchema } from '../../contracts/props/payment-card';
import type { HydratedScene } from '../../contracts/scene';
import { findPane, hasPreparingStep, holdPane, PANE_PREPARING_MS, PANE_READY_BEAT_MS } from '../../engine/paneHold';
import { useFullScreenConfirmStore } from '../../engine/stores/fullScreenConfirmStore';
import { canStage, PaneStage } from './PaneStage';
import { PaymentConfirmView } from './PaymentConfirmView';

const PANE = 'payment-card';
const PREPARING_LABEL = 'Preparing transfer';
/** The screen's header while reviewing: neutral, since the card's own title ("Pay Priya Nair") repeats the To row under it
 *  (2026-12-03, design review). */
const REVIEW_TITLE = 'Review payment';
/** The scenario stages the full screen can show; any other (cancelled, edited) sends it back to the thread. */
const STAGED = new Set(['review', 'confirming', 'sending', 'sent']);

type Phase = 'idle' | 'preparing' | 'up' | 'closing' | 'done';

// A chat transfer's confirmation as a full screen (2026-12-03, direct request; Settings > Full-screen confirmation): the
// assistant says what it found, a step reads "Preparing transfer…", and when the transfer is ready the confirmation
// opens out of that step over the whole app — the screen the actions journey confirms with. Confirm, the send, the
// result; Done closes it back into the thread, where it stays as the in-chat confirmation. Closed before confirming, it
// lands as the in-chat card with its own Confirm. Runs once per transfer, and only for a review reached while watching:
// a thread reopened on a waiting review shows the card.
export function useConfirmationStage({ scene, flowStage, isEnabled, onConfirm }: {
  /** The scenario's scene holding the payment card; null before it has one. */
  scene: HydratedScene | null;
  flowStage: string;
  isEnabled: boolean;
  onConfirm: () => void;
}): { scope: React.RefObject<HTMLElement | null>; scene: HydratedScene | null; isUp: boolean; isShown: boolean; stage: ReactNode } {
  const scope = useRef<HTMLElement>(null);
  const isOn = useFullScreenConfirmStore((state) => state.enabled) && isEnabled;
  const [phase, setPhase] = useState<Phase>('idle');
  const [hasOpened, setHasOpened] = useState(false);
  const [seenStage, setSeenStage] = useState(flowStage);
  if (seenStage !== flowStage) {
    setSeenStage(flowStage);
    if (phase === 'idle' && isOn && flowStage === 'review') setPhase('preparing');
    else if (phase === 'preparing' && flowStage !== 'review') setPhase('done');
    else if (phase === 'up' && !STAGED.has(flowStage)) setPhase('closing');
  }
  const ownsStep = scene ? hasPreparingStep(scene, PANE) : false;
  useEffect(() => {
    if (phase !== 'preparing') return undefined;
    // A transcript that is not the one on screen keeps its confirmation in the thread.
    if (!canStage(scope.current)) { setPhase('done'); return undefined; }
    const timer = window.setTimeout(() => setPhase('up'), ownsStep ? PANE_READY_BEAT_MS : PANE_PREPARING_MS);
    return () => window.clearTimeout(timer);
  }, [phase, ownsStep]);
  // Held: the thread waits on the full screen. As it closes the thread already holds everything it will (the card, what
  // is said after it), so the screen closes onto the card where it will stay; said afterwards, the line would push the
  // card up just as it landed (2026-12-03, direct feedback: "movement when it settles").
  const isUp = phase === 'preparing' || phase === 'up';
  const pane = scene ? findPane(scene, PANE) : undefined;
  const card = pane ? PaymentCardPropsSchema.parse(pane.props) : null;
  // The pane once it is in the thread; until then the step it opens out of, the last one said.
  const source = () => scope.current?.querySelector('[data-payment-card]')
    ?? Array.from(scope.current?.querySelectorAll('[data-node-type="thinking-findings"]') ?? []).at(-1) ?? null;
  const close = () => setPhase('closing');
  const mode = flowStage === 'sending' || flowStage === 'sent' ? flowStage : 'review';
  return {
    scope,
    scene: scene && isUp ? holdPane(scene, PANE, hasOpened ? 'cover' : 'seed', PREPARING_LABEL) : scene,
    isUp,
    // Still on screen while it closes: what the thread adds under the card waits for it, or the scroll moves the card the
    // screen is shrinking into (2026-12-06, direct feedback: Daniel's Done should settle as the mortgage's does).
    isShown: isUp || phase === 'closing',
    stage: card && (phase === 'up' || phase === 'closing') ? <PaneStage aria-label={REVIEW_TITLE} source={source} isOpen={phase === 'up'}
      onOpened={() => setHasOpened(true)} onClosed={() => setPhase('done')}>
      <PaymentConfirmView name={REVIEW_TITLE} card={card} mode={mode} leading="close" onLeave={close} onConfirm={onConfirm} onDone={close} />
    </PaneStage> : null,
  };
}
