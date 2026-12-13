import { matchActions, type WalletAction } from './actions';
import type { AssetDetail } from './assetDetail';

// The assistant's field is three things at once (2026-12-06, Prem's brief): search, actions and questions. What is typed
// is sorted into one of them as it is typed, and offered as rows over the field; nothing here runs anything. A row only
// opens a page or a journey, and every journey still ends on its own confirmation (CLAUDE.md §1).

export type AssistantIntent = 'action' | 'search' | 'question';

export type IntentResult =
  | { id: string; kind: 'view'; label: string; assetId: string }
  | { id: string; kind: 'send-asset'; label: string; assetId: string }
  | { id: string; kind: 'action'; label: string; action: WalletAction }
  | { id: string; kind: 'ask'; label: string };

export interface ClassifiedInput {
  /** Null while nothing is typed. */
  intent: AssistantIntent | null;
  results: IntentResult[];
}

interface IntentAssets { tradable: AssetDetail[]; held: AssetDetail[] }

/** Rows offered at once, "Ask the assistant" not counted. */
export const MAX_INTENT_RESULTS = 5;
/** Assets a bare name opens up into View / Buy / Send. */
const MAX_EXPANDED_ASSETS = 2;
/** With "send" and nothing after it: this many people before what can be sent. */
const SEND_PEOPLE_FIRST = 3;

// "Can I send money abroad?" and "how do I trade?" ask; they do not act.
const QUESTION_WORDS = new Set(['why', 'what', 'whats', 'how', 'when', 'where', 'who', 'which', 'can', 'could', 'should', 'would', 'will',
  'is', 'are', 'am', 'was', 'were', 'do', 'does', 'did', 'explain', 'tell']);
// The words a verb is the first of; matchActions reads the same ones.
const VERBS = new Set(['buy', 'sell', 'swap', 'send', 'pay', 'transfer', 'move']);
// Words that say nothing about who or what: "send to", "send some money to".
const FILLERS = new Set(['to', 'for', 'some', 'money', 'my', 'a', 'the', 'dollars', 'usd', 'worth', 'of']);
const AMOUNT = /^\$?\d[\d,.]*$/;
const AMOUNT_SIGN = '$';

const ASK: IntentResult = { id: 'ask', kind: 'ask', label: 'Ask the assistant' };
const wordsOf = (query: string) => query.trim().toLowerCase().split(/\s+/).filter(Boolean);
const actionResult = (action: WalletAction): IntentResult => ({ id: action.id, kind: 'action', label: action.label, action });
const viewResult = (asset: AssetDetail): IntentResult => ({ id: `view-${asset.id}`, kind: 'view', label: `View ${asset.name} ${asset.symbol}`, assetId: asset.id });
const sendAssetResult = (asset: AssetDetail): IntentResult => ({ id: `send-${asset.id}`, kind: 'send-asset', label: `Send ${asset.symbol}`, assetId: asset.id });

function isQuestion(query: string, words: string[]): boolean {
  const first = words[0]?.replace(/[^a-z]/g, '') ?? '';
  return query.includes('?') || (words.length > 1 && QUESTION_WORDS.has(first));
}

const startsAWord = (text: string, needle: string) => text.toLowerCase().split(/\s+/).some((word) => word.startsWith(needle));

/** "send …": the people it could go to, and the held assets that could be sent. */
function sendResults(rest: string, assets: IntentAssets): IntentResult[] {
  const people = matchActions(`send ${rest}`, assets).map(actionResult);
  const sendable = assets.held.filter((asset) => !rest || startsAWord(asset.symbol, rest) || startsAWord(asset.name, rest)).map(sendAssetResult);
  return rest ? [...people, ...sendable] : [...people.slice(0, SEND_PEOPLE_FIRST), ...sendable];
}

/** A bare name: an asset opens up into what can be done with it, View first; everything else is the actions' own match. */
function searchResults(query: string, assets: IntentAssets): IntentResult[] {
  const held = new Set(assets.held.map((asset) => asset.id));
  let expanded = 0;
  return matchActions(query, assets).flatMap((action): IntentResult[] => {
    const target = action.target;
    if (target.kind !== 'trade') return [actionResult(action)];
    if (expanded >= MAX_EXPANDED_ASSETS) return [viewResult(target.asset)];
    expanded += 1;
    return [viewResult(target.asset), actionResult(action), ...(held.has(target.asset.id) ? [sendAssetResult(target.asset)] : [])];
  });
}

/** What the words after a verb name, by their longest run that names anything: a note around the name ("daniel coffee",
 *  from "send $50 to daniel for coffee") must not empty the rows the name alone had found. */
function namedResults(words: string[], find: (rest: string) => IntentResult[]): IntentResult[] {
  if (words.length === 0) return find('');
  for (let length = words.length; length > 0; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const found = find(words.slice(start, start + length).join(' '));
      if (found.length > 0) return found;
    }
  }
  return [];
}

/** Whether the last word is still being typed and could yet become an amount or a filler. */
function isUnfinished(query: string, words: string[]): boolean {
  const last = /\S$/.test(query) ? words.at(-1) : undefined;
  return last !== undefined && (last === AMOUNT_SIGN || [...FILLERS].some((filler) => filler.startsWith(last)));
}

/** Sorts what is typed in the assistant's field and lists what it could mean, most likely first. */
export function classifyInput(query: string, assets: IntentAssets): ClassifiedInput {
  const words = wordsOf(query);
  if (words.length === 0) return { intent: null, results: [] };
  if (isQuestion(query, words)) return { intent: 'question', results: [] };
  const verb = words[0] !== undefined && VERBS.has(words[0]) && /^\s*\S+\s/.test(query) ? words[0] : undefined;
  const rest = words.slice(1).filter((word) => !FILLERS.has(word) && !AMOUNT.test(word));
  const find = (named: string) => verb === 'send' ? sendResults(named, assets) : matchActions(`${verb} ${named}`, assets).map(actionResult);
  const named = verb ? namedResults(rest, find) : searchResults(query, assets);
  // A word still being typed that names nothing yet ("$", the "t" of "to") must not clear the rows for a keystroke.
  const found = verb && named.length === 0 && isUnfinished(query, words) ? namedResults(rest.slice(0, -1), find) : named;
  // Nothing recognised: it is the assistant's to answer, so no row stands in the way of Send.
  if (found.length === 0) return { intent: 'question', results: [] };
  return { intent: verb ? 'action' : 'search', results: [...found.slice(0, MAX_INTENT_RESULTS), ASK] };
}
