import { z } from 'zod';

// A titled section that folds open, its summary on the closed row (2026-12-01, direct feedback: the portfolio answer
// grouped as Stocks / Crypto / Yield accordions). Its body is whatever child nodes the scene places in it.
export const AccordionSectionPropsSchema = z.object({
  title: z.string().min(1),
  /** The section's headline figure, as displayed ("$4,512.30"). */
  value: z.string().min(1),
  /** The section's change over the answer's period, in percent; omitted shows no change. */
  changePercent: z.number().optional(),
  defaultOpen: z.boolean().default(false),
});
export type AccordionSectionProps = z.infer<typeof AccordionSectionPropsSchema>;
