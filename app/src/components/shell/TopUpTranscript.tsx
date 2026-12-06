import { useMemo } from 'react';
import type { PaymentCardProps } from '../../contracts/props/payment-card';
import { buildTopUpScene } from '../../engine/mortgageTopUpScenes';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import type { TopUpAction, TopUpState } from '../../engine/mortgageTopUpState';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { useConfirmationStage } from './useConfirmationStage';
import styles from './SendMoneyTranscript.module.css';

// The mortgage top-up in the thread: its scene for the current stage, with
// the same delegated data-attribute listeners the send flow uses (§2.7). Tapping a
// source selects it and moves straight on to the review (2026-10-12, direct feedback),
// as voice always has, so there is no Continue button.
export function TopUpTranscript({ state, presentation, dispatch, fromAlert = false, expands = false }: {
  /** The confirmation may open full screen (a typed chat, not a voice session). */
  expands?: boolean;
  /** Opened from the home alert: the scene starts at its question (buildTopUpScene). */
  fromAlert?: boolean;
  state: TopUpState; presentation: PaymentCardProps['presentation']; dispatch: (action: TopUpAction) => void;
}) {
  const spendingCents = useLedgerStore((store) => store.ledger.cashCents);
  const scene = useMemo(() => buildTopUpScene(state, presentation, spendingCents, fromAlert), [state, presentation, spendingCents, fromAlert]);
  const confirmation = useConfirmationStage({ flowStage: state.stage, isEnabled: expands && presentation === 'inline',
    scene, onConfirm: () => dispatch({ type: 'accept' }) });
  return <section ref={confirmation.scope} aria-label="Mortgage top-up" data-top-up-stage={state.stage} className={styles.root}
    onChange={(event) => {
      if (!(event.target instanceof HTMLInputElement)) return;
      const question = event.target.closest('[data-approval-card]');
      const choice = question?.getAttribute('data-approval-value');
      if (question?.getAttribute('data-approval-card') === 'top-up-source' && (choice === 'money' || choice === 'usdc'))
        dispatch({ type: 'source', value: choice, advance: true });
      const field = event.target.closest('[data-payment-field]')?.getAttribute('data-payment-field');
      if (field === 'amount' || field === 'purpose') dispatch({ type: 'change', field, value: event.target.value });
    }} onClick={(event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest('[data-approval-action]')?.getAttribute('data-approval-action') === 'continue') dispatch({ type: 'continue' });
      const type = event.target.closest('[data-payment-action]')?.getAttribute('data-payment-action');
      if (type === 'accept' || type === 'edit' || type === 'save' || type === 'cancel') dispatch({ type });
    }}>
    {confirmation.scene && <SceneRenderer scene={confirmation.scene} />}
    {confirmation.stage}
  </section>;
}
