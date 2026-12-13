import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { amountText, amountValue, pressKey } from '../../engine/amountInput';
import { usdCentsOf, type MoneyAccount } from '../../engine/ledger/accounts';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { AmountDisplay } from './AmountDisplay';
import { AmountKeypad } from './AmountKeypad';
import { CURRENCY_SIGNS, formatAccountAmount } from './accountFormat';
import { FlowStep } from './FlowLayer';
import { notifyShell } from './PrototypeNotice';
import styles from './MoneyFlows.module.css';

const CENTS = 2;
/** Where a withdrawal goes: the one bank account the prototype knows. Nothing real moves (CLAUDE.md §1). */
const DESTINATION = 'To bank account';

// Withdraw from one account (2026-12-13, accounts brief): an amount in the account's own currency, up to what it holds, and
// Withdraw takes it out on the simulated ledger. Max fills the whole balance.
export function WithdrawStep({ account, onBack }: { account: MoneyAccount; onBack: () => void }) {
  const [amount, setAmount] = useState('');
  const run = useLedgerStore((state) => state.run);
  const value = amountValue(amount);
  const cents = Math.round(value * 100);
  const isOver = cents > account.nativeCents;
  const withdraw = () => {
    const result = run({ type: 'withdraw', from: account.id, amountCents: usdCentsOf(account, cents), method: DESTINATION });
    if (!result.ok) { notifyShell(result.reason); return; }
    notifyShell(`${formatAccountAmount(cents, account.currency)} withdrawn from ${account.code}.`);
    onBack();
  };
  return <FlowStep header={{ title: `Withdraw ${account.code}`, leading: 'back', onLeadingClick: onBack }}
    footer={<>
      <div className={styles.presets}>
        <Button label="Max" variant="secondary" className={styles.preset} onClick={() => setAmount(amountText(account.nativeCents / 100, CENTS))} />
      </div>
      <AmountKeypad onKey={(key) => setAmount((current) => pressKey(current, key, CENTS))} />
      <Button label="Withdraw" variant="primary" className={styles.primary} isDisabled={cents <= 0 || isOver} onClick={withdraw} />
    </>}>
    <AmountDisplay amount={amount} prefix={CURRENCY_SIGNS[account.currency]} isOver={isOver}
      caption={`${isOver ? `More than ${account.code}’s` : 'Available:'} ${formatAccountAmount(account.nativeCents, account.currency)}`} />
  </FlowStep>;
}
