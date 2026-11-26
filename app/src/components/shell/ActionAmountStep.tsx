import { useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { DropdownMenu, DropdownMenuItem } from '@astryxdesign/core/DropdownMenu';
import { amountText, amountValue, pressKey } from '../../engine/amountInput';
import type { Account } from '../../engine/actions';
import { currentAccount, sourceAccounts, type ActionDraft } from '../../engine/actionDrafts';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { AmountDisplay } from './AmountDisplay';
import { AmountKeypad } from './AmountKeypad';
import { FlowStep } from './FlowLayer';
import moneyStyles from './MoneyFlows.module.css';
import styles from './ActionsFlow.module.css';

const CENTS = 2;
const usd = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// How much (2026-11-07, after the references' own): the amount typed on the keypad, what it may not exceed, when it goes,
// and — unless the action fixes it — which account it comes from, the current account first.
export function ActionAmountStep({ draft, initial, onReview, onBack }: {
  draft: ActionDraft; onReview: (amount: number, from: Account) => void; onBack: () => void;
  /** Coming back from the confirmation: what was typed and chosen before. */
  initial?: { amount: number; from: Account };
}) {
  const [amount, setAmount] = useState(initial ? amountText(initial.amount, CENTS) : '');
  useLedgerStore((state) => state.ledger);
  // Only the choice is held: the account (and its balance) is read fresh, so "Available" follows the ledger.
  const [fromId, setFromId] = useState<string>((initial?.from ?? currentAccount()).id);
  const from = sourceAccounts().find((account) => account.id === fromId) ?? currentAccount();
  const limit = draft.from ? draft.fixedLimit ?? 0 : from.balance;
  const value = amountValue(amount);
  const isOver = value > limit;
  const source = draft.from?.name ?? from.name;
  return <FlowStep header={{ title: draft.title, leading: 'back', onLeadingClick: onBack }}
    footer={<>
      {!draft.from && <DropdownMenu button={{ label: `From ${from.name} · ${usd(from.balance)}`, variant: 'secondary', className: styles.source }}
        >{sourceAccounts().map((account) => <DropdownMenuItem key={account.name} className={styles.sourceItem ?? ''}
          label={`${account.name} · ${usd(account.balance)}`} onClick={() => setFromId(account.id)} />)}</DropdownMenu>}
      <AmountKeypad onKey={(key) => setAmount((current) => pressKey(current, key, CENTS))} />
      <Button label="Review" variant="primary" className={moneyStyles.primary} isDisabled={value <= 0 || isOver} onClick={() => onReview(value, from)} />
    </>}>
    <div className={styles.amount}>
      <AmountDisplay amount={amount} prefix="$" caption={isOver ? `More than ${source}’s ${usd(limit)}` : `Available: ${usd(limit)}`} />
      <Badge label="Today" variant="neutral" />
    </div>
  </FlowStep>;
}
