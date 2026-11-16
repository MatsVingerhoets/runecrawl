import type { DropTask } from './types.js';
import { ACTIVITIES, CA_IDS } from './ca.js';
import { CONTRACT_IDS, CONTRACT_POOL, contractMinutes } from './contractPool.js';
import { TASK_POOL } from './taskPool.js';

/**
 * Event rules (sys-01, `docs/DUNGEON-SYSTEMS.md` §2): every tunable number of the dungeon systems in one typed object.
 * `DEFAULT_RULES` holds the DEV DEFAULTS from the spec — starting values the owner balances per event, not permanent
 * rules. An event stores only its overrides (`events.rules`); `mergeRules` lays them over the defaults and
 * `validateRules` checks the result. Engine code takes `rules` as an argument and never imports the defaults.
 */

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];

export type RewardPool = 'buff' | 'sabotage' | 'general';
export const REWARD_POOLS: readonly RewardPool[] = ['buff', 'sabotage', 'general'];

export type Protection = 'portal-anchor' | 'mirror-charm' | 'shield';
export type SpecialRoomKind = 'anvil' | 'joker' | 'shrine' | 'vault' | 'altar' | 'ancient-portal' | 'hall';
/** How hard a Combat Achievement is inside the dungeon; sets its reward. No easy tier (owner 2026-10-15: "i dont want them to be easy"). */
export type DungeonTier = 'hard' | 'extreme' | 'prestige';
/** Crypt relics (§7a): permanent passive buffs, one per crypt. */
export type RelicId = 'tomb-seers-eye' | 'foragers-pouch';
export const RELICS: readonly RelicId[] = ['tomb-seers-eye', 'foragers-pouch'];

/** [min, max], both inclusive. */
export type Range = [number, number];

export interface PoolRules {
  /** Relative weights of the rarity roll (§6). */
  rarityWeights: Record<Rarity, number>;
  /** Per-item weight inside a rarity; items not listed weigh 1. Membership comes from the item registry. */
  itemWeights: Record<string, number>;
}

/** What completing a Combat Achievement of a tier pays: `items` items of exactly `rarity` from the general pool (ca-02). */
export interface TierReward {
  items: number;
  rarity: Rarity;
}

