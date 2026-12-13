import topUpJson from '../../scenes/mortgage-top-up.scene.json';
import { HydratedSceneSchema, type SceneNode } from '../contracts/scene';
import { PaymentCardPropsSchema, type PaymentCardProps, type PaymentParty } from '../contracts/props/payment-card';
import { createTopUpState, ethPrice, TOP_UP_DEMO, type TopUpSource, type TopUpState } from './mortgageTopUpState';
import type { LedgerCommand } from './ledger/commands';
import { CURRENT_ACCOUNT_ID } from './ledger/selectors';

export const topUpScene = HydratedSceneSchema.parse(topUpJson);
export const topUpStepDurations = topUpScene.thinking.map((step) => step.durationMs);

function authored(id: string): SceneNode {
  const node = topUpScene.layout.children?.find((child) => child.id === id);
  if (!node) throw new Error(`Top-up scene is missing ${id}`);
  return node;
}

const dollars = (cents: number) => (cents / 100).toFixed(2);
const usd = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ETH_DECIMALS = 6;
const ethUnits = (cents: number) => (cents / 100 / ethPrice()).toLocaleString('en-US', { maximumFractionDigits: ETH_DECIMALS });

// Both ends are the user's own (2026-10-31, direct feedback): drawn as their icons, not as people. Either way the money
// lands in Spending, where Friday's debit takes it (2026-12-07).
const ACCOUNTS: Record<TopUpSource, PaymentParty> = { saving: { name: 'Saving', icon: 'coin' }, eth: { name: 'ETH', icon: 'coin' } };
const SPENDING: PaymentParty = { name: 'Spending', icon: 'wallet' };

/** The confirmation shows the two ends and the amount; the rest is listed under "Transfer details" (2026-11-07, direct feedback:
 *  arrival and fee there, with more fields). A move from Saving lands at once and costs nothing; a sale of ETH shows its
 *  order, as every sale's confirmation does (actionDrafts). */
const topUpDetails = (source: TopUpSource, amountCents: number) => (source === 'eth'
  ? [{ label: 'Order', value: 'Market' }, { label: 'Price', value: usd(Math.round(ethPrice() * 100)) },
    { label: 'You sell', value: `≈ ${ethUnits(amountCents)} ETH` }, { label: 'Fee', value: 'No fee' }]
  : [{ label: 'Arrives', value: 'Instantly' }, { label: 'Network fee', value: 'No fee' }]);

/** What Confirm runs on the ledger: Saving's stablecoin moved into Spending, or ETH sold into it. */
export function topUpCommand(source: TopUpSource, amountCents: number, note: string): LedgerCommand {
  if (source === 'saving') return { type: 'transfer', from: TOP_UP_DEMO.savingAccountId, to: CURRENT_ACCOUNT_ID, amountCents, note };
  const price = ethPrice();
  return { type: 'sell', asset: { assetId: TOP_UP_DEMO.ethId, symbol: 'ETH', quantity: amountCents / 100 / price, price }, to: CURRENT_ACCOUNT_ID };
}

function findings(state: TopUpState): SceneNode {
  const node = authored('top-up-findings');
  const done = state.stage !== 'checking';
  return { ...node, props: { ...node.props, steps: topUpScene.thinking, activeIndex: done ? topUpScene.thinking.length - 1 : state.step, isComplete: done } };
}

function payment(state: TopUpState, presentation: PaymentCardProps['presentation']): SceneNode {
  const node = authored('top-up-payment');
  const source = state.source ?? 'saving';
  return { ...node, props: { ...node.props, presentation, mode: state.stage, error: state.error,
    amount: state.stage === 'editing' ? state.draftAmount : dollars(state.amountCents),
    purpose: state.stage === 'editing' ? state.draftPurpose : state.purpose,
    from: ACCOUNTS[source], to: SPENDING, details: topUpDetails(source, state.amountCents),
    balance: usd(TOP_UP_DEMO.sources[source].balanceCents) } };
}

/** The top-up resolved from the home's banner (2026-12-06): the chat's own card under review, as the confirmation screen
 *  shows it, and the ledger write its Confirm runs (the chat's commit, useTopUpFlows). */
export function alertTopUp(source: TopUpSource): { confirmation: PaymentCardProps & { from: PaymentParty }; command: LedgerCommand } {
  const state: TopUpState = { ...createTopUpState(0, 0, true), source, stage: 'review' };
  const card = PaymentCardPropsSchema.parse(payment(state, 'page').props);
  return { confirmation: { ...card, from: ACCOUNTS[source] }, command: topUpCommand(source, state.amountCents, state.purpose) };
}

/** `fromAlert`: the alert the user tapped stands in for the findings and the explanation (TopUpRequest). */
export function buildTopUpScene(state: TopUpState, presentation: PaymentCardProps['presentation'], fromAlert = false) {
  const children: SceneNode[] = fromAlert ? [] : [findings(state)];
  if (state.stage !== 'checking') {
    if (!fromAlert) children.push(authored('top-up-message'));
    const question = authored('top-up-source');
    children.push({ ...question, props: { ...question.props,
      selected: state.source ?? '', isDisabled: state.stage !== 'options', navigationMode: 'hidden' } });
    if (state.stage === 'options' && state.error) children.push({ id: 'top-up-error', type: 'text-block', props: { text: state.error } });
  }
  if (state.stage !== 'checking' && state.stage !== 'options') children.push(authored('top-up-acknowledgement'), payment(state, presentation));
  if (state.stage === 'sent') children.push(authored('top-up-outcome'));
  if (state.stage === 'cancelled') children.push({ id: 'top-up-cancelled', type: 'text-block', props: { text: 'Cancelled. Nothing was moved; Spending is still short for Friday.' } });
  return { ...topUpScene, layout: { ...topUpScene.layout, children } };
}

// What the assistant says at each stage (spoken by browser speech synthesis
// until recorded clips exist).
export function topUpNarration(state: TopUpState): { key: string; text: string } | null {
  const amount = `$${(state.amountCents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  const how = state.source === 'eth' ? `selling ${amount} of your ETH` : `moving ${amount} from your Saving`;
  switch (state.stage) {
    case 'checking': return { key: 'checking', text: 'Let me check what’s coming out of Spending.' };
    case 'options': return { key: 'options', text: 'Your $1,240 mortgage payment comes out on Friday, and Spending is $215.89 short. Should I move $216 from Saving, or sell $216 of ETH?' };
    case 'review': return { key: `review-${state.amountCents}-${state.source ?? ''}`, text: `Here it is: ${how} into Spending. Shall I go ahead?` };
    case 'editing': return null;
    case 'sending': return { key: 'sending', text: 'Moving it now.' };
    case 'sent': return { key: 'sent', text: 'Done. Spending now covers Friday’s mortgage payment.' };
    case 'cancelled': return { key: 'cancelled', text: 'Okay, I’ve left it. Spending is still short for Friday.' };
  }
}
