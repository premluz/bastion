import { describe, expect, it } from 'vitest';
import { FRAGMENT_COLOR, FRAGMENT_EMISSION } from './ceramicShader';
import { WALL_TRACES } from './innerWallLight';
import { createCeramicUniforms } from './opticalCeramic';
import { STONE, STONE_NORMAL } from './stoneSurface';

describe('stone surface', () => {
  it('reads as honed stone: clouding sensed more than seen, relief a trace, grain a few pixels at any size', () => {
    expect(STONE.relief).toBeLessThanOrEqual(0.1);
    expect(STONE.cloudTone).toBeLessThanOrEqual(0.12);
    // The largest cloud is about a tenth of a face (a face spans 2 model units).
    expect(1 / STONE.cloudScale[0]).toBeLessThan(0.25);
    expect(STONE.grainCells).toBeLessThan(0.5);
    for (const layer of ['bsStoneGrain', 'bsStoneCloud', 'bsStonePits', 'bsStoneEdge']) expect(FRAGMENT_COLOR).toContain(layer);
  });

  it('keeps cube faces off pit-cell boundaries, where the pits would never show', () => {
    for (const scale of STONE.pitScale) expect(Number.isInteger(scale)).toBe(true);
  });

  it('leaves the bevel off until a square-cornered monolith asks for it, and never bevels a cut face', () => {
    expect(createCeramicUniforms([]).uBevel.value).toBe(0);
    expect(STONE_NORMAL.indexOf('#ifndef BS_WALL')).toBeLessThan(STONE_NORMAL.indexOf('uBevel > 0.0'));
  });
});

describe('opened cut faces', () => {
  it('withdraw the solid fill and keep drawn traces, both under the inner-wall control', () => {
    expect(WALL_TRACES.openFill).toBeLessThan(0.1);
    expect(FRAGMENT_EMISSION).toContain(`mix(1.0, ${WALL_TRACES.openFill}, smoothstep(0.0, 0.5, uOpen))`);
    expect(FRAGMENT_EMISSION).toMatch(/uInnerWallGlow \* [\d.]+\s+\* bsTrace/);
  });
});
