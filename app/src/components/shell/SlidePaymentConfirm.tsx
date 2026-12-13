import { useState } from 'react';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { FlowStep } from './FlowLayer';
import { paymentConfirmScene } from './paymentConfirmScene';
import type { PaymentConfirmViewProps } from './PaymentConfirmView';
import { RingSweep } from './RingSweep';
import type { Point } from './ringSweepGeometry';
import type { SheetHeaderProps } from './SheetHeader';
import { SlideToSubmit } from './SlideToSubmit';
import styles from './ActionsFlow.module.css';

const LABELS = { label: 'Slide to confirm', loadingLabel: 'Sending…', doneLabel: 'Sent', actionLabel: 'Done' } as const;

// The confirmation screen confirmed by sliding (2026-12-13, direct request, after Premlab's slide-to-submit-v2). The bar
// carries the progress and the check while the route shows the money moving (landing 'destination', FlowLight); once the
// check has stood its hold, a ring grows from the knob across the screen and brings the result inside it: the same card
// landed on its check, "Sent to …", under "Transfer complete" (RingSweep). Back on review (the send fell through), the
// sweep is undone with it.
export function SlidePaymentConfirm({ name, card, mode, leading, onLeave, onConfirm, onDone }: PaymentConfirmViewProps) {
  const [origin, setOrigin] = useState<Point | null>(null);
  const [seenMode, setSeenMode] = useState(mode);
  if (seenMode !== mode) {
    setSeenMode(mode);
    if (mode === 'review') setOrigin(null);
  }
  const isSwept = mode === 'sent' && origin !== null;
  // The action's name until the result arrives with the ring; the way out steps back once the send is running.
  const header: SheetHeaderProps = isSwept ? { title: 'Transfer complete', titleState: 'done', leading, isLeadingReceded: true }
    : mode === 'review' ? { title: name, leading, onLeadingClick: onLeave } : { title: name, leading, isLeadingReceded: true };
  const footer = <div className={styles.slideSpan}><div className={styles.slideSpanBar}>
    <SlideToSubmit {...LABELS} mode={mode} onSubmit={onConfirm} onAction={onDone} onSettle={setOrigin} />
  </div></div>;
  return <FlowStep header={header} footer={footer}>
    <div className={styles.confirm}>
      <RingSweep isSwept={isSwept} origin={origin}
        before={<SceneRenderer scene={paymentConfirmScene(name, card, mode, 'destination')} />}
        after={<SceneRenderer scene={paymentConfirmScene(name, card, 'sent', 'receipt')} />} />
    </div>
  </FlowStep>;
}
