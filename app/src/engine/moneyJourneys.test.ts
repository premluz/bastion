import { describe, expect, it } from 'vitest';
import { amountText, amountValue, pressKey } from './amountInput';
import { quoteTrade, TRADE_FEE_RATE } from './tradeQuote';
import { receiveNetworks, shortAddress } from './receiveNetworks';
import { filterAssets, heldAssets, networksOf, tradableAssets } from './walletAssets';

describe('pressKey', () => {
  const type = (keys: string, decimals = 2) => [...keys].reduce((amount, key) => pressKey(amount, key === '<' ? 'back' : key as '1', decimals), '');

  it('types an amount', () => expect(type('12.5')).toBe('12.5'));
  it('starts a bare point at zero', () => expect(type('.5')).toBe('0.5'));
  it('replaces a lone zero', () => expect(type('07')).toBe('7'));
  it('takes one point only', () => expect(type('1..2')).toBe('1.2'));
  it('caps the decimals', () => expect(type('1.239')).toBe('1.23'));
  it('takes no point when the entry has no decimals', () => expect(type('5.', 0)).toBe('5'));
  it('deletes the last character', () => expect(type('12<')).toBe('1'));
});

describe('amountValue and amountText', () => {
  it('reads an entry mid-typing as a number', () => {
    expect(amountValue('')).toBe(0);
    expect(amountValue('0.')).toBe(0);
    expect(amountValue('12.50')).toBe(12.5);
  });
  it('writes a preset at the entry precision', () => {
    expect(amountText(0.123456789, 6)).toBe('0.123456');
    expect(amountText(0.1234567, 6)).toBe('0.123456');
    expect(amountText(0.29, 2)).toBe('0.29');
    expect(amountText(1.5, 6)).toBe('1.5');
    expect(amountText(1e-7, 6)).toBe('');
    expect(amountText(2e-6, 6)).toBe('0.000002');
    expect(amountText(100, 2)).toBe('100');
    expect(amountText(0, 2)).toBe('');
  });
});

describe('quoteTrade', () => {
  it('converts at the two prices, less the fee', () => {
    const quote = quoteTrade(2, 100, 50);
    expect(quote?.payValue).toBe(200);
    expect(quote?.fee).toBeCloseTo(200 * TRADE_FEE_RATE);
    expect(quote?.receiveAmount).toBeCloseTo((200 - 200 * TRADE_FEE_RATE) / 50);
    expect(quote?.rate).toBe(2);
  });
  it('has nothing to quote for nothing', () => expect(quoteTrade(0, 100, 50)).toBeUndefined());
});

describe('wallet assets', () => {
  it('lists holdings most valuable first', () => {
    const values = heldAssets().map((asset) => asset.position?.value ?? 0);
    expect(values).toEqual([...values].sort((a, b) => b - a));
    expect(values.length).toBeGreaterThan(0);
  });
  it('lists every priced asset once, held first', () => {
    const ids = tradableAssets().map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('btc');
    expect(heldAssets().every((asset) => ids.indexOf(asset.id) < ids.indexOf('btc'))).toBe(true);
  });
  it('filters by word start and network', () => {
    const all = tradableAssets();
    expect(filterAssets(all, 'bit', null).map((asset) => asset.id)).toEqual(['btc']);
    expect(filterAssets(all, 'coin', null).map((asset) => asset.id)).toContain('usdc');
    expect(filterAssets(all, '', 'Solana').every((asset) => asset.network === 'Solana')).toBe(true);
    expect(networksOf(all)).toContain('Ethereum');
  });
});

describe('receive networks', () => {
  it('shortens an address to its two ends', () => {
    expect(shortAddress('0x7C0e4b1D9aF2c58E36a1B7d04F9e2C3b5a8DaFd3')).toBe('0x7C0e…aFd3');
    expect(shortAddress('bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf4p3c')).toBe('bc1q…4p3c');
    expect(shortAddress('short')).toBe('short');
  });
  it('lists every network with an address', () => {
    expect(receiveNetworks().every((network) => network.address.length > 0)).toBe(true);
  });
});
