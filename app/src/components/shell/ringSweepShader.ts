// After Premlab's ring-sweep shader, in WebGL2 like the chat sweep's: a ring of light round u_origin (buffer px, y up), a
// soft rim, a wake trailing inward and a fainter light further in, coloured from the rim inward by five theme colours.
export const RING_SWEEP_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform vec2 u_resolution, u_origin;
uniform float u_time, u_radius, u_band, u_life;
uniform float u_strength, u_wake, u_core, u_rim, u_wobble, u_hueSpread, u_vivid;
uniform vec3 u_colors[5];

vec3 ramp(float t) {
  float s = clamp(t, 0.0, 1.0) * 4.0;
  int i = int(min(floor(s), 3.0));
  return mix(u_colors[i], u_colors[i + 1], smoothstep(0.0, 1.0, s - float(i)));
}

void main() {
  vec2 p = v_uv * u_resolution - u_origin;
  float angle = atan(p.y, p.x);
  // Two slow waves round the rim, so it reads as liquid, not a compass line.
  float wobble = (sin(angle * 3.0 + u_time * 1.7) + 0.5 * sin(angle * 5.0 - u_time * 2.3 + 1.3)) * u_wobble * u_band;
  // Positive ahead of the rim (outside the ring), negative inside it.
  float d = length(p) - u_radius - wobble;
  float ahead = exp(-pow(max(d, 0.0) / (u_band * 0.55), 2.0));
  float behind = exp(-pow(min(d, 0.0) / (u_band * u_wake), 2.0));
  // A fainter light reaching three wakes further in, so the middle is clear again soon after the rim has left it.
  float core = d > 0.0 ? 0.0 : u_core * exp(-pow(d / (u_band * u_wake * 3.0), 2.0));
  float rim = exp(-pow(d / (u_band * 0.14), 2.0)) * u_rim;
  float depth = clamp(-d / (u_band * u_wake * 1.6), 0.0, 1.0);
  vec3 hue = ramp(depth + sin(angle + u_time * 0.8) * 0.25 * u_hueSpread);
  hue = clamp(mix(vec3(dot(hue, vec3(0.299, 0.587, 0.114))), hue, 1.0 + u_vivid), 0.0, 1.0);
  float alpha = clamp(max(max(d > 0.0 ? ahead : behind, core), rim), 0.0, 1.0) * u_life * u_strength;
  // Premultiplied: WebKit composites a canvas wrongly otherwise (liquidOrbRenderer.ts); with vivid, partly added as light.
  outColor = vec4(mix(hue, vec3(1.0), rim) * alpha, alpha * (1.0 - 0.5 * u_vivid));
}`;
