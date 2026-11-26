/**
 * The per-team event feed (sys-11, `docs/DUNGEON-SYSTEMS.md` §10): what happened to a team, in words. Pure: the server
 * loads the rows (`item_events` for now; rewards and boss clears join when their tables exist) and this turns each one
 * into the line ONE viewer may read — §4: the user's team sees everything, the target sees the item and the outcome
 * (and who did it only with `rules.hostile.revealAttacker`), every other team nothing.
 */
import { RELIC_TEXT } from './crypt.js';
import { BONE_RUNE, itemName } from './items.js';
import type { RelicId } from './rules.js';
import { ordinal } from './pending.js';
import type { EventRules, Rarity } from './rules.js';
import type { ItemType, PendingReward } from './types.js';

export interface FeedEntry {
  id: string;
  /** ISO time. */
  at: string;
  kind: 'item' | 'reward' | 'boss';
  text: string;
  item?: ItemType;
  outcome?: string;
  /** The acting team, when the viewer may know it. */
  byTeam?: string;
  /** True when the viewer's own team acted (the client toasts only the others). */
  mine: boolean;
  /** sys-15: the team the item was aimed at, for the board's effect on its character — the viewer's own team, or the
   * rival the viewer's team picked itself (so it never tells a team something it did not already know). */
  onTeam?: string;
  /** sys-15b gate unlock: the viewer's own team used a rune / Null Shard on the barrier towards room `to`; `open`: it broke. */
  gate?: { to: string; open: boolean };
}

/** One logged use, as the server loads it (names resolved). */
export interface FeedSource {
  id: string;
  at: string;
  item: ItemType;
  outcome: string;
  detail: Record<string, unknown>;
  byTeam: { id: string; name: string };
  /** The member who acted, by display name (sys-16: the feed names them). */
  byUser?: string | null;
  targetTeam?: { id: string; name: string } | null;
}

const PROTECTION: Record<string, string> = { 'blocked:shield': 'Shield', 'blocked:portal-anchor': 'Portal Anchor' };
const an = (name: string) => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;

/** What the effect did, from the side of whoever caused it (`actor`) or suffered it (`victim`). */
function effect(detail: Record<string, unknown>, side: 'actor' | 'victim'): string | null {
  if (typeof detail.title === 'string' && typeof detail.task === 'string' && !detail.fulfilled && !detail.cleared) return side === 'actor' ? `their dungeon is frozen until they: ${detail.title}` : `your dungeon is frozen until you: ${detail.title}`; // contract-02
  if (typeof detail.stole === 'string') return side === 'actor' ? `took their ${itemName(detail.stole)}` : `they took your ${itemName(detail.stole)}`;
  if (detail.cursed === 'room') return side === 'actor' ? 'their task got heavier' : 'your task got heavier';
  if (detail.cursed === 'next-monster') return side === 'actor' ? 'their next task will be heavier' : 'your next task will be heavier';
  if (detail.swapped === true) return 'you traded places';
  if (typeof detail.sealed === 'string') return `sealed ${an(itemName(detail.sealed))}`;
  if (typeof detail.takeOut === 'string') return `took ${an(itemName(detail.takeOut))} out of its pouch`;
  if (detail.opened === true || detail.picked === true) return 'opened a barrier';
  if (detail.reroll && typeof detail.reroll === 'object') {
    const r = detail.reroll as { from?: string[]; to?: string[] };
    return `rerolled a reward: ${(r.from ?? []).map(itemName).join(' / ') || '?'} → ${(r.to ?? []).map(itemName).join(' / ') || '?'}`;
  }
  if (detail.picked === false) return 'the barrier held';
  if (detail.sprung === true) return side === 'actor' ? 'it caught them' : 'it caught you'; // room-types-07: the trap went off on arrival
  return null;
}

