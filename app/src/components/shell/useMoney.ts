import { useMemo } from 'react';
import type { HistoryEntry } from '../../contracts/props/history-item';
import { savingAccountList, spendingAccountList, type MoneyAccount } from '../../engine/ledger/accounts';
import { moneyCents, moneyParts, spendingCents, spentThisMonthCents } from '../../engine/ledger/selectors';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import type { ContributingBalance } from './ContributingBalanceRow';
import { moneyHistory } from './moneyHistoryData';

export interface MoneyView {
  /** The Money total, in dollars. */
  total: number;
  /** What it is made of: the current account, then each stablecoin. */
  parts: ContributingBalance[];
  /** Spending: what cards and payments draw on first (USD, EUR, USDC, USDT; 2026-12-13, Prem), in dollars. */
  spending: number;
  /** Spending's accounts in the order they are spent. */
  spendingAccounts: MoneyAccount[];
  /** The code of the first Spending balance with money in it: what the next payment comes from. */
  paidFrom: string | undefined;
  /** Saving: Saving's stablecoins, which earn the rate (2026-12-05, Spending/Saving brief), in dollars. They and Spending add up to Money. */
  saving: number;
  /** Saving's accounts: each stablecoin. */
  savingAccounts: MoneyAccount[];
  /** Outgoing spending in the current calendar month, in positive dollars. */
  spentThisMonth: number;
  history: HistoryEntry[];
}

// Money as the screens draw it (2026-11-20), read from the live ledger: the Money card, the Money page, the card page
// and the home's recent rows all subscribe here, so a confirmed payment shows on every one of them at once.
export function useMoney(): MoneyView {
  const ledger = useLedgerStore((state) => state.ledger);
  return useMemo(() => {
    const totalCents = moneyCents(ledger);
    const toBalance = ({ id, code, cents, assetId }: ReturnType<typeof moneyParts>[number]): ContributingBalance =>
      ({ id, code, amount: cents / 100, ...(assetId ? { assetId } : {}) });
    const parts = moneyParts(ledger).map(toBalance);
    const spendingAccounts = spendingAccountList(ledger);
    const spendingTotal = spendingCents(ledger);
    return { total: totalCents / 100, parts, spending: spendingTotal / 100, spendingAccounts,
      paidFrom: spendingAccounts.find((account) => account.usdCents > 0)?.code, saving: (totalCents - spendingTotal) / 100,
      savingAccounts: savingAccountList(ledger), spentThisMonth: spentThisMonthCents(ledger) / 100, history: moneyHistory(ledger) };
  }, [ledger]);
}
