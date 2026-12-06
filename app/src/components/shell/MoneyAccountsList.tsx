import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { CoinLogo } from './CoinLogo';
import { MoneyText } from '../trail/MoneyText';
import { formatUsd } from './BalanceTotal';
import { fiatFlag } from '../../assets/identity/artwork';
import type { ContributingBalance } from './ContributingBalanceRow';
import pressStyles from '../../theme/press.module.css';
import styles from './MoneyAccountsList.module.css';

export interface MoneyAccountsListProps {
  balances: readonly ContributingBalance[];
  isMasked?: boolean;
  onViewAll: () => void;
}

// Money's accounts as one matte panel of rows (2026-11-24, Money brief): the currency, what kind of money it is, its
// balance; an empty account reads dimmer. Money holds only cash and stablecoins (DECISIONS 2026-11-19), so a balance
// with an asset is a stablecoin.
export function MoneyAccountsList({ balances, isMasked = false, onViewAll }: MoneyAccountsListProps) {
  return <section className={styles.panel} aria-label="Accounts">
    <ul className={styles.rows}>
      {balances.map((balance) => {
        const flag = fiatFlag(balance.code);
        return <li key={balance.id} className={styles.row}>
          <span className={styles.logo} aria-hidden="true">
            {balance.assetId ? <CoinLogo entityId={balance.assetId} label={balance.code} />
              : flag ? <img className={styles.flag} src={flag} alt="" /> : balance.code}
          </span>
          <span className={styles.name}>
            <Text type="body">{balance.code}</Text>
            <Text type="supporting" color="secondary">{balance.assetId ? 'Stablecoin' : 'Cash'}</Text>
          </span>
          <Text type="body" hasTabularNumbers className={styles.amount}
            {...(balance.amount === 0 ? { color: 'secondary' as const } : {})}>
            <MoneyText text={isMasked ? '••••••' : formatUsd(balance.amount)} />
          </Text>
        </li>;
      })}
    </ul>
    {/* A full-width row, not a small centred button (2026-11-29, direct feedback: mobile patterns). */}
    <button type="button" className={`${styles.viewAll} ${pressStyles.press}`} onClick={onViewAll}>
      <Text type="body" color="secondary">All accounts</Text>
      <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
    </button>
  </section>;
}
