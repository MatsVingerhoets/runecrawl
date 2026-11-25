/**
 * Item registry (sys-02, `docs/DUNGEON-SYSTEMS.md` §3): the final 29 items as data (the Skeleton Key was removed 2026-10-10),
 * plus the crypt's progression items (§7a). Pools, targeting, the hotbar order
 * and the rulebook text all read from here; effects are handlers keyed by id on the server (sys-04), not in this file.
 */
import { RARITIES, type Rarity, type RewardPool } from './rules.js';
import type { ItemType, TeamState } from './types.js';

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

/**
 * use = effect now from the hotbar; held = protects from the inventory, consumed when it triggers; arm = used to arm it,
 * then waits in `TeamState.armed`; carried = never used from the hotbar, the dungeon uses it (progression items, §7a).
 */
export type ItemActivation = 'use' | 'held' | 'arm' | 'carried';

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
  /** Rulebook / tooltip / modal text: 1–3 short sentences — effect, consequence, restriction (item-modal-04). */
  description: string;
  /** The modal's warning line for one-way items (item-modal-04); hostile items carry none (owner, 2026-10-02). */
  warning?: string;
  /** Thief's Hand may take it (false for every legendary and every progression item). */
  stealable: boolean;
  /** `carried` items: why Use item is disabled, in the modal and the hero's line. */
  usage?: string;
}

type Entry = Omit<ItemDef, 'pools' | 'hostile' | 'relocates' | 'activation' | 'stealable' | 'target'> & {
  pool: 'buff' | 'sabotage';
} & Partial<Pick<ItemDef, 'hostile' | 'relocates' | 'activation' | 'target'>>;

/** Every non-key item is also in the `general` pool (chests, vault, boss placement, CA rewards; §6). */
const def = (e: Entry): ItemDef => {
  const { pool, ...rest } = e;
  return { target: 'none', hostile: 'none', relocates: false, activation: 'use', ...rest, pools: [pool, 'general'], stealable: e.rarity !== 'legendary' };
};

/** Why Use item is disabled in the item modal (item-modal-04); the server still decides (`useItem` reasons are separate). */
export const ITEM_REASONS = {
  held: 'It works on its own while you carry it.',
  reroll: "It is spent from a reward's Reroll button.",
  noDoor: 'None of the barriers here take this rune.',
  notYet: 'This item cannot be used yet.',
  noTarget: 'Nothing on the board to use it on right now.',
  noRival: 'No rival team to use it on.',
  noRivalHere: 'No rival team in this labyrinth to swap with.',
  noOwnItem: 'Nothing in your inventory to use it on.',
} as const;

