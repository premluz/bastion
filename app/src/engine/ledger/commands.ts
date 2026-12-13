import type { Leg, Ledger, Transaction } from '../../contracts/ledger';
import { CONTACTS } from './seed';
import { LedgerRejection, accountName, credit, debit, moveAsset } from './postings';
import { CURRENT_ACCOUNT_ID, MORTGAGE_ACCOUNT_ID, moneyCents, type AccountId, type SourceId } from './selectors';
import { POSTED_ACCOUNTS, nativeCents } from './accounts';

// Everything the user can do with their money, as commands on the ledger (2026-11-20). Every journey's Confirm — the
// sheets', the assistant's — ends here: one command in, a new ledger and the transaction it wrote out, or the reason it
// can't happen. Simulated: nothing real moves (CLAUDE.md §1).

export interface Party { name: string; contactId?: string }
export interface AssetAmount { assetId: string; symbol: string; quantity: number; price: number }

export type LedgerCommand =
  | { type: 'pay'; to: Party; amountCents: number; feeCents?: number; from: SourceId; note: string }
  | { type: 'transfer'; from: SourceId; to: AccountId; amountCents: number; note?: string }
  | { type: 'buy'; asset: Omit<AssetAmount, 'quantity'>; amountCents: number; from: SourceId }
  | { type: 'sell'; asset: AssetAmount; to: AccountId }
  | { type: 'swap'; pay: AssetAmount; receive: AssetAmount }
  | { type: 'send-asset'; asset: AssetAmount; to: Party }
  | { type: 'add-cash'; amountCents: number; method: string; to?: AccountId }
  | { type: 'withdraw'; from: AccountId; amountCents: number; method: string };

export type LedgerResult = { ok: true; ledger: Ledger; transaction: Transaction } | { ok: false; reason: string };

type Entry = Pick<Transaction, 'kind' | 'title' | 'detail'> & Partial<Pick<Transaction, 'counterparty' | 'category'>> & { legs: Leg[] };
type Applied = { ledger: Ledger; entry: Entry };

const toCents = (dollars: number) => Math.round(dollars * 100);
const quantityText = (amount: AssetAmount) => `${amount.quantity.toLocaleString('en-US', { maximumFractionDigits: 6 })} ${amount.symbol}`;
const leg = (amount: Omit<AssetAmount, 'price'>, sign: 1 | -1): Leg => ({ assetId: amount.assetId, symbol: amount.symbol, quantity: sign * amount.quantity });

function counterpartyOf(party: Party): Pick<Transaction, 'counterparty' | 'category'> {
  const contact = party.contactId ? CONTACTS[party.contactId] : undefined;
  const logo = contact?.logo;
  return { counterparty: { name: party.name, ...(party.contactId ? { contactId: party.contactId } : {}), ...(logo ? { logo } : {}) },
    ...(contact?.category ? { category: contact.category } : {}) };
}

function requirePositive(value: number, what: string) {
  if (!Number.isFinite(value) || value <= 0) throw new LedgerRejection(`Enter ${what} above zero.`);
}

function applyPay(ledger: Ledger, command: Extract<LedgerCommand, { type: 'pay' }>): Applied {
  const isBill = command.to.contactId !== undefined && CONTACTS[command.to.contactId]?.kind === 'biller';
  const next = debit(ledger, command.from, command.amountCents + (command.feeCents ?? 0));
  return { ledger: next, entry: { kind: isBill ? 'bill' : 'sent', title: isBill ? command.to.name : `To ${command.to.name}`,
    detail: command.note, legs: [], ...counterpartyOf(command.to) } };
}

function applyTransfer(ledger: Ledger, command: Extract<LedgerCommand, { type: 'transfer' }>): Applied {
  if (command.from === command.to) throw new LedgerRejection('Choose two different accounts.');
  const next = credit(debit(ledger, command.from, command.amountCents), command.to, command.amountCents);
  return { ledger: next, entry: { kind: 'transfer', title: `To ${accountName(ledger, command.to)}`,
    detail: command.note ?? (command.to === MORTGAGE_ACCOUNT_ID ? 'Mortgage top-up' : 'Between your accounts'), legs: [], category: 'transfer' } };
}

function applyBuy(ledger: Ledger, { asset, amountCents, from }: Extract<LedgerCommand, { type: 'buy' }>): Applied {
  requirePositive(asset.price, 'a price');
  const bought = { ...asset, quantity: amountCents / 100 / asset.price };
  const next = moveAsset(debit(ledger, from, amountCents), asset.assetId, asset.symbol, bought.quantity, asset.price);
  return { ledger: next, entry: { kind: 'buy', title: `Bought ${asset.symbol}`, detail: quantityText(bought), legs: [leg(bought, 1)] } };
}

