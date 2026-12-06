import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TrendColorsState {
  directional: boolean;
  setDirectional: (directional: boolean) => void;
}

const TREND_COLORS_ATTRIBUTE = 'data-trend-colors';

// Off by default (2026-12-03, direct feedback: charts draw in the accent; green and red is the setting).
export const useTrendColorsStore = create<TrendColorsState>()(persist((set) => ({
  directional: false,
  setDirectional: (directional) => set({ directional }),
}), { name: 'bastion-trend-colors' }));

const applyPreference = (directional: boolean) => {
  if (directional) document.documentElement.setAttribute(TREND_COLORS_ATTRIBUTE, 'directional');
  else document.documentElement.removeAttribute(TREND_COLORS_ATTRIBUTE);
};

/** Applies the saved chart colour setting before render and keeps it in sync with Settings. */
export function startTrendColors() {
  applyPreference(useTrendColorsStore.getState().directional);
  useTrendColorsStore.subscribe((state) => applyPreference(state.directional));
}
