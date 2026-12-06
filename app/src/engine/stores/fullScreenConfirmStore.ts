import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface FullScreenConfirmState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// On by default (2026-12-03, direct request: a chat transfer's confirmation opens as its own screen and returns to the
// thread; the in-chat confirmation stays, behind this setting).
export const useFullScreenConfirmStore = create<FullScreenConfirmState>()(persist((set) => ({
  enabled: true,
  setEnabled: (enabled) => set({ enabled }),
}), { name: 'bastion-full-screen-confirm' }));
