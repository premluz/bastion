import type { Contact, LedgerSeed, Transaction } from '../../contracts/ledger';

// The ledger's past (2026-11-20): ninety days of believable activity generated from the seed's rules — salary, rent and
// bills on their day of the month, card spending at the user's usual places, money to and from friends, the odd top-up —
// on a fixed random seed, so every device and every reset tells the same story. Only the latest few rows are authored.

type Random = () => number;
const DAY_MS = 86_400_000;
const EARLIEST_HOUR = 7;
const WAKING_HOURS = 15;
const MINUTES_PER_HOUR = 60;
const MINUTE_MS = 60_000;

/** mulberry32: small, fast and the same on every engine, which Math.random is not. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const between = (random: Random, min: number, max: number) => Math.round(min + random() * (max - min));
const pick = <T>(random: Random, items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
/** How many times something that happens `perWeek` times a week happens on one day. */
const timesToday = (random: Random, perWeek: number) => { const rate = perWeek / 7; return Math.floor(rate) + (random() < rate % 1 ? 1 : 0); };

function dayAt(anchor: Date, daysAgo: number, random: Random): Date {
  const day = new Date(anchor.getTime() - daysAgo * DAY_MS);
  day.setHours(EARLIEST_HOUR + Math.floor(random() * WAKING_HOURS), Math.floor(random() * MINUTES_PER_HOUR), 0, 0);
  return day;
}

type Draft = Omit<Transaction, 'id' | 'at'> & { at: Date };

function recurringOn(seed: LedgerSeed, day: Date, random: Random, contacts: Record<string, Contact>): Draft[] {
  return seed.recurring.filter((rule) => rule.dayOfMonth === day.getDate()).map((rule) => {
    const swing = rule.variance ? 1 + (random() * 2 - 1) * rule.variance : 1;
    const moneyCents = Math.round(rule.amountCents * swing);
    const contact = rule.contactId ? contacts[rule.contactId] : undefined;
    const logo = rule.logo ?? contact?.logo;
    const counterparty = { name: contact?.name ?? rule.name, ...(rule.contactId ? { contactId: rule.contactId } : {}), ...(logo ? { logo } : {}) };
    const legs = rule.asset ? [{ assetId: rule.asset.assetId, symbol: rule.asset.symbol, quantity: -moneyCents / 100 / rule.asset.priceUsd }] : [];
    const category = rule.category ?? contact?.category;
    const title = rule.kind === 'received' ? `From ${rule.name}` : rule.name;
    return { at: day, kind: rule.kind, title, detail: rule.detail, status: 'confirmed', moneyCents, legs, counterparty,
      ...(category ? { category } : {}) } satisfies Draft;
  });
}

function spendingOn(seed: LedgerSeed, anchor: Date, daysAgo: number, random: Random): Draft[] {
  return seed.merchants.flatMap((merchant) => Array.from({ length: timesToday(random, merchant.perWeek) }, (): Draft => ({
    at: dayAt(anchor, daysAgo, random), kind: 'card', title: merchant.name, detail: merchant.detail, status: 'confirmed',
    moneyCents: -between(random, merchant.minCents, merchant.maxCents), legs: [], category: merchant.category,
    counterparty: { name: merchant.name, ...(merchant.logo ? { logo: merchant.logo } : {}) },
  })));
}

function friendsOn(seed: LedgerSeed, anchor: Date, daysAgo: number, random: Random, people: Contact[]): Draft[] {
  const { peerToPeer: p2p } = seed;
  const make = (direction: 'sent' | 'received'): Draft => {
    const person = pick(random, people);
    const cents = between(random, p2p.minCents, p2p.maxCents);
    return { at: dayAt(anchor, daysAgo, random), kind: direction, title: `${direction === 'sent' ? 'To' : 'From'} ${person.name}`,
      detail: pick(random, p2p.notes), status: 'confirmed', moneyCents: direction === 'sent' ? -cents : cents, legs: [],
      counterparty: { name: person.name, contactId: person.id } };
  };
  return [...Array.from({ length: timesToday(random, p2p.sentPerWeek) }, () => make('sent')),
    ...Array.from({ length: timesToday(random, p2p.receivedPerWeek) }, () => make('received'))];
}

function topUpsOn(seed: LedgerSeed, anchor: Date, daysAgo: number, random: Random): Draft[] {
  return Array.from({ length: timesToday(random, seed.topUps.perWeek) }, (): Draft => ({
    at: dayAt(anchor, daysAgo, random), kind: 'deposit', title: 'Deposited', detail: seed.topUps.name, status: 'confirmed',
    moneyCents: between(random, seed.topUps.minCents, seed.topUps.maxCents), legs: [], category: 'other',
  }));
}

function authored(seed: LedgerSeed, anchor: Date): Draft[] {
  return seed.recent.map(({ daysAgo, time, ...row }) => {
    const at = new Date(anchor.getTime() - daysAgo * DAY_MS);
    const [hours, minutes] = time.split(':').map(Number);
    at.setHours(hours ?? 0, minutes ?? 0, 0, 0);
    // A row authored for "this morning" can't sit in the future when the app is first opened before it.
    return { ...row, at: at > anchor ? new Date(anchor.getTime() - MINUTE_MS) : at };
  });
}

/** Everything that happened before the ledger was seeded, newest first: the authored rows, then the generated past. */
export function generateHistory(seed: LedgerSeed, anchor: Date, contacts: Record<string, Contact>): Transaction[] {
  const random = seededRandom(seed.randomSeed);
  const people = Object.values(contacts).filter((contact) => contact.kind === 'person');
  if (!people.length) throw new Error('Ledger history needs at least one person in universe/contacts.json.');
  const authoredDays = Math.max(0, ...seed.recent.map((row) => row.daysAgo));
  const generated: Draft[] = [];
  // Bills and salary keep their day of the month even inside the authored days; everyday spending fills only the days before.
  for (let daysAgo = 1; daysAgo <= seed.historyDays; daysAgo += 1) {
    generated.push(...recurringOn(seed, dayAt(anchor, daysAgo, random), random, contacts));
    if (daysAgo <= authoredDays) continue;
    generated.push(...spendingOn(seed, anchor, daysAgo, random), ...friendsOn(seed, anchor, daysAgo, random, people),
      ...topUpsOn(seed, anchor, daysAgo, random));
  }
  return [...authored(seed, anchor), ...generated]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .map(({ at, ...row }, index) => ({ ...row, id: `seed-${String(index).padStart(4, '0')}`, at: at.toISOString() }));
}
