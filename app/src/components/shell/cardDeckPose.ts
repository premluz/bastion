// Where each card of CardDeck sits for a given drag state, per layout. Pure math, split out of CardDeck.tsx
// (2026-11-29) when the second layout arrived and the component passed the file budget.

/** 'fan': rear cards step up and right and lean (the SwiftUI reference port). 'stack': rear cards narrow and peek
 *  straight above the front card, centred (2026-11-29, direct feedback with a "Digital Wallet" reference). */
export type DeckLayout = 'fan' | 'stack';
export type Direction = 'left' | 'right' | null;

export const DRAG_NORMALIZER_PX = 140;

export interface DeckMotion {
  dragOffset: number;
  isExiting: boolean;
  exitDirection: Direction;
  /** 0..1 as the front card is dragged left (to the next card) or right (to the previous one). */
  leftProgress: number;
  rightProgress: number;
}

export interface CardPose {
  x: number;
  y: number;
  /** Extra rise as a fraction of the card's own height (a translate percentage), so the stack scales with the card. */
  lift: number;
  rotation: number;
  scale: number;
  opacity: number;
  zIndex: number;
}

const FRONT_Z = 100;
const INCOMING_Z = 12;
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

// The front card follows the finger, easing off on the right side the way the reference does; the same in both layouts.
function frontPose({ dragOffset, isExiting, exitDirection, leftProgress, rightProgress }: DeckMotion): CardPose {
  const pose = { lift: 0, opacity: 1, zIndex: FRONT_Z };
  if (isExiting && exitDirection === 'left') return { ...pose, x: dragOffset * 0.9, y: 10, rotation: -18, scale: 0.92 };
  if (isExiting && exitDirection === 'right') return { ...pose, x: dragOffset * 0.42, y: 4, rotation: 6, scale: 0.965 };
  return { ...pose, x: dragOffset * 0.42 * (1 - rightProgress * 0.55) + 10 * rightProgress,
    y: 6 * leftProgress + 4 * rightProgress, rotation: -9 * leftProgress + 4 * rightProgress,
    scale: 1 - 0.03 * leftProgress - 0.015 * rightProgress };
}

// Fan rest offsets: the reference's 8/15/22 px steps, eased for our card size (2026-09-16: 25% smaller cards;
// 2026-10-12: 12% larger cards, rear right edge kept on screen). Stepped UP, not down as in the reference, so the
// rear cards rise into the room above the front card.
const FAN_SCALE_X = 6.5 * 0.75 * 0.8;
const FAN_SCALE_Y = 1.4 * 0.75;
const FAN_SLOTS = [
  { s: 1, ox: 0, oy: 0, r: 0 },
  { s: 0.97, ox: 8 * FAN_SCALE_X, oy: 8 * FAN_SCALE_Y, r: 4 },
  { s: 0.94, ox: 15 * FAN_SCALE_X, oy: 15 * FAN_SCALE_Y, r: 8 },
  { s: 0.91, ox: 22 * FAN_SCALE_X, oy: 22 * FAN_SCALE_Y, r: 12 },
] as const;

function fanPose(depth: number, m: DeckMotion, isIncoming: boolean): CardPose {
  if (isIncoming) {
    // The previous card rises into front from the back-right as the user drags or exits right.
    const progress = m.isExiting ? 1 : Math.min(1, Math.max(0, m.dragOffset) / DRAG_NORMALIZER_PX);
    const eased = 1 - (1 - progress) ** 2;
    return { x: 22 - 68 * eased, y: 22 - 18 * eased, lift: 0, rotation: 12 - 18 * eased, scale: 0.91 + 0.06 * eased,
      opacity: 1, zIndex: INCOMING_Z };
  }
  const { leftProgress: l, rightProgress: r } = m;
  const slot = FAN_SLOTS[Math.min(depth, FAN_SLOTS.length - 1)]!;
  const opacity = depth === 2 ? 1 - 0.06 * r : depth === 3 ? 1 - 0.18 * r : depth > 3 ? 0 : 1;
  return { x: slot.ox - 8 * l + 7 * r, y: -slot.oy + 8 * l - 7 * r, lift: 0, rotation: slot.r - 4 * l + 4 * r,
    scale: slot.s + 0.03 * l - 0.03 * r, opacity, zIndex: 30 - depth * 10 };
}

// Stack slots, read off the reference: each rear card about 14% narrower than the one in front of it, its top showing
// about a tenth of a card above it. The last slot is hidden, where a card waits to come in.
const STACK_SLOTS = [
  { s: 1, lift: 0, o: 1 },
  { s: 0.86, lift: 0.11, o: 1 },
  { s: 0.72, lift: 0.2, o: 1 },
  { s: 0.6, lift: 0.27, o: 0 },
] as const;
const STACK_LAST = STACK_SLOTS.length - 1;

function stackPose(depth: number, m: DeckMotion, isIncoming: boolean): CardPose {
  const at = (index: number) => STACK_SLOTS[Math.min(index, STACK_LAST)]!;
  if (isIncoming) {
    // The previous card comes from behind the stack up to the front.
    const progress = m.isExiting ? 1 : Math.min(1, Math.max(0, m.dragOffset) / DRAG_NORMALIZER_PX);
    const eased = 1 - (1 - progress) ** 2;
    const from = at(STACK_LAST);
    return { x: 0, y: 0, lift: lerp(from.lift, 0, eased), rotation: 0, scale: lerp(from.s, 1, eased), opacity: eased,
      zIndex: INCOMING_Z };
  }
  // A left drag moves every rear card one slot forward, a right drag one slot back.
  const slot = at(depth);
  const target = m.leftProgress > 0 ? at(Math.max(0, depth - 1)) : at(depth + 1);
  const t = Math.max(m.leftProgress, m.rightProgress);
  return { x: 0, y: 0, lift: lerp(slot.lift, target.lift, t), rotation: 0, scale: lerp(slot.s, target.s, t),
    opacity: depth > STACK_LAST ? 0 : lerp(slot.o, target.o, t), zIndex: 30 - depth * 10 };
}

/** `forward` is the card's distance behind the front card (0 = front), wrapping round the deck. */
export function cardPose(layout: DeckLayout, forward: number, count: number, motion: DeckMotion): CardPose {
  if (forward === 0) return frontPose(motion);
  const isIncoming = forward === count - 1 && (motion.dragOffset > 0 || (motion.isExiting && motion.exitDirection === 'right'));
  return layout === 'stack' ? stackPose(forward, motion, isIncoming) : fanPose(forward, motion, isIncoming);
}
