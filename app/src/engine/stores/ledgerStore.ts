import { z } from 'zod';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { LedgerSchema, type Ledger } from '../../contracts/ledger';
import { execute, type LedgerCommand, type LedgerResult } from '../ledger/commands';
import { seedLedger } from '../ledger/seed';

// The live ledger (2026-11-20): seeded on first launch, then changed only by commands, and kept on the device so the
// simulation carries on between launches; Settings can reset it to the seed. Every balance and activity list reads it.
interface LedgerState {
  ledger: Ledger;
  run: (command: LedgerCommand) => LedgerResult;
  reset: () => void;
}

const STORAGE_KEY = 'bastion-ledger';
const STORAGE_VERSION = 1;
const PersistedSchema = z.object({ ledger: LedgerSchema });

export const useLedgerStore = create<LedgerState>()(persist((set, get) => ({
  ledger: seedLedger(new Date()),
  run: (command) => {
    const result = execute(get().ledger, command, new Date());
    if (result.ok) set({ ledger: result.ledger });
    return result;
  },
  reset: () => set({ ledger: seedLedger(new Date()) }),
}), {
  name: STORAGE_KEY,
  version: STORAGE_VERSION,
  partialize: (state) => ({ ledger: state.ledger }),
  // A saved ledger that no longer matches the schema (an older build's, or edited by hand) is reported and replaced by
  // a fresh seed, rather than letting wrong figures through.
  merge: (persisted, current) => {
    const saved = PersistedSchema.safeParse(persisted);
    if (saved.success) return { ...current, ledger: saved.data.ledger };
    if (persisted !== undefined) console.error('Saved ledger is invalid; starting from the seed.', saved.error);
    return current;
  },
}));

/** The ledger as it stands, for engine code that runs outside React (pickers, resolvers). */
export const currentLedger = () => useLedgerStore.getState().ledger;
