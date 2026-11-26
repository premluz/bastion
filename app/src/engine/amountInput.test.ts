import { describe, expect, it } from 'vitest';
import { groupAmount } from './amountInput';

describe('groupAmount', () => {
  it('groups the integer part only', () => {
    expect(groupAmount('1424.7')).toBe('1,424.7');
    expect(groupAmount('1424.')).toBe('1,424.');
    expect(groupAmount('1234567')).toBe('1,234,567');
    expect(groupAmount('999')).toBe('999');
  });
  it('leaves the fraction and empty entries as typed', () => {
    expect(groupAmount('0.599996')).toBe('0.599996');
    expect(groupAmount('1000.12345')).toBe('1,000.12345');
    expect(groupAmount('')).toBe('');
  });
});
