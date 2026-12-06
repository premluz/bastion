import { describe, expect, it } from 'vitest';
import { SEAM_COVER, SEAM_COVER_HEADER, SEAM_LIGHT } from './seamLight';
import { FRAGMENT_EMISSION } from './ceramicShader';
import { REFERENCE_EMISSION } from './referenceOptics';
import { buildMonolith } from '../geometry/buildMonolith';
import { VARIANTS } from '../variants';
import { IntelligenceDriver } from '../intelligence/driver';
import type { Vec3 } from '../geometry/vec';
import { pieceMotions, pieceTransform } from '../assembly/pieceMotion';

const PARAMS = { activity: 0.8, flowSpeed: 0.6, impulse: 0, mode: 'thinking', style: 'currents' } as const;
const SAMPLE_COUNT = 40;

it('confines detached beams to edges with negligible radiance deeper into the wall', () => {
  for (const open of [0, 0.5, 1]) {
    const width = SEAM_LIGHT.wallWidth + open * (SEAM_LIGHT.openWidth - SEAM_LIGHT.wallWidth);
    const beam = (distance: number) => Math.exp(-Math.pow(distance / width, 2));
    expect(beam(0)).toBe(1);
    expect(beam(width)).toBeCloseTo(Math.exp(-1));
    expect(beam(0.25)).toBeLessThan(0.000001);
  }
});

function concentration(p: Vec3, drift: number): number {
  const phase = (p[0] * SEAM_LIGHT.direction[0] + p[1] * SEAM_LIGHT.direction[1] + p[2] * SEAM_LIGHT.direction[2]) * SEAM_LIGHT.frequency - drift * SEAM_LIGHT.speed;
  const turns = phase / (Math.PI * 2);
  const along = turns - Math.floor(turns);
  return Math.max(Math.exp(-((along / SEAM_LIGHT.head) ** 2)), Math.exp(-(1 - along) / SEAM_LIGHT.tail));
}

it('draws each travelling point with a sharp leading edge and a longer, still short, tail', () => {
  expect(SEAM_LIGHT.head).toBeLessThan(SEAM_LIGHT.tail);
  expect(SEAM_LIGHT.tail).toBeLessThan(0.3);
  expect(SEAM_LIGHT.skinPoints).toBeLessThan(0.25);
  const at = (along: number): number => concentration([along * ((Math.PI * 2) / SEAM_LIGHT.frequency / SEAM_LIGHT.direction[0]), 0, 0], 0);
  expect(at(0)).toBe(1);
  expect(at(0.1)).toBeLessThan(0.02);
  expect(at(-0.1)).toBeGreaterThan(0.5);
  expect(at(0.5)).toBeLessThan(0.12);
});

describe.each(VARIANTS)('$id crack illumination', (variant) => {
  const model = buildMonolith(variant, { cutWidth: 0.034, bevel: 0 });
  it('exposes the inner walls at the validation capture progress', () => {
    const openness = pieceMotions(model).map((motion) => pieceTransform(motion, 0.32).openness);
    expect(Math.min(...openness)).toBeGreaterThan(0.8);
  });
  const samples = model.pieces.flatMap((piece) => piece.openings.flatMap(([a, b]) =>
    Array.from({ length: SAMPLE_COUNT }, (_, i): Vec3 => {
      const t = i / (SAMPLE_COUNT - 1);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    })));

  it('has bright and quiet stretches on actual openings, not an even emissive outline', () => {
    const values = samples.map((p) => concentration(p, 0));
    expect(Math.max(...values)).toBeGreaterThan(0.9);
    expect(Math.min(...values)).toBeLessThan(0.1);
    expect(samples.every((p) => Number.isFinite(concentration(p, 10)))).toBe(true);
  });

  it('moves continuously and freezes with the existing pause control', () => {
    const driver = new IntelligenceDriver(PARAMS, 0);
    const initial = driver.field(model.junctions, PARAMS).drift;
    for (let frame = 0; frame < 120; frame++) driver.step(1 / 60, PARAMS, 0, false);
    const moving = driver.field(model.junctions, PARAMS).drift;
    expect(samples.some((p) => Math.abs(concentration(p, initial) - concentration(p, moving)) > 0.5)).toBe(true);
    for (let frame = 0; frame < 120; frame++) driver.step(1 / 60, PARAMS, 0, true);
    expect(driver.field(model.junctions, PARAMS).drift).toBe(moving);
    // Only the leading edge is abrupt, and only in space: nudging the clock moves each point a hair, not the light everywhere.
    const jumps = samples.map((p) => Math.abs(concentration(p, moving) - concentration(p, moving + 0.001)));
    expect(jumps.filter((jump) => jump > 0.05).length / jumps.length).toBeLessThan(0.02);
  });
});

describe('sub-pixel slot coverage', () => {
  const smoothstep = (a: number, b: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const resolved = (pixels: number): number => smoothstep(SEAM_COVER.unresolved, SEAM_COVER.resolved, pixels);
  /** The skin band is a one-pixel triangle either side of the slot, so its area is its peak. */
  const skinShare = (pixels: number): number => (1 - resolved(pixels)) * pixels;

  it('leaves a slot wider than the resolved width entirely to its own geometry', () => {
    for (const pixels of [SEAM_COVER.resolved, 3, 40]) {
      expect(resolved(pixels)).toBe(1);
      expect(skinShare(pixels)).toBe(0);
    }
  });

  it('hands the light over without changing its total, and never draws the skin brighter than the slot', () => {
    for (const pixels of [0.05, 0.4, SEAM_COVER.unresolved, 1, 1.2, SEAM_COVER.resolved]) {
      expect(resolved(pixels) * pixels + skinShare(pixels)).toBeCloseTo(pixels);
      expect(skinShare(pixels)).toBeLessThanOrEqual(1);
    }
    expect(skinShare(0.05)).toBeLessThan(skinShare(0.4));
  });

  it('applies to walls and skin in both emission paths and stays out of the glow pass', () => {
    for (const emission of [FRAGMENT_EMISSION, REFERENCE_EMISSION]) {
      const split = emission.indexOf('#else');
      expect(emission.slice(0, split)).toContain('totalEmissiveRadiance *= bsSlotKeep(');
      expect(emission.slice(split)).toContain('bsSlotCover(vMonoPos, ');
    }
    expect(SEAM_COVER_HEADER.match(/#ifdef BS_GLOW_PASS/g)).toHaveLength(2);
    expect(SEAM_COVER_HEADER).toContain(`smoothstep(0.0, ${SEAM_COVER.openEnd}, uOpen)`);
  });
});
