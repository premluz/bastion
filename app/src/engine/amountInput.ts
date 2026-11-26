// Amount entry on a keypad (2026-11-06: Add cash, Send, Trade). The amount is the typed string, not a number, so "12."
// and "0.50" stay as typed while the user is mid-entry.
export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back';

export const KEYPAD_KEYS: readonly KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

const MAX_INTEGER_DIGITS = 9;

/** The amount after one key press; `decimals` caps the digits after the point (2 for dollars, more for tokens). */
export function pressKey(amount: string, key: KeypadKey, decimals: number): string {
  if (key === 'back') return amount.slice(0, -1);
  if (key === '.') {
    if (decimals === 0 || amount.includes('.')) return amount;
    return amount === '' ? '0.' : `${amount}.`;
  }
  const [integer = '', fraction] = amount.split('.');
  if (fraction !== undefined) return fraction.length >= decimals ? amount : `${amount}${key}`;
  if (integer === '0') return key;
  return integer.length >= MAX_INTEGER_DIGITS ? amount : `${amount}${key}`;
}

/** The typed amount as a number; an empty or bare-point entry is zero. */
export function amountValue(amount: string): number {
  const value = Number(amount);
  return Number.isFinite(value) ? value : 0;
}

/** A preset (25 %, $100…) as typed text, cut down (never rounded up past the value, so Max is never over the balance)
 *  to the entry's own decimals, in plain digits (never "1e-7"). */
export function amountText(value: number, decimals: number): string {
  if (value <= 0) return '';
  const rounded = value.toFixed(decimals);
  const fixed = Number(rounded) > value ? (Number(rounded) - 10 ** -decimals).toFixed(decimals) : rounded;
  const text = fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
  return Number(text) === 0 ? '' : text;
}

/** The typed amount for display: en-US thousands separators in the integer part, the rest exactly as typed (a trailing
 *  "." survives mid-entry). The typed string itself stays ungrouped, since pressKey edits it character by character. */
export function groupAmount(text: string): string {
  const [integer = '', ...rest] = text.split('.');
  return [integer.replace(/\B(?=(\d{3})+$)/g, ','), ...rest].join('.');
}
