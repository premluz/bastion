import type { HydratedScene } from '../contracts/scene';

export type AttentionKind = 'due' | 'request' | 'review';

export interface AttentionItem {
  id: string;
  kind: AttentionKind;
  eyebrow: string;
  title: string;
  /** What the home's banner says in its one line, where the title would be cut short (2026-12-07, direct feedback: the
   *  message, then the detail on tap). Absent, the banner shows the title. */
  headline?: string;
  detail: string;
  /** The resolution question the full view asks, and its choices (a label, and what each one costs where it has a cost). */
  question: string;
  options: { value: string; label: string; description?: string }[];
  /** What the assistant reports while it carries out the chosen resolution. */
  task: string;
  /** Resolved in the assistant rather than the sheet (2026-10-31): the card expands into the chat and the scenario starts
   *  there. Items without one keep the sheet of choices. */
  scenario?: 'mortgage-top-up';
  /** The one thing to do about it, on the card's second line (2026-10-31, direct feedback). */
  action?: string;
}

export type AgentTaskStatus = 'working' | 'needs-input';

export interface AgentTask {
  id: string;
  label: string;
  status: AgentTaskStatus;
}

// The attention home's queue (2026-10-23, direct feedback with a mock): what needs the
// user, most pressing first. Simulated, like every balance in this prototype.
export const ATTENTION_ITEMS: AttentionItem[] = [
  // Warned ahead, not on the day (2026-12-07, direct feedback: "not quite realistic"): Friday's mortgage debit will find
  // Spending short, and covering it costs something either way, so the user decides.
  { id: 'mortgage', kind: 'due', eyebrow: 'Due Friday', headline: 'Mortgage Friday: $216 short', title: 'Spending will be $215.89 short on Friday',
    action: 'Cover it', detail: 'Your $1,240 mortgage goes out Friday and Spending has $1,024.11.', question: 'How should I cover it?', task: 'Covering Friday’s mortgage payment', scenario: 'mortgage-top-up',
    // The cover's own sources (mortgageTopUpState), so the choice made here is one the ledger can run (2026-12-06).
    options: [{ value: 'saving', label: 'Move $216 from Saving' },
      { value: 'eth', label: 'Sell $216 of ETH' }] },
  { id: 'paul', kind: 'request', eyebrow: 'Payment request', title: 'Paul requested $50 for coffee.', action: 'Pay or decline', detail: 'Sent today · via P2P',
    question: 'How would you like to respond?', task: 'Paying Paul $50',
    options: [{ value: 'money', label: 'Pay from Spending' }, { value: 'usdt', label: 'Pay from USDT' }, { value: 'decline', label: 'Decline' }] },
];

// What the assistant noticed (2026-10-23, direct feedback): the attention home's Pulse,
// below the queue — observations, not tasks; each one opens a conversation about it.
// Each is a finding with its sum (2026-10-31, direct feedback, from the copy: all amounts placeholders) and the one thing
// to do about it, on a second line.
export const PULSE_ITEMS = [
  { id: 'portfolio-gain', text: 'Portfolio up $228 (4.2%) this week', action: 'See what moved' },
  { id: 'subscriptions', text: 'Subscriptions up $35 this month', action: 'Review 3 new charges' },
  { id: 'idle-cash', text: '$1,200 idle cash could earn ~$6/month', action: 'Move to Savings' },
] as const;

// The full view's choices are the app's own selectable question (approval-card), so they
// arrive through the renderer like every other node; the sheet owns the Confirm action. Its prompt
// is the sheet's description (2026-10-26, direct feedback: no nesting), so the card draws only the choices.
export function buildResolutionScene(item: AttentionItem, selected: string): HydratedScene {
  return { id: `attention-${item.id}`, title: item.title, intents: [], thinking: [], data: {},
    layout: { id: `attention-${item.id}-question`, type: 'approval-card', props: {
      questionId: `attention-${item.id}`, prompt: item.question, options: item.options, selected,
      navigationMode: 'hidden', allowSkip: false, chrome: 'bare' } } };
}
