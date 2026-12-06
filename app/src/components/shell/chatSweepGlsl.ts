// Two parts of the chat sweep's fragment shader (chatSweepShader.ts), both brought back from Premlab's WashSweep, which
// began as a copy of this sweep and grew them (2026-12-03, direct request: plasma as on the cube, more light around).

/** Declares `plasma(p, t)`: `p` in screen widths on both axes, `t` in seconds; returns heat, 0 to 1. One field of warped
 *  noise over the whole screen, after the cube's own (monolith incandescenceShader.ts): masses of light drift, stretch
 *  and merge across the wash instead of each patch pulsing in place. Value noise, no texture. */
export const SWEEP_PLASMA_GLSL = `
float plasmaHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float plasmaNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float near = mix(mix(plasmaHash(i), plasmaHash(i + vec3(1.0, 0.0, 0.0)), f.x),
    mix(plasmaHash(i + vec3(0.0, 1.0, 0.0)), plasmaHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  float far = mix(mix(plasmaHash(i + vec3(0.0, 0.0, 1.0)), plasmaHash(i + vec3(1.0, 0.0, 1.0)), f.x),
    mix(plasmaHash(i + vec3(0.0, 1.0, 1.0)), plasmaHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(near, far, f.z);
}

float plasmaFbm(vec3 p) {
  return 0.78 * plasmaNoise(p) + 0.22 * plasmaNoise(p * 1.97 + 11.7);
}

float plasma(vec2 p, float t) {
  // Carried up with the wave and squeezed along its travel, so forms are drawn out into streams; the third axis is
  // time, so they change shape as they go and never loop.
  vec3 q = vec3(p.x * 2.6, (p.y - t * 0.22) * 1.7, t * 0.35);
  vec2 warp = vec2(plasmaFbm(q + vec3(0.0, t * 0.3, 0.0)), plasmaFbm(q + vec3(5.2, 1.3, -t * 0.24)));
  float field = plasmaFbm(vec3(q.xy * 0.9 + (warp - 0.5) * 1.6, q.z + t * 0.1));
  return smoothstep(0.3, 0.72, field);
}`;

/** Declares `walls(uv, along)`: with u_edge the wave is one closed object, the front on top and behind it a border of
 *  light on the screen's edges. The border is only a glow, brightest on the edge and fading inward under a hairline, its
 *  width read at the nearest point of the edge so it never pools away from it. Returns how far a point is outside the
 *  border's width (x), its place on the palette (y), the glow (z) and the hairline (w). After the wave (u_after 0 to 1)
 *  the border leaves the way the wave went, bottom first. */
export const SWEEP_WALLS_GLSL = `
// How wide the border is (x) and its hue (y) at a point of the edge: three fields drifting round at different speeds,
// so bulges of different sizes swell, travel and merge along it.
vec2 pool(vec2 p) {
  float drift = sin(p.y * 4.3 + u_time * 1.5 + 1.8 * sin(p.x * 3.1 - u_time * 1.1));
  float cross = sin(p.x * 5.7 - p.y * 3.9 - u_time * 1.3 + 1.0);
  float ripple = sin(p.x * 11.3 + p.y * 9.1 + u_time * 2.3 + 2.0 * cross);
  float swell = clamp(0.5 + 0.3 * drift + 0.22 * cross + 0.14 * ripple, 0.0, 1.0);
  return vec2(swell * swell, 0.5 + 0.5 * sin(p.x * 1.7 + p.y * 2.3 + u_time * 0.5 + 0.7 * drift));
}

// The outline's corner radius (screen widths); the glow's fall-off and body; the least share of its width the border
// keeps, so no stretch is dark; its share in the corners, so bulges do not pile up there.
const float CORNER_RADIUS = 0.06;
const float WALL_FALLOFF = 2.2;
const float WALL_BODY = 1.4;
const float WALL_FLOOR = 0.22;
const float WALL_CORNER = 0.75;

vec4 walls(vec2 uv, float along) {
  vec2 inward = min(uv, 1.0 - uv) * vec2(1.0, u_resolution.y / u_resolution.x);
  vec2 corner = max(CORNER_RADIUS - inward, 0.0);
  float fromEdge = corner.x * corner.y > 0.0 ? CORNER_RADIUS - length(corner) : min(inward.x, inward.y);
  float side = smoothstep(-u_edgeWidth, u_edgeWidth, inward.y - inward.x);
  vec2 here = mix(pool(vec2(uv.x, step(0.5, uv.y))), pool(vec2(step(0.5, uv.x), uv.y)), side);
  float awayFromCorner = smoothstep(0.04, 0.3, max(inward.x, inward.y));
  float width = u_edgeWidth * mix(WALL_FLOOR, 1.0, here.x) * mix(WALL_CORNER, 1.0, awayFromCorner);
  float tail = smoothstep(0.0, 0.3, along - mix(-0.35, 1.05, u_after));
  return vec4(width - fromEdge, here.y, exp(-WALL_FALLOFF * pow(max(fromEdge, 0.0) / width, WALL_BODY)) * tail,
    exp(-pow(min(inward.x, inward.y) / 0.005, 2.0)) * tail);
}`;
