import { describe, expect, it } from 'vitest';
import { MONOLITH_ORB_STATES, monolithOrbState } from './monolithOrbStates';

describe.each(['dark', 'light'] as const)('%s cube emission', (appearance) => {
  it('rests on the dormant light channels', () => {
    const { material } = MONOLITH_ORB_STATES[monolithOrbState('rest', appearance)];
    expect(material).toMatchObject({ cutLight: 1, innerWallGlow: 0.59, spill: 0.02, bodyLight: 0 });
  });

  it('works with travelling points on the seams, not a lit body', () => {
    const { material } = MONOLITH_ORB_STATES[monolithOrbState('working', appearance)];
    expect(material).toMatchObject({ cutLight: 1, bodyLight: 0 });
    expect(material.seamSpeed).toBeGreaterThan(1);
    expect(material.hotspotIntensity).toBeGreaterThan(0);
  });

  it.each(['landing', 'working'] as const)('keeps the resting plasma pace when %s', (mood) => {
    const state = MONOLITH_ORB_STATES[monolithOrbState(mood, appearance)];
    expect(state.intelligence.flowSpeed).toBe(MONOLITH_ORB_STATES[monolithOrbState('rest', appearance)].intelligence.flowSpeed);
  });
});
