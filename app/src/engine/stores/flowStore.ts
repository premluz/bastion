import { create } from 'zustand';
import type { WalletAction } from '../actions';

/** The money journeys and search (2026-11-06, after Phantom's own, from the references folder), and the actions that
 *  start them (2026-11-07). */
export type FlowKind = 'search' | 'actions' | 'send' | 'receive' | 'add-cash' | 'trade' | 'accounts';

export interface FlowParams {
  /** The asset the journey starts on (the asset page's Send, Trade…). */
  assetId?: string;
  /** Trade only: whether that asset is the one paid or the one received (Sell pays it, Buy receives it). */
  side?: 'pay' | 'receive';
  /** Actions only: the action it starts on, chosen elsewhere (the assistant's predictions, 2026-12-06). */
  action?: WalletAction;
  /** Accounts only: the account it opens on; without one it opens on the full list (2026-12-13, accounts brief). */
  accountId?: string;
}

interface FlowState {
  flow: FlowKind | null;
  params: FlowParams;
  /** Leaving has been asked for: the screen plays its exit, then close() unmounts it. */
  isClosing: boolean;
  /** Assets opened from search, most recent first: its Recents. */
  recents: string[];
  open: (flow: FlowKind, params?: FlowParams) => void;
  requestClose: () => void;
  close: () => void;
  remember: (assetId: string) => void;
}

const MAX_RECENTS = 5;

// One journey at a time, over the whole app, dock included; opened from the dock's menus and the asset page. Session-only:
// nothing here moves money (CLAUDE.md §1), and Recents start each session with what Explore is trending.
export const useFlowStore = create<FlowState>((set) => ({
  flow: null,
  params: {},
  isClosing: false,
  recents: [],
  open: (flow, params = {}) => set({ flow, params, isClosing: false }),
  requestClose: () => set((state) => (state.flow ? { isClosing: true } : state)),
  close: () => set({ flow: null, params: {}, isClosing: false }),
  remember: (assetId) => set((state) => ({ recents: [assetId, ...state.recents.filter((id) => id !== assetId)].slice(0, MAX_RECENTS) })),
}));
