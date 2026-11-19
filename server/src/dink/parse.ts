import { isoDurationSeconds } from '@runecrawl/shared';

/** The slice of a Dink webhook we act on. See https://github.com/pajlads/DinkPlugin/blob/master/docs/json-examples.md */
export interface DinkLoot {
  type: 'LOOT';
  playerName: string;
  source: string | null;
  /** `priceEach`: Dink's GE price per unit (null when it sent none) — the Forager's Pouch threshold reads it (crypt-03). */
  items: { name: string; quantity: number; id: number | null; priceEach: number | null }[];
  /** `extra.killCount`: the player's count for `source` after this loot, when Dink knows it — counted like a `KILL_COUNT` (owner 2026-11-19). */
  killCount?: number | null;
  /** `extra.category` (RuneLite's LootRecordType: NPC, EVENT, PICKPOCKET, PLAYER, …): only NPC loot proves a kill (service.ts). */
  category?: string | null;
}

/** A Combat Achievement task completed (or completed again, with the OSRS repeat setting on; ca-03). */
export interface DinkCa {
  type: 'COMBAT_ACHIEVEMENT';
  playerName: string;
  task: string;
  /** Jagex's tier as Dink sends it (`GRANDMASTER`), for the log. */
  tier: string | null;
}

/** A boss kill / activity completion with its count and, when Dink found one, its duration (ca-03 kill-time). */
export interface DinkKill {
  type: 'KILL_COUNT';
  playerName: string;
  boss: string;
  count: number | null;
  /** `extra.time` in seconds; null when Dink sent no time or one that is not an ISO-8601 duration. */
  seconds: number | null;
}

export type DinkParse =
  | { kind: 'loot'; loot: DinkLoot }
  | { kind: 'ca'; ca: DinkCa }
  | { kind: 'kill'; kill: DinkKill }
  | { kind: 'other'; type: string }
  | { kind: 'invalid'; reason: string };

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function parseDinkPayload(raw: unknown): DinkParse {
  if (!raw || typeof raw !== 'object') return { kind: 'invalid', reason: 'payload is not an object' };
  const p = raw as Record<string, unknown>;
  const type = typeof p.type === 'string' ? p.type : '';
  if (!type) return { kind: 'invalid', reason: 'missing type' };
  // task-pool-03: CLUE stays ignored — Dink's loot notifier already reports a casket's reward ("Include Clue Loot", on by
  // default), so counting the CLUE notification too would count every casket twice
  if (type !== 'LOOT' && type !== 'COMBAT_ACHIEVEMENT' && type !== 'KILL_COUNT' && type !== 'PET') return { kind: 'other', type };
  const playerName = str(p.playerName);
  if (!playerName) return { kind: 'invalid', reason: 'missing playerName' };
  const extra = (p.extra ?? {}) as Record<string, unknown>;
  if (type === 'COMBAT_ACHIEVEMENT') {
    const task = str(extra.task);
    if (!task) return { kind: 'invalid', reason: 'missing extra.task' };
    return { kind: 'ca', ca: { type, playerName, task, tier: str(extra.tier) || null } };
  }
  if (type === 'KILL_COUNT') {
    const boss = str(extra.boss);
    if (!boss) return { kind: 'invalid', reason: 'missing extra.boss' };
    const count = typeof extra.count === 'number' && extra.count >= 0 ? Math.floor(extra.count) : null;
    return { kind: 'kill', kill: { type, playerName, boss, count, seconds: isoDurationSeconds(extra.time) } };
  }
  // owner 2026-10-22: a boss's pet clears its task at once — Dink reports it as a PET notification, counted here as one
  // drop of that pet (`DropTask.pet`). Without `extra.petName` (Dink could not tell which pet) there is nothing to count.
  if (type === 'PET') {
    const petName = str(extra.petName);
    if (!petName) return { kind: 'other', type: 'PET without petName' };
    return { kind: 'loot', loot: { type: 'LOOT', playerName, source: 'Pet', items: [{ name: petName, quantity: 1, id: null, priceEach: null }] } };
  }
  const rawItems = Array.isArray(extra.items) ? extra.items : [];
  const items = rawItems
    .map((it) => {
      const o = (it ?? {}) as Record<string, unknown>;
      const name = typeof o.name === 'string' ? o.name.trim() : '';
      const quantity = typeof o.quantity === 'number' && o.quantity > 0 ? Math.floor(o.quantity) : 1;
      return { name, quantity, id: typeof o.id === 'number' ? o.id : null, priceEach: typeof o.priceEach === 'number' && o.priceEach >= 0 ? o.priceEach : null };
    })
    .filter((it) => it.name);
  const killCount = typeof extra.killCount === 'number' && extra.killCount >= 0 ? Math.floor(extra.killCount) : null;
  return { kind: 'loot', loot: { type: 'LOOT', playerName, source: typeof extra.source === 'string' ? extra.source : null, items, killCount, category: str(extra.category) || null } };
}

/** RSN comparison: Keycloak/Dink casing and space/underscore/dash differences are not the player's fault. */
export const sameRsn = (a: string | null | undefined, b: string | null | undefined): boolean =>
  !!a && !!b && a.trim().toLowerCase().replace(/[\s_-]+/g, ' ') === b.trim().toLowerCase().replace(/[\s_-]+/g, ' ');
