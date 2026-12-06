import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface HomeDotsState {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// The slides home's paging, a Settings switch (2026-12-06, direct request: "peek out or dots"). Off: the next slide peeks in
// at the side; on: every slide the full pane width, with dots.
export const useHomeDotsStore = create<HomeDotsState>()(persist((set) => ({
  enabled: false,
  setEnabled: (enabled) => set({ enabled }),
}), { name: 'bastion-home-dots' }));
