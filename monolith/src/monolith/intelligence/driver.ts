import { flowRate, intelligenceField, type IntelligenceField, type IntelligenceParams } from './field';
import type { JunctionMap } from './junctions';
import { approachLook, resolveLook, type Look } from './look';
import { MOMENTS, type MonolithMoment, type PlayingMoment } from './moments';

/** What a host can raise on a running monolith, read every frame. */
export interface MonolithSignals {
  /** The moment last asked for, and how many have been asked for in all (so the same one can play twice). */
  moment: MonolithMoment | null;
  count: number;
  reducedMotion: boolean;
}

const NO_SIGNALS: MonolithSignals = { moment: null, count: 0, reducedMotion: false };
const TURN = Math.PI * 2;

/** Longest frame step fed to the clocks, so a backgrounded tab does not jump the motion. */
const MAX_STEP = 0.1;

/**
 * Owns the intelligence's pausable clocks, its eased look and the moment being played. One per rendered monolith:
 * `step` once per frame, then `field` for the values to draw.
 */
export class IntelligenceDriver {
  private look: Look;
  private flowClock = 0;
  private eventClock = 0;
  private swellPhase = 0;
  private ripplePhase = 0;
  private playing: PlayingMoment | null = null;
  private seen: number | null = null;
  private still = false;

  /** Starts settled on the given target, so mounting never plays a transition. */
  constructor(params: IntelligenceParams, incandescence: number) {
    this.look = resolveLook(params, incandescence);
  }

  step(deltaSeconds: number, params: IntelligenceParams, incandescence: number, paused: boolean, signals: MonolithSignals = NO_SIGNALS): void {
    const dt = Math.min(deltaSeconds, MAX_STEP);
    // The count at mount is the baseline: only a moment asked for afterwards plays.
    if (this.seen !== null && signals.count !== this.seen && signals.moment !== null) this.playing = { kind: signals.moment, age: 0 };
    else if (this.playing !== null) this.playing = this.playing.age + dt < MOMENTS[this.playing.kind].seconds ? { ...this.playing, age: this.playing.age + dt } : null;
    this.seen = signals.count;
    this.still = signals.reducedMotion;
    // The look keeps easing while paused; only time stops.
    this.look = approachLook(this.look, resolveLook(params, incandescence), dt);
    if (paused || this.still) return;
    this.flowClock += dt * flowRate(params, this.look);
    this.eventClock += dt;
    this.swellPhase += (dt * TURN) / this.look.swellSeconds;
    this.ripplePhase += (dt * TURN) / this.look.rippleSeconds;
  }

  field(map: JunctionMap, params: IntelligenceParams): IntelligenceField {
    return intelligenceField(map, this.flowClock, this.eventClock, params, this.look, {
      playing: this.playing, still: this.still, swellPhase: this.swellPhase, ripplePhase: this.ripplePhase,
    });
  }
}
