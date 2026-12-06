import { describe, expect, it } from 'vitest';
import type { HydratedScene, SceneNode } from '../contracts/scene';
import { findPane, hasPreparingStep, holdPane } from './paneHold';
import { createSendState } from './sendMoneyState';
import { buildSendTransferScene } from './sendMoneyConversation';
import { buildPaymentRequestScene } from './paymentRequestScenes';

const PANE = 'payment-card';
const types = (scene: HydratedScene) => scene.layout.children?.map((node) => node.type);
const scene = (children: SceneNode[]): HydratedScene => ({ id: 's', title: 's', intents: [], thinking: [], data: {},
  layout: { id: 'root', type: 'content-group', children } });

describe('holdPane', () => {
  const authored = scene([{ id: 'a', type: 'text-block' }, { id: 'p', type: PANE }, { id: 'o', type: 'text-block' }]);

  it('seeds a preparing step where the pane will be and says nothing after it', () => {
    const held = holdPane(authored, PANE, 'seed', 'Preparing transfer');
    expect(types(held)).toEqual(['text-block', 'thinking-findings']);
    expect(held.layout.children?.[1]?.props).toMatchObject({ label: 'Preparing transfer', isComplete: false });
  });

  it('covers the pane: it is in the thread, what follows it waits', () => {
    expect(types(holdPane(authored, PANE, 'cover', 'Preparing transfer'))).toEqual(['text-block', PANE]);
  });

  it('leaves a scene without the pane alone', () => {
    const plain = scene([{ id: 'a', type: 'text-block' }]);
    expect(holdPane(plain, PANE, 'seed', 'Preparing transfer')).toBe(plain);
    expect(findPane(plain, PANE)).toBeUndefined();
  });

  // Two real scenarios, built differently: the request has no steps before its card, the send narrates its own.
  it('adds a step to the payment request, which has none before its card', () => {
    const request = buildPaymentRequestScene({ stage: 'review', step: 0, dueAt: 0 }, 'inline');
    expect(hasPreparingStep(request, PANE)).toBe(false);
    expect(types(holdPane(request, PANE, 'seed', 'Preparing transfer'))?.at(-1)).toBe('thinking-findings');
    expect(holdPane(request, PANE, 'seed', 'Preparing transfer').layout.children?.at(-1)?.id).toBe('pane-preparing');
  });

  it('adds none to the send, whose own steps already prepare the transfer', () => {
    const state = { ...createSendState({ amountCents: 1000, purpose: 'Coffee' }, 0, 0), stage: 'review' as const,
      recipient: 'daniel-smith', preparationStarted: true };
    const send = buildSendTransferScene(state, 'inline');
    expect(hasPreparingStep(send, PANE)).toBe(true);
    const held = holdPane(send, PANE, 'seed', 'Preparing transfer');
    expect(held.layout.children?.at(-1)?.id).toBe('transfer-findings');
    expect(findPane(held, PANE)).toBeUndefined();
  });
});
