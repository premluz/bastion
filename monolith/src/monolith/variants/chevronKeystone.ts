import { above, below, type Direction } from '../geometry/bounds';
import type { VariantSpec } from '../geometry/types';
import { CHEVRON_BACK, CHEVRON_D, CHEVRON_FRONT } from './chevronSlip';

// The front reads exactly as Chevron Slip. The back mirrors the chevron, and below its point a keystone hangs:
// one slanted slit on each back face, mirrored across the back corner's diagonal, falling from the chevron to the
// bottom edge and leaning in toward that corner. The slits close under the base, so the top face stays uncut.
const KEYSTONE_LEAN_DEG = 15;
const KEYSTONE_LEAN = Math.tan((KEYSTONE_LEAN_DEG * Math.PI) / 180);
/** Where each slit's plane crosses mid-height, measured along its back face from the cube's centre line. */
const KEYSTONE_MID = -0.3;
const SLIT_X: Direction = [1, -KEYSTONE_LEAN, 0];
const SLIT_Z: Direction = [0, -KEYSTONE_LEAN, 1];
const UNDER_CHEVRON = [below(CHEVRON_FRONT, CHEVRON_D), below(CHEVRON_BACK, CHEVRON_D)] as const;

export const chevronKeystone: VariantSpec = {
  id: 'chevron-keystone',
  code: '06',
  name: 'Chevron Keystone',
  pieces: [
    { id: 'cap', cells: [[above(CHEVRON_FRONT, CHEVRON_D)], [above(CHEVRON_BACK, CHEVRON_D)]] },
    {
      id: 'body',
      cells: [
        [...UNDER_CHEVRON, above(SLIT_X, KEYSTONE_MID)],
        [...UNDER_CHEVRON, above(SLIT_Z, KEYSTONE_MID)],
      ],
    },
    { id: 'keystone', cells: [[...UNDER_CHEVRON, below(SLIT_X, KEYSTONE_MID), below(SLIT_Z, KEYSTONE_MID)]] },
  ],
};
