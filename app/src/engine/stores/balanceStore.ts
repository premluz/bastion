import { create } from 'zustand';

// The Money figure the home last showed (2026-11-09, direct request: after a transfer, the home's figures roll down by
// what was sent; 2026-11-20: the balance itself is the ledger's). Behind the assistant the home keeps showing this figure,
// and rolls from it to the ledger's as it comes back, once. Null until the home has shown one. Spending is kept with it
// (2026-12-06): the slides home shows it as its own row, which rolls the same way.
interface BalanceState {
  shownMoney: number | null;
  shownSpending: number | null;
  markShown: (money: number, spending: number) => void;
}

export const useBalanceStore = create<BalanceState>()((set) => ({
  shownMoney: null,
  shownSpending: null,
  markShown: (money, spending) => set({ shownMoney: money, shownSpending: spending }),
}));
