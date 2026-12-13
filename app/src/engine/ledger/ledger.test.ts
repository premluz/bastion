import { describe, expect, it } from 'vitest';
import { LedgerSchema } from '../../contracts/ledger';
import { accountTransactions, allAccountList, postedCents } from './accounts';
import { execute, type LedgerCommand } from './commands';
import { LEDGER_SEED, seedLedger } from './seed';
import { USD_PER_EUR, accountCents, holdingOf, moneyCents, moneyParts, moneyTransactions, spendingCents, spendingParts } from './selectors';

const NOW = new Date('2026-11-20T12:00:00');
const fresh = () => seedLedger(NOW);
const run = (command: LedgerCommand, ledger = fresh()) => execute(ledger, command, new Date('2026-11-20T12:30:00'));

describe('seed', () => {
  it('opens on the authored balances: Money is the current account plus the stablecoins', () => {
    const ledger = fresh();
    expect(LedgerSchema.parse(ledger)).toBeTruthy();
    expect(ledger.cashCents).toBe(LEDGER_SEED.cashCents);
    expect(moneyCents(ledger)).toBe(347545);
  });

  it('generates ninety days of history, newest first, the same on every seed', () => {
    const { transactions } = fresh();
    const oldest = new Date(transactions.at(-1)!.at).getTime();
    expect(transactions.length).toBeGreaterThan(150);
    expect((NOW.getTime() - oldest) / 86_400_000).toBeLessThanOrEqual(LEDGER_SEED.historyDays + 1);
    expect(transactions.map((row) => row.at)).toEqual([...transactions.map((row) => row.at)].sort().reverse());
    expect(fresh().transactions).toEqual(transactions);
  });

  it('pays the rent on the first of each month', () => {
    const rent = fresh().transactions.filter((row) => row.title === 'Harbour Lettings');
    expect(rent.length).toBeGreaterThanOrEqual(2);
    for (const row of rent) expect(new Date(row.at).getDate()).toBe(1);
  });

  it('lists Money\'s balances largest first, so an empty current account never leads', () => {
    const cents = moneyParts({ ...fresh(), cashCents: 0 }).map((part) => part.cents);
    expect(cents).toEqual([...cents].sort((a, b) => b - a));
    expect(cents.at(-1)).toBe(0);
  });

  it('keeps the authored rows on top', () => {
    expect(fresh().transactions[0]).toMatchObject({ title: 'Deposited', detail: 'Transak', moneyCents: 100000 });
  });
});

