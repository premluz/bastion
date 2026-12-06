/* The chat sweep's band (2026-10-31, direct request with a reference; reshaped 2026-11-06, direct request with glimm 0.4's
   frames and a phone recording: "closer to glimm, with parameters to play"). Derived from glimm's fragment shader: a dome
   rises from the bottom edge, a bright rim on its leading edge and a broad wash of colour behind it, magenta at the lead
   through yellow and green to cyan in the wake (since 2026-12-03 the accent's fire, as plasma, with a border of light on
   the screen's edges: chatSweepGlsl.ts). Every knob is a uniform read from a token (theme/chat-sweep.css), so it
   can be tuned live (ChatSweep.stories.tsx). Licence below.

   MIT License

   Copyright (c) 2026 Noman Ijaz - iamnoman.com

   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
   documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
   rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
   persons to whom the Software is furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
   Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
   WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
   COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
   OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */

import { SWEEP_PLASMA_GLSL, SWEEP_WALLS_GLSL } from './chatSweepGlsl';

/** The dome: an ellipse centred below the travel, rx in screen widths and ry in screen heights (the tokens). The band
 *  and the blur veil (ChatSweep.module.css) are both cut by it, at the centre this returns, so they never part. */
export function domeCentre(progress: number, domeX: number, domeY: number): number {
  // Start with the apex just under the bottom edge; end once the sides, lower than the apex, are past the top with the
  // wake behind them.
  const start = -0.1 - domeY;
  const sideRise = domeY * Math.sqrt(Math.max(0, 1 - (0.5 / domeX) ** 2));
  const end = 1.35 - sideRise;
  return start + progress * (end - start);
}

export const CHAT_SWEEP_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_progress;
uniform float u_centre;
uniform float u_strength;
uniform float u_width;
uniform float u_wake;
uniform float u_feather;
uniform float u_endStrength;
uniform float u_blob;
uniform float u_grow;
uniform float u_rim;
uniform float u_wave;
uniform float u_hueSpread;
uniform float u_plasma;
uniform float u_edge;
uniform float u_edgeWidth;
uniform float u_after;
uniform float u_vivid;
uniform vec2 u_dome;
uniform vec3 u_colors[5];
${SWEEP_PLASMA_GLSL}
${SWEEP_WALLS_GLSL}