export interface EventRules {
  visibility: { rivals: 'always' | 'in-sight' };
  hostile: { order: Protection[]; revealAttacker: boolean };
  nullShard: { successChance: number };
  cloak: { allowBoss: boolean; allowDuringContract: boolean };
  /** Room kinds a Random Teleport never lands in (item-04). */
  randomTeleport: { exclude: string[] };
  oracleEye: { rooms: number; mode: 'line' | 'corridor' };
  dungeonCompass: { mode: 'path' | 'straight' };
  footprints: { nameTeams: boolean };
  curse: { delta: number; maxActive: number };
  taskModifiers: { pointsStep: number; maxStack: number };
  /** How many feed entries a team's view carries (sys-11). */
  feed: { size: number };
  /** The team panel's drop list (team-panel-01): how many entries show, and which drops count (uniques = boss-room drops, task-relevant = counted task items, common = Dink items no task wanted — stored only when shown). */
  /** Dink: an identical webhook body from the same team within this many seconds is a retry and counts nothing (sys-10). */
  dink: { replayWindowSeconds: number };
  /** Blood Contracts (contract-01…04). `targetMinutes`: the size of a contract task for a team of 4; `disabled`: pool ids
   *  (`CONTRACT_POOL`) this event never offers. */
  contract: { offerSize: number; targetMinutes: Range; locksBoss: boolean; locksOptional: boolean; disabled: string[] };
  rewards: {
    pools: Record<RewardPool, PoolRules>;
    rarityFallback: 'lower-then-higher' | 'higher-then-lower';
    autoPool: 'buff' | 'sabotage';
    /** Owner 2026-10-16: a Monster Room / Forager's Pouch reward draws its pool, Buff with this chance, else Sabotage (no team choice). */
    buffChance: number;
    keyDropChance: number;
    /** A rune drop gives a Vault Rune with this chance while the labyrinth's vault is shut for the team, else nothing (barrier-03; no Shortcut Rune since 2026-10-15). */
    vaultRuneChance: number;
  };
  luckyCoin: { keepRarity: boolean };
  /** `stack`: may a second Greedy Hands be armed while one waits (reward-05). */
  greedyHands: { options: number; appliesToExtras: boolean; stack: boolean };
  scavengerBag: { count: number; rarity: Rarity; pool: RewardPool; includesBoss: boolean };
  bossPlacement: { rewards: Rarity[]; pool: RewardPool };
  rooms: {
    /** Monster rooms are at least this share of a labyrinth's rooms. */
    monsterMinShare: number;
    /** Counts for a ~49-room labyrinth; scaled to the real room count by the generator. */
    chests: Range;
    specials: Range;
    specialPool: Record<SpecialRoomKind, { weight: number; max: number }>;
    mimicChance: number;
    /** Linked Ancient Portal pairs per labyrinth (portal-links-01), placed by the generator's rules, not from `specialPool`. */
    portalPairs: number;
  };
  /**
   * Mimic chests (room-types-04). Every team fights its own copy (owner 2026-10-17: no reservation); `taskPool`: the
   * fight's drop task, one picked per mimic chest at generation (~ half a Monster Room, owner option A).
   */
  mimic: { fightItems: number; stealItems: number; taskPool: DropTask[] };
  /** room-types-08: forges per team per anvil; `ownedWeight` multiplies the weight of an item the team already has (owner 2026-10-16: fewer dupes). */
  anvil: { usesPerTeam: number; ownedWeight: number };
  /** room-types-09: swaps per team per Joker's Room; `ownedWeight` as the anvil's (owner 2026-10-16: fewer dupes). */
  joker: { usesPerTeam: number; ownedWeight: number };
  shrine: { bossDelta: number; reward: { extraRolls: number; minRarity: Rarity; legendaryChanceBonus: number } };
  vault: { reward: { guaranteed: Rarity[]; rolls: number } };
  altar: {
    usesPerTeam: number;
    offerings: {
      common: { effect: 'reveal-neighbour-tasks'; radius: number };
      uncommon: { effect: 'better-next-monster-reward'; extraRolls: number; minRarity: Rarity; legendaryChanceBonus: number };
      rare: { effect: 'next-boss-delta'; delta: number };
    };
  };
  /**
   * Crypts (§7a): `relics[i]` is the relic of the crypt in labyrinth i + 1; labyrinths past the list have no crypt (dev:
   * none in the third). Monster Rooms of a crypt labyrinth drop a Bone Rune Shard with `fragmentChance`;
   * `fragmentsPerKey` of them forge into the Bone Rune. `pouchSize`: off-task drops per Forager's Pouch payout; only a loot line worth at
   * least `pouchMinValue` gp (Dink's GE price × quantity) counts (crypt-03, owner 2026-10-11).
   */
  crypt: { relics: RelicId[]; fragmentChance: number; fragmentsPerKey: number; pouchSize: number; pouchMinValue: number; taskPool: DropTask[] };
  ca: {
    monsterBonusChance: number;
    monsterBonusMaxPerLabyrinth: number;
    monsterBonusScope: 'in-room';
    /** Halls of Champions per board, [min, max], at most one per labyrinth (owner 2026-10-15: "at least 2 hall of champions over the 3 boards"). */
    /**
     * Halls of Champions (ca-06). `slots`: the three difficulties a team picks from (owner 2026-10-15: no easy slot); the
     * CA is drawn from that tier only when the team picks (owner 2026-10-16: "pick the difficulty not knowing what task
     * they will get"). `timeLimitMinutes`: from the team's choice (owner: "1 hour is a good start"); a completion after it
     * counts nothing, and the team is put back where it came from with the Hall spent.
     */
    hall: { perBoard: Range; slots: DungeonTier[]; timeLimitMinutes: number };
    doors: { perLabyrinth: number; requireDiscovery: boolean };
    prestige: { firstTeamOnly: boolean };
    /** CA ids switched on / off for this event on top of the registry's own `enabled` flag (ca-01). */
    enabled: string[];
    disabled: string[];
    tierRewards: Record<DungeonTier, TierReward>;
    /** The same CA from the same team within this many seconds is one completion: in a group kill Dink sends one per member (ca-03). */
    teamWindowSeconds: number;
    /**
     * A room's CA bonus still pays this many seconds after the drop that cleared the room (owner 2026-10-15, option B):
     * Dink sends one kill's drop and its kill time as two messages in either order. Absorbs that order, not a timer.
     */
    clearGraceSeconds: number;
  };
}

