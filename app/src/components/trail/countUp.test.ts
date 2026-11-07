import { describe, expect, it } from 'vitest';
import { countUpStart, reelParts, type ReelPart } from './countUp';

const reels = (parts: ReelPart[] | null) => (parts ?? []).filter((part) => part.kind === 'reel');

describe('countUpStart', () => {
  it('starts a little below the figure, so the leading digits stand still', () => {
    expect(countUpStart(8921.15)).toBe(8385.88);
    expect(countUpStart(0)).toBe(0);
  });
});

describe('reelParts', () => {
  it('turns every digit from the first that changes, each reel ending on the figure', () => {
    const parts = reelParts('$8,385.88', '$8,921.15');
    expect(parts?.map((part) => part.kind[0]).join('')).toBe('sssrrrsrr');
    for (const part of reels(parts)) if (part.kind === 'reel') expect(part.digits.at(-1)).toBe(part.char);
  });
  it('counts upward, the last digit taking the most turns', () => {
    const parts = reels(reelParts('$8,385.88', '$8,921.15'));
    const last = parts.at(-1);
    const first = parts[0];
    expect(last?.kind === 'reel' && last.rank).toBe(0);
    expect(last?.kind === 'reel' && first?.kind === 'reel' && last.digits.length > first.digits.length).toBe(true);
    if (first?.kind === 'reel') expect(first.digits).toEqual(['3', '4', '5', '6', '7', '8', '9']);
  });
  it('turns a reel a whole round when its digit is the same at both ends', () => {
    const part = reels(reelParts('$1,05', '$1,15')).find((reel) => reel.char === '5');
    expect(part?.kind === 'reel' && part.digits.length).toBeGreaterThanOrEqual(11);
  });
  it('declines texts that do not line up', () => {
    expect(reelParts('$958.80', '$1,020.00')).toBeNull();
    expect(reelParts('••••••', '$8,921')).toBeNull();
  });
  it('leaves an unchanged figure still', () => {
    expect(reels(reelParts('$0.00', '$0.00'))).toHaveLength(0);
  });
});
