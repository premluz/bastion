import { describe, expect, it } from 'vitest';
import { APPEARANCES } from '../../scene/appearance';
import { DEFAULT_INTELLIGENCE, DEFAULT_MATERIAL } from '../../settings';
import { lightState } from '../assembly/timeline';
import { buildMonolith } from '../geometry/buildMonolith';
import { intelligenceField } from '../intelligence/field';
import { VARIANTS } from '../variants';
import { writeFrameUniforms } from './frameUniforms';
import { createCeramicUniforms } from './opticalCeramic';

const variant = VARIANTS[0];
if (variant === undefined) throw new Error('No monolith variants available for the frame-uniform test');
const model = buildMonolith(variant, { cutWidth: 0.034, bevel: 0.008 });
const frame = { light: lightState(1), field: intelligenceField(model.junctions, 0, 0, DEFAULT_INTELLIGENCE), core: model.junctions.core };

const edgeLight = (family: typeof DEFAULT_MATERIAL.family, appearance: keyof typeof APPEARANCES): number => {
  const uniforms = createCeramicUniforms([]);
  writeFrameUniforms(uniforms, frame, { ...DEFAULT_MATERIAL, family }, APPEARANCES[appearance]);
  return uniforms.uEdgeLight.value;
};

describe('edge light follows the chosen material, not the appearance', () => {
  it('leaves a metal body unlit at its edges on a pale ground, as on a dark one', () => {
    expect(edgeLight('carbon', 'light')).toBe(0);
    expect(edgeLight('carbon', 'dark')).toBe(0);
  });

  it('keeps the frosted glass edge light on the default light material', () => {
    expect(edgeLight('current', 'light')).toBe(APPEARANCES.light.surface.edgeLight);
  });
});
