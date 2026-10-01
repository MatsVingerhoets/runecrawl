/**
 * Hostile resolution chain (sys-05, `docs/DUNGEON-SYSTEMS.md` §4). Pure: which protection the target's team (and,
 * after a reflection, the user's team) spends, and where the effect lands. The server applies it under the row locks.
 */
import type { ItemDef } from './items.js';
import type { EventRules, Protection } from './rules.js';
import type { ItemType } from './types.js';

/** relocation = moves the target (Swap Stone; Portal Anchor stops it, Mirror never reflects it); team = a team-targeted
 *  item (Curse, Thief's Hand, Blood Contract); trap = a room trap firing on whoever walks in (Bait Chest; no Mirror). */
export type HostileKind = 'relocation' | 'team' | 'trap';

export type HostileOutcome = 'applied' | 'blocked:shield' | 'blocked:portal-anchor' | 'reflected';

export interface HostileResolution {
  outcome: HostileOutcome;
  /** Where the effect lands: the target, the user (reflected), or nowhere (blocked). */
  lands: 'target' | 'user' | null;
  /** Protective units spent, in order (one per team at most). */
  spent: { team: 'target' | 'user'; item: Protection }[];
  /** After a reflection: what happened on the user's team (`applied` = it hit them). */
  reflected?: 'applied' | 'blocked:shield' | 'blocked:portal-anchor';
}

export const hostileKind = (def: Pick<ItemDef, 'hostile' | 'relocates'>): HostileKind | null =>
  def.hostile === 'trap' ? 'trap' : def.hostile === 'team' ? (def.relocates ? 'relocation' : 'team') : null;

/** Whether a protection reacts to this kind of effect at all. */
function applies(p: Protection, kind: HostileKind, mirrorAllowed: boolean): boolean {
  if (p === 'portal-anchor') return kind === 'relocation';
  if (p === 'mirror-charm') return mirrorAllowed && kind === 'team';
  return true; // shield: every hostile effect
}

/** The first protection in `order` this team holds that reacts to `kind`. Pouched units protect too (the pouch only stops theft). */
function firstProtection(inventory: Record<ItemType, number>, kind: HostileKind, order: readonly Protection[], mirrorAllowed: boolean): Protection | null {
  return order.find((p) => (inventory[p] ?? 0) > 0 && applies(p, kind, mirrorAllowed)) ?? null;
}

/**
 * Resolves one hostile effect. `target` / `user` are the two teams' inventories after the attacking item was consumed.
 * A reflected effect resolves on the user's team with Anchor / Shield only: never reflected twice.
 */
export function resolveHostile(
  kind: HostileKind,
  target: Record<ItemType, number>,
  user: Record<ItemType, number>,
  rules: Pick<EventRules, 'hostile'>,
): HostileResolution {
  const order = rules.hostile.order;
  const first = firstProtection(target, kind, order, true);
  if (!first) return { outcome: 'applied', lands: 'target', spent: [] };
  if (first !== 'mirror-charm') return { outcome: `blocked:${first}`, lands: null, spent: [{ team: 'target', item: first }] };

  const back = firstProtection(user, kind, order, false);
  const spent: HostileResolution['spent'] = [{ team: 'target', item: 'mirror-charm' }];
  if (!back) return { outcome: 'reflected', lands: 'user', spent, reflected: 'applied' };
  // `back` is never the Mirror here (mirrorAllowed false), so it is the Anchor or the Shield
  return { outcome: 'reflected', lands: null, spent: [...spent, { team: 'user', item: back }], reflected: `blocked:${back as Exclude<Protection, 'mirror-charm'>}` };
}

/** One logged hostile use, as far as the feed needs it. */
export interface HostileEvent {
  item: ItemType;
  byTeam: string;
  targetTeam: string;
  outcome: string;
}

/**
 * What a team may learn about a hostile use (spec §4): the user's team everything; the target the item and the outcome,
 * and who did it only with `rules.hostile.revealAttacker`; every other team nothing. Applied when a view is built.
 */
export function hostileNotice(e: HostileEvent, viewer: string, rules: Pick<EventRules, 'hostile'>): { item: ItemType; outcome: string; byTeam?: string; targetTeam?: string } | null {
  if (viewer === e.byTeam) return { item: e.item, outcome: e.outcome, targetTeam: e.targetTeam };
  if (viewer === e.targetTeam) return rules.hostile.revealAttacker ? { item: e.item, outcome: e.outcome, byTeam: e.byTeam } : { item: e.item, outcome: e.outcome };
  return null;
}
