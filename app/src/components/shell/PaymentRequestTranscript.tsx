import { useMemo } from 'react';
import type { PaymentCardProps } from '../../contracts/props/payment-card';
import { buildPaymentRequestScene } from '../../engine/paymentRequestScenes';
import type { PaymentRequestAction, PaymentRequestState } from '../../engine/paymentRequestState';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { useConfirmationStage } from './useConfirmationStage';
import styles from './SendMoneyTranscript.module.css';

// The payment request in the thread: its scene for the current stage, with the same delegated
// data-attribute listener the other flows use (§2.7). Nothing to choose, so only the card's Confirm and Cancel.
export function PaymentRequestTranscript({ state, presentation, dispatch, expands = false }: {
  /** The confirmation may open full screen (a typed chat, not a voice session). */
  expands?: boolean;
  state: PaymentRequestState; presentation: PaymentCardProps['presentation']; dispatch: (action: PaymentRequestAction) => void;
}) {
  const scene = useMemo(() => buildPaymentRequestScene(state, presentation), [state, presentation]);
  const confirmation = useConfirmationStage({ flowStage: state.stage, isEnabled: expands && presentation === 'inline',
    scene, onConfirm: () => dispatch({ type: 'accept' }) });
  return <section ref={confirmation.scope} aria-label="Payment request" data-payment-request-stage={state.stage} className={styles.root}
    onClick={(event) => {
      if (!(event.target instanceof Element)) return;
      const type = event.target.closest('[data-payment-action]')?.getAttribute('data-payment-action');
      if (type === 'accept' || type === 'cancel') dispatch({ type });
    }}>
    {confirmation.scene && <SceneRenderer scene={confirmation.scene} />}
    {confirmation.stage}
  </section>;
}