/** Crypt tasks (crypt-04, §7a: ~2–3× a Monster Room; admins replace them per event in `crypt.taskPool`): the approved
 * pool's crypt tasks (task-pool-02, `TASK_POOL.crypt`). */
const CRYPT_TASKS: DropTask[] = TASK_POOL.crypt;

/**
 * Dev mimic fights (room-types-04, owner 2026-10-17 option A: a short task of its own, about half a Monster Room; admins
 * replace them per event in `mimic.taskPool`). Placeholder content; item names are exact in-game names (what Dink reports).
 */
const MIMIC_TASKS: DropTask[] = [
  { title: 'Mimic: 2 Bones', options: [[{ items: ['Bones'], count: 2 }]] },
  { title: 'Mimic: 2 Big bones', options: [[{ items: ['Big bones'], count: 2 }]] },
  { title: 'Mimic: 1 Dragon bones', options: [[{ items: ['Dragon bones'], count: 1 }]] },
];

/** Dev defaults from `docs/DUNGEON-SYSTEMS.md` (agreed 2026-10-01). Starting values only. */
export const DEFAULT_RULES: EventRules = {
  visibility: { rivals: 'in-sight' }, // owner 2026-10-01 (Q1)
  hostile: { order: ['portal-anchor', 'mirror-charm', 'shield'], revealAttacker: true }, // Mirror before Shield (Q6)
  nullShard: { successChance: 0.5 },
  cloak: { allowBoss: false, allowDuringContract: false },
  randomTeleport: { exclude: ['boss', 'teleport', 'vault', 'crypt'] }, // never into a crypt: it is entered with the Bone Rune (§7a)
  oracleEye: { rooms: 3, mode: 'line' },
  dungeonCompass: { mode: 'path' },
  footprints: { nameTeams: false },
  curse: { delta: 1, maxActive: 1 },
  taskModifiers: { pointsStep: 10, maxStack: 2 },
  feed: { size: 20 },
  dink: { replayWindowSeconds: 120 },
  contract: { offerSize: 3, targetMinutes: [75, 105], locksBoss: true, locksOptional: true, disabled: [] }, // ≈ 90 min for a team of 4 at realistic kill rates (owner 2026-11-16, second pass; first pass ≈ 2 h; was 30–60 min, "Kill 50 Zulrah")
  rewards: {
    pools: {
      buff: { rarityWeights: { common: 55, uncommon: 28, rare: 14, legendary: 3 }, itemWeights: {} },
      sabotage: { rarityWeights: { common: 0, uncommon: 0, rare: 92, legendary: 8 }, itemWeights: { 'swap-stone': 0.5 } },
      general: { rarityWeights: { common: 50, uncommon: 30, rare: 16, legendary: 4 }, itemWeights: {} },
    },
    rarityFallback: 'lower-then-higher',
    autoPool: 'buff',
    buffChance: 0.7,
    keyDropChance: 0.15,
    vaultRuneChance: 0.3,
  },
  luckyCoin: { keepRarity: false },
  greedyHands: { options: 3, appliesToExtras: false, stack: false },
  scavengerBag: { count: 1, rarity: 'common', pool: 'general', includesBoss: false },
  bossPlacement: { rewards: ['legendary', 'rare', 'common'], pool: 'general' },
  rooms: {
    monsterMinShare: 0.62,
    chests: [5, 7],
    specials: [4, 5], // per ~49 rooms (scaled), portals not included (they come as `portalPairs`); owner 2026-11-01: 2–3 more specials per labyrinth on the 1.5× board
    specialPool: {
      anvil: { weight: 1, max: 2 },
      joker: { weight: 1, max: 2 },
      shrine: { weight: 1, max: 2 },
      vault: { weight: 1, max: 2 },
      altar: { weight: 1, max: 2 },
      'ancient-portal': { weight: 0, max: 0 }, // portal-links-01: placed as linked pairs by `portalPairs`, not drawn
      hall: { weight: 0, max: 1 }, // the Hall is placed by `ca.hall.perBoard`, not from the pool
    },
    mimicChance: 0.25,
    portalPairs: 2, // portal-links-01 (owner 2026-11-01): linked Ancient Portal pairs per labyrinth, placed so they never shortcut to the boss
  },
  mimic: { fightItems: 2, stealItems: 1, taskPool: MIMIC_TASKS }, // owner 2026-10-17: every team its own mimic
  anvil: { usesPerTeam: 1, ownedWeight: 0.25 },
  joker: { usesPerTeam: 1, ownedWeight: 0.25 },
  shrine: { bossDelta: 1, reward: { extraRolls: 1, minRarity: 'rare', legendaryChanceBonus: 0.1 } },
  vault: { reward: { guaranteed: ['rare'], rolls: 1 } },
  altar: {
    usesPerTeam: 1,
    offerings: {
      common: { effect: 'reveal-neighbour-tasks', radius: 1 }, // owner 2026-10-01 (Q9)
      uncommon: { effect: 'better-next-monster-reward', extraRolls: 1, minRarity: 'rare', legendaryChanceBonus: 0.1 }, // owner 2026-10-16: the shrine's bonus
      rare: { effect: 'next-boss-delta', delta: -1 },
    },
  },
  crypt: { relics: ['tomb-seers-eye', 'foragers-pouch'], fragmentChance: 0.25, fragmentsPerKey: 3, pouchSize: 10, pouchMinValue: 100_000, taskPool: CRYPT_TASKS }, // owner 2026-10-11 (item-13)
  ca: {
    monsterBonusChance: 0.15,
    monsterBonusMaxPerLabyrinth: 3,
    monsterBonusScope: 'in-room',
    hall: { perBoard: [2, 3], slots: ['hard', 'extreme', 'prestige'], timeLimitMinutes: 60 },
    doors: { perLabyrinth: 1, requireDiscovery: true },
    prestige: { firstTeamOnly: false },
    enabled: [],
    disabled: [],
    // ca-02 (owner 2026-10-15): "hard is 1 uncommon item, extreme 1 rare and prestige 1 legendary", no badge
    tierRewards: {
      hard: { items: 1, rarity: 'uncommon' },
      extreme: { items: 1, rarity: 'rare' },
      prestige: { items: 1, rarity: 'legendary' },
    },
    teamWindowSeconds: 300,
    clearGraceSeconds: 30,
  },
};

