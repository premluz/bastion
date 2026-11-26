import { useMemo } from 'react';
import type { HistoryEntry } from '../../contracts/props/history-item';
import { moneyCents, moneyParts } from '../../engine/ledger/selectors';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import type { ContributingBalance } from './ContributingBalanceRow';
import { moneyHistory } from './moneyHistoryData';

export interface MoneyView {
  /** The Money total, in dollars. */
  total: number;
  /** What it is made of: the current account, then each stablecoin. */
  parts: ContributingBalance[];
  history: HistoryEntry[];
}

// Money as the screens draw it (2026-11-20), read from the live ledger: the Money card, the Money page, the card page
// and the home's recent rows all subscribe here, so a confirmed payment shows on every one of them at once.
export function useMoney(): MoneyView {
  const ledger = useLedgerStore((state) => state.ledger);
  return useMemo(() => ({
    total: moneyCents(ledger) / 100,
    parts: moneyParts(ledger).map(({ id, code, cents, assetId }) => ({ id, code, amount: cents / 100, ...(assetId ? { assetId } : {}) })),
    history: moneyHistory(ledger),
  }), [ledger]);
}
