import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import type { PaymentDetail, PaymentParty } from '../../contracts/props/payment-card';
import type { HydratedScene } from '../../contracts/scene';
import { ACTION_SENDING_MS } from '../../engine/actionDrafts';
import type { LedgerCommand } from '../../engine/ledger/commands';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { FlowStep } from './FlowLayer';
import { notifyShell } from './PrototypeNotice';
import type { SheetHeaderProps } from './SheetHeader';
import moneyStyles from './MoneyFlows.module.css';
import styles from './ActionsFlow.module.css';

type ConfirmMode = 'review' | 'approving' | 'sending' | 'sent';

// How long the simulated Face ID check takes before the ledger runs; nothing native is called.
const FACE_ID_APPROVAL_MS = 1200;

/** What the confirmation shows: the two ends, the amount in dollars, the fine print, and what the source holds. */
export interface PaymentConfirmation {
  title: string;
  from: PaymentParty;
  to: PaymentParty;
  amount: string;
  details: PaymentDetail[];
  balance: string;
}

// A journey's confirmation (2026-11-07): the payment card the assistant's scenarios confirm with, drawn through the
// renderer (the registry is its only door) as a page of its own (direct feedback, same day: a header like the other steps,
// no card, the two ends and the amount, the details open, Confirm at the bottom — back is the header's). Confirm runs the
// journey's command on the simulated ledger (2026-11-20), then plays the send and lands on the card's own success; a
// command the balances can't cover says why and stays on review. Shared by the actions and Send (2026-11-19).
export function PaymentConfirmStep({ name, confirmation, command, onBack, onDone }: {
  /** The header while reviewing: the action's own name. */
  name: string; confirmation: PaymentConfirmation; command: LedgerCommand; onBack: () => void; onDone: () => void;
}) {
  const [mode, setMode] = useState<ConfirmMode>('review');
  const run = useLedgerStore((state) => state.run);
  const confirm = () => setMode('approving');
  const settle = () => {
    const result = run(command);
    if (result.ok) setMode('sending');
    else {
      setMode('review');
      notifyShell(result.reason);
    }
  };
  useEffect(() => {
    if (mode !== 'approving') return undefined;
    const timer = window.setTimeout(settle, FACE_ID_APPROVAL_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);
  useEffect(() => {
    if (mode !== 'sending') return undefined;
    const timer = window.setTimeout(() => setMode('sent'), ACTION_SENDING_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);
  const scene: HydratedScene = { id: 'action-confirmation', title: confirmation.title, intents: [], thinking: [], data: {},
    layout: { id: 'action-payment', type: 'payment-card', props: { ...confirmation, purpose: '', presentation: 'page', mode: mode === 'approving' ? 'review' : mode } } };
  const footer = mode === 'sent' ? <Button label="Done" variant="secondary" className={moneyStyles.primary} onClick={onDone} />
    : <>
      {mode === 'approving' && <Text type="supporting" color="secondary" role="status">Approving with Face ID…</Text>}
      <Button label={mode === 'sending' ? 'Sending…' : mode === 'approving' ? 'Confirm with Face ID' : 'Confirm'} variant="primary"
        className={moneyStyles.primary} isLoading={mode === 'approving'} isDisabled={mode === 'sending'} onClick={confirm} />
    </>;
  // The header follows the send: the action's name (2026-11-08, direct feedback: not "Confirm"), then Sending… shimmering, then Transfer complete (2026-11-08, direct feedback).
  const header: SheetHeaderProps = mode === 'sending' ? { title: 'Sending…', titleState: 'busy', leading: 'none' }
    : mode === 'sent' ? { title: 'Transfer complete', titleState: 'done', leading: 'none' }
    : { title: name, leading: 'back', onLeadingClick: onBack };
  return <FlowStep header={header} footer={footer}>
    <div className={styles.confirm}><SceneRenderer scene={scene} /></div>
  </FlowStep>;
}
