// The iPhone keyboard's three pages and its typing conventions, pure so they
// can be tested without a DOM. Row content follows the US English layout of
// the native keyboard (cross-checked against SwiftUI/Obj-C clones of it).

export type KeyboardPage = 'letters' | 'numbers' | 'symbols';
export type ShiftState = 'off' | 'once' | 'lock';

export type KeyAction =
  | { kind: 'char'; char: string }
  | { kind: 'shift' }
  | { kind: 'delete' }
  | { kind: 'page'; page: KeyboardPage; label: string }
  | { kind: 'space' }
  | { kind: 'return' };

/** `char` keys share one width; the rest are the modifier, space and return widths of the native keyboard. */
export type KeySize = 'char' | 'modifier' | 'space' | 'return';

export interface KeyboardKey { id: string; action: KeyAction; size: KeySize }

const chars = (row: string): KeyboardKey[] =>
  [...row].map((char) => ({ id: `char-${char}`, action: { kind: 'char', char }, size: 'char' }));

const deleteKey: KeyboardKey = { id: 'delete', action: { kind: 'delete' }, size: 'modifier' };
const pageKey = (page: KeyboardPage, label: string): KeyboardKey =>
  ({ id: `page-${page}-${label}`, action: { kind: 'page', page, label }, size: 'modifier' });

const bottomRow = (page: KeyboardPage, label: string): KeyboardKey[] => [
  pageKey(page, label),
  { id: 'space', action: { kind: 'space' }, size: 'space' },
  { id: 'return', action: { kind: 'return' }, size: 'return' },
];

const PUNCTUATION = ".,?!'";

const PAGES: Record<KeyboardPage, KeyboardKey[][]> = {
  letters: [
    chars('qwertyuiop'),
    chars('asdfghjkl'),
    [{ id: 'shift', action: { kind: 'shift' }, size: 'modifier' }, ...chars('zxcvbnm'), deleteKey],
    bottomRow('numbers', '123'),
  ],
  numbers: [
    chars('1234567890'),
    chars('-/:;()$&@"'),
    [pageKey('symbols', '#+='), ...chars(PUNCTUATION), deleteKey],
    bottomRow('letters', 'ABC'),
  ],
  symbols: [
    chars('[]{}#%^*+='),
    chars('_\\|~<>€£¥•'),
    [pageKey('numbers', '123'), ...chars(PUNCTUATION), deleteKey],
    bottomRow('letters', 'ABC'),
  ],
};

export function rowsFor(page: KeyboardPage): KeyboardKey[][] {
  return PAGES[page];
}

export function applyShift(char: string, shift: ShiftState): string {
  return shift === 'off' ? char : char.toUpperCase();
}

/** Sentence start: an empty field, or a sentence-ending mark followed by a space. */
export function shouldAutoCapitalize(textBefore: string): boolean {
  return textBefore.trim() === '' || /[.!?]\s$/.test(textBefore);
}

/** One tap arms shift for a single letter, a double tap locks it, any tap releases a lock. */
export function nextShiftOnTap(shift: ShiftState, isDoubleTap: boolean): ShiftState {
  if (shift === 'lock') return 'off';
  if (isDoubleTap) return 'lock';
  return shift === 'off' ? 'once' : 'off';
}

/** The "." shortcut: a second space straight after a word becomes ". ". */
export function isPeriodShortcut(textBefore: string): boolean {
  return /[\p{L}\p{N}] $/u.test(textBefore);
}

/** Like the native keyboard, a space or an apostrophe typed from a number page returns to the letters. */
export function pageAfterChar(page: KeyboardPage, char: string): KeyboardPage {
  return page !== 'letters' && (char === ' ' || char === "'") ? 'letters' : page;
}
