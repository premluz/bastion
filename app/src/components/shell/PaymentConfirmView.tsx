import { Button } from '@astryxdesign/core/Button';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { useSlideConfirmStore } from '../../engine/stores/slideConfirmStore';
import { FlowStep } from './FlowLayer';
import { ReplacingText } from '../trail/ReplacingText';
import shimmer from '../trail/ThinkingTrail.module.css';
import { paymentConfirmScene } from './paymentConfirmScene';
import type { SheetHeaderProps } from './SheetHeader';
import { SlidePaymentConfirm } from './SlidePaymentConfirm';
import moneyStyles from './MoneyFlows.module.css';
import styles from './ActionsFlow.module.css';

// Confirm goes straight into the send (2026-12-03, direct feedback: the simulated Face ID step left a gap; supersedes
// 2026-11-24 "Confirm runs a simulated Face ID step").
export type PaymentConfirmMode = 'review' | 'sending' | 'sent';

/** Units a second for the action's label as it unwrites one word and writes the next (the banner's status pace). */
const LABEL_STREAM_SPEED = 60;
const ACTION_LABEL: Record<PaymentConfirmMode, string> = { review: 'Confirm', sending: 'Sending…', sent: 'Done' };

// The confirmation screen itself (2026-11-07), apart from what drives it, so a journey's own step (PaymentConfirmStep)
// and a chat transfer shown full screen (useConfirmationStage, 2026-12-03) are the same screen: the payment card drawn
// through the renderer (the registry is its only door) as a page — a header like the other steps, no card, the two ends
// and the amount, the details open, Confirm at the bottom.
export interface PaymentConfirmViewProps {
  /** The header while reviewing: the action's own name. */
  name: string;
  /** The payment card's props; its presentation and mode are the screen's. */
  card: Record<string, unknown>;
  mode: PaymentConfirmMode; leading: 'back' | 'close'; onLeave: () => void;
  /** Returning false says the send could not start, so a slid confirmation goes back to rest. */
  onConfirm: () => boolean | void; onDone: () => void;
}

// Two confirmations (2026-12-13, direct request): sliding is the default (SlidePaymentConfirm); the Confirm button stays
// behind Settings > Slide to confirm.
export function PaymentConfirmView(props: PaymentConfirmViewProps) {
  const slides = useSlideConfirmStore((state) => state.enabled);
  return slides ? <SlidePaymentConfirm {...props} /> : <ButtonPaymentConfirm {...props} />;
}

function ButtonPaymentConfirm({ name, card, mode, leading, onLeave, onConfirm, onDone }: PaymentConfirmViewProps) {
  // One button through the send (2026-12-06, direct request): it fades to inactive and back (primary-state.css), and its
  // label unwrites itself and writes the next, Sending… shimmering as the header does.
  const label = ACTION_LABEL[mode];
  const footer = <Button label={label} variant={mode === 'sent' ? 'contrast' : 'primary'} className={moneyStyles.primary} isDisabled={mode === 'sending'}
    onClick={mode === 'sent' ? onDone : onConfirm}>
    <ReplacingText text={label} speed={LABEL_STREAM_SPEED} settledClassName={mode === 'sending' ? shimmer.shimmerText : undefined} />
  </Button>;
  // The header follows the send: the action's name (2026-11-08, direct feedback: not "Confirm"), then Sending… shimmering, then Transfer complete (2026-11-08, direct feedback).
  // The way out stays in place and steps back once the send is running (2026-12-03, direct feedback: it vanished abruptly).
  const header: SheetHeaderProps = mode === 'sending' ? { title: 'Sending…', titleState: 'busy', leading, isLeadingReceded: true }
    : mode === 'sent' ? { title: 'Transfer complete', titleState: 'done', leading, isLeadingReceded: true }
    : { title: name, leading, onLeadingClick: onLeave };
  return <FlowStep header={header} footer={footer}>
    <div className={styles.confirm}><SceneRenderer scene={paymentConfirmScene(name, card, mode, 'check')} /></div>
  </FlowStep>;
}
