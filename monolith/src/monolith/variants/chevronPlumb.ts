import { above, below } from '../geometry/bounds';
import type { VariantSpec } from '../geometry/types';
import { CHEVRON_D, CHEVRON_FRONT } from './chevronSlip';

// Chevron Slip's slit stays the constant. One plumb slit drops from it to the base: vertical, so the whole mark
// stays orthogonal; off centre, so it does not mirror into a figure; the same recessed slot, only finer.
/** A third of the way across the left face (the cube spans −1 to 1), away from the front corner. */
const PLUMB_X = -1 / 3;
/** The plumb slit's width as a share of the main slit's. */
const PLUMB_GAUGE = 0.6;
const UNDER_CHEVRON = below(CHEVRON_FRONT, CHEVRON_D);

export const chevronPlumb: VariantSpec = {
  id: 'chevron-plumb',
  code: '07',
  name: 'Chevron Plumb',
  pieces: [
    { id: 'cap', cells: [[above(CHEVRON_FRONT, CHEVRON_D)]] },
    { id: 'body', cells: [[UNDER_CHEVRON, above('x', PLUMB_X, PLUMB_GAUGE)]] },
    { id: 'plumb', cells: [[UNDER_CHEVRON, below('x', PLUMB_X, PLUMB_GAUGE)]] },
  ],
};
