import { describe, expect, it } from 'vitest';
import { reach, ringAt } from './ringSweepGeometry';

const BOX = { width: 400, height: 800 };
const SHAPE = { width: 0.16, grow: 1.6, fade: 0.5 };

describe('ring sweep geometry', () => {
  it('reaches the farthest corner from the origin', () => {
    expect(reach(BOX, { x: 200, y: 700 })).toBeCloseTo(Math.hypot(200, 700));
    expect(reach(BOX, { x: 0, y: 0 })).toBeCloseTo(Math.hypot(400, 800));
  });

  it('starts as nothing and ends past the farthest corner, dissolved', () => {
    const origin = { x: 200, y: 700 };
    expect(ringAt(0, BOX, origin, SHAPE)).toEqual({ radius: 0, band: 64, life: 0 });
    const end = ringAt(1, BOX, origin, SHAPE);
    expect(end.radius).toBeGreaterThan(reach(BOX, origin));
    expect(end.band).toBeCloseTo(64 * 1.6);
    expect(end.life).toBe(0);
  });

  it('is whole between rising and fading', () => {
    expect(ringAt(0.3, BOX, { x: 200, y: 700 }, SHAPE).life).toBe(1);
  });
});