describe('commands', () => {
  it('a payment from Money takes the current account first and writes the row Money lists', () => {
    const result = run({ type: 'pay', to: { name: 'Ana Lim', contactId: 'ana' }, amountCents: 5000, feeCents: 8, from: 'money', note: 'Dinner' });
    if (!result.ok) throw new Error(result.reason);
    expect(result.ledger.cashCents).toBe(LEDGER_SEED.cashCents - 5008);
    expect(result.transaction).toMatchObject({ kind: 'sent', title: 'To Ana Lim', moneyCents: -5008 });
    expect(moneyTransactions(result.ledger)[0]).toBe(result.transaction);
  });

  it('a payment larger than the current account draws on the stablecoins', () => {
    const result = run({ type: 'pay', to: { name: 'City Power', contactId: 'power' }, amountCents: 150000, from: 'money', note: 'Bill' });
    if (!result.ok) throw new Error(result.reason);
    expect(result.ledger.cashCents).toBe(0);
    expect(moneyCents(result.ledger)).toBe(347545 - 150000);
    expect(result.transaction.kind).toBe('bill');
  });

  it('refuses what the balance cannot cover, and leaves the ledger as it was', () => {
    const ledger = fresh();
    const result = run({ type: 'pay', to: { name: 'Ana Lim' }, amountCents: 999_999_99, from: 'money', note: '' }, ledger);
    expect(result).toEqual({ ok: false, reason: expect.stringContaining('not enough') });
    expect(moneyCents(ledger)).toBe(347545);
  });

  it('a top-up moves money into the mortgage account and out of Money', () => {
    const result = run({ type: 'transfer', from: 'money', to: 'mortgage', amountCents: 20000 });
    if (!result.ok) throw new Error(result.reason);
    expect(accountCents(result.ledger, 'mortgage')).toBe(LEDGER_SEED.mortgageCents + 20000);
    expect(result.transaction.moneyCents).toBe(-20000);
  });

  it('buying and selling move the holding and the cash together', () => {
    const asset = { assetId: 'sol', symbol: 'SOL', price: 100 };
    const bought = run({ type: 'buy', asset, amountCents: 10000, from: 'current' });
    if (!bought.ok) throw new Error(bought.reason);
    expect(holdingOf(bought.ledger, 'sol')!.quantity).toBeCloseTo(9);
    const sold = run({ type: 'sell', asset: { ...asset, quantity: 9 }, to: 'current' }, bought.ledger);
    if (!sold.ok) throw new Error(sold.reason);
    expect(holdingOf(sold.ledger, 'sol')).toBeUndefined();
    expect(sold.ledger.cashCents).toBe(LEDGER_SEED.cashCents - 10000 + 90000);
  });

  it('a swap between investments leaves Money alone; a new asset becomes a holding', () => {
    const result = run({ type: 'swap', pay: { assetId: 'eth', symbol: 'ETH', quantity: 0.5, price: 3000 },
      receive: { assetId: 'btc', symbol: 'BTC', quantity: 0.016, price: 93000 } });
    if (!result.ok) throw new Error(result.reason);
    expect(result.transaction.moneyCents).toBe(0);
    expect(holdingOf(result.ledger, 'eth')!.quantity).toBeCloseTo(0.7);
    expect(holdingOf(result.ledger, 'btc')).toMatchObject({ quantity: 0.016, costBasis: 93000 });
  });

  it('refuses to sell more than is held, and to pay from the mortgage account', () => {
    expect(run({ type: 'send-asset', asset: { assetId: 'eth', symbol: 'ETH', quantity: 5, price: 3000 }, to: { name: 'Jonah Feld' } }).ok).toBe(false);
    expect(run({ type: 'transfer', from: 'mortgage', to: 'current', amountCents: 100 }).ok).toBe(false);
  });

  it('refuses a sale without a price, and words a shortfall without a raw float', () => {
    expect(run({ type: 'sell', asset: { assetId: 'eth', symbol: 'ETH', quantity: 0.1, price: 0 }, to: 'current' }).ok).toBe(false);
    const sent = run({ type: 'send-asset', asset: { assetId: 'eth', symbol: 'ETH', quantity: 0.1 + 0.2, price: 3000 }, to: { name: 'Jonah Feld' } });
    if (!sent.ok) throw new Error(sent.reason);
    const short = run({ type: 'send-asset', asset: { assetId: 'eth', symbol: 'ETH', quantity: 500, price: 3000 }, to: { name: 'Jonah Feld' } }, sent.ledger);
    if (short.ok) throw new Error('Sending more ETH than is held went through.');
    expect(short.reason).toMatch(/^Not enough ETH: [\d,]+(\.\d{1,6})? available\.$/);
  });

  it('adding cash credits the current account', () => {
    const result = run({ type: 'add-cash', amountCents: 5000, method: 'Apple Pay' });
    if (!result.ok) throw new Error(result.reason);
    expect(result.ledger.cashCents).toBe(LEDGER_SEED.cashCents + 5000);
    expect(result.transaction).toMatchObject({ kind: 'deposit', detail: 'Apple Pay', moneyCents: 5000 });
  });

  it('pays the whole Money total after a swap leaves a stablecoin with a fractional cent', () => {
    const seeded = fresh();
    const stable = seeded.holdings.find((holding) => holding.assetId === moneyParts(seeded).find((part) => part.assetId)?.assetId);
    const other = seeded.holdings.find((holding) => holding.assetId !== stable?.assetId && !moneyParts(seeded).some((part) => part.assetId === holding.assetId));
    if (!stable || !other) throw new Error('Seed needs a stablecoin and an investment.');
    const swapped = run({ type: 'swap', pay: { assetId: other.assetId, symbol: other.symbol, quantity: other.quantity / 2, price: 1 },
      receive: { assetId: stable.assetId, symbol: stable.symbol, quantity: 10.006, price: 1 } }, seeded);
    if (!swapped.ok) throw new Error(swapped.reason);
    const paid = run({ type: 'pay', to: { name: 'Ana Lim' }, amountCents: moneyCents(swapped.ledger), from: 'money', note: '' }, swapped.ledger);
    expect(paid.ok).toBe(true);
  });
});

