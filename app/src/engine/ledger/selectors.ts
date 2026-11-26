import type { Holding, Ledger, Transaction } from '../../contracts/ledger';
import { MONEY_ASSET_IDS } from './seed';

// Reading the ledger (2026-11-20): every figure the app shows about the user's own money comes from one of these, so two
// screens can never disagree. Pure: the ledger in, numbers out.

/** An account money can sit in: the current account, the mortgage account, or one of Money's stablecoins by its asset id. */
export type AccountId = string;
/** Where a payment draws from: one account, or Money as a whole (the current account first, then the stablecoins). */
export type SourceId = AccountId | 'money';

export const CURRENT_ACCOUNT_ID = 'current';
export const MORTGAGE_ACCOUNT_ID = 'mortgage';
/** A stablecoin counts at a dollar a unit in Money, the way the app shows it. */
export const CENTS_PER_STABLE_UNIT = 100;
/** Absorbs float tails (12.34 * 100 = 1233.9999999999998) so rounding down never loses a whole cent. */
const FLOAT_TOLERANCE = 1e-6;

export const holdingOf = (ledger: Ledger, assetId: string): Holding | undefined =>
  ledger.holdings.find((holding) => holding.assetId === assetId);

export const isMoneyAsset = (assetId: string) => MONEY_ASSET_IDS.includes(assetId);

export function accountCents(ledger: Ledger, account: AccountId): number {
  if (account === CURRENT_ACCOUNT_ID) return ledger.cashCents;
  if (account === MORTGAGE_ACCOUNT_ID) return ledger.mortgageCents;
  if (!isMoneyAsset(account)) throw new Error(`"${account}" is not an account the ledger keeps.`);
  // Down, never to nearest: a fractional cent left by a swap must not count as spendable, or a full debit overdraws it.
  return Math.floor((holdingOf(ledger, account)?.quantity ?? 0) * CENTS_PER_STABLE_UNIT + FLOAT_TOLERANCE);
}

/** The Money total: the current account and the stablecoins, in cents. */
export function moneyCents(ledger: Ledger): number {
  return MONEY_ASSET_IDS.reduce((sum, id) => sum + accountCents(ledger, id), ledger.cashCents);
}

/** What makes up Money, largest balance first (2026-11-24, design review: an empty USD led the list); ties keep the
 *  current account first. */
export function moneyParts(ledger: Ledger): { id: string; code: string; cents: number; assetId?: string }[] {
  return [{ id: 'usd', code: 'USD', cents: ledger.cashCents },
    ...MONEY_ASSET_IDS.map((id) => ({ id, code: holdingOf(ledger, id)?.symbol ?? id.toUpperCase(), cents: accountCents(ledger, id), assetId: id }))]
    .sort((a, b) => b.cents - a.cents);
}

/** What Money will spend from, in order, when a payment draws on Money as a whole. */
export const moneySources = (): AccountId[] => [CURRENT_ACCOUNT_ID, ...MONEY_ASSET_IDS];

export const sourceCents = (ledger: Ledger, source: SourceId) => (source === 'money' ? moneyCents(ledger) : accountCents(ledger, source));

/** The holdings that are investments: everything but Money's stablecoins, emptied positions left out. */
export const investmentHoldings = (ledger: Ledger): Holding[] =>
  ledger.holdings.filter((holding) => !isMoneyAsset(holding.assetId) && holding.quantity > 0);

/** Money's activity: every transaction that changed the Money total, newest first. */
export const moneyTransactions = (ledger: Ledger): Transaction[] => ledger.transactions.filter((transaction) => transaction.moneyCents !== 0);
