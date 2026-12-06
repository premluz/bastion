import { describe, expect, it } from 'vitest';
import { WEB_LIGHT_DEFAULT, MONOLITH_ORB_STATES, monolithOrbLightForMode, monolithOrbStateForMode } from './appCubeStates';
import { DEFAULT_CUT_WIDTH } from './settings';

const MODE_NAMES = ['dormant', 'attention', 'awakening', 'thinking', 'responding'] as const;

describe('calibrated cube defaults', () => {
  it('matches the selected Studio surface, optical and light controls', () => {
    expect(WEB_LIGHT_DEFAULT.material).toMatchObject({
      gloss: 1, translucency: 0.59, spectral: 1, cornerRadius: 0, cutWidth: 0.024, roughness: 1,
      reflectance: 0.45, edge: 0.39, grainScale: 2400, grainAmount: 0.95,
      opticalThickness: 0.25, attenuationDistance: 0.5, filmDepth: 0.5, dispersion: 2.45,
      halo: 0.3, core: 0.22, diffusion: 0.15, absorption: 0.6, falloff: 2, glowMode: 'contained',
    });
    expect(WEB_LIGHT_DEFAULT.intelligence).toMatchObject({ style: 'currents', activity: 0.25, flowSpeed: 0.18, impulse: 0.4 });
  });

  it('maps Studio modes to app states: dormant = rest, awakening = landing, thinking = working', () => {
    expect(monolithOrbStateForMode('dormant')).toBe(MONOLITH_ORB_STATES.rest);
    expect(monolithOrbStateForMode('awakening')).toBe(MONOLITH_ORB_STATES.landing);
    expect(monolithOrbStateForMode('thinking')).toBe(MONOLITH_ORB_STATES.working);
    expect(monolithOrbStateForMode('attention')).toBe(MONOLITH_ORB_STATES.attention);
    expect(monolithOrbStateForMode('responding')).toBe(MONOLITH_ORB_STATES.responding);
    for (const mode of MODE_NAMES) expect(monolithOrbStateForMode(mode).intelligence.mode).toBe(mode);
  });

  it('rests on a still, even ember: no travel and no hotspot', () => {
    for (const key of ['rest', 'restLight'] as const) {
      expect(MONOLITH_ORB_STATES[key].material).toMatchObject({ cutLight: 1, innerWallGlow: 0.59, spill: 0.02, bodyLight: 0, seamSpeed: 0, hotspotIntensity: 0 });
    }
  });

  it('listens with even light and no halo, and thinks with sharp travelling points', () => {
    for (const key of ['landing', 'landingLight'] as const) {
      expect(MONOLITH_ORB_STATES[key].material).toMatchObject({ seamSpeed: 0, hotspotIntensity: 0, bodyLight: 0 });
      expect(MONOLITH_ORB_STATES[key].material.halo).toBeLessThan(MONOLITH_ORB_STATES.rest.material.halo);
    }
    for (const key of ['working', 'workingLight'] as const) {
      const { seamSpeed, hotspotFocus, hotspotIntensity, bodyLight } = MONOLITH_ORB_STATES[key].material;
      expect(seamSpeed).toBeGreaterThan(1);
      expect(hotspotFocus).toBeGreaterThan(MONOLITH_ORB_STATES.rest.material.hotspotFocus);
      expect(hotspotIntensity).toBeGreaterThan(0);
      expect(bodyLight).toBe(0);
    }
  });

  it('starts every state on the default seam', () => {
    for (const state of Object.values(MONOLITH_ORB_STATES)) expect(state.material.cutWidth).toBe(DEFAULT_CUT_WIDTH);
  });

  it('a state change owns only light channels, never geometry or surface', () => {
    for (const mode of MODE_NAMES) {
      const light = monolithOrbLightForMode(mode);
      for (const kept of ['cutWidth', 'cornerRadius', 'roughness', 'grainScale', 'grainAmount', 'translucency']) expect(light).not.toHaveProperty(kept);
      expect(monolithOrbStateForMode(mode).material).toMatchObject(light);
    }
  });

  it('keeps Studio intelligence values in every state', () => {
    for (const key of ['rest', 'attention', 'landing', 'working', 'responding'] as const) {
      expect(MONOLITH_ORB_STATES[key].intelligence).toMatchObject({ style: 'currents', activity: 0.25, flowSpeed: 0.18, impulse: 0.4 });
    }
  });
});
