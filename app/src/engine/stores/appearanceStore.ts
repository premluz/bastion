import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_PALETTE, appearanceFromMessage, appearanceFromSearch, isAppearance, materialFor, themeFor, type Appearance, type Palette,
} from '../appearance';

interface AppearanceState {
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
  palette: Palette;
  setPalette: (palette: Palette) => void;
}

// The user's choice persists like the other device preferences. A `?theme=` in the
// URL, or a message from a host page, overrides it for the session (see
// startAppearance) — an embedded frame follows its host, not what was saved.
export const useAppearanceStore = create<AppearanceState>()(persist((set) => ({
  appearance: 'dark',
  setAppearance: (appearance) => set({ appearance }),
  palette: DEFAULT_PALETTE,
  setPalette: (palette) => set({ palette }),
}), {
  name: 'bastion-appearance',
  partialize: ({ appearance, palette }) => ({ appearance, palette }),
  // Version 2 (2026-12-13, direct request: the built app opens on Bastion Cobalt): a palette saved under the prior
  // default moves to Cobalt; the dark or light side is kept.
  version: 2,
  migrate: (stored) => {
    const appearance = typeof stored === 'object' && stored !== null && 'appearance' in stored ? stored.appearance : undefined;
    return { appearance: isAppearance(appearance) ? appearance : 'dark', palette: DEFAULT_PALETTE };
  },
}));

const apply = ({ appearance, palette }: { appearance: Appearance; palette: Palette }) => {
  const root = document.documentElement;
  root.setAttribute('data-theme', themeFor(palette, appearance));
  const material = materialFor(palette);
  if (material) root.setAttribute('data-material', material);
  else root.removeAttribute('data-material');
};

/** Applies the appearance and keeps it in step with the store, the URL and host messages. Call once, before render. */
export function startAppearance() {
  const requested = appearanceFromSearch(window.location.search);
  if (requested) useAppearanceStore.getState().setAppearance(requested);
  apply(useAppearanceStore.getState());
  useAppearanceStore.subscribe(apply);
  // Any origin may ask: the message can only choose between the two themes.
  window.addEventListener('message', (event) => {
    const appearance = appearanceFromMessage(event.data);
    if (appearance) useAppearanceStore.getState().setAppearance(appearance);
  });
}
