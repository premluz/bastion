import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent, RefObject } from 'react';

export type SlidePhase = 'rest' | 'dragging' | 'armed';

/** Share of the track the knob must pass for a release to submit. */
const THRESHOLD = 0.92;
/** One arrow key's step, as a share of the track. */
const KEY_STEP = 0.25;
/** Holding Space or Enter slides the knob across in this long. */
const KEY_CHARGE_MS = 600;
const HOLD_KEYS = new Set([' ', 'Enter']);
const FORWARD_KEYS = new Set(['ArrowRight', 'ArrowUp', 'End']);
const BACK_KEYS = new Set(['ArrowLeft', 'ArrowDown']);
const HOME_KEYS = new Set(['Escape', 'Home']);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

interface Setup {
  /** Takes --slide-px (the knob's travel) and --slide-energy (0 to 1), written as the knob moves. */
  bar: RefObject<HTMLElement | null>;
  track: RefObject<HTMLElement | null>;
  /** The slide has been accepted: the knob takes no more input. */
  isLocked: boolean;
  /** Let go past the end. Returning false refuses it, and the knob goes home. */
  onSubmit: () => boolean;
}

interface Live { energy: number; travel: number; pointerId: number | null; downX: number; startPx: number; frame: number; isKeyHeld: boolean }

interface Context {
  live: Live;
  latest: RefObject<Setup>;
  show: (percent: number, phase: SlidePhase) => void;
}

/** The knob's moves: where it is (to CSS and to state), going home, and what a release does. */
function createKnob({ live, latest, show }: Context) {
  const measure = () => {
    const box = latest.current.track.current;
    live.travel = box ? Math.max(0, box.clientWidth - box.clientHeight) : 0;
  };
  const apply = (energy: number, phase?: SlidePhase) => {
    live.energy = energy;
    const bar = latest.current.bar.current;
    bar?.style.setProperty('--slide-px', `${(energy * live.travel).toFixed(1)}px`);
    bar?.style.setProperty('--slide-energy', energy.toFixed(3));
    show(Math.round(energy * 20) * 5, phase ?? (energy >= THRESHOLD ? 'armed' : 'dragging'));
  };
  const letGo = () => {
    cancelAnimationFrame(live.frame);
    Object.assign(live, { pointerId: null, isKeyHeld: false, frame: 0 });
  };
  const goHome = () => { letGo(); apply(0, 'rest'); };
  const settle = () => {
    if (live.energy < THRESHOLD) { goHome(); return; }
    letGo();
    apply(1, 'rest');
    if (!latest.current.onSubmit()) goHome();
  };
  const charge = () => {
    live.isKeyHeld = true;
    measure();
    cancelAnimationFrame(live.frame);
    let last = performance.now();
    const advance = (now: number) => {
      if (!live.isKeyHeld) return;
      const next = clamp(live.energy + (now - last) / KEY_CHARGE_MS);
      last = now;
      apply(next);
      if (next < 1) live.frame = requestAnimationFrame(advance);
    };
    live.frame = requestAnimationFrame(advance);
  };
  return { measure, apply, goHome, settle, charge };
}

type Knob = ReturnType<typeof createKnob>;

function keyHandlers({ live, latest }: Context, knob: Knob) {
  return {
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const { key } = event;
      if (latest.current.isLocked || !(HOME_KEYS.has(key) || FORWARD_KEYS.has(key) || BACK_KEYS.has(key) || HOLD_KEYS.has(key))) return;
      event.preventDefault();
      if (HOME_KEYS.has(key)) { knob.goHome(); return; }
      if (FORWARD_KEYS.has(key)) { knob.measure(); knob.apply(key === 'End' ? 1 : clamp(live.energy + KEY_STEP)); return; }
      if (BACK_KEYS.has(key)) {
        const next = clamp(live.energy - KEY_STEP);
        if (next <= 0) knob.goHome(); else knob.apply(next);
        return;
      }
      if (event.repeat) return;
      if (live.energy >= THRESHOLD && !live.isKeyHeld) knob.settle(); else knob.charge();
    },
    onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
      if (!HOLD_KEYS.has(event.key) || !live.isKeyHeld || latest.current.isLocked) return;
      event.preventDefault();
      knob.settle();
    },
  };
}

function pointerHandlers({ live, latest }: Context, knob: Knob) {
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (latest.current.isLocked || (event.pointerType === 'mouse' && event.button !== 0)) return;
      cancelAnimationFrame(live.frame);
      knob.measure();
      Object.assign(live, { pointerId: event.pointerId, downX: event.clientX, startPx: live.energy * live.travel });
      event.currentTarget.setPointerCapture(event.pointerId);
      knob.apply(live.energy);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (live.pointerId !== event.pointerId || latest.current.isLocked || live.travel === 0) return;
      knob.apply(clamp((live.startPx + event.clientX - live.downX) / live.travel));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => { if (live.pointerId === event.pointerId && !latest.current.isLocked) knob.settle(); },
    onPointerCancel: () => { if (!latest.current.isLocked) knob.goHome(); },
    onBlur: () => { if (!latest.current.isLocked) knob.goHome(); },
    onContextMenu: (event: MouseEvent<HTMLElement>) => event.preventDefault(),
  };
}

// The slider's input, after Premlab's slide-to-confirm: the knob follows the pointer exactly; arrows step it, End takes
// it to the end, holding Space or Enter slides it, and letting go past the threshold submits; Escape, a blur or a short
// slide send it home. The position goes to CSS as two variables on the bar, so a drag re-renders nothing but the phase.
export function useSlideInput(setup: Setup) {
  const [phase, setPhase] = useState<SlidePhase>('rest');
  const [percent, setPercent] = useState(0);
  const live = useRef<Live>({ energy: 0, travel: 0, pointerId: null, downX: 0, startPx: 0, frame: 0, isKeyHeld: false });
  const latest = useRef(setup);
  useEffect(() => { latest.current = setup; });
  useEffect(() => { const state = live.current; return () => cancelAnimationFrame(state.frame); }, []);
  const context: Context = { live: live.current, latest, show: (nextPercent, nextPhase) => { setPercent(nextPercent); setPhase(nextPhase); } };
  const knob = createKnob(context);
  return { phase, percent, handlers: { ...pointerHandlers(context, knob), ...keyHandlers(context, knob) }, reset: knob.goHome };
}
