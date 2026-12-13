import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';
import type { AssetHomeRow } from '../../engine/assetsHome';
import type { HomeAccounts } from '../../engine/homeAccounts';
import { HOME_INSIGHTS, homeMarketPulse } from '../../engine/homeSlides';
import { SectionHeading } from '../nodes/SectionHeading';
import { TrendDelta, deltaTone } from '../nodes/TrendDelta';
import { MoneyText } from '../trail/MoneyText';
import { countUpStart } from '../trail/countUp';
import { BalanceTotal, formatUsd } from './BalanceTotal';
import { EarningBadge } from './EarningBadge';
import { PromoCarousel } from './PromoCarousel';
import { SuggestionList } from './SuggestionList';
import { TotalTrend } from './TotalTrend';
import styles from './HomeSlides.module.css';

export interface HomeSlidesProps {
  accounts: HomeAccounts;
  /** Money split as the ledger holds it: the current account (cash) and the stablecoins, which earn the APY. They add up to Money. */
  spending: number;
  saving: number;
  /** Outgoing spending in the current calendar month, in positive dollars. */
  spentThisMonth: number;
  /** The figures last shown, to roll from after a transfer (CalmHomePage); null when nothing changed. */
  shown: HomeAccounts | null;
  isHidden: boolean;
  onToggleHidden: () => void;
  /** The total's history, oldest first. */
  trend: readonly number[];
  isUp: boolean;
  investmentsAllTimeChange: number;
  earningRate: number;
  holdings: readonly AssetHomeRow[];
  onSelectMoney: () => void;
  onSelectSaving: () => void;
  onSelectInvestments: () => void;
  onSuggestion: (text: string, prompt: string) => void;
  /** 'peek': the next slide shows at the side; 'pages': full-width slides with dots (2026-12-06, direct request). */
  paging?: 'peek' | 'pages';
}

const MASK = '••••••';
const money = (value: number, isHidden: boolean, countFrom: number | undefined) =>
  <MoneyText text={isHidden ? MASK : formatUsd(value)} {...(isHidden ? {} : { countFrom: formatUsd(countFrom ?? countUpStart(value)) })} />;

// The slides home (2026-12-05, direct request with a brief): one card at a time in place of the two account tiles. Accounts
// (the total, its chart with the span it covers, Spending, Saving and Investments, which add up to it), Insights, then Market
// pulse; the next card peeks in at the side and the dots say where you are. Insights and pulse rows are the assistant's
// suggestion rows: a tap asks it.
export function HomeSlides(props: HomeSlidesProps) {
  const { accounts, shown, isHidden } = props;
  const chevron = <Icon icon={ChevronRightIcon} size="sm" color="secondary" />;
  const spentLabel = props.spentThisMonth > 0 ? `-$${Math.round(props.spentThisMonth).toLocaleString('en-US')}` : '$0';
  const investmentsTone = deltaTone(props.investmentsAllTimeChange);
  const accountRow = (label: string, value: number, countFrom: number | undefined, badge: ReactNode, onClick: () => void) => (
    <Item className={styles.account} label={label} description={badge} onClick={onClick}
      endContent={<span className={styles.accountEnd}><Text type="body" weight="medium" hasTabularNumbers>{money(value, isHidden, countFrom)}</Text>{chevron}</span>} />
  );
  return (
    <PromoCarousel aria-label="Your home" variant={props.paging ?? 'peek'}>
      <section className={styles.slide} aria-label="Accounts">
        <BalanceTotal label="Total assets" value={accounts.total} isHidden={isHidden} onToggleHidden={props.onToggleHidden} level={2}
          countFrom={shown?.total} />
        <div className={styles.chart}>
          <div className={styles.trend}><TotalTrend values={props.trend} isUp={props.isUp} /></div>
        </div>
        <div className={styles.accounts}>
          {accountRow('Spending', props.spending, undefined, <span className={styles.badge}><Text type="supporting" color="secondary" hasTabularNumbers>{spentLabel} this month</Text></span>, props.onSelectMoney)}
          {accountRow('Saving', props.saving, undefined, <span className={styles.badge}><EarningBadge rate={props.earningRate} isDelta /></span>, props.onSelectSaving)}
          {accountRow('Investments', accounts.investments, shown?.investments, <span className={styles.badge} data-tone={investmentsTone}><TrendDelta value={props.investmentsAllTimeChange} /><Text type="supporting" className={styles.period}>all time</Text></span>, props.onSelectInvestments)}
        </div>
      </section>
      <section className={styles.slide} aria-label="Insights">
        <SectionHeading title="Insights" />
        <SuggestionList items={HOME_INSIGHTS} hasActions={false} onSuggestion={props.onSuggestion} />
      </section>
      <section className={styles.slide} aria-label="Market pulse">
        <SectionHeading title="Market pulse" />
        <SuggestionList items={homeMarketPulse(props.holdings)} hasActions={false} onSuggestion={props.onSuggestion} />
      </section>
    </PromoCarousel>
  );
}
