import { buildMonolith } from '../monolith/geometry/buildMonolith';
import type { Vec3 } from '../monolith/geometry/vec';
import { VARIANTS } from '../monolith/variants';
import { DEFAULT_CUT_WIDTH } from '../settings';

/** A convex cell as closed point loops, wound outward. A piece is the union of its cells. */
type CellLoops = readonly (readonly Vec3[])[];

export interface BlenderCube {
  readonly cutWidth: number;
  readonly pieces: readonly { readonly id: string; readonly cells: readonly CellLoops[] }[];
}

/**
 * Every seam layout as plain geometry for the offline renderer, in the model's own space (the cube spans 2, y up).
 * Edges are left sharp: the offline scene cuts real bevels, where the live cube only shades one.
 */
export function blenderCubes(cutWidth: number = DEFAULT_CUT_WIDTH): Record<string, BlenderCube> {
  return Object.fromEntries(VARIANTS.map((variant) => {
    const model = buildMonolith(variant, { cutWidth, bevel: 0 });
    const pieces = model.pieces.map((piece) => ({
      id: piece.id,
      cells: piece.cells.map((cell) => cell.map((face) => face.points)),
    }));
    return [variant.id, { cutWidth, pieces }];
  }));
}
