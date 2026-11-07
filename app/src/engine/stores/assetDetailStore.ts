import { create } from 'zustand';

interface AssetDetailState {
  /** The asset whose page is open, if any. */
  assetId: string | null;
  /** Leaving has been asked for: the page plays its exit, then close() unmounts it. */
  isClosing: boolean;
  open: (id: string) => void;
  requestClose: () => void;
  close: () => void;
}

// The asset page (2026-11-06) opens from any list that shows an asset — Explore's and the portfolio's — so its state lives
// here rather than in the frame's own hook: each list asks for it, and the frame mounts it over whatever page is showing.
// Session-only, like the card view it follows (useMobileFrame's selectedCard).
export const useAssetDetailStore = create<AssetDetailState>((set) => ({
  assetId: null,
  isClosing: false,
  open: (id) => set({ assetId: id, isClosing: false }),
  requestClose: () => set((state) => (state.assetId ? { isClosing: true } : state)),
  close: () => set({ assetId: null, isClosing: false }),
}));