function applySell(ledger: Ledger, { asset, to }: Extract<LedgerCommand, { type: 'sell' }>): Applied {
  requirePositive(asset.quantity, 'an amount');
  requirePositive(asset.price, 'a price');
  const next = credit(moveAsset(ledger, asset.assetId, asset.symbol, -asset.quantity, asset.price), to, toCents(asset.quantity * asset.price));
  return { ledger: next, entry: { kind: 'sell', title: `Sold ${asset.symbol}`, detail: quantityText(asset), legs: [leg(asset, -1)] } };
}

function applySwap(ledger: Ledger, { pay, receive }: Extract<LedgerCommand, { type: 'swap' }>): Applied {
  requirePositive(pay.quantity, 'an amount');
  requirePositive(receive.quantity, 'an amount');
  requirePositive(pay.price, 'a price');
  requirePositive(receive.price, 'a price');
  if (pay.assetId === receive.assetId) throw new LedgerRejection('Choose two different assets.');
  const paid = moveAsset(ledger, pay.assetId, pay.symbol, -pay.quantity, pay.price);
  const next = moveAsset(paid, receive.assetId, receive.symbol, receive.quantity, receive.price);
  return { ledger: next, entry: { kind: 'swap', title: 'Swapped', detail: `${pay.symbol} → ${receive.symbol}`, legs: [leg(pay, -1), leg(receive, 1)] } };
}

function applySendAsset(ledger: Ledger, { asset, to }: Extract<LedgerCommand, { type: 'send-asset' }>): Applied {
  requirePositive(asset.quantity, 'an amount');
  requirePositive(asset.price, 'a price');
  const next = moveAsset(ledger, asset.assetId, asset.symbol, -asset.quantity, asset.price);
  return { ledger: next, entry: { kind: 'sent', title: `To ${to.name}`, detail: quantityText(asset), legs: [leg(asset, -1)], ...counterpartyOf(to) } };
}

function applyAddCash(ledger: Ledger, { amountCents, method, to = CURRENT_ACCOUNT_ID }: Extract<LedgerCommand, { type: 'add-cash' }>): Applied {
  requirePositive(amountCents, 'an amount');
  if (to === MORTGAGE_ACCOUNT_ID) throw new LedgerRejection('The mortgage account is topped up from your own accounts.');
  return { ledger: credit(ledger, to, amountCents), entry: { kind: 'deposit', title: 'Deposited', detail: method, legs: [], category: 'other' } };
}

function applyWithdraw(ledger: Ledger, { from, amountCents, method }: Extract<LedgerCommand, { type: 'withdraw' }>): Applied {
  return { ledger: debit(ledger, from, amountCents), entry: { kind: 'transfer', title: 'Withdrawn', detail: method, legs: [], category: 'transfer' } };
}

/** What a command did to each account, in its own cents: the difference between the ledger before and after. */
const postingsOf = (before: Ledger, after: Ledger): NonNullable<Transaction['postings']> => POSTED_ACCOUNTS()
  .map((account) => ({ account, cents: nativeCents(after, account) - nativeCents(before, account) }))
  .filter((posting) => posting.cents !== 0);

function applyCommand(ledger: Ledger, command: LedgerCommand): Applied {
  switch (command.type) {
    case 'pay': return applyPay(ledger, command);
    case 'transfer': return applyTransfer(ledger, command);
    case 'buy': return applyBuy(ledger, command);
    case 'sell': return applySell(ledger, command);
    case 'swap': return applySwap(ledger, command);
    case 'send-asset': return applySendAsset(ledger, command);
    case 'add-cash': return applyAddCash(ledger, command);
    case 'withdraw': return applyWithdraw(ledger, command);
  }
}

/** Runs one command at `now`: the new ledger with its transaction on top, or why it was refused. */
export function execute(ledger: Ledger, command: LedgerCommand, now: Date): LedgerResult {
  try {
    const { ledger: next, entry } = applyCommand(ledger, command);
    const transaction: Transaction = { ...entry, id: `tx-${now.getTime()}-${ledger.transactions.length}`, at: now.toISOString(),
      status: 'confirmed', moneyCents: moneyCents(next) - moneyCents(ledger), postings: postingsOf(ledger, next) };
    return { ok: true, transaction, ledger: { ...next, transactions: [transaction, ...next.transactions] } };
  } catch (error) {
    if (error instanceof LedgerRejection) return { ok: false, reason: error.message };
    throw error;
  }
}
