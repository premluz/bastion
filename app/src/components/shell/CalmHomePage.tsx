import { useState, type ReactNode } from 'react';
import { resolveAssetsHomeSummary } from '../../engine/assetsHome';
import { homeAccounts } from '../../engine/homeAccounts';
import { BalanceTotal } from './BalanceTotal';
import { BalanceCategoryCard } from './BalanceCategoryCard';
import { HomePromos } from './HomePromos';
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
}

// The calm home (2026-10-30, direct feedback with a brief and a reference: airy, quiet, an assistant's home). In order of
// what the user needs first: the day and a greeting, everything they own (and a way to hide it), their two accounts,
// what needs them, what the assistant noticed, and only then a promotion.
export function CalmHomePage({ onSelectMoney, onSelectInvestments, isReceding, attention }: CalmHomePageProps) {
  const summary = resolveAssetsHomeSummary();
  const accounts = homeAccounts(MONEY_PLACEHOLDER.value, summary.totalValue);
  const [isHidden, setIsHidden] = useState(false);
  return (
    <div className={`${agentStyles.root} ${styles.root}`} data-receding={isReceding ? '' : undefined} inert={isReceding} aria-hidden={isReceding || undefined}>
      <BalanceTotal label="Total assets" value={accounts.total} isHidden={isHidden} onToggleHidden={() => setIsHidden((value) => !value)} level={2} recedeStep="6" />
      <div className={styles.accounts} data-recede-step="5">
        <BalanceCategoryCard label="Money" value={accounts.money} changeAbs={MONEY_PLACEHOLDER.changeAbs} changePercent={MONEY_PLACEHOLDER.changePercent}
          earningRate={MONEY_PLACEHOLDER.earningRate} isMasked={isHidden} onClick={onSelectMoney} />
        <BalanceCategoryCard label="Investments" value={accounts.investments} changeAbs={summary.changeAbs} changePercent={summary.changePercent}
          glow isMasked={isHidden} onClick={onSelectInvestments} />
      </div>
      <div className={styles.promo} data-recede-step="4"><HomePromos /></div>
      {attention}
    </div>
  );
}
