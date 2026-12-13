import type { MoneyAccount } from '../../engine/ledger/accounts';
import { MoneyAccountsList } from './MoneyAccountsList';
import { PURPOSE_NAMES, accountKind } from './accountFormat';
import { FlowStep } from './FlowLayer';
import { notifyPrototypeUnavailable } from './PrototypeNotice';

export interface AllAccountsStepProps {
  accounts: readonly MoneyAccount[];
  onSelect: (account: MoneyAccount) => void;
  onClose: () => void;
}

// Every money account in one place (2026-12-13, accounts brief: "All accounts" becomes the full asset list), empty ones
// included, each saying what it is for. Adding an account is not simulated yet: its row says so (PrototypeNotice).
export function AllAccountsStep({ accounts, onSelect, onClose }: AllAccountsStepProps) {
  return <FlowStep header={{ title: 'All accounts', leading: 'close', onLeadingClick: onClose }}>
    <MoneyAccountsList accounts={accounts} detailOf={(account) => `${PURPOSE_NAMES[account.purpose]} · ${accountKind(account)}`}
      onSelect={onSelect} footer={{ label: 'Add account', onClick: notifyPrototypeUnavailable }} />
  </FlowStep>;
}
