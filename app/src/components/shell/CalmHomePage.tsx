import { useEffect, useState, type ReactNode } from 'react';
import { resolveAssetsHomeSummary, resolveInvestmentsSeries } from '../../engine/assetsHome';
import { backfillForDisplay, densifyForDisplay } from '../../engine/assetDisplaySeries';
import { homeAccounts } from '../../engine/homeAccounts';
import { useBalanceStore } from '../../engine/stores/balanceStore';
import { BalanceTotal } from './BalanceTotal';
import { BalanceCategoryCard } from './BalanceCategoryCard';
import { HomePromos } from './HomePromos';
import { PageDots } from './PageDots';
import { EARNING_RATE_PERIOD_LABEL, INVESTMENTS_PERIOD_LABELS } from './periodLabels';
import { TotalTrend } from './TotalTrend';
import { MONEY_PLACEHOLDER } from './moneySummary';
import { useMoney } from './useMoney';
import agentStyles from './AgentHomePage.module.css';
import styles from './CalmHomePage.module.css';

// The trend reads as a price line, not one sweep through a week's seven points (2026-11-08, direct feedback: "more realistic,
// not a squiggle, still soft"): a few months of drawn history before the real week, smoothed through (assetsHome.ts).
const TREND_SEED = 'home-total-trend';
const TREND_WEEKS = 12;
const TREND_STEPS_BETWEEN = 3;
/** The tabs home's card pages: Money and Investments, and what follows (the dots do not move yet). */
const CARD_PAGES = 3;
const trendSeries = () => densifyForDisplay(backfillForDisplay(resolveInvestmentsSeries(), TREND_SEED, TREND_WEEKS), TREND_SEED, TREND_STEPS_BETWEEN);

export interface CalmHomePageProps {
  onSelectMoney: () => void;
  onSelectInvestments: () => void;
  /** The assistant has a request to work on: the contents leave, bottom-up (AgentHomePage.module.css). */
  isReceding: boolean;
  /** What needs the user, then the insights (AttentionSection). */
  attention: ReactNode;
  /** 'recent' (2026-11-07, direct request): no promotion, and the cards reach almost to the screen's sides (CalmHomePage.module.css). */
  variant?: 'insights' | 'recent';
  /** The agent home's texture at the top, fading into the page (2026-11-14, direct request with a mock). */
  hasTexture?: boolean;
}

// The calm home (2026-10-30, direct feedback with a brief and a reference: airy, quiet, an assistant's home). In order of
// what the user needs first: the day and a greeting, everything they own (and a way to hide it), their two accounts,
// what needs them, what the assistant noticed, and only then a promotion.
export function CalmHomePage({ onSelectMoney, onSelectInvestments, isReceding, attention, variant = 'insights', hasTexture = false }: CalmHomePageProps) {
  const summary = resolveAssetsHomeSummary();
  // After a transfer (2026-11-09, direct request), the Money balance and the total roll down by what was sent, where the user
  // sees it: behind the assistant the home keeps the figures it last showed, and they roll as it comes back (MoneyText rolls a
  // changed figure); a home that lands fresh turns its reels from those figures instead of counting up to the new ones.
  // The balance is the ledger's (2026-11-20), so any journey that moved money moves these figures too.
  const money = useMoney().total;
  const shownMoney = useBalanceStore((state) => state.shownMoney) ?? money;
  const markShown = useBalanceStore((state) => state.markShown);
  useEffect(() => { if (!isReceding) markShown(money); }, [isReceding, money, markShown]);
  const accounts = homeAccounts(isReceding ? shownMoney : money, summary.totalValue);
  const shown = money === shownMoney ? null : homeAccounts(shownMoney, summary.totalValue);
  const [isHidden, setIsHidden] = useState(false);
  const totalProps = { label: 'Total assets', value: accounts.total, isHidden, onToggleHidden: () => setIsHidden((value) => !value), level: 2,
    countFrom: shown?.total } as const;
  const balance = <BalanceTotal {...totalProps} />;
  return (
    <div className={`${agentStyles.root} ${styles.root}`} data-receding={isReceding ? '' : undefined} data-variant={variant} data-texture={hasTexture ? '' : undefined} inert={isReceding} aria-hidden={isReceding || undefined}>
      {variant === 'recent' ? <div className={styles.total} data-recede-step="6">
        {balance}
        {/* The trend is the investments' week with the money beside it: the total's own history (money holds steady). */}
        <div className={styles.trend}><TotalTrend values={trendSeries().map((point) => point.price + accounts.money)} isUp={summary.changeAbs >= 0} /></div>
      </div> : <BalanceTotal {...totalProps} recedeStep="6" />}
      <div className={styles.accounts} data-recede-step="5">
        <BalanceCategoryCard label="Money" value={accounts.money} changePercent={MONEY_PLACEHOLDER.earningRate} periodLabel={EARNING_RATE_PERIOD_LABEL}
          glow isMasked={isHidden} hasChevron={variant === 'recent'} isRoomy={hasTexture} countFrom={shown?.money} onClick={onSelectMoney} />
        <BalanceCategoryCard label="Investments" value={accounts.investments} changeAbs={summary.changeAbs} changePercent={summary.changePercent} periodLabel={INVESTMENTS_PERIOD_LABELS['7D']}
          glow isMasked={isHidden} hasChevron={variant === 'recent'} isRoomy={hasTexture} onClick={onSelectInvestments} />
      </div>
      {hasTexture && <div className={styles.dots} data-recede-step="4"><PageDots count={CARD_PAGES} activeIndex={0} /></div>}
      {variant === 'insights' && <div className={styles.promo} data-recede-step="4"><HomePromos /></div>}
      {attention}
    </div>
  );
}
