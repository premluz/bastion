import { Text } from '@astryxdesign/core/Text';
import type { PaymentDetail } from '../../contracts/props/payment-card';
import styles from './PaymentCard.module.css';

// The confirmation's fine print: who it is from and to, then what the scenario says about it (frequency, date, when it
// arrives, the fee), then the note. Always listed open (2026-11-24, design review: a fold hid what the user was agreeing
// to at the moment of confirming; supersedes the 2026-11-07 fold).
export function PaymentTransferDetails({ rows }: { rows: readonly PaymentDetail[] }) {
  if (rows.length === 0) return null;
  const list = <div className={styles.meta}>
    {rows.map((row) => <div key={row.label} className={styles.metaRow}>
      <Text type="supporting" color="secondary" className={styles.metaLabel}>{row.label}</Text>
      <Text type="supporting" color="secondary" hasTabularNumbers className={styles.metaValue}>{row.value}</Text>
    </div>)}
  </div>;
  return <section className={styles.detailsOpen} aria-label="Transfer details">
    <Text type="supporting" weight="medium">Transfer details</Text>{list}
  </section>;
}
