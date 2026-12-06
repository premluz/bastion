import { useEffect, useRef, useState, type ReactNode } from 'react';
import { prefersReducedMotion } from '../trail/reducedMotion';
import { createPool, drawPool, emit, MAX_PARTICLES, owedFor, step, type DustSettings } from './particleDust';
import styles from './ParticleDissolve.module.css';

interface Parts { root: HTMLElement; content: HTMLElement; canvas: HTMLCanvasElement }

const FRONT_VAR = '--dust-front';
const SOFT_VAR = '--dust-soft';
const MAX_PIXEL_RATIO = 2;
/** The longest step the dust takes in one frame, in seconds, so a stalled frame does not fling it. */
const MAX_STEP = 0.05;
const SECOND_MS = 1000;

function readNumber(element: Element, name: string): number {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(name));
  if (Number.isNaN(value)) throw new Error(`ParticleDissolve: ${name} is not a number on its element.`);
  return value;
}

function readColours(canvas: HTMLCanvasElement): string[] {
  const style = getComputedStyle(canvas);
  return [style.color, style.color, style.outlineColor, style.textDecorationColor];
}

/** Draws the dust the front (the stylesheet's animated --dust-front) owes as it sweeps; `finish` once it has swept and the
 *  last speck has faded. One layout read per sweep, none per frame. Returns the cancel. */
function runDust(parts: Parts, settings: DustSettings, finish: () => void): () => void {
  const context = parts.canvas.getContext('2d');
  if (context === null) throw new Error('ParticleDissolve: the canvas has no 2D context, so the banner cannot turn to dust.');
  const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const box = { width: parts.root.offsetWidth, height: parts.root.offsetHeight };
  const room = (parts.canvas.offsetWidth - box.width) / 2;
  parts.canvas.width = Math.round(parts.canvas.offsetWidth * ratio);
  parts.canvas.height = Math.round(parts.canvas.offsetHeight * ratio);
  const soft = readNumber(parts.root, SOFT_VAR);
  const colours = readColours(parts.canvas);
  const pool = createPool(MAX_PARTICLES);
  let front = 0;
  let owed = 0;
  let start: number | null = null;
  let previous: number | null = null;
  let request = 0;
  const tick = (now: number) => {
    start ??= now;
    const dt = previous === null ? 0 : Math.min(MAX_STEP, (now - previous) / SECOND_MS);
    previous = now;
    const next = readNumber(parts.content, FRONT_VAR);
    owed += owedFor(box, soft, settings.density, next - front);
    emit(pool, settings, box, soft, room, next, Math.floor(owed), colours.length);
    owed -= Math.floor(owed);
    front = next;
    step(pool, settings, (now - start) / SECOND_MS, dt);
    drawPool(context, pool, colours, settings.opacity, ratio);
    if (front >= 1 && pool.count === 0) { finish(); return; }
    request = requestAnimationFrame(tick);
  };
  request = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(request); context.clearRect(0, 0, parts.canvas.width, parts.canvas.height); };
}

export interface ParticleDissolveProps {
  /** Set, the element turns to dust once; `onDone` follows when the sweep and its dust have finished. */
  dissolved: boolean;
  settings: DustSettings;
  onDone: () => void;
  children: ReactNode;
}

/** Wraps an element and turns it to dust (Premlab's particle-dissolve, 2026-12-06): a front sweeps from the left, the
 *  element vanishing behind it as dust lifts away. It keeps its place in the layout; gone, it is hidden and inert. Under
 *  reduced motion it goes at once. data-phase: solid | dissolving | gone. */
export function ParticleDissolve({ dissolved, settings, onDone, children }: ParticleDissolveProps) {
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const live = useRef(settings);
  live.current = settings;
  const [isGone, setIsGone] = useState(false);
  if (!dissolved && isGone) setIsGone(false);
  useEffect(() => {
    if (!dissolved) return undefined;
    const finish = () => { setIsGone(true); done.current(); };
    if (prefersReducedMotion()) {
      const frame = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(frame);
    }
    if (root.current === null || content.current === null || canvas.current === null) throw new Error('ParticleDissolve: dissolved before it mounted.');
    return runDust({ root: root.current, content: content.current, canvas: canvas.current }, live.current, finish);
  }, [dissolved]);
  const phase = !dissolved ? 'solid' : isGone ? 'gone' : 'dissolving';
  return <div ref={root} data-phase={phase} className={styles.root}>
    <div ref={content} className={styles.content} inert={phase !== 'solid'}>{children}</div>
    <canvas ref={canvas} aria-hidden="true" className={styles.canvas} />
  </div>;
}
