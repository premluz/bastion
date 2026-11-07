import { useState, type ReactNode } from 'react';
import { resolveAssetsHomeSummary, resolveInvestmentsSeries } from '../../engine/assetsHome';
import { homeAccounts } from '../../engine/homeAccounts';
import { BalanceTotal } from './BalanceTotal';
import { BalanceCategoryCard } from './BalanceCategoryCard';
import { HomePromos } from './HomePromos';
import { TotalTrend } from './TotalTrend';
import { MONEY_PLACEHOLDER } from './moneySummary';
import agentStyles from './AgentHomePage.module.css';
import styles from './CalmHomePage.module.css';

export interface CalmHomePageProps {
  onSelectMoney: () => void;
  onSelectInvestments: () => void;
  /** The assistant has a request to work on: the contents leave, bottom-up (AgentHomePage.module.css). */
  isReceding: boolean;
  /** What needs the user, then the insights (AttentionSection). */
  attention: ReactNode;
  /** 'recent' (2026-11-07, direct request): no promotion, and the cards reach almost to the screen's sides (CalmHomePage.module.css). */
  variant?: 'insights' | 'recent';
}

// The calm home (2026-10-30, direct feedback with a brief and a reference: airy, quiet, an assistant's home). In order of
// what the user needs first: the day and a greeting, everything they own (and a way to hide it), their two accounts,
// what needs them, what the assistant noticed, and only then a promotion.
export function CalmHomePage({ onSelectMoney, onSelectInvestments, isReceding, attention, variant = 'insights' }: CalmHomePageProps) {
  const summary = resolveAssetsHomeSummary();
  const accounts = homeAccounts(MONEY_PLACEHOLDER.value, summary.totalValue);
  const [isHidden, setIsHidden] = useState(false);
  const totalProps = { label: 'Total assets', value: accounts.total, isHidden, onToggleHidden: () => setIsHidden((value) => !value), level: 2 } as const;
  const balance = <BalanceTotal {...totalProps} />;
  return (
    <div className={`${agentStyles.root} ${styles.root}`} data-receding={isReceding ? '' : undefined} data-variant={variant} inert={isReceding} aria-hidden={isReceding || undefined}>
      {variant === 'recent' ? <div className={styles.total} data-recede-step="6">
        {balance}
        {/* The trend is the investments' week with the money beside it: the total's own history (money holds steady). */}
        <div className={styles.trend}><TotalTrend values={resolveInvestmentsSeries().map((point) => point.price + accounts.money)} isUp={summary.changeAbs >= 0} /></div>
      </div> : <BalanceTotal {...totalProps} recedeStep="6" />}
      <div className={styles.accounts} data-recede-step="5">
        <BalanceCategoryCard label="Money" value={accounts.money} changeAbs={MONEY_PLACEHOLDER.changeAbs} changePercent={MONEY_PLACEHOLDER.changePercent}
          earningRate={MONEY_PLACEHOLDER.earningRate} isMasked={isHidden} hasChevron={variant === 'recent'} onClick={onSelectMoney} />
        <BalanceCategoryCard label="Investments" value={accounts.investments} changeAbs={summary.changeAbs} changePercent={summary.changePercent}
          glow isMasked={isHidden} hasChevron={variant === 'recent'} onClick={onSelectInvestments} />
      </div>
      {variant === 'insights' && <div className={styles.promo} data-recede-step="4"><HomePromos /></div>}
      {attention}
    </div>
  );
}
