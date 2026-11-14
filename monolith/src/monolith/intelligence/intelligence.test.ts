import type { MonolithSignals } from './driver';
import { MODES } from './styles';
import { describe, expect, it } from 'vitest';
import { lightState } from '../assembly/timeline';
import { buildMonolith } from '../geometry/buildMonolith';
import { length, sub } from '../geometry/vec';
import { VARIANTS } from '../variants';
import { formationTurn, releaseThenAssemble } from '../assembly/shapeToShape';
import { IntelligenceDriver } from './driver';
import { intelligenceField, MAX_MOTES, type IntelligenceParams } from './field';

const PARAMS: IntelligenceParams = { activity: 0.25, flowSpeed: 0.18, impulse: 0.4, mode: 'thinking', style: 'currents' };
const STYLES_UNDER_TEST = ['drift', 'currents', 'convection', 'synapse'] as const;

describe.each(VARIANTS.map((v) => [v.name, v] as const))('%s intelligence', (_name, variant) => {
  const model = buildMonolith(variant, { cutWidth: 0.034, bevel: 0.008 });

  it('finds interior junctions on real cut walls and a core among them', () => {
    const { junctions, core } = model.junctions;
    expect(junctions.length).toBeGreaterThanOrEqual(2);
    for (const j of [...junctions, core]) expect(Math.max(...j.map(Math.abs))).toBeLessThan(0.9);
  });

  it('moves its energy continuously — no jumps between neighbouring instants', () => {
    for (let c = 0; c < 40; c += 0.37) {
      const params = { ...PARAMS, style: STYLES_UNDER_TEST[Math.floor(c) % STYLES_UNDER_TEST.length] ?? 'drift' };
      const a = intelligenceField(model.junctions, c, c, params);
      const b = intelligenceField(model.junctions, c + 0.002, c + 0.002, params);
      expect(a.motes).toHaveLength(MAX_MOTES);
      a.motes.forEach((m, k) => {
        const next = b.motes[k];
        if (next === undefined) throw new Error('mote missing');
        expect(length(sub(m.position, next.position))).toBeLessThan(0.02);
        expect(Math.abs(m.strength - next.strength)).toBeLessThan(0.02);
      });
    }
  });
});

describe('assembly light', () => {
  it('reveals from the core outward and is fully revealed once assembled', () => {
    let previous = -1;
    for (let t = 0; t <= 1; t += 0.01) {
      const reveal = lightState(t).reveal;
      expect(reveal).toBeGreaterThanOrEqual(previous);
      previous = reveal;
    }
    expect(lightState(0).reveal).toBeLessThan(0);
    expect(lightState(1).reveal).toBeGreaterThan(3);
  });
});

describe('shape to shape', () => {
  it('starts and ends assembled, apart in between, with no jumps', () => {
    expect(releaseThenAssemble(0)).toBe(1);
    expect(releaseThenAssemble(1)).toBe(1);
    expect(Math.min(...Array.from({ length: 101 }, (_, i) => releaseThenAssemble(i / 100)))).toBe(0);
    for (let p = 0; p < 1; p += 0.001) {
      expect(Math.abs(releaseThenAssemble(p + 0.001) - releaseThenAssemble(p))).toBeLessThan(0.02);
    }
  });

  it('eases the formation a few degrees aside and back, arriving as it started', () => {
    expect(formationTurn(0)).toBe(0);
    expect(formationTurn(1)).toBeCloseTo(0);
    const widest = Math.max(...Array.from({ length: 101 }, (_, i) => Math.abs(formationTurn(i / 100))));
    expect(widest).toBeGreaterThan(0.1);
    expect(widest).toBeLessThan(Math.PI / 6);
  });
});

