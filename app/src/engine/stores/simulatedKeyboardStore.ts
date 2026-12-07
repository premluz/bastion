import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SimulatedKeyboardState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// "Simulated keyboard" demo aid (Settings): a device preference, persisted like
// Show touches so it survives reloads between recording takes. On by default (2026-12-06, direct request); version 1
// turns it on for a device that saved the old default.
export const useSimulatedKeyboardStore = create<SimulatedKeyboardState>()(persist((set) => ({
  enabled: true,
  setEnabled: (enabled) => set({ enabled }),
}), { name: 'bastion-simulated-keyboard', version: 1, migrate: () => ({ enabled: true }) }));
