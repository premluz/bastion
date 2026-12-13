import type { Holding, Ledger, SpendingPots, Transaction } from '../../contracts/ledger';
import { LEDGER_SEED, MONEY_ASSET_IDS } from './seed';

// Reading the ledger (2026-11-20): every figure the app shows about the user's own money comes from one of these, so two
// screens can never disagree. Pure: the ledger in, numbers out.

/** An account money can sit in: the current account, the mortgage account, or one of Money's stablecoins by its asset id. */
export type AccountId = string;
/** Where a payment draws from: one account, or Money as a whole (the current account first, then the stablecoins). */
export type SourceId = AccountId | 'money';

export const CURRENT_ACCOUNT_ID = 'current';
export const MORTGAGE_ACCOUNT_ID = 'mortgage';
/** Spending's accounts beside the current one, each to the field of `spendingPots` it lives in, with the asset it shows. */
export const SPENDING_POTS = [
  { id: 'spending-eur', code: 'EUR', field: 'eurCents' },
  { id: 'spending-usdc', code: 'USDC', field: 'usdcCents', assetId: 'usdc' },
  { id: 'spending-usdt', code: 'USDT', field: 'usdtCents', assetId: 'usdt' },
] as const satisfies readonly { id: string; code: string; field: keyof SpendingPots; assetId?: string }[];
export type SpendingPot = (typeof SPENDING_POTS)[number];
export const spendingPotOf = (account: AccountId): SpendingPot | undefined => SPENDING_POTS.find((pot) => pot.id === account);
/** The euro account counts at the seed's fixed rate; kept in euro cents, shown and spent in dollar cents. */
export const USD_PER_EUR = LEDGER_SEED.usdPerEur;
/** A stablecoin counts at a dollar a unit in Money, the way the app shows it. */
export const CENTS_PER_STABLE_UNIT = 100;
/** Absorbs float tails (12.34 * 100 = 1233.9999999999998) so rounding down never loses a whole cent. */
export const FLOAT_TOLERANCE = 1e-6;

export const holdingOf = (ledger: Ledger, assetId: string): Holding | undefined =>
  ledger.holdings.find((holding) => holding.assetId === assetId);

export const isMoneyAsset = (assetId: string) => MONEY_ASSET_IDS.includes(assetId);

export function accountCents(ledger: Ledger, account: AccountId): number {
  if (account === CURRENT_ACCOUNT_ID) return ledger.cashCents;
  if (account === MORTGAGE_ACCOUNT_ID) return ledger.mortgageCents;
  const pot = spendingPotOf(account);
  if (pot) {
    const held = ledger.spendingPots[pot.field];
    return pot.field === 'eurCents' ? Math.floor(held * USD_PER_EUR + FLOAT_TOLERANCE) : held;
  }
  if (!isMoneyAsset(account)) throw new Error(`"${account}" is not an account the ledger keeps.`);
  // Down, never to nearest: a fractional cent left by a swap must not count as spendable, or a full debit overdraws it.
  return Math.floor((holdingOf(ledger, account)?.quantity ?? 0) * CENTS_PER_STABLE_UNIT + FLOAT_TOLERANCE);
}

/** Spending's accounts in the order a payment draws on them: the current account, then EUR, USDC, USDT. */
export const spendingAccounts = (): AccountId[] => [CURRENT_ACCOUNT_ID, ...SPENDING_POTS.map((pot) => pot.id)];

/** Spending's total, in dollar cents: what cards and payments can use. */
export const spendingCents = (ledger: Ledger) => spendingAccounts().reduce((sum, id) => sum + accountCents(ledger, id), 0);

/** Spending's balances in the order they are spent, so the first with money in it is the one paid from. */
export function spendingParts(ledger: Ledger): { id: string; code: string; cents: number; assetId?: string }[] {
  return [{ id: CURRENT_ACCOUNT_ID, code: 'USD', cents: ledger.cashCents },
    ...SPENDING_POTS.map((pot) => ({ id: pot.id, code: pot.code, cents: accountCents(ledger, pot.id), ...('assetId' in pot ? { assetId: pot.assetId } : {}) }))];
}

/** The Money total: Spending and Saving's stablecoins, in cents. */
export function moneyCents(ledger: Ledger): number {
  return MONEY_ASSET_IDS.reduce((sum, id) => sum + accountCents(ledger, id), spendingCents(ledger));
}

/** What makes up Money, largest balance first (2026-11-24, design review: an empty USD led the list); ties keep the
 *  current account first. */
export function moneyParts(ledger: Ledger): { id: string; code: string; cents: number; assetId?: string }[] {
  return [...spendingParts(ledger),
    ...MONEY_ASSET_IDS.map((id) => ({ id, code: holdingOf(ledger, id)?.symbol ?? id.toUpperCase(), cents: accountCents(ledger, id), assetId: id }))]
    .sort((a, b) => b.cents - a.cents);
}

/** What Money will spend from, in order, when a payment draws on Money as a whole: Spending, then Saving. */
export const moneySources = (): AccountId[] => [...spendingAccounts(), ...MONEY_ASSET_IDS];

export const sourceCents = (ledger: Ledger, source: SourceId) => (source === 'money' ? moneyCents(ledger) : accountCents(ledger, source));

/** The holdings that are investments: everything but Money's stablecoins, emptied positions left out. */
export const investmentHoldings = (ledger: Ledger): Holding[] =>
  ledger.holdings.filter((holding) => !isMoneyAsset(holding.assetId) && holding.quantity > 0);

/** Money's activity: every transaction that changed the Money total, newest first. */
export const moneyTransactions = (ledger: Ledger): Transaction[] => ledger.transactions.filter((transaction) => transaction.moneyCents !== 0);

const SPENDING_KINDS: ReadonlySet<Transaction['kind']> = new Set(['card', 'bill', 'sent']);

/** Total outgoing spending (cards, bills, transfers sent) in the current calendar month, in positive dollar cents. */
export function spentThisMonthCents(ledger: Ledger, now = new Date()): number {
  const year = now.getFullYear();
  const month = now.getMonth();
  return ledger.transactions.reduce((sum, transaction) => {
    if (transaction.status === 'failed' || transaction.moneyCents >= 0 || !SPENDING_KINDS.has(transaction.kind)) return sum;
    const at = new Date(transaction.at);
    return at.getFullYear() === year && at.getMonth() === month ? sum - transaction.moneyCents : sum;
  }, 0);
}
