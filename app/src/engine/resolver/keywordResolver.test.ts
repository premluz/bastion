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

  // Suggested questions came off every answer (2026-12-01, direct feedback).
  it('resolves each answer with every node bound and valid, and no suggested questions', async () => {
    const queries = ['view market opportunities', 'why is toncoin moving', 'compare their risk and return', 'how did my portfolio do last month?'];
    for (const query of queries) {
      const scene = (await resolver.resolve(query))?.scene;
      if (!scene) throw new Error(`"${query}" resolved to no scene.`);
      expect(scene.followUps).toBeUndefined();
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

describe('keyword resolver matching', () => {
  it('resolves every authored intent to its own scene', async () => {
    const manifest = (await import('../../../scenes/manifest.json')).default as { scenes: { id: string; intents: string[] }[] };
    const strays: string[] = [];
    for (const entry of manifest.scenes) for (const intent of entry.intents) {
      const id = await sceneIdFor(intent);
      if (id !== entry.id) strays.push(`"${intent}" (${entry.id}) → ${id}`);
    }
    expect(strays).toEqual([]);
  });
  it('hands back the same hydrated scene on a second ask, and nothing for an unrelated one', async () => {
    const first = await resolver.resolve('view market opportunities');
    expect((await resolver.resolve('view market opportunities'))?.scene).toBe(first?.scene);
    expect(await resolver.resolve('zebra crossing timetable')).toBeNull();
  });
});
