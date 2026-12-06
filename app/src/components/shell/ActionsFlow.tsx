import { useState } from 'react';
import { ownJourney, type Account, type WalletAction } from '../../engine/actions';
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

const LAUNCH: Step = { kind: 'launch' };

/** Where a chosen action starts: its amount once its other end is known, else the step that picks it. */
function stepFor(action: WalletAction): Step {
  const target = action.target;
  if (target.kind === 'pay') return { kind: 'amount', draft: payDraft(target.payee), back: LAUNCH };
  if (target.kind === 'transfer') return { kind: 'amount', draft: transferDraft(target.to), back: LAUNCH };
  if (target.kind === 'trade') return { kind: 'amount', draft: tradeDraft(target.side, target.asset), back: LAUNCH };
  if (target.kind === 'flow' || target.kind === 'swap') throw new Error(`Action "${action.id}" has its own journey; Actions cannot start on it.`);
  return { kind: 'pick', target };
}

// The actions journey (2026-11-07, direct feedback with references; opened by holding the menu button): pick an action,
// then whatever it still needs — who or what, how much — then its confirmation. Add money, Receive and Swap hand over to
// their own journeys. `initial`: an action already chosen elsewhere (the assistant's predictions); back from it is the launcher.
export function ActionsFlow({ onClose, initial }: { onClose: () => void; initial?: WalletAction }) {
  const [step, setStep] = useState<Step>(() => (initial ? stepFor(initial) : LAUNCH));
  const openFlow = useFlowStore((state) => state.open);
  const toAmount = (draft: ActionDraft, back: Step) => setStep({ kind: 'amount', draft, back });
  function choose(action: WalletAction) {
    const journey = ownJourney(action.target);
    if (journey) openFlow(journey.flow, journey.assetId ? { assetId: journey.assetId, side: 'pay' } : {});
    else setStep(stepFor(action));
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