describe('calm motion', () => {
  it('never flashes: assembly light changes smoothly at every step', () => {
    const step = 0.002;
    for (let t = 0; t < 1; t += step) {
      const a = lightState(t);
      const b = lightState(t + step);
      expect(Math.abs(b.glow - a.glow)).toBeLessThan(0.02);
      expect(Math.abs(b.coreEmphasis - a.coreEmphasis)).toBeLessThan(0.02);
      expect(Math.abs(b.reveal - a.reveal)).toBeLessThan(0.05);
    }
  });

  it('never goes dark: the inner light holds an ember through the whole sequence', () => {
    for (let p = 0; p <= 1; p += 0.005) expect(lightState(releaseThenAssemble(p)).glow).toBeGreaterThanOrEqual(0.45);
  });
});

describe('eased look', () => {
  const settled: IntelligenceParams = { activity: 0.25, flowSpeed: 0.18, impulse: 0.4, mode: 'dormant', style: 'drift' };
  const model = buildMonolith(VARIANTS[0]!, { cutWidth: 0.034, bevel: 0.008 });

  it('changing mode, style and glow character moves values gradually, never in one step', () => {
    const target: IntelligenceParams = { ...settled, mode: 'thinking', style: 'synapse' };
    const read = (d: IntelligenceDriver): number[] => {
      const f = d.field(model.junctions, target);
      return [f.incandescence, f.exterior, f.contrast, f.veil, f.stretch, f.plasmaScale, f.moteSpread];
    };
    const run = (frames: number): { start: number[]; end: number[]; steps: number[][] } => {
      const d = new IntelligenceDriver(settled, 0);
      const start = read(d);
      const steps: number[][] = [];
      let last = start;
      for (let i = 0; i < frames; i += 1) {
        d.step(1 / 60, target, 0.8, false);
        const now = read(d);
        steps.push(now.map((v, k) => Math.abs(v - (last[k] ?? 0))));
        last = now;
      }
      return { start, end: last, steps };
    };
    const { start, end, steps } = run(600);
    start.forEach((from, k) => {
      const travel = Math.abs((end[k] ?? 0) - from);
      if (travel < 1e-6) return;
      const largestShare = Math.max(...steps.map((step) => (step[k] ?? 0) / travel));
      expect(largestShare, `value ${k}`).toBeLessThan(0.05);
    });
    expect(end[0]).toBeCloseTo(0.8, 2);
    expect(end[2]).toBeCloseTo(MODES.thinking.contrast, 2);
  });

  it('keeps the flow clock continuous when the tempo changes', () => {
    const driver = new IntelligenceDriver(settled, 0);
    const target: IntelligenceParams = { ...settled, mode: 'thinking' };
    let last = driver.field(model.junctions, settled).drift;
    for (let i = 0; i < 240; i += 1) {
      driver.step(1 / 60, target, 0, false);
      const drift = driver.field(model.junctions, target).drift;
      expect(drift - last).toBeLessThan(0.1);
      expect(drift).toBeGreaterThanOrEqual(last);
      last = drift;
    }
  });

  it('does not play a transition on mount', () => {
    const target: IntelligenceParams = { ...settled, mode: 'thinking', style: 'currents' };
    const driver = new IntelligenceDriver(target, 0.7);
    expect(driver.field(model.junctions, target).incandescence).toBeCloseTo(0.7, 6);
  });
});

