import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import type { HydratedScene } from '../../contracts/scene';
import { amountText } from '../../engine/amountInput';
import type { Account } from '../../engine/actions';
import { ACTION_SENDING_MS, actionName, draftDetails, partyOf, type ActionDraft } from '../../engine/actionDrafts';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { FlowStep } from './FlowLayer';
import type { SheetHeaderProps } from './SheetHeader';
import moneyStyles from './MoneyFlows.module.css';
import styles from './ActionsFlow.module.css';

type ConfirmMode = 'review' | 'sending' | 'sent';
const usd = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// The action's confirmation (2026-11-07): the payment card the assistant's scenarios confirm with, drawn through the
// renderer (the registry is its only door) as a page of its own (direct feedback, same day: a header like the other steps,
// no card, the two ends and the amount, the details open, Confirm at the bottom — back is the header's). Confirm plays the
// send and lands on the card's own success; nothing moves (CLAUDE.md §1).
export function ActionConfirmStep({ draft, amount, from, onBack, onDone }: {
  draft: ActionDraft; amount: number; from: Account; onBack: () => void; onDone: () => void;
}) {
  const [mode, setMode] = useState<ConfirmMode>('review');
  useEffect(() => {
    if (mode !== 'sending') return undefined;
    const timer = window.setTimeout(() => setMode('sent'), ACTION_SENDING_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);
  const scene: HydratedScene = { id: 'action-confirmation', title: draft.title, intents: [], thinking: [], data: {},
    layout: { id: 'action-payment', type: 'payment-card', props: {
      title: draft.title, from: draft.from ?? partyOf(from), to: draft.to, amount: amountText(amount, 2), purpose: '',
      details: draftDetails(draft, amount), balance: usd(draft.from ? draft.fixedLimit ?? 0 : from.balance), presentation: 'page', mode,
    } } };
  const footer = mode === 'sent' ? <Button label="Done" variant="primary" className={moneyStyles.primary} onClick={onDone} />
    : <Button label={mode === 'sending' ? 'Sending…' : 'Confirm'} variant="primary" className={moneyStyles.primary}
      isDisabled={mode === 'sending'} onClick={() => setMode('sending')} />;
  // The header follows the send: the action's name (2026-11-08, direct feedback: not "Confirm"), then Sending… shimmering, then Transfer complete (2026-11-08, direct feedback).
  const header: SheetHeaderProps = mode === 'sending' ? { title: 'Sending…', titleState: 'busy', leading: 'none' }
    : mode === 'sent' ? { title: 'Transfer complete', titleState: 'done', leading: 'none' }
    : { title: actionName(draft), leading: 'back', onLeadingClick: onBack };
  return <FlowStep header={header} footer={footer}>
    <div className={styles.confirm}><SceneRenderer scene={scene} /></div>
  </FlowStep>;
}
