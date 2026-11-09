import { describe, expect, it } from 'vitest';
import { WEB_LIGHT_DEFAULT, MONOLITH_ORB_STATES, monolithOrbStateForMode } from './appCubeStates';

describe('calibrated cube defaults', () => {
  it('matches the selected Studio surface, optical and light controls', () => {
    expect(WEB_LIGHT_DEFAULT.material).toMatchObject({
      gloss: 1, translucency: 0.59, spectral: 1, cornerRadius: 0, cutWidth: 0.07, roughness: 1,
      reflectance: 0.45, edge: 0.39, grainScale: 2400, grainAmount: 0.95,
      opticalThickness: 0.25, attenuationDistance: 0.5, filmDepth: 0.5, dispersion: 2.45,
      halo: 0.46, core: 0.22, diffusion: 0.15, absorption: 0.6, falloff: 2, glowMode: 'contained',
    });
    expect(WEB_LIGHT_DEFAULT.intelligence).toMatchObject({ style: 'currents', activity: 0.25, flowSpeed: 0.18, impulse: 0.4 });
  });

  it('maps Studio modes to app states: dormant = rest, awakening = landing, thinking = working', () => {
    expect(monolithOrbStateForMode('dormant')).toBe(MONOLITH_ORB_STATES.rest);
    expect(monolithOrbStateForMode('awakening')).toBe(MONOLITH_ORB_STATES.landing);
    expect(monolithOrbStateForMode('thinking')).toBe(MONOLITH_ORB_STATES.working);
    for (const mode of ['dormant', 'awakening', 'thinking'] as const) {
      expect(monolithOrbStateForMode(mode).intelligence.mode).toBe(mode);
    }
  });

  it('uses the dormant light channels at rest in both appearances', () => {
    for (const key of ['rest', 'restLight'] as const) {
      expect(MONOLITH_ORB_STATES[key].material).toMatchObject({ cutLight: 1, innerWallGlow: 0.59, spill: 0.02, bodyLight: 0 });
    }
  });

  it('uses the calibrated thinking channels while working in both appearances', () => {
    for (const key of ['working', 'workingLight'] as const) {
      expect(MONOLITH_ORB_STATES[key].material).toMatchObject({
        core: 0.44, cutLight: 0.09, innerWallGlow: 0.62, spill: 0.17, bodyLight: 0.69,
        seamSpeed: 1.05, hotspotFocus: 0.25, hotspotIntensity: 0.5, beamWidth: 0.25,
      });
    }
  });

  it('sets every awakening channel halfway between rest and thinking', () => {
    const channels = ['core', 'cutLight', 'innerWallGlow', 'spill', 'bodyLight', 'seamSpeed', 'hotspotFocus', 'hotspotIntensity', 'beamWidth'] as const;
    for (const key of ['landing', 'landingLight'] as const) {
      for (const channel of channels) {
        const midway = (MONOLITH_ORB_STATES.rest.material[channel] + MONOLITH_ORB_STATES.working.material[channel]) / 2;
        expect(MONOLITH_ORB_STATES[key].material[channel]).toBeCloseTo(midway, 6);
      }
    }
  });

  it('keeps Studio intelligence values in every state', () => {
    for (const key of ['rest', 'landing', 'working'] as const) {
      expect(MONOLITH_ORB_STATES[key].intelligence).toMatchObject({ style: 'currents', activity: 0.25, flowSpeed: 0.18, impulse: 0.4 });
    }
  });
});