/** The final list in the order of the §3 table (the gate runes are a family, see `GATE_RUNES`). */
const LIST: ItemDef[] = [
  def({ id: 'cloak', name: 'Cloak of Invisibility', rarity: 'rare', pool: 'buff', target: 'current-room', description: 'Skip the room you are in. It counts as passed, but gives no reward. Not in a boss room.' }),
  def({ id: 'boss-locator', name: 'Boss Locator', rarity: 'legendary', pool: 'buff', description: 'Shows the teleport room to the boss on your map. Kept if you already know it.' }),
  def({ id: 'shield', name: 'Shield', rarity: 'common', pool: 'buff', activation: 'held', description: 'Blocks the next hostile item used on your team. Used up when it blocks.' }),
  def({ id: 'mimic-detector', name: 'Mimic Detector', rarity: 'uncommon', pool: 'buff', target: 'known-chest', description: 'Tells you whether a chest you know about is a mimic. If it is, you may take one item from it without the fight.' }),
  def({ id: 'clairvoyance', name: 'Clairvoyance', rarity: 'rare', pool: 'buff', target: 'room', description: 'Reveals one unrevealed room: what it is, what it holds and which sides it opens to. It does not complete the room.' }),
  def({ id: 'random-teleport', name: 'Random Teleport', rarity: 'rare', pool: 'buff', description: 'Teleports your team to a random room in this labyrinth. Any task you were on is abandoned. Not from the boss room.', warning: 'One way. Your progress in this room is lost.' }),
  def({ id: 'curse-of-burden', name: 'Curse of Burden', rarity: 'rare', pool: 'sabotage', target: 'team', hostile: 'team', description: 'Raises a rival team\'s current Monster task by one. Between tasks, it hits their next one. One curse per team at a time.' }),
  def({ id: 'thiefs-hand', name: "Thief's Hand", rarity: 'rare', pool: 'sabotage', target: 'team', hostile: 'team', description: 'Steals one random item from a rival team. Legendary and sealed items cannot be taken. Used up even if they have nothing to steal.' }),
  def({ id: 'smoke-bomb', name: 'Smoke Bomb', rarity: 'common', pool: 'buff', description: 'Escape the fight you are in. Your team returns to the room it came from, with no reward. Not from the boss room.', warning: 'One way. Your progress in this room is lost.' }),
  def({ id: 'lucky-coin', name: 'Lucky Coin', rarity: 'uncommon', pool: 'buff', target: 'pending-reward', activation: 'held', description: 'Lets you reroll a reward offer once. Spent from the offer\'s Reroll button.' }),
  def({ id: 'recall-stone', name: 'Recall Stone', rarity: 'uncommon', pool: 'buff', description: 'Takes your team back to this labyrinth\'s entrance. Any task you were on is abandoned. Not from the boss room.', warning: 'One way. Your progress in this room is lost.' }),
  def({ id: 'tracking-rune', name: 'Tracking Rune', rarity: 'rare', pool: 'sabotage', description: 'Shows where every rival team is right now. A snapshot: it does not follow them afterwards.' }),
  def({ id: 'ancient-compass', name: 'Ancient Compass', rarity: 'legendary', pool: 'buff', description: 'Reveals the nearest special room you have not visited, and what kind it is. Kept if there is nothing left to find.' }),
  def({ id: 'bait-chest', name: 'Bait Chest', rarity: 'rare', pool: 'sabotage', target: 'room', hostile: 'trap', description: 'Leaves a mimic trap in a Monster Room your team completed. Every rival team that walks in must beat it before the room counts.' }),
  def({ id: 'footprints', name: 'Footprints', rarity: 'common', pool: 'buff', target: 'room', description: 'Pick a room you know. Shows whether rival teams have passed through it or completed it.' }),
  def({ id: 'null-shard', name: 'Null Shard', rarity: 'common', pool: 'buff', target: 'adjacent-gate', description: 'Try to break the vault barrier next to you. It may fail. Used up either way.' }),
  def({ id: 'swap-stone', name: 'Swap Stone', rarity: 'legendary', pool: 'sabotage', target: 'team', hostile: 'team', relocates: true, description: 'Swaps your team\'s position with a rival team in the same labyrinth. Both teams abandon the task they were on. Not into or out of boss, teleport or vault rooms.' }),
  def({ id: 'greedy-hands', name: 'Greedy Hands', rarity: 'uncommon', pool: 'buff', activation: 'arm', description: 'Arm it now. Your next item reward offers three items of the same rarity, and you pick one.' }),
  def({ id: 'scavenger-bag', name: 'Scavenger Bag', rarity: 'common', pool: 'buff', activation: 'arm', description: 'Arm it now. The next Monster Room you complete gives an extra common item.' }),
  def({ id: 'mirror-charm', name: 'Mirror Charm', rarity: 'legendary', pool: 'buff', activation: 'held', description: 'Reflects the next hostile item used on your team back at its user. Used up when it reflects.' }),
  def({ id: 'dungeon-compass', name: 'Dungeon Compass', rarity: 'uncommon', pool: 'buff', description: 'Points the way to the teleport room to the boss: north, east, south or west. Never the room itself.' }),
  def({ id: 'mimic-lure', name: 'Mimic Lure', rarity: 'rare', pool: 'buff', activation: 'arm', description: 'Arm it now. Your next normal chest turns into a mimic: beat it for its reward.' }),
  def({ id: 'cartographers-ink', name: "Cartographer's Ink", rarity: 'uncommon', pool: 'buff', target: 'room', description: 'Reveals the exits of one unrevealed room: its doors and where they lead. Nothing about what is inside.' }),
  def({ id: 'sealed-pouch', name: 'Sealed Pouch', rarity: 'uncommon', pool: 'buff', target: 'own-item', description: 'Seals one of your items so it cannot be stolen. The seal holds until you use the item or take it out.' }),
  def({ id: 'portal-anchor', name: 'Portal Anchor', rarity: 'uncommon', pool: 'buff', activation: 'held', description: 'Blocks the next item that would move your team against its will. Used up when it blocks.' }),
  def({ id: 'treasure-map', name: 'Treasure Map', rarity: 'rare', pool: 'buff', description: 'Marks one chest in this labyrinth that nobody has opened yet. Not what is inside.' }),
  def({ id: 'oracle-eye', name: 'Oracle Eye', rarity: 'rare', pool: 'buff', target: 'direction', description: 'Pick a direction. Reveals what the next few rooms that way hold.' }),
  def({ id: 'blood-contract', name: 'Blood Contract', rarity: 'rare', pool: 'sabotage', target: 'team+task', hostile: 'team', description: 'Pick one of three tasks and bind a rival team to it. Their dungeon tasks are frozen until they finish it. One contract per team at a time.' }),
];

/**
 * The gate runes (barrier-03, owner 2026-10-14: no locks, so no keys): a rune opens the adjacent barrier of its kind.
 * The Shortcut Rune is gone with the shortcut barriers (owner 2026-10-15: purple now marks an uncleared room).
 */
