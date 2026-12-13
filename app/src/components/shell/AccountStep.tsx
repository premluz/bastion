import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { USD_PER_EUR } from '../../engine/ledger/selectors';
import type { MoneyAccount } from '../../engine/ledger/accounts';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { SectionHeading } from '../nodes/SectionHeading';
import { ActivityGroups } from './ActivityGroups';
import { BalanceTotal } from './BalanceTotal';
import { PURPOSE_NAMES, formatAccountAmount } from './accountFormat';
import { FlowStep } from './FlowLayer';
import { accountHistory } from './moneyHistoryData';
import { MONEY_PLACEHOLDER } from './moneySummary';
import styles from './AccountStep.module.css';

export interface AccountStepProps {
  account: MoneyAccount;
  /** Back to the full list when it was opened from there; else the step closes the journey. */
  leading: { kind: 'back' | 'close'; onClick: () => void };
  onDeposit: () => void;
  onWithdraw: () => void;
}

/** The line under the balance: what Saving earns, or the euro balance in euros at the rate it counts at. */
function balanceNote(account: MoneyAccount): string | undefined {
  if (account.purpose === 'saving') return `${MONEY_PLACEHOLDER.earningRate}% APY`;
  if (account.currency === 'EUR') return `${formatAccountAmount(account.nativeCents, 'EUR')} · counted at $${USD_PER_EUR} per euro`;
  return undefined;
}

// One account's own page (2026-12-13, accounts brief): its balance, Deposit and Withdraw, and the activity that moved it.
export function AccountStep({ account, leading, onDeposit, onWithdraw }: AccountStepProps) {
  const [isHidden, setIsHidden] = useState(false);
  const ledger = useLedgerStore((state) => state.ledger);
  const history = accountHistory(ledger, account.id, account.currency);
  const note = balanceNote(account);
  return <FlowStep header={{ title: `${account.code} · ${PURPOSE_NAMES[account.purpose]}`, leading: leading.kind, onLeadingClick: leading.onClick }}>
    <div className={styles.balance}>
      <BalanceTotal label="Balance" value={account.usdCents / 100} isHidden={isHidden} onToggleHidden={() => setIsHidden((value) => !value)} level={1} />
      {note && <Text type="supporting" color="secondary" hasTabularNumbers>{note}</Text>}
    </div>
    <div className={styles.actions}>
      <Button label="Deposit" variant="secondary" className={styles.action} onClick={onDeposit} />
      <Button label="Withdraw" variant="secondary" className={styles.action} isDisabled={account.nativeCents === 0} onClick={onWithdraw} />
    </div>
    <section aria-label="Activity">
      <SectionHeading title="Activity" />
      {history.length > 0 ? <ActivityGroups entries={history} /> : <Text type="body" color="secondary">No activity yet</Text>}
    </section>
  </FlowStep>;
}
