import { describe, expect, it } from 'vitest';
import { deltaTone } from './TrendDelta';

describe('deltaTone', () => {
  it('treats exact and display-rounded zero as flat', () => {
    expect(deltaTone(0)).toBe('flat');
    expect(deltaTone(0.004)).toBe('flat');
    expect(deltaTone(-0.004)).toBe('flat');
  });
  it('keeps positive and negative tones', () => {
    expect(deltaTone(0.01)).toBe('up');
    expect(deltaTone(-0.01)).toBe('down');
  });
});
