import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelTrail, playTrail } from './trailPlayer';
import { useTrailStore } from './stores/trailStore';
import type { ThinkingStep } from '../contracts/thinking';

const step = (id: string): ThinkingStep => ({ id, kind: 'plan', label: id, durationMs: 100 });

describe('trail player', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { cancelTrail(); vi.useRealTimers(); });

  it('completes once its steps have played', () => {
    const done = vi.fn();
    playTrail([step('a'), step('b')], done);
    vi.advanceTimersByTime(199);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledOnce();
    expect(useTrailStore.getState().isComplete).toBe(true);
  });
  it('settles the trail in flight when a new one starts, once only', () => {
    const first = vi.fn();
    const second = vi.fn();
    playTrail([step('a'), step('b')], first);
    vi.advanceTimersByTime(50);
    playTrail([step('c')], second);
    expect(first).toHaveBeenCalledOnce();
    expect(useTrailStore.getState().steps.map((entry) => entry.id)).toEqual(['c']);
    vi.advanceTimersByTime(1000);
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
  });
  it('drops a cancelled trail without completing it', () => {
    const done = vi.fn();
    playTrail([step('a')], done);
    cancelTrail();
    vi.advanceTimersByTime(1000);
    expect(done).not.toHaveBeenCalled();
  });
});