/** The line the viewer's team may read for this use, or null when it does not concern them. */
export function feedEntry(src: FeedSource, viewerTeam: string, rules: Pick<EventRules, 'hostile'>): FeedEntry | null {
  const item = itemName(src.item);
  const base = { id: src.id, at: src.at, kind: 'item' as const, item: src.item, outcome: src.outcome };
  const mine = src.byTeam.id === viewerTeam;
  // contract-03: a Blood Contract ending is logged by the team that was bound (`byTeam`), aimed at its caster
  if (src.item === 'blood-contract' && (src.detail.fulfilled === true || src.detail.cleared === true)) {
    const how = src.detail.cleared === true ? 'lifted by the dungeon master' : 'fulfilled';
    if (mine) return { ...base, text: `Blood Contract ${how}${typeof src.detail.title === 'string' ? ` (${src.detail.title})` : ''}: your dungeon tasks are open again.`, byTeam: src.byTeam.id, mine };
    if (src.targetTeam?.id !== viewerTeam) return null;
    return { ...base, text: `${src.byTeam.name}'s Blood Contract was ${how}.`, byTeam: src.byTeam.id, mine };
  }
  if (mine) {
    const actor = src.byUser || 'Your team';
    if (!src.targetTeam) {
      const did = effect(src.detail, 'actor');
      const text = src.item === 'sealed-pouch' && did ? `${actor} ${did}.` : `${actor} used ${an(item)}${did ? `: ${did}` : ''}.`;
      const gate = typeof src.detail.to === 'string' && (src.detail.opened === true || typeof src.detail.picked === 'boolean') ? { gate: { to: src.detail.to, open: src.detail.opened === true || src.detail.picked === true } } : {};
      return { ...base, text, byTeam: src.byTeam.id, mine, ...gate };
    }
    const them = src.targetTeam.name;
    let tail: string;
    switch (src.outcome) {
      case 'applied': tail = effect(src.detail, 'actor') ?? 'it worked'; break;
      case 'no-effect': tail = src.item === 'blood-contract' ? 'it bound no one' : 'they had nothing to take'; break;
      case 'reflected': {
        const back = src.detail.reflected;
        tail = `their Mirror Charm sent it back${back === 'applied' ? ` — ${effect(src.detail, 'victim') ?? 'it hit you'}` : back ? ` — your ${PROTECTION[String(back)]} blocked it` : ''}`;
        break;
      }
      default: tail = PROTECTION[src.outcome] ? `blocked by their ${PROTECTION[src.outcome]}` : src.outcome;
    }
    return { ...base, text: `${actor} used ${an(item)} on ${them}: ${tail}.`, byTeam: src.byTeam.id, mine, onTeam: src.targetTeam.id };
  }
  if (src.targetTeam?.id !== viewerTeam) return null;
  const who = rules.hostile.revealAttacker ? src.byTeam.name : 'A rival team';
  let tail: string;
  switch (src.outcome) {
    case 'applied': tail = effect(src.detail, 'victim') ?? 'it hit you'; break;
    case 'no-effect': tail = 'there was nothing to take'; break;
    case 'reflected': {
      const back = src.detail.reflected;
      tail = `your Mirror Charm sent it back${back === 'applied' ? ` — ${effect(src.detail, 'actor') ?? 'it hit them'}` : back ? ` — their ${PROTECTION[String(back)]} blocked it` : ''}`;
      break;
    }
    default: tail = PROTECTION[src.outcome] ? `your ${PROTECTION[src.outcome]} blocked it` : src.outcome;
  }
  return { ...base, text: `${who} used ${an(item)} on you: ${tail}.`, ...(rules.hostile.revealAttacker ? { byTeam: src.byTeam.id } : {}), mine, onTeam: viewerTeam };
}

/** One reward_log row, as the server loads it (reward-02). Only the team itself ever sees its rewards. */
export interface RewardSource {
  id: string;
  at: string;
  source: string;
  pool: string | null;
  items: PendingReward['items'];
  auto: boolean;
  byUser?: string | null;
}

