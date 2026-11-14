/** Shared model-space phase makes adjoining openings agree, regardless of segment order or direction. */
export const SEAM_LIGHT = {
  direction: [0.73, 0.91, 0.57], frequency: 4.4, speed: 2,
  /** A travelling point, as shares of the distance between points: a sharp leading edge and a short tail behind it. */
  head: 0.04, tail: 0.22,
  ember: 0.4, peak: 3.8, activityGain: 0.63,
  hotWhiteMix: 0.7, hotThreshold: 0.45, hotPeak: 0.95,
  /** Share of a point's light that reaches the skin beside the seam: the points stay on the seams. */
  skinPoints: 0.12,
  lipRadius: 0.045, lipGain: 0.22, blendRadius: 0.12,
  wallWidth: 0.065, openWidth: 0.028, endFade: 0.08, openEmber: 0.1, closedWallEmber: 0.06,
} as const;

export const SEAM_LIGHT_HEADER = /* glsl */ `
uniform vec4 uSeamTuning;
// Signals, not swells: every point runs the same way through the cube, so adjoining seams agree where they meet.
vec3 bsSeamLight(vec3 opening, float points) {
  const vec3 bsDirection = vec3(${SEAM_LIGHT.direction.join(', ')});
  float phase = dot(opening, bsDirection) * ${SEAM_LIGHT.frequency} - uDrift * uSeamTuning.x * ${SEAM_LIGHT.speed.toFixed(1)};
  // 0 at a point; just above 0 ahead of it, just below 1 behind it.
  float along = fract(phase / 6.2831853);
  float focus = max(uSeamTuning.y, 1e-3);
  float head = along * focus / ${SEAM_LIGHT.head};
  float concentration = max(exp(-head * head), exp(-(1.0 - along) * focus / ${SEAM_LIGHT.tail}));
  float energy = ${SEAM_LIGHT.ember} * mix(1.0, ${SEAM_LIGHT.openEmber}, uOpen) + concentration * ${SEAM_LIGHT.peak} * uSeamTuning.z * points;
  vec3 color = mix(uAmber, mix(uAmber, vec3(1.0), ${SEAM_LIGHT.hotWhiteMix}), points * smoothstep(${SEAM_LIGHT.hotThreshold}, ${SEAM_LIGHT.hotPeak}, concentration));
  return color * energy * uGlow * uCore * uCutLight;
}

// Blend sources rather than switching at a nearest-segment bisector (which creates triangular light patches).
vec3 bsOpeningLight(vec3 p, float points) {
  vec3 light = vec3(0.0);
  float weight = 0.0;
  for (int i = 0; i < MAX_OPENINGS; i++) {
    if (i >= uSegCount) break;
    vec3 ab = uSegB[i] - uSegA[i];
    float t = clamp(dot(p - uSegA[i], ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
    vec3 q = uSegA[i] + ab * t;
    float w = exp(-length(p - q) / ${SEAM_LIGHT.blendRadius});
    float along = t * length(ab);
    float fadeLength = max(min(${SEAM_LIGHT.endFade}, length(ab) * 0.25), 1e-4);
    float ends = smoothstep(0.0, fadeLength, along) * smoothstep(0.0, fadeLength, length(ab) - along);
    light += bsSeamLight(q, points) * w * mix(1.0, ends, uOpen);
    weight += w;
  }
  return light / max(weight, 1e-8) * (1.0 + ${SEAM_LIGHT.activityGain} * bsEnergy(p));
}

vec3 bsOpeningLight(vec3 p) {
  return bsOpeningLight(p, 1.0);
}

// Normalizing overlapping sources must not cancel the beam's distance falloff on exposed cut faces.
float bsWallBeam(vec3 p) {
  float width = mix(${SEAM_LIGHT.wallWidth}, ${SEAM_LIGHT.openWidth}, uOpen) * uSeamTuning.w;
  float beam = exp(-pow(bsCutDistance(p) / width, 2.0));
  // Enclosed pale slots catch core light at depth; separated faces retain the travelling beam alone.
  float ember = ${SEAM_LIGHT.closedWallEmber} * uLightGround * (1.0 - uOpen);
  return mix(ember, 1.0, beam);
}

vec3 bsSeamLip(vec3 p, vec3 source) {
  float distance = bsCutDistance(p);
  float radius = (${SEAM_LIGHT.lipRadius} + uDiffusion * ${SEAM_LIGHT.lipRadius}) * mix(1.0, 0.35, uOpen);
  return source * exp(-distance / radius) * ${SEAM_LIGHT.lipGain} * uSpill;
}
`;