export const VAULT_RUNE = 'rune:vault';
/** The gate runes in hotbar order (the Bone Rune is a progression item, below). */
export const GATE_RUNES = [VAULT_RUNE] as const;

const runeDef = (id: string, name: string, description: string): ItemDef => ({
  id,
  name,
  rarity: 'common',
  pools: [], // drops and chests only, never rolled from a pool
  target: 'adjacent-gate',
  hostile: 'none',
  relocates: false,
  activation: 'use',
  description,
  stealable: true,
});

const RUNES: ItemDef[] = [
  runeDef(VAULT_RUNE, 'Vault Rune', "Opens the vault barrier next to you. Used up."),
];

/** Crypt progression items (§7a, crypt-01): dropped by Monster Rooms of a crypt labyrinth, never rolled from a pool. */
export const BONE_FRAGMENT = 'bone-fragment';
export const BONE_RUNE = 'rune:bone';

/** Progression items: no pool, not stealable or sealable, no anvil / joker; bound to the labyrinth they were found in. */
const progression = (e: Pick<ItemDef, 'id' | 'name' | 'description' | 'usage'>): ItemDef => ({ rarity: 'common', pools: [], target: 'none', hostile: 'none', relocates: false, activation: 'carried', stealable: false, ...e });

const PROGRESSION: ItemDef[] = [
  progression({ id: BONE_FRAGMENT, name: 'Bone Rune Shard', description: 'Found in Monster Rooms of a labyrinth with a crypt. Three forge into the Bone Rune. Lost when you enter the next labyrinth.', usage: 'Three Bone Rune Shards forge into the Bone Rune on their own.' }),
  { ...progression({ id: BONE_RUNE, name: 'Bone Rune', description: "Opens the crypt barrier of this labyrinth and crumbles. Lost when you enter the next labyrinth.", usage: 'It opens the crypt barrier when you get there.' }), target: 'adjacent-gate' }, // crypt-04: used on the crypt barrier like a rune
];

/** All items by id (the gate runes and the progression items included). */
export const ITEMS: Readonly<Record<string, ItemDef>> = Object.fromEntries([...LIST, ...RUNES, ...PROGRESSION].map((d) => [d.id, d]));

/** The final items (28 named items + the gate runes), then the progression items. */
export const ITEM_DEFS: readonly ItemDef[] = [...LIST, ...RUNES, ...PROGRESSION];

export const itemDef = (id: ItemType): ItemDef | undefined => ITEMS[id];
export const isItem = (id: ItemType): boolean => itemDef(id) !== undefined;
/** A gate rune (the Vault Rune): drops and chests only, never in a pool. The Bone Rune is a progression item. */
export const isGateRune = (id: ItemType): boolean => (GATE_RUNES as readonly string[]).includes(id);
/** Any rune that opens a barrier (the gate runes and the Bone Rune). */
export const isRune = (id: ItemType): boolean => isGateRune(id) || id === BONE_RUNE;
export const isProgression = (id: ItemType): boolean => itemDef(id)?.activation === 'carried';

/** Entering another labyrinth: its progression items stay behind (§7a: fragments and the Bone Rune vanish). */
export function dropLabyrinthItems<S extends Pick<TeamState, 'inventory' | 'pouched'>>(state: S): S {
  const keep = (r: Record<ItemType, number>) => Object.fromEntries(Object.entries(r).filter(([id]) => !isProgression(id)));
  return Object.keys(state.inventory).some(isProgression) ? { ...state, inventory: keep(state.inventory), pouched: keep(state.pouched) } : state;
}

export const itemsInPool = (pool: RewardPool): ItemDef[] => LIST.filter((d) => d.pools.includes(pool));
export const itemsByRarity = (rarity: Rarity, pool?: RewardPool): ItemDef[] =>
  (pool ? itemsInPool(pool) : LIST).filter((d) => d.rarity === rarity);

export const rarityRank = (r: Rarity): number => RARITIES.indexOf(r);
/** One rarity up (Smith's Anvil); null for legendary. */
export const nextRarity = (r: Rarity): Rarity | null => RARITIES[rarityRank(r) + 1] ?? null;

/** Display name; unknown ids show raw. */
export const itemName = (id: ItemType): string => itemDef(id)?.name ?? id;

/**
 * Slot order for the hotbar (jsonb inventories keep no pickup order): the gate runes, then the progression items, then
 * by rarity (common first), then by name; unknown ids last, A–Z.
 */
export function compareItems(a: ItemType, b: ItemType): number {
  const rank = (id: ItemType): [number, number, string] => {
    const d = itemDef(id);
    if (!d) return [2, 0, id];
    if (isGateRune(id)) return [0, (GATE_RUNES as readonly string[]).indexOf(id), d.name];
    if (d.activation === 'carried') return [0, GATE_RUNES.length + PROGRESSION.indexOf(d), d.name];
    return [1, rarityRank(d.rarity), d.name];
  };
  const [x, y] = [rank(a), rank(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2]);
}

