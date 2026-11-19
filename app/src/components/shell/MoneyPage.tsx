import { useState } from 'react';
import { WalletTabSwitch } from './WalletTabSwitch';
import { WalletActionRow } from './WalletActionRow';
import { ContributingBalanceRow } from './ContributingBalanceRow';
import { CardDeck } from './CardDeck';
import { VirtualCardPlaceholder } from './VirtualCardPlaceholder';
import { WalletCardTile } from './WalletCardTile';
import { ActivityGroups } from './ActivityGroups';
import { InvestmentsTab } from './InvestmentsTab';
import { MONEY_HISTORY } from './moneyHistoryData';
import { MONEY_PLACEHOLDER } from './moneySummary';
import { afterOutflow, useBalanceStore } from '../../engine/stores/balanceStore';
import { BalanceTotal, formatSignedAmount } from './BalanceTotal';
import { Text } from '@astryxdesign/core/Text';
import { TrendDelta } from '../nodes/TrendDelta';
import { MoneyText } from '../trail/MoneyText';
import { SectionHeading } from '../nodes/SectionHeading';
import { WALLET_CARDS } from './cardData';
import { notifyPrototypeUnavailable } from './PrototypeNotice';
import { PageTitle } from './PageTitle';
import styles from './MoneyPage.module.css';

// Made-up contributing balances (2026-09-15, direct feedback: "small
// scrollable cards with logo (flag USA) USD, USDT, USDC — basically
// these contributing balances") — no real fiat sub-account breakdown
// exists in the universe seed, same authored-stand-in posture as
// MONEY_PLACEHOLDER; these three sum to MONEY_PLACEHOLDER.value.
const CONTRIBUTING_BALANCES = [
  { id: 'usd', code: 'USD', amount: 1024.11 },
  { id: 'usdt', code: 'USDT', amount: 1850.00, assetId: 'usdt' },
  { id: 'usdc', code: 'USDC', amount: 601.34, assetId: 'usdc' },
] as const;

export type WalletTab = 'money' | 'crypto';
export interface MoneyPageProps {
  tab: WalletTab;
  onTabChange: (tab: WalletTab) => void;
  onCardOpen?: (id: string, rect: DOMRect) => void;
  /** The Money / Investments switch; off where the two are separate nav destinations (glow home). */
  showTabSwitch?: boolean;
  /** The destination's name at the top (PageTitle); on where the dock carries no labels (tabs dock). */
  hasTitle?: boolean;
}

// Portfolio/Wallet nav destination (2026-09-15, direct feedback: "this is
// essentially Portfolio item in the nav (Wallet)") — reached both from the
// Wallet nav icon directly and from Home's "Money" BalanceCategoryCard
// (which opens straight to the Money tab). Its own page, not a sheet
// (2026-09-14 ruling, unchanged): keeps MobileFrame's shared avatar/
// search header exactly as every other tab does. No back arrow (2026-09-15
// ruling): a real nav tab like Home/Explore, not a drill-down screen —
// leaving is switching tabs via the nav bar, same as leaving any other tab.
//
// tab/onTabChange are lifted to useMobileFrame, not local state
// (2026-09-15) — Home's "Money" card needs to preset this page's tab to
// Money from outside, which a page-internal useState couldn't be told.
//
// "Crypto" tab renamed to "Investments" (2026-09-16, direct feedback) —
// internal id stays 'crypto' (WalletTab/useMobileFrame/HoldingsPage all
// key off it; only the visible label changed, an unrelated rename across
// those files would be its own out-of-scope diff). Its body now lives in
// InvestmentsTab.tsx, not inlined here — a full value/chart/timeframe/
// allocation/holdings build-out pushed this file well past a page-shell's
// worth of JSX, same file-budget reasoning AssetsHomePage.tsx already
// follows as its own file rather than living inside MobileFrame.tsx.
const WALLET_TAB_ITEMS = [
  { id: 'money', label: 'Money' },
  { id: 'crypto', label: 'Investments' },
] as const;

export function MoneyPage({ tab, onTabChange, onCardOpen, showTabSwitch = true, hasTitle = false }: MoneyPageProps) {
  const [isHidden, setIsHidden] = useState(false);
  // Less what the transfers have sent (stores/balanceStore.ts), so it matches the home's Money card.
  const moneyTotal = afterOutflow(MONEY_PLACEHOLDER.value, useBalanceStore((state) => state.outflowCents));
  return (
    <div className={styles.root}>
      {showTabSwitch && <div className={styles.tabRow}>
        {/* Same sliding-highlight interaction as the main pill nav
            (2026-09-16 follow-up, direct feedback: "on changing tabs
            (money/investments in portfolio) we need same interaction
            animation as on main menu") — SegmentedControl (used until
            now) has no shared-highlight concept: its own selected item
            just swaps background/shadow in place, nothing travels.
            WalletTabSwitch is a small dedicated component replicating
            PillNavigation's own track/indicator/highlight mechanism. */}
        <WalletTabSwitch items={WALLET_TAB_ITEMS} value={tab} onChange={onTabChange} label="Wallet section" />
      </div>}
      {hasTitle && <PageTitle title={tab === 'money' ? 'Money' : 'Investments'} />}
      {tab === 'money' ? (
        <>
          <div className={styles.balanceBlock}>
            <BalanceTotal label="Money total" value={moneyTotal} isHidden={isHidden} onToggleHidden={() => setIsHidden((value) => !value)} level={1} />
            {/* The change beneath the figure as on Home's Money card and the Investments page: a gain in green, what the 6.4% has paid (2026-11-10, direct request). */}
            <div className={styles.changeRow}>
              <Text type="supporting" hasTabularNumbers className={styles.deltaUp}><MoneyText text={formatSignedAmount(MONEY_PLACEHOLDER.earnedAbs)} /></Text>
              <TrendDelta value={MONEY_PLACEHOLDER.earningRate} />
            </div>
          </div>
          <ContributingBalanceRow balances={CONTRIBUTING_BALANCES} isMasked={isHidden} />
          <WalletActionRow variant="money" shape="circle" />
          <div className={styles.section}>
            <CardDeck aria-label="Cards"
              renderDetails={(activeIndex) => <WalletCardTile
                {...(onCardOpen ? { onManage: () => {
                  const front = document.querySelector<HTMLElement>('[data-front="true"][role="button"]');
                  if (front) onCardOpen(WALLET_CARDS[activeIndex]!.id, front.getBoundingClientRect());
                  else notifyPrototypeUnavailable();
                } } : {})} />}
              {...(onCardOpen ? { onCardOpen: (index: number, rect: DOMRect) => onCardOpen(WALLET_CARDS[index]!.id, rect) } : {})}>
              {WALLET_CARDS.map((card) => (
                <VirtualCardPlaceholder key={card.id} lastFourDigits={card.lastFourDigits} {...(card.image ? { image: card.image } : {})} />
              ))}
            </CardDeck>
          </div>
          <div className={styles.section}>
            <SectionHeading title="Activity" href="#wallet/activity" />
            <ActivityGroups entries={MONEY_HISTORY} />
          </div>
        </>
      ) : (
        <InvestmentsTab />
      )}
    </div>
  );
}
