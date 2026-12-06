// The agent home's recommended actions (2026-10-09, direct feedback: the user
// enters voice mode and goes over them with the agent, one after another).
// Authored prompts, not derived data. An item with `prompt` runs a scenario;
// the rest are said as written and get the assistant's honest "not yet".
// The mortgage top-up left the list for the portfolio review (2026-12-01, direct feedback). It still answers the home's
// "Mortgage due today" alert, which asks it with this prompt.
export const MORTGAGE_TOP_UP = { id: 'mortgage', text: 'Top up the mortgage account, it’s short for today’s repayment.', prompt: 'Top up the mortgage account',
  handover: 'your mortgage account is $190 short for today’s repayment. Shall we top it up?' } as const;

export const AGENT_SUGGESTIONS = [
  { id: 'portfolio', text: 'View portfolio details', prompt: 'How did my portfolio do last month?', sceneId: 'portfolio-last-month',
    handover: 'November has closed. Want to see how your portfolio did?' },
  { id: 'opportunities', text: 'View market opportunities', prompt: 'View market opportunities', sceneId: 'market-opportunities',
    handover: 'three assets broke out this week, and you hold none of them yet. Want to see them?' },
  { id: 'payment-request', text: 'Review Priya’s $240 payment request.', prompt: 'Review Priya’s payment request',
    handover: 'Priya Nair at Lumen Studio sent you a $240 invoice. Shall we review it?' },
] as const;

export type AgendaItem = Extract<(typeof AGENT_SUGGESTIONS)[number], { prompt: string }>;
export type AgendaItemId = AgendaItem['id'];
const isAgendaItem = (item: (typeof AGENT_SUGGESTIONS)[number]): item is AgendaItem => 'prompt' in item;
export const AGENDA: readonly AgendaItem[] = AGENT_SUGGESTIONS.filter(isAgendaItem);
export const ALL_DONE_LINE = 'That’s everything on your list for now, Prem.';

/** The agenda item a resolved scene answers, for items that run a scene rather than a scenario flow. */
export function agendaItemForScene(sceneId: string): AgendaItem | undefined {
  return AGENDA.find((item) => 'sceneId' in item && item.sceneId === sceneId);
}

/** The first recommended action not yet run or declined, in list order. */
export function nextAgendaItem(handled: ReadonlySet<string>): AgendaItem | null {
  return AGENDA.find((item) => !handled.has(item.id)) ?? null;
}

/** Handovers read as a list: "First, …" then "Next, …". `handover` is written to follow the comma. */
export function handoverLine(item: AgendaItem, isFirst: boolean) {
  return `${isFirst ? 'First' : 'Next'}, ${item.handover}`;
}

export type OfferAnswer = 'yes' | 'no';
export function parseOfferAnswer(text: string): OfferAnswer | null {
  const no = /\b(no|nope|skip|later|not now|next one|don’t|don't)\b/i.test(text);
  const yes = /\b(yes|yeah|yep|sure|ok(?:ay)?|go ahead|do it|let’s|let's|please)\b/i.test(text);
  if (no === yes) return null;
  return yes ? 'yes' : 'no';
}
