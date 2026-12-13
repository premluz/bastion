import { useEffect, useState } from 'react';
import type { PaymentDetail, PaymentParty } from '../../contracts/props/payment-card';
import { ACTION_SENDING_MS } from '../../engine/actionDrafts';
import type { LedgerCommand } from '../../engine/ledger/commands';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { PaymentConfirmView } from './PaymentConfirmView';
import { notifyShell } from './PrototypeNotice';

/** What the confirmation shows: the two ends, the amount in dollars, the fine print, and what the source holds. */
export interface PaymentConfirmation {
  title: string;
  from: PaymentParty;
  to: PaymentParty;
  amount: string;
  details: PaymentDetail[];
  balance: string;
}

// A journey's confirmation (2026-11-07): the confirmation screen (PaymentConfirmView) as a step of its own. Confirm runs
// the journey's command on the simulated ledger (2026-11-20), then plays the send and lands on the card's own success; a
// command the balances can't cover says why and stays on review. Shared by the actions and Send (2026-11-19).
export function PaymentConfirmStep({ name, confirmation, command, onBack, onDone, leading = 'back' }: {
  /** The header while reviewing: the action's own name. */
  name: string; confirmation: PaymentConfirmation; command: LedgerCommand; onBack: () => void; onDone: () => void;
  /** 'close' when the step is a screen over the app rather than a step of a journey (the banner's top-up, 2026-12-06). */
  leading?: 'back' | 'close';
}) {
  const [mode, setMode] = useState<'review' | 'sending' | 'sent'>('review');
  const run = useLedgerStore((state) => state.run);
  const confirm = () => {
    const result = run(command);
    if (result.ok) setMode('sending');
    else notifyShell(result.reason);
    return result.ok;
  };
  useEffect(() => {
    if (mode !== 'sending') return undefined;
    const timer = window.setTimeout(() => setMode('sent'), ACTION_SENDING_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);
  return <PaymentConfirmView name={name} card={{ ...confirmation, purpose: '' }} mode={mode}
    leading={leading} onLeave={onBack} onConfirm={confirm} onDone={onDone} />;
}
