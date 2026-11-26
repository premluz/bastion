import { countUpFrom } from '../trail/countUp';

// Money on the asset page (2026-11-06): two decimals for anything worth a dollar or more, and enough significant digits
// for the sub-cent tokens Explore lists ($0.0068), which two decimals would round to nothing. Four, not three, so a
// price Explore authors at four digits ($0.9719) reads the same on the asset page and in Search.
const SMALL_PRICE_DIGITS = 4;

export function formatUsd(value: number, { signed = false }: { signed?: boolean } = {}): string {
  const magnitude = Math.abs(value);
  const digits = magnitude !== 0 && magnitude < 1
    ? { maximumSignificantDigits: SMALL_PRICE_DIGITS }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  const sign = value < 0 ? '−' : signed && value > 0 ? '+' : '';
  return `${sign}$${magnitude.toLocaleString('en-US', digits)}`;
}

/** Where a price's count up starts (MoneyText's countFrom): a little below it, in the same number of decimals, so the
 *  two texts line up digit for digit; a sub-cent price keeps its own decimals, which two would round to nothing. */
export function formatUsdCountFrom(value: number): string {
  const decimals = (formatUsd(value).split('.')[1] ?? '').length;
  return `$${countUpFrom(value).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export function formatQuantity(quantity: number, symbol: string): string {
  return `${quantity.toLocaleString('en-US', { maximumFractionDigits: 6 })} ${symbol}`;
}
