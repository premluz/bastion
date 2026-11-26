import { Text } from '@astryxdesign/core/Text';
import styles from './TrendDelta.module.css';

interface TrendDeltaProps {
  value: number;
}

// Reusable directional trend indicator (arrow + colored percentage) — a
// financial-platform convention used across the crypto/equity table
// columns (EntityAssetTableCryptoColumns.tsx) and the Discover strips
// (EntityDiscoveryStrips.tsx), factored out once it appeared in both
// places (direct feedback, 2026-08-01). Always renders a percent sign —
// no "pp" variant: direct feedback ruled this is "the percentage
// component," full stop, so every value it displays reads as a percentage
// regardless of the underlying metric's real unit. Text's own `color`
// prop has no semantic success/error member (only primary/secondary/
// disabled/placeholder/accent/inherit), so the up/down color is a direct
// `--delta-up`/`--delta-down` CSS-var style, same workaround already
// established where this logic used to live inline.
// Percentage-only, always (2026-08-30: a dollar-amount variant added
// earlier the same day was removed again — "it's fine to only show % up /
// down delta, no need dollar value delta" — leaving zero consumers, so the
// props went with it rather than staying as dead code). The dollar figure
// survives only on Entity Detail's own AssetPriceHeader, which is a
// separate component with the room for it.
export type DeltaTone = 'up' | 'down' | 'flat';

// Tone is decided on the value as displayed (two decimals): a +0.004 reads
// "0.00%", so it must be neutral, not a gain (colour roles: sage = positive,
// red-ochre = negative, neutral ink = no change).
export function deltaTone(value: number): DeltaTone {
  const rounded = Number(value.toFixed(2));
  if (rounded === 0) return 'flat';
  return rounded > 0 ? 'up' : 'down';
}

export function TrendDelta({ value }: TrendDeltaProps) {
  const tone = deltaTone(value);
  const sign = tone === 'up' ? '+' : '';
  const text = tone === 'flat' ? (0).toFixed(2) : value.toFixed(2);
  return (
    <div className={styles.root}>
      <Text type="supporting" className={styles[tone]} hasTabularNumbers>
        {sign}
        {text}%
      </Text>
    </div>
  );
}
