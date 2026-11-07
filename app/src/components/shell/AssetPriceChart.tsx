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
import { formatUsd } from './assetFormat';
import heroBalanceStyles from '../../theme/heroBalance.module.css';
import styles from './AssetDetailPage.module.css';

const PERIODS = [
  { id: '24H', label: 'Today', days: 0 },
  { id: '7D', label: 'Past week', days: 7 },
  { id: '1M', label: 'Past month', days: 30 },
  { id: '1Y', label: 'Past year', days: 365 },
] as const;
type Period = (typeof PERIODS)[number];
// The chart's height, the Investments chart's own (InvestmentsTab), so the two pages draw their lines alike.
const CHART_HEIGHT = 152;

// The asset's identity, price and line (2026-11-06): the change beneath the price is the change the chart draws, over
// the period picked above it, as on Investments.
export function AssetPriceChart({ detail }: { detail: AssetDetail }) {
  const [period, setPeriod] = useState<Period>(PERIODS[0]);
  // Drawn once per asset: the line is seeded by it and pinned to its price (engine/assetDisplaySeries.ts).
  const series = useMemo(() => assetDisplaySeries(detail.id, detail.price, detail.dayChangePercent, Date.now()),
    [detail.id, detail.price, detail.dayChangePercent]);
  // Today's change is the real 24h change; the chart's 24H view draws the week around it at hourly resolution.
  const start = period.days === 0 ? detail.price / (1 + detail.dayChangePercent / 100) : series.daily.slice(-period.days)[0]?.price ?? detail.price;
  const changeAbs = detail.price - start;
  const changePercent = start ? (changeAbs / start) * 100 : 0;
  return <>
    <div className={styles.hero}>
      <span className={styles.identity}>
        <AssetLogo id={detail.id} size="compact" />
        <Text type="body" weight="medium">{detail.name}</Text>
        {detail.symbol !== detail.name && <Text type="body" color="secondary">{detail.symbol}</Text>}
      </span>
      <Heading level={1} type="display-1" className={heroBalanceStyles.heroBalance}><MoneyText text={formatUsd(detail.price)} /></Heading>
      <div className={styles.changeRow}>
        <Text type="supporting" hasTabularNumbers className={changeAbs >= 0 ? styles.up : styles.down}>
          <SubtleMoney text={formatUsd(changeAbs, { signed: true })} />
        </Text>
        <TrendDelta value={changePercent} />
        <Text type="supporting" color="secondary">{period.label}</Text>
      </div>
    </div>
    <div className={styles.chartBlock}>
      <DropdownMenu button={{ label: period.id, variant: 'secondary', className: styles.periodTrigger }}
        items={PERIODS.map((candidate) => ({ label: candidate.label, onClick: () => setPeriod(candidate) }))} />
      <TrendChart series={series.daily} intraday={series.intraday} periods={[period.id]} activePeriod={period.id}
        onPeriodChange={() => {}} hidePeriodSelector bleedHeight={CHART_HEIGHT} airy />
    </div>
  </>;
}
