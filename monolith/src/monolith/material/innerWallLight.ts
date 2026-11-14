/** HDR radiance emitted by the actual cut faces; bloom may span the void, but geometry never does. */
export const INNER_WALL_RADIANCE = 4.2;

/**
 * An opened cut is a machined face, not a lit slab: the fill withdraws and the light that remains is drawn —
 * hairline traces running parallel to the face's outline, with a pulse travelling inward along them.
 */
export const WALL_TRACES = {
  /** Share of the steady fill an opened face keeps. */
  openFill: 0.02,
  spacing: 0.11, width: 0.035, reach: 0.32,
  pulseFrequency: 9, pulseSpeed: 1.6, pulseFocus: 6, rest: 0.3,
  whiteMix: 0.2, radiance: 3.2,
} as const;

export const INNER_WALL_LIGHT = /* glsl */ `
  // The steady source is independent of the travelling edge beam and never paints the outer skin.
  float bsInterior = mix(0.62, 1.0, bsDeep) * mix(0.55, 1.0, bsWallBeam(vMonoPos));
  float bsFill = mix(1.0, ${WALL_TRACES.openFill}, smoothstep(0.0, 0.5, uOpen));
  totalEmissiveRadiance += uAmber * uInnerWallGlow * ${INNER_WALL_RADIANCE} * bsInterior * bsClosed * uGlow * bsFill;
  float bsWallDepth = bsCutDistance(vMonoPos);
  float bsTraceAt = bsWallDepth / ${WALL_TRACES.spacing};
  float bsTraceBlur = fwidth(bsTraceAt);
  float bsTrace = 1.0 - smoothstep(${WALL_TRACES.width}, ${WALL_TRACES.width} + bsTraceBlur, abs(fract(bsTraceAt - 0.5) - 0.5));
  // Lines packed tighter than a pixel would moiré, so they fade instead.
  bsTrace *= (1.0 - smoothstep(0.25, 0.5, bsTraceBlur)) * exp(-bsWallDepth / ${WALL_TRACES.reach});
  float bsPulse = exp(-${WALL_TRACES.pulseFocus.toFixed(1)} * (1.0 - cos(bsWallDepth * ${WALL_TRACES.pulseFrequency.toFixed(1)} - uDrift * ${WALL_TRACES.pulseSpeed})));
  totalEmissiveRadiance += mix(uAmber, vec3(1.0), ${WALL_TRACES.whiteMix}) * uInnerWallGlow * ${WALL_TRACES.radiance}
    * bsTrace * mix(${WALL_TRACES.rest}, 1.0, bsPulse) * smoothstep(0.0, 0.5, uOpen) * uGlow;
`;
