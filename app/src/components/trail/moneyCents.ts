// Where an amount's cents are, for the subtle-cents setting (2026-11-07, direct feedback: the switch must respond across
// the app, not in six places). An amount is a dollar sign, digits with their thousands commas, and exactly two decimals:
//   - a compact figure ("$549.11M") is not cents, and neither is a longer decimal (a micro-price, "$0.0068"): styling its
//     decimals would shrink the digits that carry the value;
//   - a percentage ("1.41%") and a quantity ("0.5 ETH") carry no dollar sign, so they are never touched.
const AMOUNT = /(\$[\d,]*\d)(\.\d{2})(?![\d%A-Za-z])/g;

export interface MoneyPart { text: string; isCents: boolean }

/** `text` as runs: its amounts' cents set apart, everything else (their dollars included) as it was. */
export function moneyParts(text: string): MoneyPart[] {
  const parts: MoneyPart[] = [];
  let from = 0;
  for (const match of text.matchAll(AMOUNT)) {
    const [, dollars = '', cents = ''] = match;
    const start = match.index ?? 0;
    parts.push({ text: text.slice(from, start + dollars.length), isCents: false }, { text: cents, isCents: true });
    from = start + dollars.length + cents.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), isCents: false });
  return parts.filter((part) => part.text !== '');
}
