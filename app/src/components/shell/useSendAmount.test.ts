import { describe, expect, it } from 'vitest';
import { quantityFromText, textFromQuantity } from './useSendAmount';

const PRICE = 50000;

describe('send amount units', () => {
  it('reads token text as the quantity and dollar text through the price', () => {
    expect(quantityFromText('0.5', 'token', PRICE)).toBe(0.5);
    expect(quantityFromText('25000', 'usd', PRICE)).toBe(0.5);
    expect(quantityFromText('', 'usd', PRICE)).toBe(0);
  });
  it('converts on swap and keeps an empty amount empty', () => {
    expect(textFromQuantity(0.5, 'usd', PRICE)).toBe('25000');
    expect(textFromQuantity(0.01, 'token', PRICE)).toBe('0.01');
    expect(textFromQuantity(0, 'usd', PRICE)).toBe('');
  });
  it('never lets Max in dollars land over the balance', () => {
    const held = 0.123457;
    const usd = textFromQuantity(held, 'usd', 33333.33);
    expect(quantityFromText(usd, 'usd', 33333.33)).toBeLessThanOrEqual(held);
  });
});
