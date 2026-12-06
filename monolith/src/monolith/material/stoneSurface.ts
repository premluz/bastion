/**
 * Honed stone for the ceramic body. Its character is tone and sheen at several scales — cloudy mottling, a few
 * smoother patches, sparse pits — with only a trace of relief, and a shaded micro-bevel that wears a little lighter.
 * GLSL relies on bsNoise/bsHash and the uniforms declared in ceramicShader's header; identifiers are prefixed `bs`.
 */
export const STONE = {
  /**
   * Grain follows the screen: its cells stay this many per pixel (a few pixels across at any size), and never finer
   * than this share of the Texture scale control — the stone's own grain, reached when the camera is close.
   */
  grainCells: 0.45,
  finest: 0.25,
  /** Share of the grain that is crisp speckle rather than soft noise. */
  speckle: 0.4,
  /** Surface slope of the grain at full Texture amount: honed, nearly flat to the touch. */
  relief: 0.1,
  grainTone: 0.16,
  grainSheen: 0.12,
  /** Clouding: several overlapping octaves, the largest about a tenth of a face (cycles per model unit; a face spans 2). */
  cloudScale: [4.6, 9.7, 19],
  cloudWeights: [0.5, 0.3, 0.2],
  /** Sensed more than seen. */
  cloudTone: 0.1,
  /** A few patches polished slightly smoother than the rest. */
  patchScale: 3.4,
  patchStart: 0.56,
  patchEnd: 0.74,
  patchSheen: 0.12,
  /**
   * Air holes in two sizes: cells per model unit (whole numbers, so a face never lies on a cell boundary) and the
   * share of cells holding one where they cluster.
   */
  pitScale: [46, 19],
  pitDensity: [0.3, 0.1],
  pitClusterScale: 2.3,
  pitTone: 0.6,
  /** The bevel wears lighter than the faces; here and there a chip takes a little more. */
  edgeTone: 0.35,
  chipScale: 9,
  chipStart: 0.7,
  chipEnd: 0.78,
  chipTone: 0.5,
  /** The pale body is frosted glass, not stone: it keeps only this share of the texture, and of the pits. */
  paleShare: 0.3,
  palePits: 0.15,
  /** Shaded normals never bend further than this from the real face (cosine). */
  bevelLimit: 0.5,
} as const;

const glsl = (v: number): string => (Number.isInteger(v) ? v.toFixed(1) : String(v));

export const STONE_HEADER = /* glsl */ `
uniform mat3 normalMatrix;
uniform float uBevel;

// Two neighbouring octaves of soft grain, centred on zero; the same function at both, so octaves hand over without a pop.
vec2 bsStoneFine(vec3 p, vec2 frequency) {
  return vec2(bsNoise(p * frequency.x), bsNoise(p * frequency.y)) - 0.5;
}

// The half-cell shift keeps the cube's faces (at whole coordinates) inside a cell instead of on its boundary.
vec2 bsStoneSpeckle(vec3 p, vec2 frequency) {
  return vec2(bsHash(floor(p * frequency.x + 0.5)), bsHash(floor(p * frequency.y + 0.5))) - 0.5;
}

// One spherical void per cell at most; the face cuts each at its own depth, so sizes vary by themselves.
float bsStonePit(vec3 p, float density) {
  vec3 q = p + 0.5;
  vec3 cell = floor(q);
  if (bsHash(cell + 3.7) > density) return 0.0;
  vec3 centre = 0.5 + (vec3(bsHash(cell + 11.1), bsHash(cell + 23.3), bsHash(cell + 31.9)) - 0.5) * 0.5;
  float radius = mix(0.14, 0.38, bsHash(cell + 41.3));
  return 1.0 - smoothstep(radius * 0.75, radius, length(fract(q) - centre));
}
`;

/**
 * Declares the stone's tone and sheen for the rest of the fragment; injected with the colour.
 * Everything is sampled in the object's own 3D space, so nothing is projected: no stretching on any face, no repeats
 * between faces, and the pattern runs unbroken round the edges and across the pieces.
 */
