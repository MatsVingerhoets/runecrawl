/**
 * Item registry (sys-02, `docs/DUNGEON-SYSTEMS.md` §3): the final 30 items as data. Pools, targeting, the hotbar order
 * and the rulebook text all read from here; effects are handlers keyed by id on the server (sys-04), not in this file.
 */
import { RARITIES, type EventRules, type Rarity, type RewardPool } from './rules.js';
import type { ItemType } from './types.js';

/** What the player picks when using the item (read by the use-item pipeline and the pickers). */
export type ItemTarget =
  | 'none'
  | 'current-room'
  | 'room'
  | 'known-chest'
  | 'adjacent-gate'
  | 'team'
  | 'direction'
  | 'own-item'
  | 'pending-reward'
  | 'team+task';

/** use = effect now from the hotbar; held = protects from the inventory, consumed when it triggers; arm = used to arm it, then waits in `TeamState.armed`. */
export type ItemActivation = 'use' | 'held' | 'arm';

/** `team` = aimed at another team, resolved through the hostile chain (§4); `trap` = a room trap that fires on another team. */
export type ItemHostility = 'none' | 'team' | 'trap';

export interface ItemDef {
  id: ItemType;
  name: string;
  rarity: Rarity;
  /** Reward pools that may roll it (dev default membership; weights live in `rules.rewards.pools`). */
  pools: RewardPool[];
  target: ItemTarget;
  hostile: ItemHostility;
  /** Moves the target team (Portal Anchor blocks it). */
  relocates: boolean;
  activation: ItemActivation;
  /** Rulebook / tooltip text. */
  description: string;
  /** Thief's Hand may take it (false for every legendary). */
  stealable: boolean;
}

type Entry = Omit<ItemDef, 'pools' | 'hostile' | 'relocates' | 'activation' | 'stealable' | 'target'> & {
  pool: 'buff' | 'sabotage';
} & Partial<Pick<ItemDef, 'hostile' | 'relocates' | 'activation' | 'target'>>;

/** Every non-key item is also in the `general` pool (chests, vault, boss placement, CA rewards; §6). */
const def = (e: Entry): ItemDef => {
  const { pool, ...rest } = e;
  return { target: 'none', hostile: 'none', relocates: false, activation: 'use', ...rest, pools: [pool, 'general'], stealable: e.rarity !== 'legendary' };
};