/** A drop task as an admin may type it into the rules (crypt.taskPool): a title, and options of requirements with items and a count. */
function isDropTask(t: unknown): t is DropTask {
  if (!isObject(t) || typeof t.title !== 'string' || !t.title.trim() || !Array.isArray(t.options) || t.options.length === 0) return false;
  if (t.activity !== undefined && !ACTIVITIES.some((x) => x.id === t.activity)) return false;
  if (t.pet !== undefined && (typeof t.pet !== 'string' || !t.pet.trim())) return false;
  if (t.pets !== undefined && (!Array.isArray(t.pets) || !t.pets.every((p) => typeof p === 'string' && !!p.trim()))) return false;
  if (t.pool !== undefined && typeof t.pool !== 'string') return false;
  return t.options.every((g) => Array.isArray(g) && g.length > 0 && g.every((r) => isObject(r) && Array.isArray(r.items) && r.items.length > 0 && r.items.every((i) => typeof i === 'string' && i.trim()) && Number.isInteger(r.count) && (r.count as number) > 0 && (r.label === undefined || (typeof r.label === 'string' && !!r.label.trim())) && (r.boss === undefined || (typeof r.boss === 'string' && !!r.boss.trim())) && (r.pet === undefined || (typeof r.pet === 'string' && !!r.pet.trim())) && (r.pets === undefined || (Array.isArray(r.pets) && r.pets.every((p) => typeof p === 'string' && !!p.trim()))) && (r.distinct === undefined || typeof r.distinct === 'boolean') && (r.sources === undefined || (isObject(r.sources) && Object.values(r.sources).every((l) => Array.isArray(l) && l.every((i) => typeof i === 'string'))))));
}