export const STONE_COLOR = /* glsl */ `
vec3 bsStoneDx = dFdx(vMonoPos);
vec3 bsStoneDy = dFdy(vMonoPos);
float bsStonePixel = max(max(length(bsStoneDx), length(bsStoneDy)), 1e-5);
float bsStoneLevel = log2(min(${STONE.grainCells} / bsStonePixel, uGrainScale * ${STONE.finest}));
vec2 bsStoneFrequency = exp2(floor(bsStoneLevel)) * vec2(1.0, 2.0);
vec2 bsStoneBand = vec2(1.0 - fract(bsStoneLevel), fract(bsStoneLevel));
vec2 bsStoneHere = bsStoneFine(vMonoPos, bsStoneFrequency);
float bsStoneGrain = 2.0 * dot(mix(bsStoneHere, bsStoneSpeckle(vMonoPos, bsStoneFrequency), ${STONE.speckle}), bsStoneBand);
float bsStoneCloud = ${STONE.cloudWeights[0]} * bsNoise(vMonoPos * ${STONE.cloudScale[0]} + 17.0)
  + ${STONE.cloudWeights[1]} * bsNoise(vMonoPos * ${STONE.cloudScale[1]} + 5.0)
  + ${STONE.cloudWeights[2]} * bsNoise(vMonoPos * ${glsl(STONE.cloudScale[2])} + 31.0) - 0.5;
float bsStonePatch = smoothstep(${STONE.patchStart}, ${STONE.patchEnd}, bsNoise(vMonoPos * ${STONE.patchScale} + 41.0));
float bsStoneCluster = smoothstep(0.4, 0.65, bsNoise(vMonoPos * ${STONE.pitClusterScale} + 29.0));
float bsStonePits = max(
  bsStonePit(vMonoPos * ${glsl(STONE.pitScale[0])}, ${STONE.pitDensity[0]} * bsStoneCluster) * (1.0 - smoothstep(0.25, 0.5, ${glsl(STONE.pitScale[0])} * bsStonePixel)),
  bsStonePit(vMonoPos * ${glsl(STONE.pitScale[1])}, ${STONE.pitDensity[1]} * bsStoneCluster) * (1.0 - smoothstep(0.25, 0.5, ${glsl(STONE.pitScale[1])} * bsStonePixel)));
float bsStoneAmount = uGrainAmount * mix(1.0, ${STONE.paleShare}, uLightGround);
bsStonePits *= mix(1.0, ${STONE.palePits}, uLightGround);
float bsStoneEdge = 0.0;
#ifndef BS_WALL
if (uBevel > 0.0) {
  vec3 bsFace = abs(vMonoPos);
  float bsToEdge = 1.0 - (bsFace.x + bsFace.y + bsFace.z - max(bsFace.x, max(bsFace.y, bsFace.z)) - min(bsFace.x, min(bsFace.y, bsFace.z)));
  float bsChip = smoothstep(${STONE.chipStart}, ${STONE.chipEnd}, bsNoise(vMonoPos * ${glsl(STONE.chipScale)} + 53.0));
  bsStoneEdge = (1.0 - smoothstep(0.0, uBevel, bsToEdge)) * ${STONE.edgeTone}
    + (1.0 - smoothstep(uBevel, uBevel * 3.0, bsToEdge)) * bsChip * ${STONE.chipTone};
}
#endif
diffuseColor.rgb *= 1.0 + bsStoneAmount * (bsStoneGrain * ${STONE.grainTone} + bsStoneCloud * ${STONE.cloudTone} + bsStoneEdge - bsStonePits * ${STONE.pitTone});
`;

export const STONE_ROUGHNESS = /* glsl */ `
roughnessFactor = clamp(roughnessFactor + bsStoneAmount * (bsStonePits * 0.3 - bsStoneGrain * ${STONE.grainSheen} - bsStonePatch * ${STONE.patchSheen}), 0.04, 1.0);
`;

/** The bevel is shading only: the silhouette stays exact while the edge turns the light like a ground chamfer. */
const bevel = (target: string): string => /* glsl */ `
#ifndef BS_WALL
if (uBevel > 0.0) {
  vec3 bsCorner = max(abs(vMonoPos) - (1.0 - uBevel), 0.0) * sign(vMonoPos);
  if (dot(bsCorner, bsCorner) > 0.0) {
    vec3 bsBevelled = normalize(normalMatrix * bsCorner);
    if (dot(bsBevelled, ${target}) > ${STONE.bevelLimit}) ${target} = bsBevelled;
  }
}
#endif
`;

/** Relief from the grain's own height, differenced across the pixel (as three's bump mapping does for textures). */
export const STONE_NORMAL = /* glsl */ `
${bevel('normal')}
#ifndef BS_GLOW_PASS
{
  vec2 bsSlope = bsStoneBand / bsStoneFrequency * ${STONE.relief} * bsStoneAmount;
  float bsHx = dot(bsStoneFine(vMonoPos + bsStoneDx, bsStoneFrequency) - bsStoneHere, bsSlope);
  float bsHy = dot(bsStoneFine(vMonoPos + bsStoneDy, bsStoneFrequency) - bsStoneHere, bsSlope);
  vec3 bsSx = dFdx(-vViewPosition);
  vec3 bsSy = dFdy(-vViewPosition);
  vec3 bsR1 = cross(bsSy, normal);
  vec3 bsR2 = cross(normal, bsSx);
  float bsDet = dot(bsSx, bsR1);
  normal = normalize(abs(bsDet) * normal - sign(bsDet) * (bsHx * bsR1 + bsHy * bsR2));
}
#endif
`;

export const STONE_CLEARCOAT_NORMAL = /* glsl */ `
#ifdef USE_CLEARCOAT
${bevel('clearcoatNormal')}
#endif
`;
