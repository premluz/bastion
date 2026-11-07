import { CHAT_SWEEP_FRAGMENT_SHADER, domeCentre } from './chatSweepShader';
import { cssDurationMs } from './cssDuration';
import { LIQUID_ORB_VERTEX_SHADER } from './liquidOrbShaders';
import { compileShader, readCssColor } from './webglHelpers';

export interface ChatSweep { finished: Promise<void>; cancel: () => void }

// Device pixels: the band is soft and wide, so a capped ratio costs nothing visible (the liquid orb's own cap).
const MAX_PIXEL_RATIO = 1.5;

// The knobs (theme/chat-sweep.css), each a plain number, by the uniform that takes it.
const NUMBER_KNOBS = [
  ['u_strength', '--chat-sweep-strength'], ['u_width', '--chat-sweep-width'], ['u_wake', '--chat-sweep-wake'],
  ['u_feather', '--chat-sweep-feather'], ['u_endStrength', '--chat-sweep-end-strength'], ['u_blob', '--chat-sweep-blob'],
  ['u_grow', '--chat-sweep-grow'],
  ['u_rim', '--chat-sweep-rim'], ['u_wave', '--chat-sweep-wave'], ['u_hueSpread', '--chat-sweep-hue-spread'],
] as const;
const COLOR_KNOBS = ['--chat-sweep-color-1', '--chat-sweep-color-2', '--chat-sweep-color-3', '--chat-sweep-color-4', '--chat-sweep-color-5'] as const;

function readNumber(styles: CSSStyleDeclaration, name: string) {
  const value = Number.parseFloat(styles.getPropertyValue(name));
  if (!Number.isFinite(value)) throw new Error(`Chat sweep: ${name} must be a number (theme/chat-sweep.css).`);
  return value;
}

function readEase(canvas: HTMLCanvasElement, name: string) {
  const ease = getComputedStyle(canvas).getPropertyValue(name).trim();
  if (!ease) throw new Error(`Chat sweep: ${name} is not set (theme/chat-sweep.css).`);
  return ease;
}

/** One sweep across `canvas`: the dome rises on the token's duration and curve, then the canvas fades out. Each frame the
 *  dome's centre is also set on `veil` (--chat-sweep-centre), whose blur is cut by the same dome. Returns null where
 *  WebGL2 is unavailable; the sweep is decoration, so the caller simply shows none. */
export function playChatSweep(canvas: HTMLCanvasElement, veil: HTMLElement): ChatSweep | null {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const vertex = compileShader(gl, gl.VERTEX_SHADER, LIQUID_ORB_VERTEX_SHADER, 'Chat sweep');
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, CHAT_SWEEP_FRAGMENT_SHADER, 'Chat sweep');
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!program || !buffer) throw new Error('Chat sweep could not create its program.');
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Chat sweep shader linking failed: ${gl.getProgramInfoLog(program) ?? 'unknown'}`);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const bounds = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  canvas.width = Math.max(1, Math.floor(bounds.width * ratio));
  canvas.height = Math.max(1, Math.floor(bounds.height * ratio));
  gl.viewport(0, 0, canvas.width, canvas.height);

  const styles = getComputedStyle(canvas);
  const parser = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!parser) throw new Error('Chat sweep could not create a colour parser.');
  gl.uniform3fv(gl.getUniformLocation(program, 'u_colors'), COLOR_KNOBS.flatMap((token) => readCssColor(styles.getPropertyValue(token), parser)));
  for (const [uniform, token] of NUMBER_KNOBS) gl.uniform1f(gl.getUniformLocation(program, uniform), readNumber(styles, token));
  const domeX = readNumber(styles, '--chat-sweep-dome-x');
  const domeY = readNumber(styles, '--chat-sweep-dome-y');
  gl.uniform2f(gl.getUniformLocation(program, 'u_dome'), domeX, domeY);
  // No blur and no dim: the veil would only cost a full-screen layer redrawn each frame, so it is not shown at all.
  const veilShows = readNumber(styles, '--chat-sweep-blur') > 0 || readNumber(styles, '--chat-sweep-dim') > 0;
  veil.hidden = !veilShows;
  gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), canvas.width, canvas.height);
  const time = gl.getUniformLocation(program, 'u_time');
  const progress = gl.getUniformLocation(program, 'u_progress');
  const centre = gl.getUniformLocation(program, 'u_centre');

  // The curve is a CSS token: an empty animation with its timing is read for the eased progress each frame.
  const travel = canvas.animate([], { duration: cssDurationMs('--chat-sweep-duration'), easing: readEase(canvas, '--chat-sweep-ease'), fill: 'forwards' });
  const start = performance.now();
  let frame = requestAnimationFrame(function draw(now) {
    gl.uniform1f(time, (now - start) / 1000);
    const eased = Number(travel.effect?.getComputedTiming().progress ?? 1);
    const at = domeCentre(eased, domeX, domeY);
    gl.uniform1f(progress, eased);
    gl.uniform1f(centre, at);
    if (veilShows) veil.style.setProperty('--chat-sweep-centre', String(at));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    frame = requestAnimationFrame(draw);
  });
  let fade: Animation | undefined;
  const dispose = () => {
    cancelAnimationFrame(frame);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
  };
  const finished = travel.finished
    .then(() => (fade = canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: cssDurationMs('--chat-sweep-fade'), easing: readEase(canvas, '--chat-sweep-fade-ease'), fill: 'forwards' })).finished)
    .then(() => undefined)
    .finally(dispose);
  return { finished, cancel: () => { travel.cancel(); fade?.cancel(); } };
}
