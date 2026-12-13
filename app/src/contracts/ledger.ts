import { z } from 'zod';
import { HistoryCategorySchema } from './props/history-item';

// The simulated ledger (2026-11-20, direct request: "complete data set, full realistic, ledger as discussed"): one record of
// every account, holding, contact and transaction, from which every balance and activity list in the app is read. Nothing
// real moves (CLAUDE.md §1). Validated here because the seed is authored JSON and the live copy is persisted on the device.

export const ContactSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(['person', 'biller']),
  /** The second line under the name: "Bastion user", "Electricity". */
  detail: z.string(),
  /** A wallet address the person receives crypto at, when they have shared one. */
  address: z.string().min(1).optional(),
  category: HistoryCategorySchema.optional(),
  logo: z.string().min(1).optional(),
});
export type Contact = z.infer<typeof ContactSchema>;

export const HoldingSchema = z.object({
  assetId: z.string().min(1),
  symbol: z.string().min(1),
  quantity: z.number().nonnegative(),
  /** Average cost per unit, in dollars. */
  costBasis: z.number().nonnegative(),
});
export type Holding = z.infer<typeof HoldingSchema>;

/** One asset's movement inside a transaction: positive in, negative out. */
export const LegSchema = z.object({ assetId: z.string().min(1), symbol: z.string().min(1), quantity: z.number() });
export type Leg = z.infer<typeof LegSchema>;

export const TransactionKindSchema = z.enum(['card', 'sent', 'received', 'bill', 'deposit', 'transfer', 'buy', 'sell', 'swap']);
export type TransactionKind = z.infer<typeof TransactionKindSchema>;

export const TransactionSchema = z.object({
  id: z.string().min(1),
  at: z.iso.datetime(),
  kind: TransactionKindSchema,
  title: z.string().min(1),
  detail: z.string(),
  status: z.enum(['confirmed', 'pending', 'failed']),
  /** What the transaction did to the Money total, in cents (negative out). Zero for a trade between investments. */
  moneyCents: z.number().int(),
  legs: z.array(LegSchema),
  counterparty: z.object({ name: z.string().min(1), contactId: z.string().min(1).optional(), logo: z.string().min(1).optional() }).optional(),
  category: HistoryCategorySchema.optional(),
  /** Which accounts it moved, each in its own currency's cents (2026-12-13, an account's own history). Absent on the seeded
   *  history, which predates it. */
  postings: z.array(z.object({ account: z.string().min(1), cents: z.number().int() })).optional(),
});
export type Transaction = z.infer<typeof TransactionSchema>;

/** Spending's balances beside the current account (2026-12-13, Prem: Spending holds USD, EUR, USDC and USDT). The euro
 *  account is kept in euro cents; the two stablecoins in cents at a dollar a unit, apart from Saving's holdings of them. */
export const SpendingPotsSchema = z.object({
  eurCents: z.number().int().nonnegative(),
  usdcCents: z.number().int().nonnegative(),
  usdtCents: z.number().int().nonnegative(),
});
export type SpendingPots = z.infer<typeof SpendingPotsSchema>;

export const LedgerSchema = z.object({
  version: z.literal(1),
  seededAt: z.iso.datetime(),
  /** The current account, in US dollar cents. */
  cashCents: z.number().int().nonnegative(),
  spendingPots: SpendingPotsSchema,
  /** The mortgage account's balance, in cents: what is set aside for the next repayment. */
  mortgageCents: z.number().int().nonnegative(),
  holdings: z.array(HoldingSchema),
  /** Newest first. */
  transactions: z.array(TransactionSchema),
});
export type Ledger = z.infer<typeof LedgerSchema>;

// The authored seed (universe/ledgerSeed.json): opening balances, the latest few rows as written, and the rules the older
// history is generated from.
export const MerchantSchema = z.object({
  name: z.string().min(1),
  detail: z.string(),
  category: HistoryCategorySchema,
  logo: z.string().min(1).optional(),
  /** How often the user shops there, on average. */
  perWeek: z.number().positive(),
  minCents: z.number().int().positive(),
  maxCents: z.number().int().positive(),
});

export const RecurringSchema = z.object({
  kind: z.enum(['received', 'bill', 'card', 'buy']),
  name: z.string().min(1),
  detail: z.string(),
  dayOfMonth: z.number().int().min(1).max(28),
  /** Signed effect on Money, in cents. */
  amountCents: z.number().int(),
  /** Bills that vary month to month swing by up to this share either side. */
  variance: z.number().min(0).max(1).optional(),
  contactId: z.string().min(1).optional(),
  category: HistoryCategorySchema.optional(),
  logo: z.string().min(1).optional(),
  /** A recurring buy: the asset bought and the dollar price assumed for past months. */
  asset: z.object({ assetId: z.string().min(1), symbol: z.string().min(1), priceUsd: z.number().positive() }).optional(),
});

export const AuthoredRowSchema = TransactionSchema.omit({ id: true, at: true }).extend({
  daysAgo: z.number().int().nonnegative(),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});

export const LedgerSeedSchema = z.object({
  cashCents: z.number().int().nonnegative(),
  spendingPots: SpendingPotsSchema,
  /** The fixed rate the euro account is counted at in dollar totals: the simulation has no FX market. */
  usdPerEur: z.number().positive(),
  mortgageCents: z.number().int().nonnegative(),
  historyDays: z.number().int().positive(),
  randomSeed: z.number().int(),
  recent: z.array(AuthoredRowSchema),
  recurring: z.array(RecurringSchema),
  merchants: z.array(MerchantSchema),
  peerToPeer: z.object({ sentPerWeek: z.number().nonnegative(), receivedPerWeek: z.number().nonnegative(),
    minCents: z.number().int().positive(), maxCents: z.number().int().positive(), notes: z.array(z.string().min(1)).min(1) }),
  topUps: z.object({ perWeek: z.number().nonnegative(), name: z.string().min(1), minCents: z.number().int().positive(),
    maxCents: z.number().int().positive() }),
});
export type LedgerSeed = z.infer<typeof LedgerSeedSchema>;
