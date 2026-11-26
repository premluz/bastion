// Money's rates (2026-09-14): what the balance earns and how it moved, authored stand-ins with no interest engine behind
// them. The balance itself is the ledger's (useMoney.ts, 2026-11-20); only these rates are still written by hand, and
// both the Home tab's Money card and MoneyPage read this one object so they can't drift.
export const MONEY_PLACEHOLDER = {
  changeAbs: 2.46, changePercent: 0.3, apy: 4,
  // Home's Money tile shows this as "Earning 6.4%" (2026-10-06, direct
  // feedback) — note it differs from the Money page's own 4% APY line.
  earningRate: 6.4,
} as const;

/** What Money earns in a month at its earning rate, in whole dollars (2026-11-24, Money brief: "Earning $22 / month"). */
export const monthlyEarning = (total: number) => Math.round((total * MONEY_PLACEHOLDER.earningRate) / 100 / 12);
