import { Text } from '@astryxdesign/core/Text';
import type { AssetPosition } from '../../engine/assetDetail';
import { TrendDelta } from '../nodes/TrendDelta';
import { SubtleMoney } from '../trail/SubtleMoney';
import { formatQuantity, formatUsd } from './assetFormat';
import styles from './AssetDetailCards.module.css';

// What the user holds of an asset (2026-11-06, direct request with a reference): its worth now and its return since it was
// bought, then the figures behind them. The balance cards' raised glass, so it reads as part of the portfolio.
export function AssetPositionCard({ position, symbol }: { position: AssetPosition; symbol: string }) {
  const rows = [
    { label: 'Today', value: formatUsd(position.todayAbs, { signed: true }), tone: position.todayAbs },
    { label: 'Balance', value: formatQuantity(position.quantity, symbol) },
    { label: 'Average cost', value: formatUsd(position.averageCost) },
    { label: 'Total cost', value: formatUsd(position.cost) },
  ];
  return (
    <section className={styles.card} aria-label="Your position">
      <Text type="supporting" color="secondary" data-eyebrow>Your position</Text>
      <div className={styles.headline}>
        <Text type="large" weight="medium" hasTabularNumbers className={styles.figure}><SubtleMoney text={formatUsd(position.value)} /></Text>
        <span className={styles.return}>
          <Text type="body" hasTabularNumbers className={position.returnAbs >= 0 ? styles.up : styles.down}>
            <SubtleMoney text={formatUsd(position.returnAbs, { signed: true })} />
          </Text>
          <TrendDelta value={position.returnPercent} />
        </span>
      </div>
      <dl className={styles.rows}>
        {rows.map((row) => (
          <div key={row.label} className={styles.row}>
            <dt><Text type="body" color="secondary">{row.label}</Text></dt>
            <dd><Text type="body" hasTabularNumbers
              {...(row.tone !== undefined ? { className: row.tone >= 0 ? styles.up : styles.down } : {})}><SubtleMoney text={row.value} /></Text></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
