import type { Ledger, Transaction } from '../../contracts/ledger';
import type { HistoryAvatar, HistoryEntry } from '../../contracts/props/history-item';
import { accountTransactions, postedCents, type AccountCurrency } from '../../engine/ledger/accounts';
import { moneyTransactions } from '../../engine/ledger/selectors';
import { CURRENCY_SIGNS } from './accountFormat';
import { CONTACTS } from '../../engine/ledger/seed';

// Money's activity feed, read from the ledger (2026-11-20; first authored 2026-09-14 as eight fixed rows, which now open
// universe/ledgerSeed.json's "recent"): person-to-person payments carry an initials avatar, card spending the merchant's
// logo or its category icon, and the amount is written out here in dollars, as fiat rows always were.

const ACCOUNT_ID = 'money-main';
const MINUS = '−';

const KINDS: Record<Transaction['kind'], HistoryEntry['kind']> = {
  card: 'purchase', sent: 'transfer', received: 'transfer', bill: 'transfer', deposit: 'deposit',
  transfer: 'transfer', buy: 'trade', sell: 'trade', swap: 'trade',
};

const signed = (cents: number, currency: AccountCurrency = 'USD') => `${cents < 0 ? MINUS : '+'}${CURRENCY_SIGNS[currency]}${(Math.abs(cents) / 100)
  .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function avatarOf(transaction: Transaction): HistoryAvatar {
  const { counterparty } = transaction;
  const contact = counterparty?.contactId ? CONTACTS[counterparty.contactId] : undefined;
  if (counterparty && contact?.kind === 'person') return { kind: 'initials', name: counterparty.name };
  if (counterparty?.logo) return { kind: 'logo', name: counterparty.name, src: counterparty.logo };
  return { kind: 'category', category: transaction.category ?? (KINDS[transaction.kind] === 'transfer' ? 'transfer' : 'other') };
}

/** A transaction as a row; `cents` is what it did to the account the list is about (Money's total by default), in `currency`. */
export function toHistoryEntry(transaction: Transaction, cents = transaction.moneyCents, currency: AccountCurrency = 'USD'): HistoryEntry {
  return { id: transaction.id, accountId: ACCOUNT_ID, occurredAt: transaction.at, kind: KINDS[transaction.kind], title: transaction.title,
    detail: transaction.detail, status: transaction.status, avatar: avatarOf(transaction), displayAmount: signed(cents, currency),
    direction: cents > 0 ? 'in' : 'out' };
}

/** One account's rows (2026-12-13, accounts brief): each with what it did to that account, in the account's currency. */
export const accountHistory = (ledger: Ledger, account: string, currency: AccountCurrency): HistoryEntry[] =>
  accountTransactions(ledger, account).map((transaction) => toHistoryEntry(transaction, postedCents(transaction, account), currency));

// Cached per ledger object: the store replaces the ledger on every change, and several screens ask at once, so the
// ~250-row mapping runs once per change and every caller gets the same array.
const historyByLedger = new WeakMap<Ledger, HistoryEntry[]>();

/** Every row that changed the Money total, newest first. */
export function moneyHistory(ledger: Ledger): HistoryEntry[] {
  const cached = historyByLedger.get(ledger);
  if (cached) return cached;
  const history = moneyTransactions(ledger).map((transaction) => toHistoryEntry(transaction));
  historyByLedger.set(ledger, history);
  return history;
}
