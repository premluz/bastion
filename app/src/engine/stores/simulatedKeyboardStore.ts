import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SimulatedKeyboardState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// "Simulated keyboard" demo aid (Settings): a device preference, persisted like
// Show touches so it survives reloads between recording takes.
export const useSimulatedKeyboardStore = create<SimulatedKeyboardState>()(persist((set) => ({
  enabled: false,
  setEnabled: (enabled) => set({ enabled }),
}), { name: 'bastion-simulated-keyboard' }));
