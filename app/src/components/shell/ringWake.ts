import type { Point } from './ringSweepGeometry';

const WAKE = '[data-ring-wake]';
const CROSSED = 'data-ring-crossed';

/** Tells the parts of the incoming screen that wait for the ring (data-ring-wake) the moment its rim reaches them. */
export interface RingWake { reach: (radius: number) => void }

// A part that marks itself data-ring-wake holds its landing until the rim has crossed its centre, then gets
// data-ring-crossed (2026-12-13, direct feedback: the two ends submerge as the ring's distortion passes over them, rather
// than being cut away by it). Attributes only, so a registry component can answer in its stylesheet (CLAUDE.md rule 7).
// Distances are taken once, in window px, from where the ring starts.
export function createRingWake(incoming: HTMLElement, origin: Point): RingWake {
  const waiting = [...incoming.querySelectorAll(WAKE)].map((element) => {
    const box = element.getBoundingClientRect();
    return { element, distance: Math.hypot(box.left + box.width / 2 - origin.x, box.top + box.height / 2 - origin.y) };
  });
  return {
    reach: (radius) => {
      for (const part of waiting) if (radius >= part.distance) part.element.setAttribute(CROSSED, '');
    },
  };
}

/** Every waiting part at once: the ring has finished, or never played (reduced motion, no WebGL2). */
export function crossAll(incoming: HTMLElement) {
  for (const element of incoming.querySelectorAll(WAKE)) element.setAttribute(CROSSED, '');
}
