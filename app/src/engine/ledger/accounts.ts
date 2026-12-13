import type { Ledger, Transaction } from '../../contracts/ledger';
import { MONEY_ASSET_IDS } from './seed';
import { CURRENT_ACCOUNT_ID, MORTGAGE_ACCOUNT_ID, SPENDING_POTS, USD_PER_EUR, accountCents, holdingOf, spendingPotOf, type AccountId } from './selectors';

// The user's money accounts one by one (2026-12-13, Prem's accounts brief): what each is for, the currency it is kept in,
// and the activity that moved it. Spending's are the current account, EUR, USDC and USDT; Saving's are the stablecoins
// held to earn. Pure: the ledger in, accounts out.

export type AccountPurpose = 'spending' | 'saving';
export type AccountCurrency = 'USD' | 'EUR';

export interface MoneyAccount {
  id: AccountId;
  /** What the account holds: USD, EUR, USDC, USDT. */
  code: string;
  purpose: AccountPurpose;
  /** The currency its own balance is written in; the stablecoins count as dollars. */
  currency: AccountCurrency;
  /** The balance in its own currency's cents. */
  nativeCents: number;
  /** The balance in dollar cents, as the totals count it. */
  usdCents: number;
  /** The stablecoin it is, for its logo. */
  assetId?: string;
}

/** An account's balance in its own currency's cents: euro cents for the euro account, dollar cents for every other. */
export function nativeCents(ledger: Ledger, account: AccountId): number {
  return spendingPotOf(account)?.field === 'eurCents' ? ledger.spendingPots.eurCents : accountCents(ledger, account);
}

/** An amount typed in an account's own currency, as the dollar cents the ledger's commands take. */
export function usdCentsOf(account: MoneyAccount, native: number): number {
  return account.currency === 'EUR' ? Math.round(native * USD_PER_EUR) : native;
}

function accountOf(ledger: Ledger, id: AccountId, code: string, purpose: AccountPurpose, assetId?: string): MoneyAccount {
  const currency: AccountCurrency = code === 'EUR' ? 'EUR' : 'USD';
  return { id, code, purpose, currency, nativeCents: nativeCents(ledger, id), usdCents: accountCents(ledger, id), ...(assetId ? { assetId } : {}) };
}

/** Spending's accounts, in the order a payment draws on them. */
export const spendingAccountList = (ledger: Ledger): MoneyAccount[] => [accountOf(ledger, CURRENT_ACCOUNT_ID, 'USD', 'spending'),
  ...SPENDING_POTS.map((pot) => accountOf(ledger, pot.id, pot.code, 'spending', 'assetId' in pot ? pot.assetId : undefined))];

/** Saving's accounts: one per stablecoin held to earn. */
export const savingAccountList = (ledger: Ledger): MoneyAccount[] =>
  MONEY_ASSET_IDS.map((id) => accountOf(ledger, id, holdingOf(ledger, id)?.symbol ?? id.toUpperCase(), 'saving', id));

/** Every money account, empty ones included: Spending's, then Saving's. */
export const allAccountList = (ledger: Ledger): MoneyAccount[] => [...spendingAccountList(ledger), ...savingAccountList(ledger)];

/** Every account a transaction's postings are read over: Money's and the mortgage account. */
export const POSTED_ACCOUNTS = (): AccountId[] => [CURRENT_ACCOUNT_ID, ...SPENDING_POTS.map((pot) => pot.id), ...MONEY_ASSET_IDS, MORTGAGE_ACCOUNT_ID];

/** What a transaction did to one account, in that account's own cents; zero when it did not touch it. A transaction written
 *  before accounts were recorded (the seeded history) moved Money through the current account, so it is read as that. */
export function postedCents(transaction: Transaction, account: AccountId): number {
  if (transaction.postings) return transaction.postings.find((posting) => posting.account === account)?.cents ?? 0;
  return account === CURRENT_ACCOUNT_ID ? transaction.moneyCents : 0;
}

/** One account's activity, newest first. */
export const accountTransactions = (ledger: Ledger, account: AccountId): Transaction[] =>
  ledger.transactions.filter((transaction) => postedCents(transaction, account) !== 0);
