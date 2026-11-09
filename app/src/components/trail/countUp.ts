// A balance counting up to itself as a screen lands (2026-11-06, direct request: "flip some numbers up, so it feels like
// it's counted up"). An odometer: it starts a little below the figure, so the leading digits stand still, and every digit
// from the first that changes turns upward on its own reel to the figure's digit, the lower ones taking extra turns.
// Pure: the reels themselves are drawn and animated in CSS (ReelText), so a busy main thread cannot stall the count.
// `order` counts the reels from the left (the stagger: the leftmost settles first), `rank` from the right (the turns).

/** How far below the figure the count starts, as a fraction of it. */
const COUNT_SPAN = .06;
/** Extra whole turns by reel, counted from the right: the last digit spins most. */
const EXTRA_TURNS = [2, 1] as const;

export type ReelPart = { kind: 'still'; char: string } | { kind: 'reel'; char: string; digits: string[]; rank: number; order: number };

const isDigit = (char: string | undefined): char is string => char !== undefined && char >= '0' && char <= '9';

/** Where a count up to `value` starts, in cents. */
export function countUpStart(value: number): number {
  return Math.round(countUpFrom(value) * 100) / 100;
}

/** Where a count up to `value` starts, unrounded: a price below a dollar carries its digits past the cents. */
export function countUpFrom(value: number): number {
  return value * (1 - COUNT_SPAN);
}

/** The reels that turn `from` into `to`, or null when the two do not line up digit for digit (a different length or a
 *  changed separator), which shows `to` without a count. */
export function reelParts(from: string, to: string): ReelPart[] | null {
  if (from.length !== to.length) return null;
  const chars = [...to];
  const first = chars.findIndex((char, index) => char !== from[index]);
  if (first < 0) return chars.map((char) => ({ kind: 'still', char }));
  if (chars.some((char, index) => char !== from[index] && !(isDigit(char) && isDigit(from[index])))) return null;
  const reelIndexes = chars.flatMap((char, index) => (index >= first && isDigit(char) ? [index] : []));
  return chars.map((char, index) => {
    const start = from[index];
    if (!reelIndexes.includes(index) || !isDigit(start)) return { kind: 'still', char };
    const order = reelIndexes.indexOf(index);
    const rank = reelIndexes.length - 1 - order;
    const travel = (Number(char) - Number(start) + 10) % 10;
    const turns = Math.max(EXTRA_TURNS[rank] ?? 0, travel === 0 ? 1 : 0);
    const digits = Array.from({ length: travel + turns * 10 + 1 }, (_, step) => String((Number(start) + step) % 10));
    return { kind: 'reel', char, digits, rank, order };
  });
}