/** The final list in the order of the §3 table (keys are a family, see `KEY_METALS`). */
const LIST: ItemDef[] = [
  def({ id: 'cloak', name: 'Cloak of Invisibility', rarity: 'rare', pool: 'buff', target: 'current-room', description: 'Slip past the room you are in: it counts as passed without doing its task. Gives no reward. Not in a boss room.' }),
  def({ id: 'boss-locator', name: 'Boss Locator', rarity: 'legendary', pool: 'buff', description: "Reveals where this labyrinth's teleport room to the boss is." }),
  def({ id: 'shield', name: 'Shield', rarity: 'common', pool: 'buff', activation: 'held', description: 'Blocks the next hostile item used on your team. Used up when it blocks.' }),
  def({ id: 'mimic-detector', name: 'Mimic Detector', rarity: 'uncommon', pool: 'buff', target: 'known-chest', description: 'Tells you whether a chest you know about is a mimic. If it is, you may steal one item from it without the fight.' }),
  def({ id: 'clairvoyance', name: 'Clairvoyance', rarity: 'rare', pool: 'buff', target: 'room', description: 'Reveals one unrevealed room: what kind of room it is and its task or content.' }),
  def({ id: 'random-teleport', name: 'Random Teleport', rarity: 'rare', pool: 'buff', description: 'Teleports your team to a random room in this labyrinth.' }),
  def({ id: 'curse-of-burden', name: 'Curse of Burden', rarity: 'rare', pool: 'sabotage', target: 'team', hostile: 'team', description: "Raises another team's current (or next) Monster task by one." }),
  def({ id: 'thiefs-hand', name: "Thief's Hand", rarity: 'rare', pool: 'sabotage', target: 'team', hostile: 'team', description: 'Steals one random item from another team. Legendary and sealed items cannot be taken.' }),
  def({ id: 'smoke-bomb', name: 'Smoke Bomb', rarity: 'common', pool: 'buff', description: 'Escape the Monster Room fight you are in: your team returns to the room it came from.' }),
  def({ id: 'lucky-coin', name: 'Lucky Coin', rarity: 'uncommon', pool: 'buff', target: 'pending-reward', activation: 'held', description: 'Lets you reroll a reward offer once. Spent from the offer\'s Reroll button.' }),
  def({ id: 'recall-stone', name: 'Recall Stone', rarity: 'uncommon', pool: 'buff', description: "Takes your team back to this labyrinth's entrance." }),
  def({ id: 'tracking-rune', name: 'Tracking Rune', rarity: 'rare', pool: 'sabotage', description: 'Shows where every rival team is right now (a snapshot).' }),
  def({ id: 'ancient-compass', name: 'Ancient Compass', rarity: 'legendary', pool: 'buff', description: 'Reveals the nearest special room you have not visited yet, and what kind it is.' }),
  def({ id: 'bait-chest', name: 'Bait Chest', rarity: 'rare', pool: 'sabotage', target: 'room', hostile: 'trap', description: 'Leaves a mimic trap in a room your team completed. The first other team to enter springs it.' }),
  def({ id: 'footprints', name: 'Footprints', rarity: 'common', pool: 'buff', target: 'room', description: 'Shows whether other teams have been in a room.' }),
  def({ id: 'lockpick-set', name: 'Lockpick Set', rarity: 'common', pool: 'buff', target: 'adjacent-gate', description: 'Try to pick a locked door next to you. It may fail; used up either way.' }),
  def({ id: 'swap-stone', name: 'Swap Stone', rarity: 'legendary', pool: 'sabotage', target: 'team', hostile: 'team', relocates: true, description: 'Swaps the positions of your team and a rival team in the same labyrinth.' }),
  def({ id: 'greedy-hands', name: 'Greedy Hands', rarity: 'uncommon', pool: 'buff', activation: 'arm', description: 'Your next item reward offers three items of the same rarity to choose from.' }),
  def({ id: 'scavenger-bag', name: 'Scavenger Bag', rarity: 'common', pool: 'buff', activation: 'arm', description: 'The next Monster Room you complete gives an extra common item.' }),
  def({ id: 'mirror-charm', name: 'Mirror Charm', rarity: 'legendary', pool: 'buff', activation: 'held', description: 'Reflects the next hostile item used on your team back at its user. Used up when it reflects.' }),
  def({ id: 'dungeon-compass', name: 'Dungeon Compass', rarity: 'uncommon', pool: 'buff', description: 'Shows which way to go for the teleport room to the boss.' }),
  def({ id: 'mimic-lure', name: 'Mimic Lure', rarity: 'rare', pool: 'buff', activation: 'arm', description: 'Your next normal chest turns into a mimic: fight it for a better reward.' }),
  def({ id: 'cartographers-ink', name: "Cartographer's Ink", rarity: 'uncommon', pool: 'buff', target: 'room', description: 'Reveals the exits of one unrevealed room.' }),
  def({ id: 'skeleton-key', name: 'Skeleton Key', rarity: 'rare', pool: 'buff', target: 'adjacent-gate', description: 'Opens any locked door next to you.' }),
  def({ id: 'sealed-pouch', name: 'Sealed Pouch', rarity: 'uncommon', pool: 'buff', target: 'own-item', description: 'Seals one of your items so it cannot be stolen until you use it or take it out.' }),
  def({ id: 'portal-anchor', name: 'Portal Anchor', rarity: 'uncommon', pool: 'buff', activation: 'held', description: 'Blocks the next item that would move your team. Used up when it blocks.' }),
  def({ id: 'treasure-map', name: 'Treasure Map', rarity: 'rare', pool: 'buff', description: 'Reveals one chest in this labyrinth that nobody has opened yet.' }),
  def({ id: 'oracle-eye', name: 'Oracle Eye', rarity: 'rare', pool: 'buff', target: 'direction', description: 'Reveals what is in the next few rooms in one direction.' }),
  def({ id: 'blood-contract', name: 'Blood Contract', rarity: 'rare', pool: 'sabotage', target: 'team+task', hostile: 'team', description: "Pick one of three tasks and bind another team to it: their dungeon tasks are frozen until they finish it." }),
];

