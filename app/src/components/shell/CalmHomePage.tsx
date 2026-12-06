import { useEffect, useState, type ReactNode } from 'react';
import { resolveAssetsHomeSummary, resolveInvestmentsSeries } from '../../engine/assetsHome';
import { backfillForDisplay, densifyForDisplay } from '../../engine/assetDisplaySeries';
import { homeAccounts } from '../../engine/homeAccounts';
import { useBalanceStore } from '../../engine/stores/balanceStore';
import { useHomeDotsStore } from '../../engine/stores/homeDotsStore';
import { BalanceTotal } from './BalanceTotal';
import { BalanceCategoryCard } from './BalanceCategoryCard';
import { HomePromos } from './HomePromos';
import { HomeSlides } from './HomeSlides';
import { PageDots } from './PageDots';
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
/** The span the trend covers, said over the slides home's chart: twelve drawn weeks and the real one. */
const TREND_RANGE = 'Past 3 months';
/** The tabs home's card pages: Money and Investments, and what follows (the dots do not move yet). */
const CARD_PAGES = 3;
const trendSeries = () => densifyForDisplay(backfillForDisplay(resolveInvestmentsSeries(), TREND_SEED, TREND_WEEKS), TREND_SEED, TREND_STEPS_BETWEEN);

export interface CalmHomePageProps {
  onSelectMoney: () => void;
  /** The slides home's Saving row (2026-12-05, Spending/Saving brief): Wallet opened on Saving. */
  onSelectSaving: () => void;
  onSelectInvestments: () => void;
  /** The assistant has a request to work on: the contents leave, bottom-up (AgentHomePage.module.css). */
  isReceding: boolean;
  /** Something covers the home (the banner's top-up, 2026-12-06): it keeps the balance it showed, as behind the assistant. */
  isCovered?: boolean;
  /** What needs the user, then the insights (AttentionSection). */
  attention: ReactNode;
  /** 'recent' (2026-11-07, direct request): no promotion, and the cards reach almost to the screen's sides (CalmHomePage.module.css). */
  variant?: 'insights' | 'recent';
  /** The agent home's texture at the top, fading into the page (2026-11-14, direct request with a mock). */
  hasTexture?: boolean;
  /** 'slides' (2026-12-05, direct request with a brief): the total, chart and accounts as one card in a carousel with
   *  Insights and Market pulse (HomeSlides), in place of the total and the two tiles; 'pages' (2026-12-06, direct request):
   *  the same slides at the full pane width, no peek, with dots. */
  layout?: 'cards' | 'slides' | 'pages';
  /** Asks the assistant a slide's row (slides layout). */
  onSuggestion: (text: string, prompt: string) => void;
}

// The calm home (2026-10-30, direct feedback with a brief and a reference: airy, quiet, an assistant's home). In order of
// what the user needs first: the day and a greeting, everything they own (and a way to hide it), their two accounts,
// what needs them, what the assistant noticed, and only then a promotion.
export function CalmHomePage({ onSelectMoney, onSelectSaving, onSelectInvestments, isReceding, isCovered = false, attention, variant = 'insights', hasTexture = false, layout = 'cards', onSuggestion }: CalmHomePageProps) {
  const summary = resolveAssetsHomeSummary();
  // After a transfer (2026-11-09, direct request), the Money balance and the total roll down by what was sent, where the user
  // sees it: behind the assistant the home keeps the figures it last showed, and they roll as it comes back (MoneyText rolls a
  // changed figure); a home that lands fresh turns its reels from those figures instead of counting up to the new ones.
  // The balance is the ledger's (2026-11-20), so any journey that moved money moves these figures too.
  const { total: money, spending, saving } = useMoney();
  const shownMoney = useBalanceStore((state) => state.shownMoney) ?? money;
  const shownSpending = useBalanceStore((state) => state.shownSpending) ?? spending;
  const markShown = useBalanceStore((state) => state.markShown);
  const hasDots = useHomeDotsStore((state) => state.enabled);
  const isHeld = isReceding || isCovered;
  useEffect(() => { if (!isHeld) markShown(money, spending); }, [isHeld, money, spending, markShown]);
  const accounts = homeAccounts(isHeld ? shownMoney : money, summary.totalValue);
  const shown = money === shownMoney ? null : homeAccounts(shownMoney, summary.totalValue);
  const shownCash = isHeld ? { spending: shownSpending, saving: shownMoney - shownSpending } : { spending, saving };
  const [isHidden, setIsHidden] = useState(false);
  const totalProps = { label: 'Total assets', value: accounts.total, isHidden, onToggleHidden: () => setIsHidden((value) => !value), level: 2,
    countFrom: shown?.total } as const;
  const balance = <BalanceTotal {...totalProps} />;
  const trend = trendSeries().map((point) => point.price + accounts.money);
  return (
    <div className={`${agentStyles.root} ${styles.root}`} data-receding={isReceding ? '' : undefined} data-variant={variant} data-texture={hasTexture ? '' : undefined} data-layout={layout} inert={isReceding} aria-hidden={isReceding || undefined}>
      {layout !== 'cards' ? <div className={styles.slides} data-recede-step="6"><HomeSlides accounts={accounts} shown={shown} spending={shownCash.spending} saving={shownCash.saving}
        isHidden={isHidden} onToggleHidden={totalProps.onToggleHidden} trend={trend} trendRange={TREND_RANGE} isUp={summary.changeAbs >= 0}
        investmentsChange={summary.changePercent} earningRate={MONEY_PLACEHOLDER.earningRate} holdings={summary.rows}
        onSelectMoney={onSelectMoney} onSelectSaving={onSelectSaving} onSelectInvestments={onSelectInvestments} onSuggestion={onSuggestion}
        paging={layout === 'pages' || hasDots ? 'pages' : 'peek'} /></div>
      : <>{variant === 'recent' ? <div className={styles.total} data-recede-step="6">
        {balance}
        {/* The trend is the investments' week with the money beside it: the total's own history (money holds steady). */}
        <div className={styles.trend}><TotalTrend values={trend} isUp={summary.changeAbs >= 0} /></div>
      </div> : <BalanceTotal {...totalProps} recedeStep="6" />}
      <div className={styles.accounts} data-recede-step="5">
        {/* Money shows what it earns, not a change: a stablecoin balance does not move in price (2026-11-29, design review). */}
        <BalanceCategoryCard label="Spending" value={accounts.money} changePercent={MONEY_PLACEHOLDER.earningRate} earningRate={MONEY_PLACEHOLDER.earningRate} badgeVariant="surface"
          glow isMasked={isHidden} hasChevron={variant === 'recent'} isRoomy={hasTexture} countFrom={shown?.money} onClick={onSelectMoney} />
        <BalanceCategoryCard label="Investments" value={accounts.investments} changePercent={summary.changePercent} changePeriod="today" badgeVariant="surface"
          glow isMasked={isHidden} hasChevron={variant === 'recent'} isRoomy={hasTexture} onClick={onSelectInvestments} />
      </div>
      {hasTexture && <div className={styles.dots} data-recede-step="4"><PageDots count={CARD_PAGES} activeIndex={0} /></div>}</>}
      {variant === 'insights' && <div className={styles.promo} data-recede-step="4"><HomePromos /></div>}
      {attention}
    </div>
  );
}
