import { z } from 'zod';

// Views of one answer behind tabs (2026-12-01, direct feedback: market opportunities as "Top movers" and "Breaking out").
// One child node per tab, in tab order.
export const TabGroupPropsSchema = z.object({
  label: z.string().min(1),
  tabs: z.array(z.string().min(1)).min(2),
});
export type TabGroupProps = z.infer<typeof TabGroupPropsSchema>;