// The palette as one smooth ramp: 0 is the leading edge, 1 the far end of the wake.
vec3 ramp(float t) {
  float s = clamp(t, 0.0, 1.0) * 4.0;
  int i = int(min(floor(s), 3.0));
  return mix(u_colors[i], u_colors[i + 1], smoothstep(0.0, 1.0, s - float(i)));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.y / u_resolution.x;
  // Two slow waves along the rim, so it reads as liquid, not a compass line.
  float wave = (sin(uv.x * 5.0 - u_time * 3.0) + 0.45 * sin(uv.x * 9.0 + u_time * 2.1 + 1.3)) * u_wave;
  // The arc is the top of the dome's ellipse, and every distance is measured straight up or down from it, so the wake
  // trails directly below the arc at each point across the screen: no ring as the ellipse's lower half rises, and no
  // stripes down the screen's sides (2026-11-06, both seen in frames).
  float across = (uv.x - 0.5) / u_dome.x;
  float arc = u_centre + u_dome.y * sqrt(max(1.0 - across * across, 0.0));
  // Distance from the arc, positive ahead of it, in screen widths so the band keeps its thickness on a tall screen.
  float underArc = (uv.y - arc - wave) * aspect;
  // The band widens as it travels, to u_grow times its first width at the top (2026-11-06, direct feedback: it should
  // expand as it goes).
  float w = u_width * mix(1.0, u_grow, u_progress);
  // One outline for everything that follows: the front alone, or (with u_edge) the front joined to the walls by a smooth
  // maximum, so the rim turns down the screen's sides in one rounded shoulder.
  vec4 wall = walls(uv, uv.y);
  float join = w * 0.6;
  float portal = 0.5 * (underArc + wall.x + sqrt((underArc - wall.x) * (underArc - wall.x) + join * join));
  float walled = step(0.0001, u_edge);
  float d = mix(underArc, portal, walled);
  float onWall = walled * smoothstep(-join, join, wall.x - underArc);

  // Plasma (2026-12-03, direct request: as on the cube): heat is where the field is lit. Ahead of the front the light
  // reaches further where it is hot, so tongues lick out of the rim; the arc itself, which the masks follow, does not move.
  float heat = u_plasma > 0.0 ? plasma(vec2(uv.x, uv.y * aspect), u_time) : 0.5;
  // Ahead the light falls off over u_feather band widths (soft, 2026-11-06, direct feedback: the edge was too sharp);
  // behind, the wash runs on for u_wake band widths.
  float ahead = exp(-pow(max(d, 0.0) / (w * u_feather * mix(1.0, 0.4 + 1.2 * heat, u_plasma)), 2.0));
  float behind = exp(-pow(min(d, 0.0) / (w * u_wake), 2.0));
  // On the walls the wash is the border's glow alone: nothing is drawn away from the edge.
  float wash = mix(d > 0.0 ? ahead : behind, wall.z, onWall);
  // The rim is a glow along the leading edge, not a line: a third of the band wide. Down the sides it is the hairline.
  float rim = mix(exp(-pow(d / (w * 0.33), 2.0)) * u_rim, wall.w * 0.6, onWall);

  // Slow drifting clouds across the wash (2026-11-06, direct feedback with a reference: diffuse blobs, not a stripe): two
  // interfering sine fields, so patches thin and thicken as the band moves; with u_plasma, the plasma's own masses.
  // u_blob 0 is a plain band.
  float cloud = 0.5 + 0.25 * sin(uv.x * 3.1 + u_time * 0.7 + sin(uv.y * 2.3 - u_time * 0.5) * 1.7)
    + 0.25 * sin(uv.x * 5.3 - uv.y * 1.9 - u_time * 0.4);
  cloud = mix(cloud, heat, u_plasma);
  float clouds = mix(1.0, cloud, u_blob);

  // Hue: by depth into the wake, drifting across the dome and with the clouds, so the colours pool rather than stripe.
  // Hot plasma burns toward the leading colours whatever its depth; on the walls the hue is the edge's own.
  float depth = clamp(-d / (w * u_wake * 1.6), 0.0, 1.0);
  float t = depth + (uv.x - 0.5) * u_hueSpread + (cloud - 0.5) * u_blob * 0.5 + sin(u_time * 0.6) * 0.04;
  t = mix(t - (heat - 0.5) * 0.7 * u_plasma, wall.y, onWall * 0.85);
  // Vivid: more saturated, and (below) partly added to the screen as light instead of laid over it as paint.
  vec3 hue = ramp(t);
  hue = clamp(mix(vec3(dot(hue, vec3(0.299, 0.587, 0.114))), hue, 1.0 + u_vivid), 0.0, 1.0);
  vec3 col = mix(hue, vec3(1.0), rim);

  // Strong from the start, dissolving as it travels down to u_endStrength (the reference: it starts strong and fades
  // as it goes); only the first moment ramps in, so it never pops in at strength. The walls outlive the front: their
  // own tail takes them.
  float arrive = smoothstep(0.0, 0.08, u_progress);
  float life = arrive * mix(1.0, u_endStrength, smoothstep(0.0, 1.0, u_progress));
  float alpha = clamp(max(wash, rim) * clouds, 0.0, 1.0) * mix(life, arrive * u_edge, onWall) * u_strength;
  // Premultiplied: WebKit composites a canvas wrongly otherwise (liquidOrbRenderer.ts).
  outColor = vec4(col * alpha, alpha * (1.0 - 0.5 * u_vivid));
}`;
