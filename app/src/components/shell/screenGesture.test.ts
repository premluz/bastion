import { describe, expect, it } from 'vitest';
import { EDGE_ZONE_PX, gestureAt, gestureTravel, shouldComplete } from './screenGesture';

describe('screen gestures', () => {
  it('starts a back swipe only at the left edge, and a dismiss only from a grab area', () => {
    expect(gestureAt(EDGE_ZONE_PX, false)).toBe('back');
    expect(gestureAt(EDGE_ZONE_PX + 1, true)).toBe('dismiss');
    expect(gestureAt(EDGE_ZONE_PX + 1, false)).toBeNull();
  });
  it('follows the finger only once it travels along the gesture more than across it', () => {
    expect(gestureTravel('dismiss', 2, 20)).toEqual({ travel: 20, isStarted: true });
    expect(gestureTravel('dismiss', 30, 20).isStarted).toBe(false);
    expect(gestureTravel('back', 4, 30).isStarted).toBe(false);
    expect(gestureTravel('back', -40, 0)).toEqual({ travel: 0, isStarted: false });
  });
  it('completes past a third of the screen, or on a flick', () => {
    expect(shouldComplete(300, 800, 0)).toBe(true);
    expect(shouldComplete(100, 800, 0)).toBe(false);
    expect(shouldComplete(40, 800, 1)).toBe(true);
  });
});
