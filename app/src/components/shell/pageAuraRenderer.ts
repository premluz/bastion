import { LIQUID_ORB_VERTEX_SHADER } from './liquidOrbShaders';
import { PAGE_AURA_FRAGMENT_SHADER } from './pageAuraShader';
import { compileShader, readCssColor } from './webglHelpers';

const KNOBS = [
  ['u_reach', '--page-aura-reach'],
  ['u_sides', '--page-aura-sides'],
  ['u_intensity', '--page-aura-intensity'],
  ['u_rays', '--page-aura-rays'],
  ['u_amplitude', '--page-aura-amplitude'],
  ['u_spread', '--page-aura-spread'],
] as const;

const COLORS = [
  '--page-aura-color-1',
  '--page-aura-color-2',
  '--page-aura-color-3',
  '--page-aura-color-4',
  '--page-aura-color-5',
] as const;

function readNumber(styles: CSSStyleDeclaration, name: string): number {
  const value = Number.parseFloat(styles.getPropertyValue(name));
  if (!Number.isFinite(value)) throw new Error(`PageAuraBeam: ${name} must be a number (theme/slide-submit.css).`);
  return value;
}

function createProgram(gl: WebGL2RenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, LIQUID_ORB_VERTEX_SHADER, 'PageAuraBeam');
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, PAGE_AURA_FRAGMENT_SHADER, 'PageAuraBeam');
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!program || !buffer) throw new Error('PageAuraBeam could not create its WebGL program.');
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`PageAuraBeam shader linking failed: ${gl.getProgramInfoLog(program) ?? 'unknown'}`);
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  return {
    program,
    dispose: () => {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}

function syncStyleUniforms(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  canvas: HTMLCanvasElement,
  parser: CanvasRenderingContext2D,
) {
  const styles = getComputedStyle(canvas);
  for (const [uniform, token] of KNOBS) {
    gl.uniform1f(gl.getUniformLocation(program, uniform), readNumber(styles, token));
  }
  const palette = COLORS.flatMap((token) => readCssColor(styles.getPropertyValue(token), parser));
  gl.uniform3fv(gl.getUniformLocation(program, 'u_colors'), palette);
  return {
    speed: readNumber(styles, '--page-aura-speed'),
    quality: readNumber(styles, '--page-aura-quality'),
  };
}

/** Mounts the animated inset page aura on `canvas`; returns a cleanup function, or null without WebGL2. */
export function mountPageAura(canvas: HTMLCanvasElement, animate: boolean): (() => void) | null {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const parser = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!parser) throw new Error('PageAuraBeam could not create a colour parser.');
  const { program, dispose } = createProgram(gl);
  const timeLocation = gl.getUniformLocation(program, 'u_time');
  const resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
  let settings = syncStyleUniforms(gl, program, canvas, parser);
  let clock = 0;
  let last = performance.now();
  let frame = 0;

  const resize = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2) * settings.quality;
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(resolutionLocation, Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight));
  };

  const paint = (now: number) => {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (animate) clock += dt * settings.speed;
    gl.uniform1f(timeLocation, clock);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (animate) frame = requestAnimationFrame(paint);
  };

  resize();
  paint(last);
  const sizes = new ResizeObserver(() => { resize(); if (!animate) paint(performance.now()); });
  sizes.observe(canvas);
  // Re-read colour tokens live when the active theme switches.
  const theme = new MutationObserver(() => {
    settings = syncStyleUniforms(gl, program, canvas, parser);
    resize();
    if (!animate) paint(performance.now());
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    theme.disconnect();
    dispose();
  };
}
