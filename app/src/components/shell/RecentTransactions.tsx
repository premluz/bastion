import { SectionHeading } from '../nodes/SectionHeading';
import type { HistoryEntry } from '../../contracts/props/history-item';
import { HistoryItem } from './HistoryItem';
import styles from './RecentTransactions.module.css';

export interface RecentTransactionsProps {
  entries: readonly HistoryEntry[];
  /** The title opens the full history (the Money page). */
  onOpen: () => void;
}

// The home's latest transactions (2026-11-07, direct feedback with a mock): an "Activity" title that opens the full
// list, then the rows with no day headings and no card behind them (a card was tried and dropped the same day).
export function RecentTransactions({ entries, onOpen }: RecentTransactionsProps) {
  return (
    <section className={styles.root} aria-label="Recent activity">
      <SectionHeading title="Activity" onSelect={onOpen} />
      <div className={styles.rows}>{entries.map((entry) => <HistoryItem key={entry.id} entry={entry} leading="direction" />)}</div>
    </section>
  );
}
