import { above, below, type Direction } from '../geometry/bounds';
import type { VariantSpec } from '../geometry/types';

/** Each front face's seam falls this many degrees toward the front corner; equal on both faces keeps the chevron symmetric. */
export const CHEVRON_SLOPE_DEG = 7.5;
const CHEVRON_SLOPE = Math.tan((CHEVRON_SLOPE_DEG * Math.PI) / 180);
/** One plane tilted down toward the front corner, so it reads as a chevron on the two front faces. */
export const CHEVRON_FRONT: Direction = [CHEVRON_SLOPE, 1, CHEVRON_SLOPE];
/** The same tilt toward the back corner. */
export const CHEVRON_BACK: Direction = [-CHEVRON_SLOPE, 1, -CHEVRON_SLOPE];
/** Seam height at the two side corners, where front and back tilts meet. */
export const CHEVRON_D = 0.66;

export const chevronSlip: VariantSpec = {
  id: 'chevron-slip',
  code: '05',
  name: 'Chevron Slip',
  pieces: [
    { id: 'cap', cells: [[above(CHEVRON_FRONT, CHEVRON_D)]] },
    { id: 'body', cells: [[below(CHEVRON_FRONT, CHEVRON_D)]] },
  ],
};
