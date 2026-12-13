import { z } from 'zod';
/** One end of a transfer: a person, drawn as their avatar, or — with `icon` — one of the user's own accounts. */
export const PaymentPartySchema = z.object({
  name: z.string().min(1),
  icon: z.enum(['wallet', 'house', 'coin']).optional(),
  /** Under the party: what the transfer does to it, e.g. "$3,475.45 → $3,285.45". */
  caption: z.string().optional(),
  /** What the caption settles to once the transfer lands, e.g. "$3,285.45": the result stays on screen. */
  outcome: z.string().optional(),
});
/** A row of the transfer's details (PaymentTransferDetails), after From and To: frequency, date, arrival, fee. */
export const PaymentDetailSchema = z.object({ label: z.string().min(1), value: z.string().min(1) });
export const PaymentCardPropsSchema = z.object({
  title: z.string().min(1),
  /** Omitted: the user's current account. */
  from: PaymentPartySchema.optional(), to: PaymentPartySchema,
  amount: z.string(), purpose: z.string(), details: z.array(PaymentDetailSchema).default([]),
  balance: z.string(), note: z.string().default(''), error: z.string().default(''),
  /** 'page' (2026-11-07): the confirmation as a screen of its own, not a card — no chrome, no buttons of its own (the
   *  screen has its Confirm), the details listed open. */
  presentation: z.enum(['overlay', 'inline', 'page']).default('overlay'),
  /** How a sent transfer lands. 'check' (default): the two ends step back and a check opens in the lane. 'destination'
   *  (2026-12-13, the slide confirmation, whose own knob carries the check): the route stays, the source lit while it
   *  gives and the destination holding the light once it has arrived. */
  /*  'receipt' (2026-12-13, the slide confirmation's result, brought by its ring sweep): the check at rest with its glow,
   *  "Sent to …" under it, and nothing of the two ends or their landing (direct feedback: "they're not there"). */
  landing: z.enum(['check', 'destination', 'receipt']).default('check'),
  mode: z.enum(['review', 'editing', 'funding', 'confirming', 'sending', 'sent', 'cancelled']).default('review'),
});
export type PaymentParty = z.infer<typeof PaymentPartySchema>;
export type PaymentDetail = z.infer<typeof PaymentDetailSchema>;
export type PaymentCardProps = z.infer<typeof PaymentCardPropsSchema>;
