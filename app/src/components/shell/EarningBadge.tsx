import { Text } from '@astryxdesign/core/Text';
import styles from './EarningBadge.module.css';

// "Earning N%" as plain accent text, no pill (2026-10-12, direct feedback: without
// badge, on both the hero tile and the wallet). Shared so both read the same. `isDelta`: the home card's pill beside the
// Investments %, read as a yearly rate, "N% APY" (2026-12-03, direct feedback: a rate and a return in the same pill read
// alike; the rate says what it is, in the accent, not the gain colour).
export function EarningBadge({ rate, isDelta = false }: { rate: number; isDelta?: boolean }) {
  return <Text type="supporting" hasTabularNumbers className={styles.earning}>{isDelta ? `${rate}% APY` : `Earning ${rate}%`}</Text>;
}
