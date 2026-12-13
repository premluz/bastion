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
/** Raised to start every device over from the seed once (2026-12-06, Prem: repeated demo runs had drained Money to $37.37,
 *  so the mortgage top-up was refused); raised again when Spending gained its EUR, USDC and USDT accounts (2026-12-13). */
const STORAGE_VERSION = 3;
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
  // An older version's ledger is not carried over: the device starts again from the seed.
  migrate: () => ({ ledger: seedLedger(new Date()) }),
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