describe('Spending accounts', () => {
  it('holds USD, EUR, USDC and USDT, in the order they are spent, adding up to Spending', () => {
    const ledger = fresh();
    const parts = spendingParts(ledger);
    expect(parts.map((part) => part.code)).toEqual(['USD', 'EUR', 'USDC', 'USDT']);
    expect(parts.reduce((sum, part) => sum + part.cents, 0)).toBe(spendingCents(ledger));
    expect(spendingCents(ledger)).toBe(102411);
    expect(accountCents(ledger, 'spending-eur')).toBe(Math.floor(LEDGER_SEED.spendingPots.eurCents * USD_PER_EUR));
  });

  it('keeps Spending\'s stablecoins apart from Saving\'s holdings of them', () => {
    const result = run({ type: 'transfer', from: 'spending-usdc', to: 'current', amountCents: 5000 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.ledger.spendingPots.usdcCents).toBe(LEDGER_SEED.spendingPots.usdcCents - 5000);
    expect(holdingOf(result.ledger, 'usdc')).toEqual(holdingOf(fresh(), 'usdc'));
    expect(result.transaction.moneyCents).toBe(0);
  });

  it('a payment past the current account spends EUR next, rounding the euro cent against the user', () => {
    const ledger = fresh();
    const result = run({ type: 'pay', to: { name: 'Ana Lim' }, amountCents: ledger.cashCents + 1001, from: 'money', note: '' }, ledger);
    if (!result.ok) throw new Error(result.reason);
    expect(result.ledger.cashCents).toBe(0);
    expect(result.ledger.spendingPots.eurCents).toBe(LEDGER_SEED.spendingPots.eurCents - Math.ceil(1001 / USD_PER_EUR));
    expect(result.ledger.spendingPots.usdcCents).toBe(LEDGER_SEED.spendingPots.usdcCents);
  });

  it('refuses to take more from the euro account than it holds', () => {
    expect(run({ type: 'transfer', from: 'spending-eur', to: 'current', amountCents: accountCents(fresh(), 'spending-eur') + 1 }).ok).toBe(false);
  });
});

describe('accounts', () => {
  it('lists every money account, empty ones included: Spending\'s four, then Saving\'s', () => {
    const accounts = allAccountList({ ...fresh(), spendingPots: { eurCents: 0, usdcCents: 0, usdtCents: 0 } });
    expect(accounts.map((account) => `${account.purpose}:${account.code}`)).toEqual(
      ['spending:USD', 'spending:EUR', 'spending:USDC', 'spending:USDT', 'saving:USDT', 'saving:USDC']);
    expect(accounts.find((account) => account.code === 'EUR')).toMatchObject({ currency: 'EUR', nativeCents: 0 });
  });

  it('a deposit into the euro account adds euros and is that account\'s history, in euro cents', () => {
    const result = run({ type: 'add-cash', amountCents: Math.round(5000 * USD_PER_EUR), method: 'Card', to: 'spending-eur' });
    if (!result.ok) throw new Error(result.reason);
    expect(result.ledger.spendingPots.eurCents).toBe(LEDGER_SEED.spendingPots.eurCents + 5000);
    expect(accountTransactions(result.ledger, 'spending-eur')).toEqual([result.transaction]);
    expect(postedCents(result.transaction, 'spending-eur')).toBe(5000);
  });

  it('a withdrawal takes from that account only and leaves Money by the same amount', () => {
    const result = run({ type: 'withdraw', from: 'usdt', amountCents: 10000, method: 'To bank account' });
    if (!result.ok) throw new Error(result.reason);
    expect(holdingOf(result.ledger, 'usdt')!.quantity).toBeCloseTo(holdingOf(fresh(), 'usdt')!.quantity - 100);
    expect(result.transaction).toMatchObject({ title: 'Withdrawn', moneyCents: -10000, postings: [{ account: 'usdt', cents: -10000 }] });
    expect(run({ type: 'withdraw', from: 'spending-usdt', amountCents: LEDGER_SEED.spendingPots.usdtCents + 1, method: '' }).ok).toBe(false);
  });

  it('reads the seeded history, written before postings, as the current account\'s', () => {
    const ledger = fresh();
    expect(accountTransactions(ledger, 'current')).toEqual(moneyTransactions(ledger));
    expect(accountTransactions(ledger, 'spending-usdc')).toEqual([]);
  });
});
