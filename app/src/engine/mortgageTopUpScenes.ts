import topUpJson from '../../scenes/mortgage-top-up.scene.json';
import { HydratedSceneSchema, type SceneNode } from '../contracts/scene';
import { ApprovalCardPropsSchema } from '../contracts/props/approval-card';
import { PaymentCardPropsSchema, type PaymentCardProps, type PaymentParty } from '../contracts/props/payment-card';
import { createTopUpState, TOP_UP_DEMO, type TopUpSource, type TopUpState } from './mortgageTopUpState';
import type { LedgerCommand } from './ledger/commands';
import { MORTGAGE_ACCOUNT_ID } from './ledger/selectors';

export const topUpScene = HydratedSceneSchema.parse(topUpJson);
export const topUpStepDurations = topUpScene.thinking.map((step) => step.durationMs);

function authored(id: string): SceneNode {
  const node = topUpScene.layout.children?.find((child) => child.id === id);
  if (!node) throw new Error(`Top-up scene is missing ${id}`);
  return node;
}

const dollars = (cents: number) => (cents / 100).toFixed(2);
const usd = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const units = (cents: number) => (cents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

// Both ends are the user's own accounts (2026-10-31, direct feedback): drawn as their icons, not as people.
const ACCOUNTS: Record<TopUpSource, PaymentParty> = { money: { name: 'Spending', icon: 'wallet' }, usdc: { name: 'USDC', icon: 'coin' } };

/** The confirmation shows the two ends and the amount; the rest is listed under "Transfer details" (2026-11-07, direct feedback:
 *  arrival and fee there, with more fields). A move between the user's own accounts lands at once and costs nothing;
 *  paying from USDC adds its conversion. */
const topUpDetails = (source: TopUpSource, amountCents: number) => [
  { label: 'Arrives', value: 'Instantly' },
  { label: 'Network fee', value: 'No fee' },
  ...(source === 'usdc' ? [{ label: 'Conversion', value: `${units(amountCents)} USDC → ${usd(amountCents)}` }] : []),
];

function findings(state: TopUpState): SceneNode {
  const node = authored('top-up-findings');
  const done = state.stage !== 'checking';
  return { ...node, props: { ...node.props, steps: topUpScene.thinking, activeIndex: done ? topUpScene.thinking.length - 1 : state.step, isComplete: done } };
}

// Spending is the Money source (2026-12-06, direct feedback: "Money is actually our new category Spending"): it is named so and
// shows the live Spending figure the home shows, passed in by the shell; USDC keeps its authored balance.
const sourceBalance = (source: TopUpSource, spendingCents: number) => (source === 'money' ? spendingCents : TOP_UP_DEMO.sources[source].balanceCents);

/** The question's Spending row says what Spending has now; the rest are as authored. */
const spendingOption = (options: unknown, spendingCents: number) => ApprovalCardPropsSchema.shape.options.parse(options)
  .map((option) => (option.value === 'money' ? { ...option, description: `${usd(spendingCents)} available` } : option));

function payment(state: TopUpState, presentation: PaymentCardProps['presentation'], spendingCents: number): SceneNode {
  const node = authored('top-up-payment');
  const source = state.source ?? 'money';
  return { ...node, props: { ...node.props, presentation, mode: state.stage, error: state.error,
    amount: state.stage === 'editing' ? state.draftAmount : dollars(state.amountCents),
    purpose: state.stage === 'editing' ? state.draftPurpose : state.purpose,
    from: ACCOUNTS[source], to: { name: 'Mortgage', icon: 'house' }, details: topUpDetails(source, state.amountCents),
    balance: usd(sourceBalance(source, spendingCents)) } };
}

/** The top-up resolved from the home's banner (2026-12-06): the chat's own card under review, as the confirmation screen
 *  shows it, and the ledger write its Confirm runs (the chat's commit, useTopUpFlows). */
export function alertTopUp(source: TopUpSource, spendingCents: number): { confirmation: PaymentCardProps & { from: PaymentParty }; command: LedgerCommand } {
  const state: TopUpState = { ...createTopUpState(0, 0, true), source, stage: 'review' };
  const card = PaymentCardPropsSchema.parse(payment(state, 'page', spendingCents).props);
  return { confirmation: { ...card, from: ACCOUNTS[source] },
    command: { type: 'transfer', from: source, to: MORTGAGE_ACCOUNT_ID, amountCents: state.amountCents, note: state.purpose } };
}

/** `fromAlert`: the alert the user tapped stands in for the findings and the explanation (TopUpRequest). */
export function buildTopUpScene(state: TopUpState, presentation: PaymentCardProps['presentation'], spendingCents: number, fromAlert = false) {
  const children: SceneNode[] = fromAlert ? [] : [findings(state)];
  if (state.stage !== 'checking') {
    if (!fromAlert) children.push(authored('top-up-message'));
    const question = authored('top-up-source');
    children.push({ ...question, props: { ...question.props, options: spendingOption(question.props?.['options'], spendingCents),
      selected: state.source ?? '', isDisabled: state.stage !== 'options', navigationMode: 'hidden' } });
    if (state.stage === 'options' && state.error) children.push({ id: 'top-up-error', type: 'text-block', props: { text: state.error } });
  }
  if (state.stage !== 'checking' && state.stage !== 'options') children.push(authored('top-up-acknowledgement'), payment(state, presentation, spendingCents));
  if (state.stage === 'sent') children.push(authored('top-up-outcome'));
  if (state.stage === 'cancelled') children.push({ id: 'top-up-cancelled', type: 'text-block', props: { text: 'Top-up cancelled. Nothing was moved.' } });
  return { ...topUpScene, layout: { ...topUpScene.layout, children } };
}

// What the assistant says at each stage (spoken by browser speech synthesis
// until recorded clips exist).
export function topUpNarration(state: TopUpState): { key: string; text: string } | null {
  const amount = `$${(state.amountCents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  const source = TOP_UP_DEMO.sources[state.source ?? 'money'].label;
  switch (state.stage) {
    case 'checking': return { key: 'checking', text: 'Let me check your mortgage account.' };
    case 'options': return { key: 'options', text: 'It’s $190 short for today’s $1,240 repayment. Should I take it from your Spending, or from USDC?' };
    case 'review': return { key: `review-${state.amountCents}-${state.source ?? ''}`, text: `Here’s the top-up: ${amount} from your ${source} into your mortgage account. Shall I go ahead?` };
    case 'editing': return null;
    case 'sending': return { key: 'sending', text: 'Topping it up now.' };
    case 'sent': return { key: 'sent', text: 'Done. Your mortgage account now covers today’s repayment.' };
    case 'cancelled': return { key: 'cancelled', text: 'Okay, I’ve left your mortgage account as it is.' };
  }
}
