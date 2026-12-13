import type { Ledger } from '../../contracts/ledger';
import { CENTS_PER_STABLE_UNIT, CURRENT_ACCOUNT_ID, FLOAT_TOLERANCE, MORTGAGE_ACCOUNT_ID, SPENDING_POTS, USD_PER_EUR, accountCents, holdingOf, isMoneyAsset, moneySources,
  spendingPotOf, type AccountId, type SourceId } from './selectors';

// The ledger's double entry (2026-11-20): taking money or an asset out of one place and putting it in another, each step
// refusing anything the balances can't cover. Pure: every function returns a new ledger and never edits the one passed in.

/** Why a command can't run, in words the confirmation can show the user. */
export class LedgerRejection extends Error {}

/** Below this a position is dust left by rounding, and the holding is closed. */
const DUST_QUANTITY = 1e-9;
const QUANTITY_DECIMALS = 6;
/** A quantity as the user reads it: ledger arithmetic leaves float tails (0.19999999999999996) that must never reach a screen. */
export const units = (quantity: number) => quantity.toLocaleString('en-US', { maximumFractionDigits: QUANTITY_DECIMALS });
const usd = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ACCOUNT_NAMES: Record<string, string> = { [CURRENT_ACCOUNT_ID]: 'Current account', [MORTGAGE_ACCOUNT_ID]: 'Mortgage account',
  ...Object.fromEntries(SPENDING_POTS.map((pot) => [pot.id, `Spending ${pot.code}`])) };
export const accountName = (ledger: Ledger, account: AccountId) => ACCOUNT_NAMES[account] ?? holdingOf(ledger, account)?.symbol ?? account.toUpperCase();

/** Adds `quantity` of an asset (negative takes it away); a buy moves the average cost to include `price`. */
export function moveAsset(ledger: Ledger, assetId: string, symbol: string, quantity: number, price: number): Ledger {
  const held = holdingOf(ledger, assetId);
  const after = (held?.quantity ?? 0) + quantity;
  if (after < -DUST_QUANTITY) throw new LedgerRejection(`Not enough ${symbol}: ${units(held?.quantity ?? 0)} available.`);
  const costBasis = quantity > 0 && after > 0 ? ((held?.quantity ?? 0) * (held?.costBasis ?? 0) + quantity * price) / after : held?.costBasis ?? price;
  const keep = after > DUST_QUANTITY || isMoneyAsset(assetId);
  const others = ledger.holdings.filter((holding) => holding.assetId !== assetId);
  const updated = { assetId, symbol, quantity: Math.max(0, after), costBasis };
  if (!keep) return { ...ledger, holdings: others };
  return { ...ledger, holdings: held ? ledger.holdings.map((holding) => (holding.assetId === assetId ? updated : holding)) : [...others, updated] };
}

/** Dollar cents as a pot's own units. The euro account rounds against the user: a debit takes the euro cent that covers it,
 *  a credit keeps only whole euro cents, so a conversion never creates money. */
function potUnits(field: keyof Ledger['spendingPots'], cents: number): number {
  if (field !== 'eurCents') return cents;
  return cents < 0 ? -Math.ceil(-cents / USD_PER_EUR - FLOAT_TOLERANCE) : Math.floor(cents / USD_PER_EUR + FLOAT_TOLERANCE);
}

function moveAccount(ledger: Ledger, account: AccountId, cents: number): Ledger {
  if (accountCents(ledger, account) + cents < 0) {
    throw new LedgerRejection(`${accountName(ledger, account)} has ${usd(accountCents(ledger, account))}, not enough for ${usd(-cents)}.`);
  }
  if (account === CURRENT_ACCOUNT_ID) return { ...ledger, cashCents: ledger.cashCents + cents };
  if (account === MORTGAGE_ACCOUNT_ID) return { ...ledger, mortgageCents: ledger.mortgageCents + cents };
  const pot = spendingPotOf(account);
  if (pot) return { ...ledger, spendingPots: { ...ledger.spendingPots, [pot.field]: ledger.spendingPots[pot.field] + potUnits(pot.field, cents) } };
  const held = holdingOf(ledger, account);
  return moveAsset(ledger, account, held?.symbol ?? account.toUpperCase(), cents / CENTS_PER_STABLE_UNIT, 1);
}

export const credit = (ledger: Ledger, account: AccountId, cents: number) => moveAccount(ledger, account, cents);

/** Takes `cents` from one account, or from Money as a whole: the current account first, then each stablecoin in turn. */
export function debit(ledger: Ledger, source: SourceId, cents: number): Ledger {
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new LedgerRejection('Enter an amount above zero.');
  if (source === MORTGAGE_ACCOUNT_ID) throw new LedgerRejection('The mortgage account only pays the mortgage.');
  if (source !== 'money') return moveAccount(ledger, source, -cents);
  let remaining = cents;
  let next = ledger;
  for (const account of moneySources()) {
    const take = Math.min(remaining, accountCents(next, account));
    if (take > 0) next = moveAccount(next, account, -take);
    remaining -= take;
  }
  if (remaining > 0) throw new LedgerRejection(`Money has ${usd(cents - remaining)}, not enough for ${usd(cents)}.`);
  return next;
}
