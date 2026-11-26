import { useState } from 'react';
import { amountText, amountValue, pressKey, type KeypadKey } from '../../engine/amountInput';

export type SendUnit = 'token' | 'usd';

const TOKEN_DECIMALS = 6;
const USD_DECIMALS = 2;
export const SEND_PRESETS: readonly { label: string; fraction: number }[] = [
  { label: '25%', fraction: 0.25 },
  { label: '50%', fraction: 0.5 },
  { label: 'Max', fraction: 1 },
];

export const unitDecimals = (unit: SendUnit): number => (unit === 'usd' ? USD_DECIMALS : TOKEN_DECIMALS);

/** The token quantity behind typed text; cut down to token decimals so a dollar entry never lands a hair over the balance. */
export function quantityFromText(text: string, unit: SendUnit, price: number): number {
  const typed = amountValue(text);
  return Number(amountText(unit === 'usd' ? typed / price : typed, TOKEN_DECIMALS));
}

/** The text that shows a token quantity in a unit; empty stays empty. */
export function textFromQuantity(quantity: number, unit: SendUnit, price: number): string {
  return amountText(unit === 'usd' ? quantity * price : quantity, unitDecimals(unit));
}

export function useSendAmount({ price, held, initialQuantity }: { price: number; held: number; initialQuantity?: number | undefined }) {
  const [unit, setUnit] = useState<SendUnit>('token');
  // What a preset or a unit swap set is kept exactly: the text beside it is cut to the unit's decimals, and reading the
  // quantity back from that drifts (half of 1.2 ETH, shown in dollars, came back as 0.599996 ETH). Typing clears it.
  const [entry, setEntry] = useState<{ text: string; exact?: number }>(
    () => (initialQuantity ? { text: textFromQuantity(initialQuantity, 'token', price), exact: initialQuantity } : { text: '' }));
  const quantity = entry.exact ?? quantityFromText(entry.text, unit, price);
  const show = (exact: number, shownIn: SendUnit) => setEntry(exact > 0 ? { text: textFromQuantity(exact, shownIn, price), exact } : { text: '' });
  const swap = () => {
    const next: SendUnit = unit === 'token' ? 'usd' : 'token';
    show(quantity, next);
    setUnit(next);
  };
  return {
    unit, text: entry.text, quantity, swap,
    isOver: quantity > held,
    press: (key: KeypadKey) => setEntry((current) => ({ text: pressKey(current.text, key, unitDecimals(unit)) })),
    applyPreset: (fraction: number) => show(held * fraction, unit),
  };
}
