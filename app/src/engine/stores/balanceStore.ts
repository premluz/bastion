import { create } from 'zustand';

// The money that has left the Money balance this session (2026-11-09, direct request: after a transfer, the home's figures
// roll down by what was sent). The balances themselves stay authored demo figures (MONEY_PLACEHOLDER); this is only what
// the scenarios have taken out of them since the app opened, so a reload starts the demo afresh. `shownOutflowCents` is
// how much of it the home has already shown, so the home rolls from the figure it last showed to the new one, once.
interface BalanceState {
  outflowCents: number;
  shownOutflowCents: number;
  recordOutflow: (cents: number) => void;
  markShown: () => void;
}

export const useBalanceStore = create<BalanceState>()((set) => ({
  outflowCents: 0,
  shownOutflowCents: 0,
  recordOutflow: (cents) => set((state) => ({ outflowCents: state.outflowCents + cents })),
  markShown: () => set((state) => ({ shownOutflowCents: state.outflowCents })),
}));

/** A balance, in dollars, less what has left it. */
export const afterOutflow = (dollars: number, outflowCents: number) => (Math.round(dollars * 100) - outflowCents) / 100;
