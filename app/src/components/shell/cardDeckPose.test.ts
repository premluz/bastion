import { describe, expect, it } from 'vitest';
import { cardPose, type DeckMotion } from './cardDeckPose';

const REST: DeckMotion = { dragOffset: 0, isExiting: false, exitDirection: null, leftProgress: 0, rightProgress: 0 };

describe('cardPose', () => {
  it('keeps the fan rest pose the deck had before the split', () => {
    const pose = cardPose('fan', 1, 3, REST);
    expect(pose.x).toBeCloseTo(31.2);
    expect(pose.y).toBeCloseTo(-8.4);
    expect(pose).toMatchObject({ rotation: 4, scale: 0.97, opacity: 1, zIndex: 20 });
  });

  it('stacks rear cards centred, narrower and higher with depth', () => {
    const [first, second] = [cardPose('stack', 1, 3, REST), cardPose('stack', 2, 3, REST)];
    expect([first.x, first.y, first.rotation, second.x, second.rotation]).toEqual([0, 0, 0, 0, 0]);
    expect(second.scale).toBeLessThan(first.scale);
    expect(second.lift).toBeGreaterThan(first.lift);
  });

  it('moves a stacked rear card into the slot ahead as the front card is dragged left', () => {
    const dragged = cardPose('stack', 2, 3, { ...REST, dragOffset: -140, leftProgress: 1 });
    expect(dragged).toMatchObject({ scale: cardPose('stack', 1, 3, REST).scale, lift: cardPose('stack', 1, 3, REST).lift });
  });

  it('poses the front card the same in both layouts', () => {
    const motion = { ...REST, dragOffset: -70, leftProgress: 0.5 };
    expect(cardPose('stack', 0, 3, motion)).toEqual(cardPose('fan', 0, 3, motion));
  });
});
