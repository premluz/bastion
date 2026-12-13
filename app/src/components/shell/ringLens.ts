import type { Point } from './ringSweepGeometry';

// The lens of the ring sweep (after Premlab's ringLens, one displacement pass: no colour fringe): an SVG filter over the
// screens that reads a map of a ring, so what the rim crosses swells outward and settles. Per frame only the map's box
// and the pass's scale change.

const SVG = 'http://www.w3.org/2000/svg';
const MAP_SIZE = 128;
/** Where on the map's radius (0 at its centre, 1 at its edge) the rim sits, and how far either side the bend reaches. */
const RIM_AT = 0.72;
const HALF_WIDTH = 0.28;
const NEUTRAL = 128;
const OPAQUE = 255;
/** Mid grey, a displacement map's "no shift", where the ring's map is not; a named colour, not a theme one. */
const NO_SHIFT = 'gray';
/** The filter reaches this far past the box on every side, so a rim crossing an edge can push it outward. */
const SPILL = { from: '-15%', size: '130%' } as const;

/** Red and green hold a shift along x and y (mid grey is none), pointing inward so the picture moves outward. */
function ringMap(): ImageData {
  const data = new Uint8ClampedArray(new ArrayBuffer(MAP_SIZE * MAP_SIZE * 4));
  for (let row = 0; row < MAP_SIZE; row += 1) {
    for (let column = 0; column < MAP_SIZE; column += 1) {
      const x = ((column + 0.5) / MAP_SIZE) * 2 - 1;
      const y = ((row + 0.5) / MAP_SIZE) * 2 - 1;
      const radius = Math.hypot(x, y);
      const offset = Math.abs(radius - RIM_AT) / HALF_WIDTH;
      const amount = offset < 1 && radius > 0 ? Math.cos((offset * Math.PI) / 2) ** 2 : 0;
      const at = (row * MAP_SIZE + column) * 4;
      data[at] = NEUTRAL - (x / (radius || 1)) * amount * (NEUTRAL - 1);
      data[at + 1] = NEUTRAL - (y / (radius || 1)) * amount * (NEUTRAL - 1);
      data[at + 2] = NEUTRAL;
      data[at + 3] = OPAQUE;
    }
  }
  return new ImageData(data, MAP_SIZE, MAP_SIZE);
}

function mapUrl(): string {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_SIZE;
  canvas.height = MAP_SIZE;
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('Ring sweep: the lens needs a 2D canvas to draw its displacement map.');
  context.putImageData(ringMap(), 0, 0);
  return canvas.toDataURL();
}

function node(name: string, attributes: Record<string, string>): SVGElement {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export interface RingLens {
  /** Puts the rim on a ring of `radius` px round `origin` (px in the filtered element) and pushes by `pull` px. */
  place: (origin: Point, radius: number, pull: number) => void;
}

/** Fills `filter` (an empty `<filter>` the component renders) with the lens's passes. */
export function createRingLens(filter: SVGFilterElement): RingLens {
  for (const [key, value] of Object.entries({ x: SPILL.from, y: SPILL.from, width: SPILL.size, height: SPILL.size, 'color-interpolation-filters': 'sRGB' })) {
    filter.setAttribute(key, value);
  }
  const image = node('feImage', { preserveAspectRatio: 'none', x: '0', y: '0', width: '0', height: '0', result: 'ring', href: mapUrl() });
  const merge = node('feMerge', { result: 'lens' });
  merge.append(node('feMergeNode', { in: 'neutral' }), node('feMergeNode', { in: 'ring' }));
  const shift = node('feDisplacementMap', { in: 'SourceGraphic', in2: 'lens', scale: '0', xChannelSelector: 'R', yChannelSelector: 'G' });
  filter.replaceChildren(node('feFlood', { 'flood-color': NO_SHIFT, result: 'neutral' }), image, merge, shift);
  return {
    place(origin, radius, pull) {
      const half = radius / RIM_AT;
      image.setAttribute('x', (origin.x - half).toFixed(1));
      image.setAttribute('y', (origin.y - half).toFixed(1));
      image.setAttribute('width', (half * 2).toFixed(1));
      image.setAttribute('height', (half * 2).toFixed(1));
      shift.setAttribute('scale', (2 * pull).toFixed(1));
    },
  };
}
