import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SlideConfirmState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// Added beside the Confirm button, which stays behind this setting (2026-12-13, direct request: "so we can choose at some
// point which"), then made the default the same day (direct request: "add that as current now"). Version 1 turns it on
// for a device that saved it off.
export const useSlideConfirmStore = create<SlideConfirmState>()(persist((set) => ({
  enabled: true,
  setEnabled: (enabled) => set({ enabled }),
}), { name: 'bastion-slide-confirm', version: 1, migrate: () => ({ enabled: true }) }));
