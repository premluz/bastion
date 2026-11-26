import { describe, expect, it } from 'vitest';
import { AGENDA } from '../agentAgenda';
import { parsePaymentRequest } from '../paymentRequestState';
import { parseSendRequest } from '../sendMoneyState';
import { parseTopUpRequest } from '../mortgageTopUpState';
import type { SceneNode } from '../../contracts/scene';
import { registry } from '../../registry/registry';
import { resolveBindings } from '../../renderer/bindings';
import { createKeywordResolver } from './keywordResolver';

const nodesOf = (node: SceneNode): SceneNode[] => [node, ...(node.children ?? []).flatMap(nodesOf)];

const resolver = createKeywordResolver();
const sceneIdFor = async (query: string) => (await resolver.resolve(query))?.scene.id;

describe('market opportunities scenes', () => {
  it('opens from the agenda prompt, which no scenario flow claims first', async () => {
    const prompt = AGENDA.find((item) => item.id === 'opportunities')?.prompt;
    if (!prompt) throw new Error('The opportunities agenda item has no prompt.');
    expect(parseSendRequest(prompt) ?? parseTopUpRequest(prompt) ?? parsePaymentRequest(prompt)).toBeNull();
    expect(await sceneIdFor(prompt)).toBe('market-opportunities');
  });

  it('resolves every follow-up chip to the scene it names, with every node bound', async () => {
    const sceneByLabel: Record<string, string> = { 'Why is Toncoin moving?': 'opportunity-ton-drivers',
      'Compare their risk and return': 'opportunity-risk-return', 'Back to opportunities': 'market-opportunities' };
    const queries = ['view market opportunities', 'why is toncoin moving', 'compare their risk and return'];
    for (const query of queries) {
      const scene = (await resolver.resolve(query))?.scene;
      if (!scene) throw new Error(`"${query}" resolved to no scene.`);
      expect(scene.followUps?.length).toBeGreaterThan(0);
      for (const followUp of scene.followUps ?? []) expect(await sceneIdFor(followUp.intent)).toBe(sceneByLabel[followUp.label]);
      for (const entry of Object.values(scene.data)) expect(entry.kind).not.toBe('missing');
      for (const node of nodesOf(scene.layout)) {
        const entry = registry[node.type];
        if (!entry) throw new Error(`No registry node "${node.type}" in ${scene.id}.`);
        const bound = resolveBindings(node.bind, scene.data);
        expect(bound.missingKeys).toEqual([]);
        const parsed = entry.propSchema.safeParse({ ...node.props, ...bound.props });
        expect(parsed.success, `${scene.id}/${node.id}: ${parsed.error?.message ?? ''}`).toBe(true);
      }
    }
  });
});
