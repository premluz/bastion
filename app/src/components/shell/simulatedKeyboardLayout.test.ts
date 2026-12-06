import { describe, expect, it } from 'vitest';
import {
  applyShift, isPeriodShortcut, nextShiftOnTap, pageAfterChar, rowsFor, shouldAutoCapitalize,
} from './simulatedKeyboardLayout';

describe('simulated keyboard layout', () => {
  it('lays the letters out as the US iPhone keyboard', () => {
    const labels = rowsFor('letters').map((row) => row.map((key) => key.action.kind === 'char' ? key.action.char : key.id).join(' '));
    expect(labels).toEqual([
      'q w e r t y u i o p',
      'a s d f g h j k l',
      'shift z x c v b n m delete',
      'page-numbers-123 space return',
    ]);
  });

  it('gives every key on a page a unique id', () => {
    for (const page of ['letters', 'numbers', 'symbols'] as const) {
      const ids = rowsFor(page).flat().map((key) => key.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('capitalises at the start of a field and of a sentence only', () => {
    expect(shouldAutoCapitalize('')).toBe(true);
    expect(shouldAutoCapitalize('Hi. ')).toBe(true);
    expect(shouldAutoCapitalize('Hi there ')).toBe(false);
    expect(shouldAutoCapitalize('Hi.')).toBe(false);
  });

  it('arms, locks and releases shift like the native keyboard', () => {
    expect(nextShiftOnTap('off', false)).toBe('once');
    expect(nextShiftOnTap('once', false)).toBe('off');
    expect(nextShiftOnTap('once', true)).toBe('lock');
    expect(nextShiftOnTap('lock', false)).toBe('off');
    expect(applyShift('a', 'once')).toBe('A');
    expect(applyShift('a', 'off')).toBe('a');
  });

  it('turns a double space after a word into a period', () => {
    expect(isPeriodShortcut('price of eth ')).toBe(true);
    expect(isPeriodShortcut('price of eth. ')).toBe(false);
    expect(isPeriodShortcut(' ')).toBe(false);
  });

  it('returns to the letters after a space or apostrophe from a number page', () => {
    expect(pageAfterChar('numbers', ' ')).toBe('letters');
    expect(pageAfterChar('symbols', "'")).toBe('letters');
    expect(pageAfterChar('numbers', '4')).toBe('numbers');
    expect(pageAfterChar('letters', ' ')).toBe('letters');
  });
});
