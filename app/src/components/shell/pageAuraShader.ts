// Full-page inset edge glow, adapted from Premlab's AuraBeam (mode="inset", edge="bottom"): deepest along the bottom
// edge with a white-hot core, thinning cleanly up the sides and faint along the top, drifting with smooth value noise.
export const PAGE_AURA_FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_reach;
uniform float u_rays;
uniform float u_amplitude;
uniform float u_spread;
uniform float u_intensity;
uniform float u_sides;
uniform vec3 u_colors[5];

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

vec3 palette(float x) {
  float s = fract(x) * 5.0;
  vec3 a = mix(u_colors[0], u_colors[1], smoothstep(0.0, 1.0, s));
  a = mix(a, u_colors[2], smoothstep(1.0, 2.0, s));
  a = mix(a, u_colors[3], smoothstep(2.0, 3.0, s));
  a = mix(a, u_colors[4], smoothstep(3.0, 4.0, s));
  return mix(a, u_colors[0], smoothstep(4.0, 5.0, s));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float x = (uv.x - 0.5) * aspect;
  float n = noise(vec2(x * u_rays * 0.35 + u_time * 0.2, u_time * 0.12));
  float depth = u_reach * (0.75 + u_amplitude * 0.6 * (n - 0.5));
  float across = mix(0.55, 1.0, exp(-pow(x / (u_spread * aspect * 0.45), 2.0)));
  float near = exp(-uv.y / max(depth * 0.3, 0.001)) * across;
  float wall = max(u_reach * 0.16, 0.001);
  float walls = (exp(-uv.x * aspect / wall) + exp(-(1.0 - uv.x) * aspect / wall)) * u_sides * (1.0 - 0.7 * uv.y);
  float far = exp(-(1.0 - uv.y) / (wall * 0.5)) * u_sides * 0.3;
  float streaks = 0.75 + 0.25 * noise(vec2(x * u_rays * 1.7, u_time * 0.3));
  float value = clamp(1.0 - exp(-(near + walls + far) * streaks * u_intensity * 1.2), 0.0, 1.0);
  float hot = exp(-uv.y / max(depth * 0.1, 0.001)) * across * 0.35;
  vec3 colour = mix(palette(uv.x * 0.25 + uv.y * 0.15 + u_time * 0.02), vec3(1.0), clamp(hot * 0.7, 0.0, 1.0));
  colour += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  fragColor = vec4(colour * value, value);
}
`;
