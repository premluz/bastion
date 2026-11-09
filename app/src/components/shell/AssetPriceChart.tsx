import { useMemo, useState } from 'react';
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import type { AssetDetail } from '../../engine/assetDetail';
import { assetDisplaySeries } from '../../engine/assetDisplaySeries';
import { AssetLogo } from '../nodes/AssetLogo';
import { TrendChart } from '../nodes/TrendChart';
import { TrendDelta } from '../nodes/TrendDelta';
import { MoneyText } from '../trail/MoneyText';
import { SubtleMoney } from '../trail/SubtleMoney';
import { formatUsd, formatUsdCountFrom } from './assetFormat';
import heroBalanceStyles from '../../theme/heroBalance.module.css';
import styles from './AssetDetailPage.module.css';

const PERIODS = [
  { id: 'LIVE', trend: '1H', label: 'Live', days: 0 },
  { id: '1D', trend: '24H', label: 'Today', days: 0 },
  { id: '1W', trend: '7D', label: 'Past week', days: 7 },
  { id: '1M', trend: '1M', label: 'Past month', days: 30 },
  { id: '1Y', trend: '1Y', label: 'Past year', days: 365 },
  { id: 'ALL', trend: 'YTD', label: 'All time', days: 365 },
] as const;
type Period = (typeof PERIODS)[number];
// The chart's height, the Investments chart's own (InvestmentsTab), so the two pages draw their lines alike.
const CHART_HEIGHT = 152;
// Kept in code, replaced on screen by the timeline switcher under the chart (2026-11-09, direct request).
const SHOW_PERIOD_DROPDOWN = false;

// The asset's identity, price and line (2026-11-06): the change beneath the price is the change the chart draws, over
// the period picked below it.
export function AssetPriceChart({ detail }: { detail: AssetDetail }) {
  const [period, setPeriod] = useState<Period>(PERIODS[0]);
  // Drawn once per asset: the line is seeded by it and pinned to its price (engine/assetDisplaySeries.ts).
  const series = useMemo(() => assetDisplaySeries(detail.id, detail.price, detail.dayChangePercent, Date.now()),
    [detail.id, detail.price, detail.dayChangePercent]);
  const liveSeries = useMemo(() => series.intraday.slice(-25), [series.intraday]);
  // Today's change is the real 24h change; the chart's 1D view draws the week around it at hourly resolution.
  const start = period.days === 0 ? detail.price / (1 + detail.dayChangePercent / 100) : series.daily.slice(-period.days)[0]?.price ?? detail.price;
  const changeAbs = detail.price - start;
  const changePercent = start ? (changeAbs / start) * 100 : 0;
  const plottedStart = period.trend === '1H' ? liveSeries[0]?.price
    : period.trend === '24H' ? series.intraday[0]?.price
    : series.daily.slice(-period.days)[0]?.price;
  const isChartUp = detail.price >= (plottedStart ?? detail.price);
  return <>
    <div className={styles.hero}>
      <span className={styles.identity}>
        <AssetLogo id={detail.id} size="compact" />
        <Text type="body" weight="medium">{detail.name}</Text>
        {detail.symbol !== detail.name && <Text type="body" color="secondary">{detail.symbol}</Text>}
      </span>
      <Heading level={1} type="display-1" className={heroBalanceStyles.heroBalance}><MoneyText text={formatUsd(detail.price)} countFrom={formatUsdCountFrom(detail.price)} /></Heading>
      <div className={styles.changeRow}>
        <Text type="supporting" hasTabularNumbers className={changeAbs >= 0 ? styles.up : styles.down}>
          <SubtleMoney text={formatUsd(changeAbs, { signed: true })} />
        </Text>
        <TrendDelta value={changePercent} />
        <Text type="supporting" color="secondary">{period.label}</Text>
      </div>
    </div>
    <div className={styles.chartBlock}>
      <div className={styles.chartGlow} data-trend={isChartUp ? 'up' : 'down'} aria-hidden="true" />
      {SHOW_PERIOD_DROPDOWN && (
        <DropdownMenu button={{ label: period.id, variant: 'secondary', className: styles.periodTrigger }}
          items={PERIODS.map((candidate) => ({ label: candidate.label, onClick: () => setPeriod(candidate) }))} />
      )}
      <TrendChart series={series.daily} intraday={series.intraday} intradayFine={liveSeries}
        periods={[period.trend]} activePeriod={period.trend}
        onPeriodChange={() => {}} hidePeriodSelector bleedHeight={CHART_HEIGHT} airy hideXAxis quiet />
      <div className={styles.timeline} role="tablist" aria-label="Chart timeframe">
        {PERIODS.map((candidate) => {
          const isActive = candidate.id === period.id;
          return (
            <button key={candidate.id} type="button" role="tab" aria-selected={isActive}
              className={styles.timelineItem} onClick={() => setPeriod(candidate)}>
              {candidate.id === 'LIVE' && <span className={styles.liveDot} aria-hidden="true" />}
              {candidate.id}
            </button>
          );
        })}
      </div>
    </div>
  </>;
}