/** An event's stored overrides: any subset of the rules. */
export type RulesOverride = { [K in keyof EventRules]?: DeepPartial<EventRules[K]> };
type DeepPartial<T> = T extends unknown[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Objects merge key by key; arrays and scalars replace. Never mutates its inputs. */
export function mergeRules(base: EventRules, override: unknown): EventRules {
  const merge = (a: unknown, b: unknown): unknown => {
    if (b === undefined) return structuredClone(a);
    if (!isObject(a) || !isObject(b)) return structuredClone(b);
    const out: Record<string, unknown> = { ...structuredClone(a) };
    for (const [k, v] of Object.entries(b)) out[k] = merge(a[k], v);
    return out;
  };
  return merge(base, override ?? {}) as EventRules;
}

// --- validation -------------------------------------------------------------------------------------------------
// The defaults give the shape and the leaf types; CHECKS add ranges and enums by path ('*' matches one key).
// Paths listed in OPEN_RECORDS accept any key (item ids) whose value passes the record's check.

type Check = { tasks: true } | { tierSlots: true } | { chance: true } | { int: true; min?: number; max?: number } | { num: true; min?: number; max?: number } | { oneOf: readonly string[] } | { range: true } | { listOf: readonly string[]; nonEmpty?: boolean };

const CHECKS: [string, Check][] = [
  ['visibility.rivals', { oneOf: ['always', 'in-sight'] }],
  ['hostile.order', { listOf: ['portal-anchor', 'mirror-charm', 'shield'] }],
  ['nullShard.successChance', { chance: true }],
  ['randomTeleport.exclude', { listOf: ['start', 'task', 'chest', 'boss', 'teleport', 'anvil', 'joker', 'shrine', 'vault', 'altar', 'ancient-portal', 'hall', 'crypt'] }],
  ['oracleEye.rooms', { int: true, min: 1, max: 10 }],
  ['oracleEye.mode', { oneOf: ['line', 'corridor'] }],
  ['dungeonCompass.mode', { oneOf: ['path', 'straight'] }],
  ['curse.delta', { int: true, min: 1 }],
  ['curse.maxActive', { int: true, min: 1 }],
  ['taskModifiers.pointsStep', { int: true, min: 1 }],
  ['taskModifiers.maxStack', { int: true, min: 1 }],
  ['feed.size', { int: true, min: 1, max: 200 }],
  ['dink.replayWindowSeconds', { int: true, min: 0, max: 3600 }],
  ['contract.offerSize', { int: true, min: 1, max: 5 }],
  ['contract.targetMinutes', { range: true }],
  ['contract.disabled', { listOf: CONTRACT_IDS }],
  ['rewards.pools.*.rarityWeights.*', { num: true, min: 0 }],
  ['rewards.pools.*.itemWeights.*', { num: true, min: 0 }],
  ['rewards.rarityFallback', { oneOf: ['lower-then-higher', 'higher-then-lower'] }],
  ['rewards.autoPool', { oneOf: ['buff', 'sabotage'] }],
  ['rewards.buffChance', { chance: true }],
  ['rewards.keyDropChance', { chance: true }],
  ['rewards.vaultRuneChance', { chance: true }],
  ['greedyHands.options', { int: true, min: 2, max: 5 }],
  ['scavengerBag.count', { int: true, min: 1 }],
  ['scavengerBag.rarity', { oneOf: RARITIES }],
  ['scavengerBag.pool', { oneOf: REWARD_POOLS }],
  ['bossPlacement.rewards', { listOf: RARITIES }],
  ['bossPlacement.pool', { oneOf: REWARD_POOLS }],
  ['rooms.monsterMinShare', { chance: true }],
  ['rooms.chests', { range: true }],
  ['rooms.specials', { range: true }],
  ['rooms.portalPairs', { int: true, min: 0, max: 4 }],
  ['rooms.specialPool.*.weight', { num: true, min: 0 }],
  ['rooms.specialPool.*.max', { int: true, min: 0 }],
  ['rooms.mimicChance', { chance: true }],
  ['mimic.fightItems', { int: true, min: 0 }],
  ['mimic.stealItems', { int: true, min: 0 }],
  ['anvil.usesPerTeam', { int: true, min: 0 }],
  ['anvil.ownedWeight', { chance: true }],
  ['joker.usesPerTeam', { int: true, min: 0 }],
  ['joker.ownedWeight', { chance: true }],
  ['shrine.bossDelta', { int: true, min: 0 }],
  ['shrine.reward.extraRolls', { int: true, min: 0 }],
  ['shrine.reward.minRarity', { oneOf: RARITIES }],
  ['shrine.reward.legendaryChanceBonus', { chance: true }],
  ['vault.reward.guaranteed', { listOf: RARITIES }],
  ['vault.reward.rolls', { int: true, min: 0 }],
  ['altar.usesPerTeam', { int: true, min: 0 }],
  ['altar.offerings.common.effect', { oneOf: ['reveal-neighbour-tasks'] }],
  ['altar.offerings.common.radius', { int: true, min: 1, max: 3 }],
  ['altar.offerings.uncommon.effect', { oneOf: ['better-next-monster-reward'] }],
  ['altar.offerings.uncommon.minRarity', { oneOf: RARITIES }],
  ['altar.offerings.uncommon.extraRolls', { int: true, min: 0 }],
  ['altar.offerings.uncommon.legendaryChanceBonus', { chance: true }],
  ['altar.offerings.rare.effect', { oneOf: ['next-boss-delta'] }],
  ['altar.offerings.rare.delta', { int: true, max: -1 }],
  ['crypt.relics', { listOf: RELICS }],
  ['crypt.fragmentChance', { chance: true }],
  ['crypt.fragmentsPerKey', { int: true, min: 1, max: 10 }],
  ['crypt.pouchSize', { int: true, min: 1, max: 100 }],
  ['crypt.pouchMinValue', { int: true, min: 0 }],
  ['crypt.taskPool', { tasks: true }],
  ['mimic.taskPool', { tasks: true }],
  ['ca.monsterBonusChance', { chance: true }],
  ['ca.monsterBonusMaxPerLabyrinth', { int: true, min: 0 }],
  ['ca.monsterBonusScope', { oneOf: ['in-room'] }],
  ['ca.hall.perBoard', { range: true }],
  ['ca.hall.slots', { tierSlots: true }],
  ['ca.hall.timeLimitMinutes', { int: true, min: 1, max: 24 * 60 }],
  ['ca.doors.perLabyrinth', { int: true, min: 0 }],
  ['ca.enabled', { listOf: CA_IDS }],
  ['ca.teamWindowSeconds', { int: true, min: 0, max: 3600 }],
  ['ca.clearGraceSeconds', { int: true, min: 0, max: 300 }],
  ['ca.disabled', { listOf: CA_IDS }],
  ['ca.tierRewards.*.items', { int: true, min: 1, max: 5 }],
  ['ca.tierRewards.*.rarity', { oneOf: RARITIES }],
];
const OPEN_RECORDS = ['rewards.pools.*.itemWeights'];

const matches = (pattern: string, path: string) => {
  const p = pattern.split('.');
  const q = path.split('.');
  return p.length === q.length && p.every((seg, i) => seg === '*' || seg === q[i]);
};

function checkLeaf(path: string, value: unknown, check: Check | undefined, sample: unknown): string | null {
  if (check && 'tasks' in check) return Array.isArray(value) && value.length > 0 && value.every(isDropTask) ? null : `${path} must be a non-empty list of tasks ({ title, options: [[{ items, count }]] })`;
  if (check && 'tierSlots' in check) {
    const tiers: readonly string[] = ['hard', 'extreme', 'prestige'];
    const ok = Array.isArray(value) && value.length === 3 && value.every((t) => tiers.includes(t));
    return ok ? null : `${path} must be three of hard, extreme, prestige`;
  }
  if (check && 'chance' in check) return typeof value === 'number' && value >= 0 && value <= 1 ? null : `${path} must be a number 0..1`;
  if (check && ('int' in check || 'num' in check)) {
    const kind = 'int' in check ? 'an integer' : 'a number';
    if (typeof value !== 'number' || !Number.isFinite(value) || ('int' in check && !Number.isInteger(value))) return `${path} must be ${kind}`;
    if (check.min !== undefined && value < check.min) return `${path} must be ≥ ${check.min}`;
    if (check.max !== undefined && value > check.max) return `${path} must be ≤ ${check.max}`;
    return null;
  }
  if (check && 'oneOf' in check) return typeof value === 'string' && check.oneOf.includes(value) ? null : `${path} must be one of ${check.oneOf.join(', ')}`;
  if (check && 'range' in check) {
    const ok = Array.isArray(value) && value.length === 2 && value.every((n) => Number.isInteger(n) && n >= 0) && value[0] <= value[1];
    return ok ? null : `${path} must be [min, max] with whole numbers 0 ≤ min ≤ max`;
  }
  if (check && 'listOf' in check) {
    if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !check.listOf.includes(v))) return `${path} must be a list of ${check.listOf.join(', ')}`;
    if (new Set(value).size !== value.length) return `${path} must not repeat a value`;
    return null;
  }
  // no explicit check: same type as the default
  if (typeof sample === 'boolean') return typeof value === 'boolean' ? null : `${path} must be true or false`;
  if (typeof sample === 'number') return typeof value === 'number' && Number.isFinite(value) ? null : `${path} must be a number`;
  if (typeof sample === 'string') return typeof value === 'string' ? null : `${path} must be text`;
  return null;
}

