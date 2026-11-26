import { describe, expect, it } from 'vitest';
import { execute } from '../../engine/ledger/commands';
import { seedLedger } from '../../engine/ledger/seed';
import { moneyHistory } from './moneyHistoryData';

const NOW = new Date('2026-11-20T12:00:00Z');

describe('moneyHistory', () => {
  it('returns the same array for the same ledger', () => {
    const ledger = seedLedger(NOW);
    expect(moneyHistory(ledger)).toBe(moneyHistory(ledger));
  });

  it('returns a new array after a command changes the ledger', () => {
    const before = seedLedger(NOW);
    const result = execute(before, { type: 'add-cash', amountCents: 5000, method: 'Card' }, NOW);
    if (!result.ok) throw new Error(result.reason);
    expect(moneyHistory(result.ledger)).not.toBe(moneyHistory(before));
  });
});
