import type { AssetHomeRow } from './assetsHome';
import { AGENT_SUGGESTIONS, MORTGAGE_TOP_UP } from './agentAgenda';

// The slides home's second and third pages (2026-12-05, direct request with a brief): Insights, personal and actionable,
// three at most, and Market pulse, the user's movers, an opportunity and one headline. Authored demo copy, like the agenda;
// each row is one tap-through, asked in the assistant as `prompt` (SuggestionList). Perps stay out of the pulse (brief).

export const HOME_INSIGHTS = [
  { id: 'dining', text: 'You spent 18% more on dining this month', action: 'See where it went', prompt: 'Why is my dining spend up this month?' },
  { id: 'mortgage', text: 'Friday’s mortgage covered if you move $216', action: 'Cover the mortgage', prompt: MORTGAGE_TOP_UP.prompt },
  { id: 'idle-cash', text: 'Idle cash could earn 6.4% APY', action: 'Move to Savings', prompt: 'Move my idle cash to Savings' },
] as const;

const OPPORTUNITIES = AGENT_SUGGESTIONS.find((item) => item.id === 'opportunities');
const HEADLINE = { id: 'headline', text: 'Ether ETFs see their biggest inflow in six weeks', action: 'Read the story', prompt: 'What’s behind the Ether ETF inflows?' } as const;
/** How many of the user's holdings the pulse lists, the biggest moves first. */
const MOVER_COUNT = 2;

const formatMove = (percent: number) => `${percent >= 0 ? '+' : '−'}${Math.abs(percent).toFixed(1)}%`;

export interface PulseRow {
  id: 'mover' | 'opportunities' | 'headline';
  key: string;
  text: string;
  action: string;
  prompt: string;
}

/** The pulse's rows: the holdings that moved most today, the opportunities, then the headline. */
export function homeMarketPulse(holdings: readonly AssetHomeRow[]): PulseRow[] {
  const movers = [...holdings].sort((a, b) => Math.abs(b.deltaPercent) - Math.abs(a.deltaPercent)).slice(0, MOVER_COUNT)
    .map((row): PulseRow => ({ id: 'mover', key: `mover-${row.entityId}`, text: `${row.name} ${formatMove(row.deltaPercent)} today`,
      action: 'See what moved', prompt: `Why did ${row.symbol} move today?` }));
  const opportunity: PulseRow[] = OPPORTUNITIES
    ? [{ id: 'opportunities', key: 'opportunities', text: 'Three assets broke out this week', action: 'View opportunities', prompt: OPPORTUNITIES.prompt }]
    : [];
  return [...movers, ...opportunity, { ...HEADLINE, key: HEADLINE.id }];
}
