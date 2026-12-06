import { describe, expect, it } from 'vitest';
import { modalityForKey } from './inputModality';

describe('modalityForKey', () => {
  it('counts focus-moving keys as keyboard navigation', () => {
    expect(modalityForKey('Tab')).toBe('keyboard');
    expect(modalityForKey('ArrowLeft')).toBe('keyboard');
  });

  it('leaves typing alone', () => {
    expect(modalityForKey('a')).toBeNull();
    expect(modalityForKey('Enter')).toBeNull();
    expect(modalityForKey(' ')).toBeNull();
  });
});