/**
 * Retired item ids (owner 2026-10-01, §12 Q5): Steal became Thief's Hand, Dash and Skip are dropped, Clairvoyance keeps
 * its id (now one room); the Skeleton Key was removed 2026-10-10 (a bone key for a special room replaces it, item-13).
 * Barrier-03 (2026-10-14): no locks, so no keys — metal keys → Shortcut Rune, Bone Key → Bone Rune, Lockpick Set → Null Shard.
 * 2026-10-15: the shortcut barriers are gone (purple = an uncleared room), so a Shortcut Rune (and a metal key) → Null Shard.
 * `null` = removed on load.
 */
export const RETIRED_ITEMS: Readonly<Record<string, ItemType | null>> = {
  steal: 'thiefs-hand', dash: null, skip: null, 'skeleton-key': null,
  'key:bronze': 'null-shard', 'key:iron': 'null-shard', 'key:steel': 'null-shard', 'rune:shortcut': 'null-shard', 'bone-key': BONE_RUNE, 'lockpick-set': 'null-shard',
};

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
 * The units a Thief's Hand may take (item-07, spec §3 row 8 + §5 `pouched`): one entry per unit, so a uniform pick over
 * the list is count-weighted. Sealed units and items the registry marks unstealable (every legendary) are left out;
 * armed items are not in the inventory at all. Sorted by id, so the same seed always takes the same unit.
 */
export function stealableUnits(state: Pick<TeamState, 'inventory' | 'pouched'>): ItemType[] {
  const units: ItemType[] = [];
  for (const id of Object.keys(state.inventory).sort()) {
    if (itemDef(id)?.stealable !== true) continue;
    const loose = (state.inventory[id] ?? 0) - (state.pouched[id] ?? 0);
    for (let i = 0; i < loose; i++) units.push(id);
  }
  return units;
}

/**
 * One unit leaves the inventory (spec §5 `pouched`): unpouched units go first, so a sealed unit is only taken out of
 * the pouch when it is the last one left. Every consumer (item use, protections, theft) goes through here, which keeps
 * `pouched[item] ≤ inventory[item]`.
 */
export function consumeUnit<S extends Pick<TeamState, 'inventory' | 'pouched'>>(state: S, item: ItemType): S {
  const left = (state.inventory[item] ?? 0) - 1;
  const pouched = state.pouched[item] ?? 0;
  return {
    ...state,
    inventory: { ...state.inventory, [item]: left },
    pouched: pouched > left ? { ...state.pouched, [item]: Math.max(0, left) } : state.pouched,
  };
}

/** The units of `item` outside the Sealed Pouch: the only ones the Anvil and the Joker take (owner 2026-10-16). */
export const looseUnits = (state: Pick<TeamState, 'inventory' | 'pouched'>, item: ItemType): number => Math.max(0, (state.inventory[item] ?? 0) - (state.pouched[item] ?? 0));

/** One unit arrives (a stolen item, a reward); never sealed. */
export const addUnit = <S extends Pick<TeamState, 'inventory'>>(state: S, item: ItemType): S => ({ ...state, inventory: { ...state.inventory, [item]: (state.inventory[item] ?? 0) + 1 } });

/**
 * Why a Sealed Pouch cannot seal `item` (item-08), or null when it can: one loose unit of a stealable item the team
 * owns — never another pouch (nothing to gain) and never an unstealable one (a legendary needs no seal).
 */
export function sealReason(state: Pick<TeamState, 'inventory' | 'pouched'>, item: ItemType): string | null {
  const def = itemDef(item);
  if (!def || item === 'sealed-pouch' || !def.stealable) return 'nothing to protect';
  return (state.inventory[item] ?? 0) - (state.pouched[item] ?? 0) > 0 ? null : 'nothing to protect';
}

/** One more unit of `item` sits sealed in a pouch; the caller checked `sealReason`, so pouched never exceeds the inventory. */
export const sealUnit = <S extends Pick<TeamState, 'inventory' | 'pouched'>>(state: S, item: ItemType): S => ({
  ...state,
  pouched: { ...state.pouched, [item]: Math.min(state.inventory[item] ?? 0, (state.pouched[item] ?? 0) + 1) },
});

/** One sealed unit of `item` is loose again (the pouch is gone); null when none was sealed. */
export function unsealUnit<S extends Pick<TeamState, 'inventory' | 'pouched'>>(state: S, item: ItemType): S | null {
  const sealed = state.pouched[item] ?? 0;
  if (sealed < 1) return null;
  return { ...state, pouched: { ...state.pouched, [item]: sealed - 1 } };
}