/**
 * Validates complete rules (or an override, with `partial`): the shape must follow `DEFAULT_RULES`, unknown keys are
 * rejected, numbers and enums must be in range. Returns readable errors with their path; empty = valid.
 */
export function validateRules(rules: unknown, opts: { partial?: boolean } = {}): string[] {
  const errors: string[] = [];
  const walk = (value: unknown, sample: unknown, path: string) => {
    const check = CHECKS.find(([p]) => matches(p, path))?.[1];
    if (isObject(sample) && !check) {
      if (!isObject(value)) {
        errors.push(`${path || 'rules'} must be an object`);
        return;
      }
      const open = OPEN_RECORDS.some((p) => matches(p, path));
      for (const [k, v] of Object.entries(value)) {
        const sub = path ? `${path}.${k}` : k;
        if (!open && !(k in sample)) errors.push(`${sub} is not a known rule`);
        else walk(v, open ? 1 : sample[k], sub);
      }
      if (!opts.partial && !open) for (const k of Object.keys(sample)) if (!(k in value)) errors.push(`${path ? `${path}.${k}` : k} is missing`);
      return;
    }
    const err = checkLeaf(path, value, check, sample);
    if (err) errors.push(err);
  };
  walk(rules, DEFAULT_RULES, '');
  if (errors.length === 0 && !opts.partial) errors.push(...crossChecks(rules as EventRules));
  return errors;
}

