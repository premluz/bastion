import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface FullScreenConfirmState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// On by default (2026-12-03, direct request: a chat transfer's confirmation opens as its own screen and returns to the
// thread; the in-chat confirmation stays, behind this setting). Version 1 (2026-12-06, direct request: on as the default)
// turns it back on for a device that saved it off.
export const useFullScreenConfirmStore = create<FullScreenConfirmState>()(persist((set) => ({
  enabled: true,
  setEnabled: (enabled) => set({ enabled }),
}), { name: 'bastion-full-screen-confirm', version: 1, migrate: () => ({ enabled: true }) }));
