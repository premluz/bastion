import { useState } from 'react';
import type { Account, WalletAction } from '../../engine/actions';
import { payDraft, tradeDraft, transferDraft, type ActionDraft } from '../../engine/actionDrafts';
import { useFlowStore } from '../../engine/stores/flowStore';
import { ActionAmountStep } from './ActionAmountStep';
import { ActionConfirmStep } from './ActionConfirmStep';
import { ActionLauncher } from './ActionLauncher';
import { ActionPickStep, type PickTarget } from './ActionPickStep';

type Step =
  | { kind: 'launch' }
  | { kind: 'pick'; target: PickTarget }
  | { kind: 'amount'; draft: ActionDraft; back: Step; amount?: number; from?: Account }
  | { kind: 'confirm'; draft: ActionDraft; amount: number; from: Account; back: Step };

// The actions journey (2026-11-07, direct feedback with references; opened by holding the menu button): pick an action,
// then whatever it still needs — who or what, how much — then its confirmation. Add money, Receive and Swap hand over to
// their own journeys.
export function ActionsFlow({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>({ kind: 'launch' });
  const openFlow = useFlowStore((state) => state.open);
  const toAmount = (draft: ActionDraft, back: Step) => setStep({ kind: 'amount', draft, back });
  function choose(action: WalletAction) {
    const target = action.target;
    const launch: Step = { kind: 'launch' };
    if (target.kind === 'flow') openFlow(target.flow);
    else if (target.kind === 'swap') openFlow('trade', { assetId: target.asset.id, side: 'pay' });
    else if (target.kind === 'pay') toAmount(payDraft(target.payee), launch);
    else if (target.kind === 'transfer') toAmount(transferDraft(target.to), launch);
    else if (target.kind === 'trade') toAmount(tradeDraft(target.side, target.asset), launch);
    else setStep({ kind: 'pick', target });
  }
  if (step.kind === 'pick') return <ActionPickStep target={step.target} onBack={() => setStep({ kind: 'launch' })}
    onPick={(draft) => toAmount(draft, step)} />;
  if (step.kind === 'amount') return <ActionAmountStep draft={step.draft} onBack={() => setStep(step.back)}
    {...(step.amount !== undefined && step.from ? { initial: { amount: step.amount, from: step.from } } : {})}
    onReview={(amount, from) => setStep({ kind: 'confirm', draft: step.draft, amount, from, back: { ...step, amount, from } })} />;
  if (step.kind === 'confirm') return <ActionConfirmStep draft={step.draft} amount={step.amount} from={step.from}
    onBack={() => setStep(step.back)} onDone={onClose} />;
  return <ActionLauncher onChoose={choose} onClose={onClose} />;
}
