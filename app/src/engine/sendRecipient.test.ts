import { describe, expect, it } from 'vitest';
import { isAddress, matchRecipients, recipientName } from './sendRecipient';

describe('sendRecipient', () => {
  it('reads a whole address as an address and a name as a name', () => {
    expect(isAddress('0x7c0e4b1f9a2d3c5e6f708192a3b4c5d6e7f8afd3')).toBe(true);
    expect(isAddress('  1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa ')).toBe(true);
    expect(isAddress('Ana Lim')).toBe(false);
    expect(isAddress('0x7c0e')).toBe(false);
    expect(isAddress('')).toBe(false);
  });

  it('offers every person before a query and filters by word start after', () => {
    expect(matchRecipients('').length).toBeGreaterThan(1);
    expect(matchRecipients('li').map(recipientName)).toEqual(['Ana Lim']);
    expect(matchRecipients('dan').map(recipientName)).toEqual(['Dane Twelly', 'Daniel Smith', 'Daniel Jones']);
    expect(matchRecipients('zzz')).toEqual([]);
    expect(matchRecipients('Daniel Smith').map(recipientName)).toEqual(['Daniel Smith']);
    expect(matchRecipients('  dan  j ').map(recipientName)).toEqual(['Daniel Jones']);
  });

  it('names a person by name and an address by its two ends', () => {
    expect(recipientName({ kind: 'person', id: 'ana', name: 'Ana Lim' })).toBe('Ana Lim');
    expect(recipientName({ kind: 'address', address: '0x7c0e4b1f9a2d3c5e6f708192a3b4c5d6e7f8afd3' })).toBe('0x7c0e…afd3');
  });
});
