import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SubtleCentsState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

const SUBTLE_CENTS_ATTRIBUTE = 'data-subtle-cents';

export const useSubtleCentsStore = create<SubtleCentsState>()(persist((set) => ({
  enabled: false,
  setEnabled: (enabled) => set({ enabled }),
// Off by default (2026-11-10, direct request: decimals read as normal figures until the setting is turned on). Version 1
// drops the earlier default (on) that browsers had saved, so the new one reaches them too.
}), { name: 'bastion-subtle-cents', version: 1, migrate: () => ({ enabled: false }) }));

const applyPreference = (enabled: boolean) => {
  if (enabled) document.documentElement.removeAttribute(SUBTLE_CENTS_ATTRIBUTE);
  else document.documentElement.setAttribute(SUBTLE_CENTS_ATTRIBUTE, 'off');
};

/** Applies the saved cents setting before render and keeps it in sync with Settings. */
export function startSubtleCents() {
  applyPreference(useSubtleCentsStore.getState().enabled);
  useSubtleCentsStore.subscribe((state) => applyPreference(state.enabled));
}
