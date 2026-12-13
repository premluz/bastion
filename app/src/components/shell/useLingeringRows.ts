import { useCallback, useState } from 'react';

export interface LingeringRow<T> { row: T; leaving: boolean }

interface Held<T> { source: readonly T[]; linger: boolean; rows: readonly LingeringRow<T>[] }

const live = <T,>(row: T): LingeringRow<T> => ({ row, leaving: false });

/** The new rows in their own order, with those that just dropped out kept where they stood (after the row that preceded
 *  them), marked as leaving. A leaving row that is asked for again is live again. */
export function mergeLingering<T extends { id: string }>(previous: readonly LingeringRow<T>[], rows: readonly T[]): LingeringRow<T>[] {
  const present = new Set(rows.map((row) => row.id));
  const merged = rows.map(live);
  previous.forEach((entry, index) => {
    if (present.has(entry.row.id)) return;
    const before = previous[index - 1];
    const at = before ? merged.findIndex((placed) => placed.row.id === before.row.id) + 1 : 0;
    merged.splice(at, 0, { row: entry.row, leaving: true });
  });
  return merged;
}

/**
 * A list whose removed rows stay rendered until their exit has played (2026-12-08, direct feedback: rows vanishing as
 * the user types read as abrupt). The stylesheet owns the exit; the row calls `release` when it has ended, so no timing
 * lives here (CLAUDE.md rule 15). `source` must keep its identity between changes. With `linger` off nothing is held.
 */
export function useLingeringRows<T extends { id: string }>(source: readonly T[], linger: boolean) {
  const [held, setHeld] = useState<Held<T>>(() => ({ source, linger, rows: source.map(live) }));
  let rows = held.rows;
  if (held.source !== source || held.linger !== linger) {
    rows = linger ? mergeLingering(held.rows, source) : source.map(live);
    setHeld({ source, linger, rows });
  }
  const release = useCallback((id: string) => {
    setHeld((current) => ({ ...current, rows: current.rows.filter((entry) => !(entry.leaving && entry.row.id === id)) }));
  }, []);
  return { rows, release };
}
