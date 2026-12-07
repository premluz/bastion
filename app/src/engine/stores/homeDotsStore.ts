import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface HomeDotsState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// The slides home's paging, a Settings switch (2026-12-06, direct request: "peek out or dots"). Off: the next slide peeks in
// at the side; on: every slide the full pane width, with dots. On by default (2026-12-06, direct request); version 1 turns
// it on for a device that saved the old default.
export const useHomeDotsStore = create<HomeDotsState>()(persist((set) => ({
  enabled: true,
  setEnabled: (enabled) => set({ enabled }),
}), { name: 'bastion-home-dots', version: 1, migrate: () => ({ enabled: true }) }));
