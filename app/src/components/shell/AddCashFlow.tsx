import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { CheckIcon, ChevronDownIcon, CreditCardIcon, DevicePhoneMobileIcon } from '@heroicons/react/24/outline';
import { amountText, amountValue, pressKey } from '../../engine/amountInput';
import { usdCentsOf, type MoneyAccount } from '../../engine/ledger/accounts';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { AmountDisplay } from './AmountDisplay';
import { AmountKeypad } from './AmountKeypad';
import { CURRENCY_SIGNS, formatAccountAmount } from './accountFormat';
import { FlowStep } from './FlowLayer';
import { notifyShell } from './PrototypeNotice';
import { Sheet } from './Sheet';
import { SheetHeader } from './SheetHeader';
import styles from './MoneyFlows.module.css';

const PRESETS = [50, 100, 500] as const;
const DOLLAR_DECIMALS = 2;
// The ways to pay on an iPhone (the references' Android screens offer Google Pay in the same place).
const METHODS = [
  { id: 'apple-pay', label: 'Apple Pay', description: 'Debit card required', icon: DevicePhoneMobileIcon },
  { id: 'card', label: 'Card', description: 'Debit or credit', icon: CreditCardIcon },
] as const;
type Method = (typeof METHODS)[number];

export interface AddCashFlowProps {
  onClose: () => void;
  /** Deposit into this account, in its own currency (2026-12-13, accounts brief); without one, cash goes to the current account. */
  account?: MoneyAccount;
  /** Opened from an account's page: the way back to it, in place of closing. */
  onBack?: () => void;
}

// Add cash (2026-11-06, after the references'): an amount on the keypad or a preset, and how to pay for it. Continue adds it
// to the current account, or the account it was opened for, on the simulated ledger (2026-11-20; CLAUDE.md §1).
export function AddCashFlow({ onClose, account, onBack }: AddCashFlowProps) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<Method>(METHODS[0]);
  const [isChoosing, setIsChoosing] = useState(false);
  const value = amountValue(amount);
  const run = useLedgerStore((state) => state.run);
  const currency = account?.currency ?? 'USD';
  const sign = CURRENCY_SIGNS[currency];
  const add = () => {
    const cents = Math.round(value * 100);
    const result = run({ type: 'add-cash', amountCents: account ? usdCentsOf(account, cents) : cents, method: method.label,
      ...(account ? { to: account.id } : {}) });
    if (!result.ok) { notifyShell(result.reason); return; }
    notifyShell(`${formatAccountAmount(cents, currency)} added with ${method.label}.`);
    (onBack ?? onClose)();
  };
  return <>
    <FlowStep header={{ title: account ? `Deposit ${account.code}` : 'Add cash', leading: onBack ? 'back' : 'close', onLeadingClick: onBack ?? onClose }}
      footer={<>
        <Item className={styles.choice} label={method.label} startContent={<Icon icon={method.icon} />}
          endContent={<Icon icon={ChevronDownIcon} size="sm" />} onClick={() => setIsChoosing(true)} />
        <div className={styles.presets}>
          {PRESETS.map((preset) => <Button key={preset} label={`${sign}${preset}`} variant="secondary" className={styles.preset}
            onClick={() => setAmount(amountText(preset, DOLLAR_DECIMALS))} />)}
        </div>
        <AmountKeypad onKey={(key) => setAmount((current) => pressKey(current, key, DOLLAR_DECIMALS))} />
        <Button label="Continue" variant="primary" className={styles.primary} isDisabled={value <= 0} onClick={add} />
      </>}>
      <AmountDisplay amount={amount} prefix={sign} />
    </FlowStep>
    {isChoosing && <Sheet isFloating size="auto" aria-label="Payment methods" onClose={() => setIsChoosing(false)}>
      {(close) => <>
        <SheetHeader title="Payment method" leading="close" onLeadingClick={close} />
        <div className={styles.choices}>
          {METHODS.map((candidate) => <Item key={candidate.id} className={styles.choice} label={candidate.label}
            description={candidate.description} startContent={<Icon icon={candidate.icon} />}
            {...(candidate.id === method.id ? { endContent: <Icon icon={CheckIcon} size="sm" aria-label="Selected" /> } : {})}
            onClick={() => { setMethod(candidate); close(); }} />)}
        </div>
      </>}
    </Sheet>}
  </>;
}