/** Key metals, in hotbar order. A key is `key:<metal>` and opens the doors that take that metal. */
export const KEY_METALS = ['bronze', 'iron', 'steel'] as const;

const keyDef = (metal: string): ItemDef => ({
  id: `key:${metal}`,
  name: `${metal[0]!.toUpperCase()}${metal.slice(1)} Key`,
  rarity: 'common',
  pools: [], // drops and chests only, never rolled from a pool
  target: 'adjacent-gate',
  hostile: 'none',
  relocates: false,
  activation: 'use',
  description: `Opens a locked door next to you that takes a ${metal} key.`,
  stealable: true,
});

/** All non-key items by id. */
export const ITEMS: Readonly<Record<string, ItemDef>> = Object.fromEntries(LIST.map((d) => [d.id, d]));

/** The 30 final items: 29 named items + the key family. */
export const ITEM_DEFS: readonly ItemDef[] = [...LIST, ...KEY_METALS.map(keyDef)];

const KEYS: Readonly<Record<string, ItemDef>> = Object.fromEntries(KEY_METALS.map((m) => [`key:${m}`, keyDef(m)]));

export const itemDef = (id: ItemType): ItemDef | undefined => ITEMS[id] ?? KEYS[id];
export const isItem = (id: ItemType): boolean => itemDef(id) !== undefined;
export const isKey = (id: ItemType): boolean => id.startsWith('key:');

export const itemsInPool = (pool: RewardPool): ItemDef[] => LIST.filter((d) => d.pools.includes(pool));
export const itemsByRarity = (rarity: Rarity, pool?: RewardPool): ItemDef[] =>
  (pool ? itemsInPool(pool) : LIST).filter((d) => d.rarity === rarity);

export const rarityRank = (r: Rarity): number => RARITIES.indexOf(r);
/** One rarity up (Smith's Anvil); null for legendary. */
export const nextRarity = (r: Rarity): Rarity | null => RARITIES[rarityRank(r) + 1] ?? null;

/** Display name; unknown ids show raw. */
export const itemName = (id: ItemType): string => itemDef(id)?.name ?? id;

/**
 * Slot order for the hotbar (jsonb inventories keep no pickup order): keys by metal, then by rarity (common first),
 * then by name; unknown ids last, A–Z.
 */
export function compareItems(a: ItemType, b: ItemType): number {
  const rank = (id: ItemType): [number, number, string] => {
    const d = itemDef(id);
    if (!d) return [2, 0, id];
    if (isKey(id)) return [0, KEY_METALS.indexOf(id.slice(4) as (typeof KEY_METALS)[number]), d.name];
    return [1, rarityRank(d.rarity), d.name];
  };
  const [x, y] = [rank(a), rank(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2]);
}

/**
 * Item ids from the earlier backlog (owner 2026-10-01, §12 Q5): Steal became Thief's Hand, Dash and Skip are dropped,
 * Clairvoyance keeps its id (now one room). `null` = removed on load.
 */
export const RETIRED_ITEMS: Readonly<Record<string, ItemType | null>> = { steal: 'thiefs-hand', dash: null, skip: null };

/** Maps retired ids in an inventory; unknown ids are kept as they are (shown raw, never crash). */
export function migrateInventory(inventory: Record<ItemType, number>): Record<ItemType, number> {
  const out: Record<ItemType, number> = {};
  for (const [id, n] of Object.entries(inventory)) {
    const to = id in RETIRED_ITEMS ? RETIRED_ITEMS[id] : id;
    if (to) out[to] = (out[to] ?? 0) + n;
  }
  return out;
}

/**
 * Asks "are you sure?" before the use (sys-16, owner 2026-10-01: every member controls the hero, big spends confirm):
 * hostile items always, other items by rarity (`rules.teamControl.confirmRarities`). Unknown items never.
 */
export function needsConfirm(id: ItemType, teamControl: EventRules['teamControl']): boolean {
  const d = itemDef(id);
  return !!d && (d.hostile !== 'none' || teamControl.confirmRarities.includes(d.rarity));
}
