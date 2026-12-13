import { useMemo, useState } from 'react';
import { allAccountList, type MoneyAccount } from '../../engine/ledger/accounts';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { AccountStep } from './AccountStep';
import { AddCashFlow } from './AddCashFlow';
import { AllAccountsStep } from './AllAccountsStep';
import { WithdrawStep } from './WithdrawStep';

type Step =
  | { kind: 'list' }
  | { kind: 'account'; id: string; isFromList: boolean }
  | { kind: 'deposit' | 'withdraw'; id: string; back: Step };

// The accounts journey (2026-12-13, accounts brief): the full list, an account's page, and that account's Deposit and
// Withdraw, which come back to its page. Opened on one account (a row on Spending or Saving) or on the list (All accounts).
export function AccountsFlow({ accountId, onClose }: { accountId?: string; onClose: () => void }) {
  const [step, setStep] = useState<Step>(() => (accountId ? { kind: 'account', id: accountId, isFromList: false } : { kind: 'list' }));
  const ledger = useLedgerStore((state) => state.ledger);
  // Read fresh on every ledger change, so a deposit shows on the page it returns to.
  const accounts = useMemo(() => allAccountList(ledger), [ledger]);
  const find = (id: string): MoneyAccount => {
    const account = accounts.find((candidate) => candidate.id === id);
    if (!account) throw new Error(`Accounts: "${id}" is not one of the user's money accounts.`);
    return account;
  };
  if (step.kind === 'list') return <AllAccountsStep accounts={accounts} onClose={onClose}
    onSelect={(account) => setStep({ kind: 'account', id: account.id, isFromList: true })} />;
  const account = find(step.id);
  if (step.kind !== 'account') {
    return step.kind === 'deposit' ? <AddCashFlow account={account} onClose={onClose} onBack={() => setStep(step.back)} />
      : <WithdrawStep account={account} onBack={() => setStep(step.back)} />;
  }
  return <AccountStep account={account}
    leading={step.isFromList ? { kind: 'back', onClick: () => setStep({ kind: 'list' }) } : { kind: 'close', onClick: onClose }}
    onDeposit={() => setStep({ kind: 'deposit', id: step.id, back: step })}
    onWithdraw={() => setStep({ kind: 'withdraw', id: step.id, back: step })} />;
}
