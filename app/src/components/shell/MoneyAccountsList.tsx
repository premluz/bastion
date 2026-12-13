import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import type { MoneyAccount } from '../../engine/ledger/accounts';
import { CoinLogo } from './CoinLogo';
import { MoneyText } from '../trail/MoneyText';
import { accountKind, formatAccountAmount } from './accountFormat';
import { fiatFlag } from '../../assets/identity/artwork';
import styles from './MoneyAccountsList.module.css';

export interface MoneyAccountsListProps {
  accounts: readonly MoneyAccount[];
  isMasked?: boolean;
  /** The line under an account's name; what kind of money it is unless given. */
  detailOf?: (account: MoneyAccount) => string;
  onSelect: (account: MoneyAccount) => void;
  /** Show only the first this many (Spending and Saving: 3); every account when absent (All accounts). */
  limit?: number;
  /** The card's last row: "All accounts" on Spending and Saving, "Add account" on the full list. */
  footer: { label: string; onClick: () => void };
}

function AccountLogo({ account }: { account: MoneyAccount }) {
  const flag = fiatFlag(account.code);
  return <span className={styles.logo} aria-hidden="true">
    {account.assetId ? <CoinLogo entityId={account.assetId} label={account.code} />
      : flag ? <img className={styles.flag} src={flag} alt="" /> : account.code}
  </span>;
}

// Money's accounts as one card of rows, in Home's account card style (2026-12-13, direct feedback: "same style as homepage
// cards"): the raised glass card and its rounded, divider-free Item rows (HomeSlides). Each row is the currency, a line
// about it and its balance in its own currency, an empty one dimmer; a tap opens that account (accounts brief).
export function MoneyAccountsList({ accounts, isMasked = false, detailOf = accountKind, limit, onSelect, footer }: MoneyAccountsListProps) {
  const chevron = <Icon icon={ChevronRightIcon} size="sm" color="secondary" />;
  return <section className={styles.card} aria-label="Accounts">
    {(limit === undefined ? accounts : accounts.slice(0, limit)).map((account) => <Item key={account.id} className={styles.row} label={account.code}
      description={<Text type="supporting" color="secondary">{detailOf(account)}</Text>}
      startContent={<AccountLogo account={account} />} onClick={() => onSelect(account)}
      endContent={<span className={styles.end}>
        <Text type="body" weight="medium" hasTabularNumbers {...(account.nativeCents === 0 ? { color: 'secondary' as const } : {})}>
          <MoneyText text={isMasked ? '••••••' : formatAccountAmount(account.nativeCents, account.currency)} />
        </Text>{chevron}
      </span>} />)}
    {/* Its label stands where the values do, in the end slot beside its chevron (2026-12-13, direct feedback: "right aligned
        same as values"); the label slot stays empty so nothing pulls it left. */}
    <Item className={styles.row} label="" onClick={footer.onClick}
      endContent={<span className={styles.end}><Text type="body" color="secondary">{footer.label}</Text>{chevron}</span>} />
  </section>;
}
