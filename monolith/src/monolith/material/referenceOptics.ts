import { ShaderChunk } from 'three';
import type { MaterialFamily } from '../../scene/materialFamilies';
import { INNER_WALL_LIGHT } from './innerWallLight';

/** Enabled, scattering distance, scattering gain, thickness contrast (model-space approximation). */
export const REFERENCE_OPTICS: Record<MaterialFamily, readonly [number, number, number, number]> = {
  current: [0, 0, 0, 0], ceramic: [1, 0.075, 0.12, 0.3],
  frosted: [1, 0.32, 0.65, 0.8], opal: [1, 0.22, 0.32, 0.5],
  obsidian: [0, 0, 0, 0], spectral: [1, 0.24, 0.4, 0.7],
  carbon: [0, 0, 0, 0], blackChrome: [0, 0, 0, 0], fullChrome: [0, 0, 0, 0],
};

export const REFERENCE_HEADER = /* glsl */ `
uniform vec4 uOpticalProfile;
// Distance to structural openings is a thickness proxy, not a back-face volume measurement.
float bsOpticalPath() {
  const float bsMinimumPath = 0.28;
  float bsBulk = smoothstep(0.0, max(uOpticalProfile.y * 2.0, 1e-4), bsCutDistance(vMonoPos));
  return mix(1.0, mix(bsMinimumPath, 1.0, bsBulk), uOpticalProfile.w);
}
`;

export const REFERENCE_EMISSION = /* glsl */ `
{
  float bsDistance = bsCutDistance(vMonoPos);
  vec3 bsSource = bsOpeningLight(vMonoPos);
#ifdef BS_WALL
  const float bsWallRadiance = 0.62;
  totalEmissiveRadiance += uWall * bsWallRadiance * bsSource * bsWallBeam(vMonoPos);
  // Every family fills its cut faces with the same steady inner glow as Current, not just the travelling edge.
  float bsDeep = smoothstep(0.0, 0.22, bsDistance);
  float bsClosed = mix(1.0, 0.6, uOpen);
${INNER_WALL_LIGHT}
  totalEmissiveRadiance *= bsSlotKeep(bsDistance, normal);
#else
  const float bsDiffusionRange = 0.8;
  const float bsBodyGain = 0.4;
  const float bsScatterControl = 0.6;
  float bsRadius = uOpticalProfile.y * (1.0 + bsDiffusionRange * uDiffusion) * mix(1.0, 0.2, uOpen);
  float bsScatter = exp(-bsDistance / bsRadius);
  float bsAttenuation = exp(-uAbsorption * bsDistance / bsRadius);
  float bsPath = bsOpticalPath();
  float bsScatterStrength = uOpticalProfile.z * (bsScatterControl + uSpill + bsBodyGain * uBodyLight);
  // No face-wide veil or orange filter: far from an opening the material keeps its own albedo.
  totalEmissiveRadiance += bsSource * bsScatter * bsAttenuation * bsScatterStrength * bsPath;
  totalEmissiveRadiance += bsSeamLip(vMonoPos, bsSource) + bsSlotCover(vMonoPos, bsDistance);
#endif
}
`;

/** Retain three's rough-refraction mip sampling and Beer–Lambert attenuation. */
export function referenceTransmission(): string {
  const anchor = 'material.thickness = thickness;';
  const source = ShaderChunk.transmission_fragment;
  if (!source.includes(anchor)) throw new Error('Reference optics: three transmission thickness anchor missing');
  return source.replace(anchor, 'material.thickness = thickness * mix(1.0, bsOpticalPath(), uOpticalProfile.x);');
}
