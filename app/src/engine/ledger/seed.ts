import { z } from 'zod';
import contactsJson from '../../../universe/contacts.json';
import seedJson from '../../../universe/ledgerSeed.json';
import walletsJson from '../../../universe/wallets.json';
import { ContactSchema, LedgerSeedSchema, type Contact, type Holding, type Ledger } from '../../contracts/ledger';
import { resolveEntityDetail } from '../entityDetail';
import { generateHistory } from './history';

// Where the ledger starts (2026-11-20): the authored opening balances (universe/ledgerSeed.json for the accounts,
// universe/wallets.json for what the wallet holds) and a generated past. Parsed loudly: a malformed seed is an authoring
// error to fix, never a reason to show made-up figures.

const WalletsSchema = z.record(z.string(), z.object({
  holdings: z.array(z.object({ entityId: z.string().min(1), quantity: z.number().nonnegative(), costBasis: z.number().nonnegative(),
    bucket: z.literal('money').optional() })),
}));

export const LEDGER_SEED = LedgerSeedSchema.parse(seedJson);
export const CONTACTS: Readonly<Record<string, Contact>> = z.record(z.string(), ContactSchema).parse(contactsJson);
const walletHoldings = Object.values(WalletsSchema.parse(walletsJson))[0]?.holdings ?? [];

/** The dollar stablecoins Money counts at a dollar each (2026-11-19 decision: stablecoins live in Money). */
export const MONEY_ASSET_IDS: readonly string[] = walletHoldings.filter((holding) => holding.bucket === 'money').map((holding) => holding.entityId);

export function symbolOf(assetId: string): string {
  const symbol = resolveEntityDetail(assetId)?.attributes.find((attribute) => attribute.label === 'Symbol')?.value;
  return symbol === undefined ? assetId.toUpperCase() : String(symbol);
}

export function seedLedger(now: Date): Ledger {
  const holdings: Holding[] = walletHoldings.map((holding) => ({ assetId: holding.entityId, symbol: symbolOf(holding.entityId),
    quantity: holding.quantity, costBasis: holding.costBasis }));
  return { version: 1, seededAt: now.toISOString(), cashCents: LEDGER_SEED.cashCents, spendingPots: { ...LEDGER_SEED.spendingPots }, mortgageCents: LEDGER_SEED.mortgageCents,
    holdings, transactions: generateHistory(LEDGER_SEED, now, { ...CONTACTS }) };
}
