import { describe, expect, it } from 'vitest';
import { moneyParts } from './moneyCents';

const cents = (text: string) => moneyParts(text).filter((part) => part.isCents).map((part) => part.text);

describe('moneyParts', () => {
  it('sets an amount\'s cents apart and keeps its dollars as they were', () => {
    expect(moneyParts('$2,684.56')).toEqual([{ text: '$2,684', isCents: false }, { text: '.56', isCents: true }]);
  });
  it('finds every amount in a string, and keeps the text between them', () => {
    expect(cents('$3,475.45 → $3,285.45 available')).toEqual(['.45', '.45']);
    expect(moneyParts('+$12.30 today').map((part) => part.text).join('')).toBe('+$12.30 today');
    expect(cents('+$12.30 today')).toEqual(['.30']);
  });
  it('leaves compact figures, micro-prices, percentages and quantities alone', () => {
    for (const text of ['$549.11M Vol', '$0.0068', '$1.234', '+1.41%', '0.5 ETH', '75.46', 'No decimals $1,200']) expect(cents(text)).toEqual([]);
  });
  it('returns the text whole when there is nothing to set apart', () => {
    expect(moneyParts('Earning 6.4%')).toEqual([{ text: 'Earning 6.4%', isCents: false }]);
    expect(moneyParts('')).toEqual([]);
  });
});
