import { Text } from '@astryxdesign/core/Text';
import type { PaymentDetail } from '../../contracts/props/payment-card';
import styles from './PaymentCard.module.css';

// The confirmation's fine print: who it is from and to, then what the scenario says about it (frequency, date, when it
// arrives, the fee), then the note. Always listed open (2026-11-24, design review: a fold hid what the user was agreeing
// to at the moment of confirming; supersedes the 2026-11-07 fold). No "Transfer details" heading over an open list
// (2026-12-03, direct feedback): it earns one only as the handle of a fold, should the list become collapsible.
export function PaymentTransferDetails({ rows }: { rows: readonly PaymentDetail[] }) {
  if (rows.length === 0) return null;
  const list = <div className={styles.meta}>
    {rows.map((row) => <div key={row.label} className={styles.metaRow}>
      <Text type="supporting" color="secondary" className={styles.metaLabel} data-pane-part={`detail-label-${row.label}`}>{row.label}</Text>
      <Text type="supporting" color="secondary" hasTabularNumbers className={styles.metaValue} data-pane-part={`detail-value-${row.label}`}>{row.value}</Text>
    </div>)}
  </div>;
  // Each label and value is its own shared part (PaneStage): the list is a different width on a screen and in a card,
  // so the list as one piece would land off its place; its pieces each land on theirs.
  return <section className={styles.detailsOpen} aria-label="Transfer details">
    {list}
  </section>;
}
