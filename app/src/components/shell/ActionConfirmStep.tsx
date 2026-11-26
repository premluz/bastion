import { amountText, groupAmount } from '../../engine/amountInput';
import type { Account } from '../../engine/actions';
import { actionName, draftCommand, draftDetails, partyOf, type ActionDraft } from '../../engine/actionDrafts';
import { PaymentConfirmStep } from './PaymentConfirmStep';

const usd = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// An action's confirmation: its draft, amount and source laid out for the confirmation step Send shares.
export function ActionConfirmStep({ draft, amount, from, onBack, onDone }: {
  draft: ActionDraft; amount: number; from: Account; onBack: () => void; onDone: () => void;
}) {
  return <PaymentConfirmStep name={actionName(draft)} command={draftCommand(draft, amount, from)} onBack={onBack} onDone={onDone} confirmation={{
    title: draft.title, from: draft.from ?? partyOf(from), to: draft.to, amount: groupAmount(amountText(amount, 2)),
    details: draftDetails(draft, amount), balance: usd(draft.from ? draft.fixedLimit ?? 0 : from.balance),
  }} />;
}
