import { describe, expect, it } from 'vitest';
import type { AssetDetail } from './assetDetail';
import { classifyInput, MAX_INTENT_RESULTS } from './assistantIntent';

const asset = (id: string, symbol: string, name: string): AssetDetail => ({ id, symbol, name, price: 1, dayChangePercent: 0, stats: [] });
const eth = asset('eth', 'ETH', 'Ethereum');
const assets = { tradable: [asset('aapl', 'AAPL', 'Apple'), eth, asset('sol', 'SOL', 'Solana')], held: [eth] };
const classify = (query: string) => classifyInput(query, assets);
const labels = (query: string) => classify(query).results.map((result) => result.label);

describe('classifyInput', () => {
  it('offers nothing before anything is typed', () => {
    expect(classify('   ')).toEqual({ intent: null, results: [] });
  });
  it('opens a held asset into view, buy and send, view first', () => {
    expect(classify('ETH').intent).toBe('search');
    expect(labels('ETH')).toEqual(['View Ethereum ETH', 'Buy ETH', 'Send ETH', 'Ask the assistant']);
  });
  it('never offers to send what is not held', () => {
    expect(labels('sol')).toEqual(['View Solana SOL', 'Buy SOL', 'Ask the assistant']);
  });
  it('finds the action itself from a lone verb', () => {
    expect(classify('Send').intent).toBe('search');
    expect(labels('Send')[0]).toBe('Send money');
    expect(labels('sen')[0]).toBe('Send money');
  });
  it('suggests who and what once the verb is followed, with or without "to"', () => {
    for (const query of ['send ', 'send to', 'send to ', 'Send $50 to ']) {
      const { intent, results } = classify(query);
      expect(intent).toBe('action');
      expect(results.some((result) => result.kind === 'action' && result.label.startsWith('Send to'))).toBe(true);
      expect(results.some((result) => result.kind === 'send-asset' && result.label === 'Send ETH')).toBe(true);
    }
  });
  it('narrows the send by a person or a held asset', () => {
    expect(labels('send to ana')).toEqual(['Send to Ana Lim', 'Ask the assistant']);
    expect(labels('send eth')).toEqual(['Send ETH', 'Ask the assistant']);
    expect(labels('send 50 to daniel')).toEqual(['Send to Daniel Smith', 'Send to Daniel Jones', 'Ask the assistant']);
  });
  it('keeps the rows a name found when a note is typed around it', () => {
    const daniels = ['Send to Daniel Smith', 'Send to Daniel Jones', 'Ask the assistant'];
    for (const query of ['send $50 to daniel for coffee', 'send $50 to daniel f', 'send $50 for coffee to daniel']) expect(labels(query)).toEqual(daniels);
    expect(labels('send eth for rent')).toEqual(['Send ETH', 'Ask the assistant']);
    expect(labels('buy aapl now please')).toEqual(['Buy AAPL', 'Ask the assistant']);
  });
  it('keeps rows up at every keystroke of a sentence', () => {
    for (const sentence of ['send $50 to daniel for coffee', 'pay ana for the dollars', 'buy $20 of aapl for my mum']) {
      const verbEnd = sentence.indexOf(' ') + 1;
      for (let end = verbEnd; end <= sentence.length; end += 1) expect(labels(sentence.slice(0, end)), sentence.slice(0, end)).not.toEqual([]);
    }
  });
  it('keeps the other verbs to their own kind', () => {
    expect(classify('buy a').intent).toBe('action');
    expect(labels('buy aa')).toEqual(['Buy AAPL', 'Ask the assistant']);
    expect(labels('sell ')).toEqual(['Sell ETH', 'Ask the assistant']);
  });
  it('reads a question as a question, even one about an action', () => {
    for (const query of ['why did I spend more on dining?', 'Can I send money abroad', 'how do I trade', 'send eth?']) {
      expect(classify(query)).toEqual({ intent: 'question', results: [] });
    }
  });
  it('still searches a lone word that could open a question', () => {
    expect(labels('do')).not.toContain('View Ethereum ETH');
    expect(classify('eth').intent).toBe('search');
  });
  it('leaves what it does not recognise to the assistant', () => {
    expect(classify('zzzz')).toEqual({ intent: 'question', results: [] });
    expect(classify('send zzzz')).toEqual({ intent: 'question', results: [] });
  });
  it('caps the rows and always ends on asking the assistant', () => {
    const { results } = classify('send ');
    expect(results.length).toBeLessThanOrEqual(MAX_INTENT_RESULTS + 1);
    expect(results.at(-1)).toEqual({ id: 'ask', kind: 'ask', label: 'Ask the assistant' });
  });
});
