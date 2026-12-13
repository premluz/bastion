import { useEffect, useRef, useState } from 'react';
import { WalletTabSwitch } from './WalletTabSwitch';
import { Text } from '@astryxdesign/core/Text';
import { MoneyAccountsList } from './MoneyAccountsList';
import { MoneyCardRow } from './MoneyCardRow';
import { ActivityGroups } from './ActivityGroups';
import { InvestmentsTab } from './InvestmentsTab';
import { MONEY_PLACEHOLDER, monthlyEarning } from './moneySummary';
import { useMoney } from './useMoney';
import { BalanceTotal } from './BalanceTotal';
import { SectionHeading } from '../nodes/SectionHeading';
import { WALLET_CARDS } from './cardData';
import { notifyPrototypeUnavailable } from './PrototypeNotice';
import { PageTitle } from './PageTitle';
import { useFlowStore } from '../../engine/stores/flowStore';
import type { MoneyAccount } from '../../engine/ledger/accounts';
import styles from './MoneyPage.module.css';

export type WalletTab = 'money' | 'saving' | 'crypto';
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
/** How many accounts Spending and Saving each list; the rest are in All accounts (2026-12-13, direct feedback). */
const PAGE_ACCOUNT_COUNT = 3;
/** How many of the latest transactions Money lists under Activity; the rest belong to the full history. */
const MONEY_RECENT_COUNT = 3;

const WALLET_TAB_ITEMS = [
  { id: 'money', label: 'Spending' },
  { id: 'saving', label: 'Saving' },
  { id: 'crypto', label: 'Investments' },
] as const;

export function MoneyPage({ tab, onTabChange, onCardOpen, showTabSwitch = true, hasTitle = false, isActivityFocused = false }: MoneyPageProps) {
  const [isHidden, setIsHidden] = useState(false);
  const toggleHidden = () => setIsHidden((value) => !value);
  const activityRef = useRef<HTMLDivElement>(null);
  // Instant jump (default behavior), never smooth: it must not fight the page's enter transition, and it honors reduced motion by having no motion.
  useEffect(() => { if (isActivityFocused && tab === 'money') activityRef.current?.scrollIntoView({ block: 'start' }); }, [isActivityFocused, tab]);
  // The ledger's Money (useMoney.ts): its total, the balances it is made of (2026-09-15, direct feedback: "small scrollable
  // cards with logo (flag USA) USD, USDT, USDC") and its activity, so it matches the home's Money card.
  const money = useMoney();
  const openFlow = useFlowStore((state) => state.open);
  // A row opens its account; the last row opens every account (2026-12-13, accounts brief).
  const accountsProps = { isMasked: isHidden, limit: PAGE_ACCOUNT_COUNT, onSelect: (account: MoneyAccount) => openFlow('accounts', { accountId: account.id }),
    footer: { label: 'All accounts', onClick: () => openFlow('accounts') } };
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
      {hasTitle && <PageTitle title={WALLET_TAB_ITEMS.find((item) => item.id === tab)?.label ?? 'Investments'} />}
      {tab === 'money' ? (
        <>
          {/* Spending is what cards and payments draw on (2026-12-05, Spending/Saving brief): what is available, which balance pays
              first, its USD, EUR, USDC and USDT (2026-12-13, Prem), the way into the cards, the latest activity. No action row. */}
          <div className={styles.balanceBlock}>
            <BalanceTotal label="Available" value={money.spending} isHidden={isHidden} onToggleHidden={toggleHidden} level={1} />
            {money.paidFrom !== undefined && <Text type="supporting" color="secondary">{`Paid from ${money.paidFrom}`}</Text>}
          </div>
          <MoneyAccountsList accounts={money.spendingAccounts} {...accountsProps} />
          <MoneyCardRow cards={WALLET_CARDS} onOpen={(id, rect) => (onCardOpen ? onCardOpen(id, rect) : notifyPrototypeUnavailable())} />
          <div ref={activityRef} className={`${styles.section} ${styles.activity}`}>
            <SectionHeading title="Activity" href="#wallet/activity" hasChevron />
            <ActivityGroups entries={money.history.slice(0, MONEY_RECENT_COUNT)} />
          </div>
        </>
      ) : tab === 'saving' ? (
        <>
          {/* Saving is the stablecoins, set aside to earn (2026-12-05, Spending/Saving brief): the total, what it earns at the one
              rate the home shows, and the balances it is made of. Payments still draw on it once Spending runs out. */}
          <div className={styles.balanceBlock}>
            <BalanceTotal label="Total saved" value={money.saving} isHidden={isHidden} onToggleHidden={toggleHidden} level={1} />
            <Text type="supporting" color="secondary" hasTabularNumbers>
              {`${MONEY_PLACEHOLDER.earningRate}% APY · Earning $${monthlyEarning(money.saving)} / month`}
            </Text>
          </div>
          {/* One row per stablecoin with its rate (accounts brief: "each with its balance and APY"). */}
          <MoneyAccountsList accounts={money.savingAccounts} detailOf={() => `${MONEY_PLACEHOLDER.earningRate}% APY`} {...accountsProps} />
        </>
      ) : (
        <InvestmentsTab />
      )}
    </div>
  );
}
