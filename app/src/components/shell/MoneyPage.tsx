import { useEffect, useRef, useState } from 'react';
import { WalletTabSwitch } from './WalletTabSwitch';
import { Text } from '@astryxdesign/core/Text';
import { MoneyAccountsList } from './MoneyAccountsList';
import { MoneyCardRow } from './MoneyCardRow';
import { ActivityGroups } from './ActivityGroups';
import { InvestmentsTab } from './InvestmentsTab';
import { monthlyEarning } from './moneySummary';
import { useMoney } from './useMoney';
import { BalanceTotal } from './BalanceTotal';
import { SectionHeading } from '../nodes/SectionHeading';
import { MONEY_CARD } from './cardData';
import { notifyPrototypeUnavailable } from './PrototypeNotice';
import { PageTitle } from './PageTitle';
import styles from './MoneyPage.module.css';

export type WalletTab = 'money' | 'crypto';
export interface MoneyPageProps {
  tab: WalletTab;
  onTabChange: (tab: WalletTab) => void;
  onCardOpen?: (id: string, rect: DOMRect) => void;
  /** The Money / Investments switch; off where the two are separate nav destinations (glow home). */
  showTabSwitch?: boolean;
  /** The destination's name at the top (PageTitle); on where the dock carries no labels (tabs dock). */
  hasTitle?: boolean;
  /** Open with the Activity section at the top of the view (the home's Activity heading); otherwise the page opens at its top. */
  isActivityFocused?: boolean;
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
/** How many of the latest transactions Money lists under Activity; the rest belong to the full history. */
const MONEY_RECENT_COUNT = 3;

const WALLET_TAB_ITEMS = [
  { id: 'money', label: 'Money' },
  { id: 'crypto', label: 'Investments' },
] as const;

export function MoneyPage({ tab, onTabChange, onCardOpen, showTabSwitch = true, hasTitle = false, isActivityFocused = false }: MoneyPageProps) {
  const [isHidden, setIsHidden] = useState(false);
  const activityRef = useRef<HTMLDivElement>(null);
  // Instant jump (default behavior), never smooth: it must not fight the page's enter transition, and it honors reduced motion by having no motion.
  useEffect(() => { if (isActivityFocused && tab === 'money') activityRef.current?.scrollIntoView({ block: 'start' }); }, [isActivityFocused, tab]);
  // The ledger's Money (useMoney.ts): its total, the balances it is made of (2026-09-15, direct feedback: "small scrollable
  // cards with logo (flag USA) USD, USDT, USDC") and its activity, so it matches the home's Money card.
  const money = useMoney();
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
          {/* The Money brief's order (2026-11-24): the total and what it earns, the accounts, the card, the latest activity.
              No action row, no card deck or dots, no percentage beside the total. */}
          <div className={styles.balanceBlock}>
            <BalanceTotal label="Total balance" value={money.total} isHidden={isHidden} onToggleHidden={() => setIsHidden((value) => !value)} level={1} />
            <Text type="supporting" color="secondary" hasTabularNumbers>{`Earning $${monthlyEarning(money.total)} / month`}</Text>
          </div>
          <MoneyAccountsList balances={money.parts} isMasked={isHidden} onViewAll={notifyPrototypeUnavailable} />
          <MoneyCardRow card={MONEY_CARD} onManage={(id, rect) => (onCardOpen ? onCardOpen(id, rect) : notifyPrototypeUnavailable())} />
          <div ref={activityRef} className={`${styles.section} ${styles.activity}`}>
            <SectionHeading title="Activity" href="#wallet/activity" hasChevron />
            <ActivityGroups entries={money.history.slice(0, MONEY_RECENT_COUNT)} />
          </div>
        </>
      ) : (
        <InvestmentsTab />
      )}
    </div>
  );
}
