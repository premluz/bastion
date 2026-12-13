/** A place, in px. */
export interface Point { x: number; y: number }
export interface Box { width: number; height: number }

/** The ring's shape over its travel (theme/slide-submit.css, --ring-sweep-*). */
export interface RingShape {
  /** The band's width at the start, in box widths. */
  width: number;
  /** How many times wider the band is by the end. */
  grow: number;
  /** The last share of the travel over which the ring dissolves. */
  fade: number;
}

/** One moment of a ring: its radius and band in px, and how much of it is left, 0 to 1. */
export interface Ring { radius: number; band: number; life: number }

/** The share of the travel over which the ring comes up from nothing, so it never pops. */
const RISE = 0.08;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
const smooth = (share: number) => { const t = clamp(share, 0, 1); return t * t * (3 - 2 * t); };

/** The distance from `origin` to the box's farthest corner: the radius at which the ring has crossed everything. */
export function reach(box: Box, origin: Point): number {
  return Math.hypot(Math.max(origin.x, box.width - origin.x), Math.max(origin.y, box.height - origin.y));
}

// After Premlab's ring-sweep geometry: the ring at eased `progress`. Its band widens by `grow` on the way; it ends with
// its rim a band's width past the farthest corner, having dissolved over the last `fade` of the travel.
export function ringAt(progress: number, box: Box, origin: Point, shape: RingShape): Ring {
  const base = shape.width * box.width;
  const band = base * (1 + (shape.grow - 1) * progress);
  const radius = progress * (reach(box, origin) + base * shape.grow);
  const life = Math.min(progress / RISE, 1) * (1 - smooth((progress - (1 - shape.fade)) / shape.fade));
  return { radius, band, life };
}
