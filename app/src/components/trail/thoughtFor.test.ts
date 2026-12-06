import { describe, expect, it } from 'vitest';
import { thoughtForLabel } from './thoughtFor';

describe('thoughtForLabel', () => {
  it('rounds to whole seconds and never reads zero', () => {
    expect(thoughtForLabel(4400)).toBe('Thought for 4s');
    expect(thoughtForLabel(2600)).toBe('Thought for 3s');
    expect(thoughtForLabel(200)).toBe('Thought for 1s');
  });
});
