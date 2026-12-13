import { LIQUID_ORB_VERTEX_SHADER } from './liquidOrbShaders';
import type { RingLens } from './ringLens';
import type { RingWake } from './ringWake';
import { ringAt, type Point } from './ringSweepGeometry';
import { RING_SWEEP_FRAGMENT_SHADER } from './ringSweepShader';
import { compileShader, readCssColor } from './webglHelpers';

export interface RingSweepPlay { finished: Promise<void>; cancel: () => void }

/** What a ring drives besides its own canvas: the screen it brings (clipped to it), the blur inside its rim, the lens. */
export interface RingSweepHost {
  canvas: HTMLCanvasElement;
  outgoing: HTMLElement;
  incoming: HTMLElement;
  aura: HTMLElement;
  veil: HTMLElement;
  screens: HTMLElement;
  lens: RingLens | null;
  wake: RingWake;
}

const KNOBS = [['u_strength', '--ring-sweep-strength'], ['u_wake', '--ring-sweep-wake'], ['u_core', '--ring-sweep-core'],
  ['u_rim', '--ring-sweep-rim'], ['u_wobble', '--ring-sweep-wobble'], ['u_hueSpread', '--ring-sweep-hue-spread'], ['u_vivid', '--ring-sweep-vivid']] as const;
const COLORS = ['--ring-sweep-color-1', '--ring-sweep-color-2', '--ring-sweep-color-3', '--ring-sweep-color-4', '--ring-sweep-color-5'] as const;
/** Written on the clipped screen and the veil each frame: the ring's centre and radius in their own px, its band, its life. */
const VARS = ['--ring-sweep-x', '--ring-sweep-y', '--ring-sweep-r', '--ring-sweep-band', '--ring-sweep-life'] as const;

function readNumber(styles: CSSStyleDeclaration, name: string) {
  const value = Number.parseFloat(styles.getPropertyValue(name));
  if (!Number.isFinite(value)) throw new Error(`Ring sweep: ${name} must be a number (theme/slide-submit.css).`);
  return value;
}

function readMs(styles: CSSStyleDeclaration, name: string) {
  const raw = styles.getPropertyValue(name).trim();
  const ms = raw.endsWith('ms') ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) throw new Error(`Ring sweep: ${name} is not a duration: "${raw}" (theme/slide-submit.css).`);
  return ms;
}

function createProgram(gl: WebGL2RenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, LIQUID_ORB_VERTEX_SHADER, 'Ring sweep');
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, RING_SWEEP_FRAGMENT_SHADER, 'Ring sweep');
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!program || !buffer) throw new Error('Ring sweep could not create its program.');
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Ring sweep shader linking failed: ${gl.getProgramInfoLog(program) ?? 'unknown'}`);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  return { program, dispose: () => { gl.deleteBuffer(buffer); gl.deleteProgram(program); gl.deleteShader(vertex); gl.deleteShader(fragment); } };
}

/** Where `at` (window px) falls in an element's own box. */
const within = (element: Element, at: Point): Point => { const box = element.getBoundingClientRect(); return { x: at.x - box.left, y: at.y - box.top }; };

/** Sizes the buffer and sets every knob and colour once, from the canvas's own computed tokens. */
function configure(gl: WebGL2RenderingContext, program: WebGLProgram, canvas: HTMLCanvasElement, styles: CSSStyleDeclaration) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2) * readNumber(styles, '--ring-sweep-quality');
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), canvas.width, canvas.height);
  for (const [uniform, token] of KNOBS) gl.uniform1f(gl.getUniformLocation(program, uniform), readNumber(styles, token));
  const parser = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!parser) throw new Error('Ring sweep could not create a colour parser.');
  gl.uniform3fv(gl.getUniformLocation(program, 'u_colors'), COLORS.flatMap((token) => readCssColor(styles.getPropertyValue(token), parser)));
  return canvas.width / Math.max(1, canvas.clientWidth);
}

// One ring from `at` (window px) over the host's canvas, after Premlab's ring sweep: the light is drawn by the shader, the
// incoming screen is clipped to the ring, the veil's blur rides inside the rim and the lens bends what the rim crosses.
// Returns null where WebGL2 is unavailable; the caller then swaps the screens at once.
export function playRingSweep(host: RingSweepHost, at: Point): RingSweepPlay | null {
  const { canvas, outgoing, incoming, aura, veil, screens, lens, wake } = host;
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const { program, dispose } = createProgram(gl);
  const styles = getComputedStyle(canvas);
  const scale = configure(gl, program, canvas, styles);
  const origin = within(canvas, at);
  const box = { width: canvas.clientWidth, height: canvas.clientHeight };
  const shape = { width: readNumber(styles, '--ring-sweep-width'), grow: readNumber(styles, '--ring-sweep-grow'), fade: readNumber(styles, '--ring-sweep-fade') };
  const pull = readNumber(styles, '--ring-sweep-pull');
  // The buffer's y runs up, the box's down.
  gl.uniform2f(gl.getUniformLocation(program, 'u_origin'), origin.x * scale, canvas.height - origin.y * scale);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [time, radiusAt, bandAt, lifeAt] = [uniform('u_time'), uniform('u_radius'), uniform('u_band'), uniform('u_life')];
  const places = [[outgoing, within(outgoing, at)], [incoming, within(incoming, at)], [aura, within(aura, at)], [veil, within(veil, at)]] as const;
  const screensOrigin = within(screens, at);
  const travel = canvas.animate([], { duration: readMs(styles, '--ring-sweep-duration'), easing: styles.getPropertyValue('--ring-sweep-ease').trim(), fill: 'forwards' });
  const start = performance.now();
  let frame = requestAnimationFrame(function draw(now) {
    const ring = ringAt(Number(travel.effect?.getComputedTiming().progress ?? 1), box, origin, shape);
    gl.uniform1f(time, (now - start) / 1000);
    gl.uniform1f(radiusAt, ring.radius * scale);
    gl.uniform1f(bandAt, ring.band * scale);
    gl.uniform1f(lifeAt, ring.life);
    for (const [element, point] of places) {
      [point.x, point.y, ring.radius, ring.band].forEach((value, index) => element.style.setProperty(VARS[index] ?? '', `${value.toFixed(1)}px`));
      element.style.setProperty('--ring-sweep-life', ring.life.toFixed(3));
    }
    wake.reach(ring.radius);
    // Eased in over the first band's width: a ring smaller than its own bend would fold the picture.
    lens?.place(screensOrigin, ring.radius, pull * ring.life * Math.min(1, ring.radius / Math.max(1, ring.band)));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    frame = requestAnimationFrame(draw);
  });
  const settle = () => {
    cancelAnimationFrame(frame);
    for (const [element] of places) for (const name of VARS) element.style.removeProperty(name);
    dispose();
  };
  return { finished: travel.finished.then(() => undefined).finally(settle), cancel: () => travel.cancel() };
}