describe('states that differ by behaviour', () => {
  const base: IntelligenceParams = { activity: 0.25, flowSpeed: 0.18, impulse: 0.4, mode: 'dormant', style: 'currents' };
  const model = buildMonolith(VARIANTS[0]!, { cutWidth: 0.034, bevel: 0.008 });
  const quiet = (reducedMotion = false): MonolithSignals => ({ moment: null, count: 0, reducedMotion });
  const run = (params: IntelligenceParams, seconds: number, signals = quiet(), driver = new IntelligenceDriver(params, 0)) =>
    Array.from({ length: Math.round(seconds * 60) }, () => {
      driver.step(1 / 60, params, 0, false, signals);
      return driver.field(model.junctions, params);
    });
  const span = (values: number[]): number => Math.max(...values) - Math.min(...values);

  it('present holds still; listening breathes above it; attention is a brief beacon on a low ember', () => {
    const present = run(base, 6).map((f) => f.glow);
    expect(span(present)).toBeCloseTo(0, 6);
    const listening = run({ ...base, mode: 'awakening' }, 6).map((f) => f.glow);
    expect(Math.min(...listening)).toBeGreaterThan(Math.max(...present));
    expect(span(listening)).toBeGreaterThan(0.2);
    const attention = run({ ...base, mode: 'attention' }, 6).map((f) => f.glow);
    const floor = Math.min(...attention);
    expect(floor).toBeGreaterThan(Math.max(...present));
    expect(floor).toBeLessThan(Math.min(...listening));
    // A beacon, not a breath: most of the time it rests near its floor.
    expect(attention.filter((g) => g < floor * 1.1).length / attention.length).toBeGreaterThan(0.6);
  });

  it('thinking travels along the seams without ripples; responding sends front after front out from the core', () => {
    const thinking = run({ ...base, mode: 'thinking' }, 4);
    expect(Math.max(...thinking.map((f) => f.impulseStrength))).toBe(0);
    const responding = run({ ...base, mode: 'responding' }, 4);
    const starts = responding.filter((f, i) => i > 0 && f.impulseRadius < (responding[i - 1]?.impulseRadius ?? 0)).length;
    expect(starts).toBeGreaterThanOrEqual(2);
    expect(Math.max(...responding.map((f) => f.impulseStrength))).toBeGreaterThan(1);
  });

  it('reduced motion stops every swell and ripple, leaving the states as steps in brightness', () => {
    const levels = (['dormant', 'attention', 'awakening', 'thinking', 'responding'] as const).map((mode) => {
      const frames = run({ ...base, mode }, 4, quiet(true));
      expect(span(frames.map((f) => f.glow)), mode).toBeCloseTo(0, 6);
      expect(Math.max(...frames.map((f) => f.impulseStrength)), mode).toBe(0);
      return frames[0]?.glow ?? 0;
    });
    expect(new Set(levels).size).toBe(levels.length);
  });

  it('plays a moment once, only when asked after mount: notify runs outward, done gathers inward, tap only lifts', () => {
    const signals: MonolithSignals = { moment: 'notify', count: 3, reducedMotion: false };
    const driver = new IntelligenceDriver(base, 0);
    expect(run(base, 0.1, signals, driver).every((f) => f.impulseStrength === 0)).toBe(true);
    const play = (moment: MonolithSignals['moment']) => {
      signals.moment = moment;
      signals.count += 1;
      const frames = run(base, 2, signals, driver);
      expect(frames.at(-1)?.impulseStrength).toBe(0);
      expect(frames.at(-1)?.glow).toBeCloseTo(MODES.dormant.level, 6);
      return frames.filter((f) => f.impulseStrength > 0).map((f) => f.impulseRadius);
    };
    const outward = play('notify');
    expect(outward.length).toBeGreaterThan(30);
    expect(outward.every((r, i) => i === 0 || r > (outward[i - 1] ?? 0))).toBe(true);
    const inward = play('done');
    expect(inward.every((r, i) => i === 0 || r < (inward[i - 1] ?? 0))).toBe(true);
    expect(play('tap')).toHaveLength(0);
    signals.moment = 'tap';
    signals.count += 1;
    expect(Math.max(...run(base, 0.5, signals, driver).map((f) => f.glow))).toBeGreaterThan(MODES.dormant.level * 1.5);
  });

  it('under reduced motion a moment is a step in brightness, with no travelling front', () => {
    const signals = quiet(true);
    const driver = new IntelligenceDriver(base, 0);
    const rest = run(base, 0.1, signals, driver).at(-1)?.glow ?? 0;
    signals.moment = 'notify';
    signals.count += 1;
    const frames = run(base, 0.5, signals, driver);
    expect(Math.max(...frames.map((f) => f.glow))).toBeGreaterThan(rest * 1.5);
    expect(Math.max(...frames.map((f) => f.impulseStrength))).toBe(0);
  });
});
