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
  /** Spending: the current account, the cash cards and payments draw on first, in dollars. */
  spending: number;
  /** Saving: the stablecoins, which earn the rate (2026-12-05, Spending/Saving brief), in dollars. They and Spending add up to Money. */
  saving: number;
  /** Saving's balances: each stablecoin. */
  savingParts: ContributingBalance[];
  history: HistoryEntry[];
}

// Money as the screens draw it (2026-11-20), read from the live ledger: the Money card, the Money page, the card page
// and the home's recent rows all subscribe here, so a confirmed payment shows on every one of them at once.
export function useMoney(): MoneyView {
  const ledger = useLedgerStore((state) => state.ledger);
  return useMemo(() => {
    const totalCents = moneyCents(ledger);
    const parts = moneyParts(ledger).map(({ id, code, cents, assetId }) => ({ id, code, amount: cents / 100, ...(assetId ? { assetId } : {}) }));
    return { total: totalCents / 100, parts, spending: ledger.cashCents / 100, saving: (totalCents - ledger.cashCents) / 100,
      savingParts: parts.filter((part) => part.assetId !== undefined), history: moneyHistory(ledger) };
  }, [ledger]);
}