const list = (names: string[]): string => (names.length <= 1 ? names[0] ?? 'nothing' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const POOL_LABEL: Record<string, string> = { buff: 'Buff pool', sabotage: 'Sabotage pool', general: 'treasure' };

/** The team's own line for a granted reward: who took what from which pool, or that it resolved itself on leaving. */
export function rewardFeedEntry(src: RewardSource): FeedEntry {
  const names = list(src.items.map((i) => an(itemName(i.item))));
  const base = { id: src.id, at: src.at, kind: 'reward' as const, mine: true, item: src.items[0]?.item };
  if (src.source === 'key') return { ...base, text: `A rune dropped with the loot: ${names}.` };
  if (src.source === 'bone') return { ...base, text: src.items[0]?.item === BONE_RUNE ? 'A Bone Rune Shard dropped with the loot: your shards forged the Bone Rune.' : 'A Bone Rune Shard dropped with the loot.' };
  if (src.source === 'crypt') return { ...base, text: `Your team cleared the crypt: the ${RELIC_TEXT[src.items[0]?.item as RelicId]?.name ?? 'relic'} is yours for the rest of the event.` };
  if (src.source === 'boss') return { ...base, text: src.auto ? `Your team left the boss room: the placement reward was ${names}.` : `${src.byUser || 'Your team'} took the boss placement reward: ${names}.` };
  if (src.source === 'pouch') {
    const from = src.pool ? ` from the ${POOL_LABEL[src.pool] ?? src.pool}` : '';
    return { ...base, text: src.auto ? `Your team left before choosing: the full Forager's Pouch gave ${names}${from}.` : `The Forager's Pouch was full: ${src.byUser || 'your team'} took ${names}${from}.` };
  }
  if (src.source === 'scavenger') return { ...base, text: src.auto ? `Your team left before looking: the Scavenger Bag had found ${names}.` : `${src.byUser || 'Your team'} took ${names} the Scavenger Bag found.` };
  const from = src.pool ? ` from the ${POOL_LABEL[src.pool] ?? src.pool}` : '';
  if (src.auto) return { ...base, text: `Your team left before choosing: the reward${from} was ${names}.` };
  return { ...base, text: `${src.byUser || 'Your team'} took ${names}${from}.` };
}

/** One boss clear, as the server loads it (boss-reward-02): public to every team of the event. */
export interface BossClearSource {
  id: string;
  at: string;
  team: { id: string; name: string };
  /** The boss room's name (e.g. "Tombs of Amascut"). */
  bossName: string;
  place: number;
  /** The placement reward's rarity (never the item), null beyond the rewarded places. */
  rarity: Rarity | null;
}

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** The board-wide line for a boss clear: who, which boss, which place and the reward's rarity — never the item. */
export function bossFeedEntry(src: BossClearSource, viewerTeam: string): FeedEntry {
  const mine = src.team.id === viewerTeam;
  const who = mine ? 'Your team' : src.team.name;
  return { id: src.id, at: src.at, kind: 'boss', text: `${who} cleared ${src.bossName}: ${ordinal(src.place)}${src.rarity ? `, ${cap(src.rarity)} reward` : ''}.`, byTeam: src.team.id, mine };
}

/** The entries of `feed` that are new since `seen` and were not the viewer's own doing: what the client toasts. */
export function newRivalEntries(feed: readonly FeedEntry[], seen: ReadonlySet<string>): FeedEntry[] {
  return feed.filter((e) => !e.mine && !seen.has(e.id));
}

/** How many missed events the hero tells one by one when a player comes back (owner 2026-11-19); older ones become one closing line. */
export const CATCH_UP_MAX = 5;

/**
 * feed-catch-up: what a returning player missed — what rivals did TO THE TEAM (item uses aimed at it; never the own
 * team's doings, and never event-wide news like a rival's boss clear: owner 2026-11-19, those go to Discord) newer than the moment the
 * player last saw the feed (`seenAt`, ISO; null = never looked, so nothing counts as missed). `tell` is the newest
 * `max` of them in the order they happened; `more` counts the older ones left untold.
 */
export function missedEntries(feed: readonly FeedEntry[], seenAt: string | null | undefined, max = CATCH_UP_MAX): { tell: FeedEntry[]; more: number } {
  if (!seenAt) return { tell: [], more: 0 };
  const seen = Date.parse(seenAt);
  const missed = feed.filter((e) => e.kind === 'item' && !e.mine && Date.parse(e.at) > seen).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return { tell: missed.slice(-max), more: Math.max(0, missed.length - max) };
}

/** The hero's closing line after a catch-up that left older events untold. */
export const catchUpMoreLine = (more: number): string => `...and ${more} more ${more === 1 ? 'thing' : 'things'} happened before that.`;
