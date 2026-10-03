/**
 * The per-team event feed (sys-11, `docs/DUNGEON-SYSTEMS.md` §10): what happened to a team, in words. Pure: the server
 * loads the rows (`item_events` for now; rewards and boss clears join when their tables exist) and this turns each one
 * into the line ONE viewer may read — §4: the user's team sees everything, the target sees the item and the outcome
 * (and who did it only with `rules.hostile.revealAttacker`), every other team nothing.
 */
import { itemName } from './items.js';
import type { EventRules } from './rules.js';
import type { ItemType, PendingReward } from './types.js';

export interface FeedEntry {
  id: string;
  /** ISO time. */
  at: string;
  kind: 'item' | 'reward';
  text: string;
  item?: ItemType;
  outcome?: string;
  /** The acting team, when the viewer may know it. */
  byTeam?: string;
  /** True when the viewer's own team acted (the client toasts only the others). */
  mine: boolean;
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
  if (typeof detail.stole === 'string') return side === 'actor' ? `took their ${itemName(detail.stole)}` : `they took your ${itemName(detail.stole)}`;
  if (detail.cursed === 'room') return side === 'actor' ? 'their task got heavier' : 'your task got heavier';
  if (detail.cursed === 'next-monster') return side === 'actor' ? 'their next task will be heavier' : 'your next task will be heavier';
  if (detail.swapped === true) return 'you traded places';
  if (typeof detail.sealed === 'string') return `sealed ${an(itemName(detail.sealed))}`;
  if (typeof detail.takeOut === 'string') return `took ${an(itemName(detail.takeOut))} out of its pouch`;
  if (detail.opened === true || detail.picked === true) return 'opened a door';
  if (detail.reroll && typeof detail.reroll === 'object') {
    const r = detail.reroll as { from?: string[]; to?: string[] };
    return `rerolled a reward: ${(r.from ?? []).map(itemName).join(' / ') || '?'} → ${(r.to ?? []).map(itemName).join(' / ') || '?'}`;
  }
  if (detail.picked === false) return 'the lock held';
  return null;
}

/** The line the viewer's team may read for this use, or null when it does not concern them. */
export function feedEntry(src: FeedSource, viewerTeam: string, rules: Pick<EventRules, 'hostile'>): FeedEntry | null {
  const item = itemName(src.item);
  const base = { id: src.id, at: src.at, kind: 'item' as const, item: src.item, outcome: src.outcome };
  const mine = src.byTeam.id === viewerTeam;
  if (mine) {
    const actor = src.byUser || 'Your team';
    if (!src.targetTeam) {
      const did = effect(src.detail, 'actor');
      const text = src.item === 'sealed-pouch' && did ? `${actor} ${did}.` : `${actor} used ${an(item)}${did ? `: ${did}` : ''}.`;
      return { ...base, text, byTeam: src.byTeam.id, mine };
    }
    const them = src.targetTeam.name;
    let tail: string;
    switch (src.outcome) {
      case 'applied': tail = effect(src.detail, 'actor') ?? 'it worked'; break;
      case 'no-effect': tail = 'they had nothing to take'; break;
      case 'reflected': {
        const back = src.detail.reflected;
        tail = `their Mirror Charm sent it back${back === 'applied' ? ` — ${effect(src.detail, 'victim') ?? 'it hit you'}` : back ? ` — your ${PROTECTION[String(back)]} blocked it` : ''}`;
        break;
      }
      default: tail = PROTECTION[src.outcome] ? `blocked by their ${PROTECTION[src.outcome]}` : src.outcome;
    }
    return { ...base, text: `${actor} used ${an(item)} on ${them}: ${tail}.`, byTeam: src.byTeam.id, mine };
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
  return { ...base, text: `${who} used ${an(item)} on you: ${tail}.`, ...(rules.hostile.revealAttacker ? { byTeam: src.byTeam.id } : {}), mine };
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
  if (src.source === 'key') return { ...base, text: `A key dropped with the loot: ${names}.` };
  if (src.source === 'boss') return { ...base, text: src.auto ? `Your team left the boss room: the placement reward was ${names}.` : `${src.byUser || 'Your team'} took the boss placement reward: ${names}.` };
  if (src.source === 'scavenger') return { ...base, text: src.auto ? `Your team left before looking: the Scavenger Bag had found ${names}.` : `${src.byUser || 'Your team'} took ${names} the Scavenger Bag found.` };
  const from = src.pool ? ` from the ${POOL_LABEL[src.pool] ?? src.pool}` : '';
  if (src.auto) return { ...base, text: `Your team left before choosing: the reward${from} was ${names}.` };
  return { ...base, text: `${src.byUser || 'Your team'} took ${names}${from}.` };
}

/** The entries of `feed` that are new since `seen` and were not the viewer's own doing: what the client toasts. */
export function newRivalEntries(feed: readonly FeedEntry[], seen: ReadonlySet<string>): FeedEntry[] {
  return feed.filter((e) => !e.mine && !seen.has(e.id));
}