/** Rules that span several keys. */
function crossChecks(r: EventRules): string[] {
  const errors: string[] = [];
  for (const pool of REWARD_POOLS) {
    if (RARITIES.every((rarity) => r.rewards.pools[pool].rarityWeights[rarity] === 0)) errors.push(`rewards.pools.${pool}.rarityWeights must not all be 0`);
  }
  // contract-01: every task an event can offer fits its size band, and one offer can always be filled
  const offered = CONTRACT_POOL.filter((t) => !r.contract.disabled.includes(t.id));
  const [min, max] = r.contract.targetMinutes;
  for (const t of offered) {
    const minutes = contractMinutes(t);
    if (minutes < min || minutes > max) errors.push(`contract.targetMinutes [${min}, ${max}] leaves out ${t.id} (${minutes} min): widen it or add ${t.id} to contract.disabled`);
  }
  if (new Set(offered.map((t) => t.activity)).size < r.contract.offerSize) errors.push(`contract.disabled leaves fewer than contract.offerSize (${r.contract.offerSize}) tasks`);
  return errors;
}

export class RulesError extends Error {
  constructor(public readonly errors: string[]) {
    super(`invalid event rules: ${errors.join('; ')}`);
  }
}

/**
 * Stored overrides from before a rename keep working (barrier-03: the Lockpick Set became the Null Shard, so
 * `lockpick` → `nullShard`). Item ids inside pool weights are renamed by `resolveEventRules`, which knows the registry.
 */
