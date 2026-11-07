import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Text } from '@astryxdesign/core/Text';
import type { PaymentDetail } from '../../contracts/props/payment-card';
import styles from './PaymentCard.module.css';

// The confirmation's fine print, folded away under one line (2026-11-07, direct feedback with a reference): who it is from
// and to, then what the scenario says about it (frequency, date, when it arrives, the fee), then the note. Closed at
// first, so the confirmation itself stays the two ends and the amount.
// `isOpen` (2026-11-07, direct feedback: the confirmation page): listed open under its title, nothing to unfold.
export function PaymentTransferDetails({ rows, isOpen = false }: { rows: readonly PaymentDetail[]; isOpen?: boolean }) {
  if (rows.length === 0) return null;
  const list = <div className={styles.meta}>
    {rows.map((row) => <div key={row.label} className={styles.metaRow}>
      <Text type="supporting" color="secondary" className={styles.metaLabel}>{row.label}</Text>
      <Text type="supporting" color="secondary" hasTabularNumbers className={styles.metaValue}>{row.value}</Text>
    </div>)}
  </div>;
  const title = <Text type="supporting" weight="medium">Transfer details</Text>;
  if (isOpen) return <section className={styles.detailsOpen} aria-label="Transfer details">{title}{list}</section>;
  return <Collapsible className={styles.details} defaultIsOpen={false} trigger={title}>{list}</Collapsible>;
}