export function renameLegacyRules(override: unknown): unknown {
  if (!isObject(override)) return override;
  let out: Record<string, unknown> = override;
  if ('lockpick' in out) {
    const { lockpick, ...rest } = out;
    out = 'nullShard' in rest ? rest : { ...rest, nullShard: lockpick };
  }
  // ca-01 (owner 2026-10-15): the per-labyrinth `ca.hall.chance` became `ca.hall.perBoard`
  // ca-06 (owner 2026-10-15): the Hall's tracking scope is gone — the trial counts in the Hall, leaving gives it up
  if (isObject(out.ca) && isObject(out.ca.hall) && ('chance' in out.ca.hall || 'scope' in out.ca.hall)) {
    const hall = { ...out.ca.hall };
    delete hall.chance;
    delete hall.scope;
    out = { ...out, ca: { ...out.ca, hall } };
  }
  // ca-01 / ca-02 (owner 2026-10-15): the challenging tier is gone, and a tier pays one item of a set rarity (the old
  // rolls / min / max / legendaryChance / badge shape is dropped, so the new defaults apply)
  if (isObject(out.ca) && isObject(out.ca.tierRewards)) {
    const old = ['rolls', 'minRarity', 'maxRarity', 'legendaryChance', 'badge'];
    const tierRewards = Object.fromEntries(Object.entries(out.ca.tierRewards)
      .filter(([tier]) => tier !== 'challenging')
      .map(([tier, t]) => [tier, isObject(t) ? Object.fromEntries(Object.entries(t).filter(([k]) => !old.includes(k))) : t]));
    out = { ...out, ca: { ...out.ca, tierRewards } };
  }
  // room-types (owner 2026-10-16): the Trial Chamber is gone; old overrides drop its rules
  if ('trial' in out) {
    out = { ...out };
    delete out.trial;
  }
  if (isObject(out.rooms) && 'trials' in out.rooms) {
    const rooms = { ...out.rooms };
    delete rooms.trials;
    out = { ...out, rooms };
  }
  // layout-04 (owner 2026-10-21): the players' latest-drops list is gone (the task card's drop checklist replaced it); old overrides drop its rules
  if ('dropFeed' in out) {
    out = { ...out };
    delete out.dropFeed;
  }
  return out;
}

/** The effective rules of an event: its stored override over the defaults. Throws `RulesError` when invalid. */
export function resolveRules(override: unknown): EventRules {
  override = renameLegacyRules(override);
  const shape = validateRules(override ?? {}, { partial: true });
  if (shape.length) throw new RulesError(shape);
  const rules = mergeRules(DEFAULT_RULES, override);
  const full = validateRules(rules);
  if (full.length) throw new RulesError(full);
  return rules;
}

/** What the client may know: only values it renders (odds in tooltips, the rival rule). Everything else stays on the server. */
export interface PublicRules {
  visibility: EventRules['visibility'];
  nullShard: EventRules['nullShard'];
  oracleEye: Pick<EventRules['oracleEye'], 'rooms'>;
  rewards: { pools: Record<RewardPool, Pick<PoolRules, 'rarityWeights'>> };
}

export function publicRules(r: EventRules): PublicRules {
  const pool = (p: RewardPool) => ({ rarityWeights: { ...r.rewards.pools[p].rarityWeights } });
  return {
    visibility: { ...r.visibility },
    nullShard: { ...r.nullShard },
    oracleEye: { rooms: r.oracleEye.rooms },
    rewards: { pools: { buff: pool('buff'), sabotage: pool('sabotage'), general: pool('general') } },
  };
}
