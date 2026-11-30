/** Pure board + team-state model. No hidden information is stripped here: that is the server's job (fog of war). */

import type { DungeonTier, Rarity, RelicId, RewardPool } from './rules.js';

export type RoomId = string;
export type LabyrinthId = string;
export type ItemType = string; // inventory item id from the registry (items.ts): 'rune:vault', 'shield', 'cloak', …

/**
 * One requirement: reach `count` using any of `items` (exact in-game names as Dink reports them,
 * matched case-insensitively). Without `points`, every unit of every listed item counts 1;
 * with `points`, a unit of an item is worth `points[item]` (items missing from the map count 1).
 * Examples: "3x Bones" → { items: ['Bones'], count: 3 }; "2x Nex uniques" → { items: [...all], count: 2 };
 * "100p Zilyana" → { items: [...], count: 100, points: { 'Armadyl hilt': 100, 'Armadyl helmet': 50, … } }.
 */
export interface DropRequirement {
  items: string[];
  count: number;
  points?: Record<string, number>;
  /** The task card's name for a line of several items when the default ("Any unique", "Any 4 uniques", "Points";
   * `requirementLabel`) does not fit. The card's title already names the boss (owner 2026-10-22), so never repeat it. */
  label?: string;
  /** multi-room-02: in a multi-boss room, the boss this line belongs to (the card's section per boss). */
  boss?: string;
  /** multi-room-02: that boss's pet (exact OSRS Wiki name) — meets THIS line only (owner 2026-10-31: a pet finishes only its
   * own boss's goal), where `DropTask.pet` finishes the whole task of a one-boss room. */
  pet?: string;  /** task-pool-02: a boss with several pets (the Dagannoth Kings: one per king) — any of them meets this line, like `pet`. */
  pets?: string[];
  /** task-pool-02: `count` DIFFERENT items of the list (duplicates do not count), e.g. "10 different beginner-clue log items". */
  distinct?: boolean;
  /** task-pool-02: "a unique from `count` different bosses" — each boss's own items; a drop two bosses share counts for one. */
  sources?: Record<string, string[]>;
}

export interface DropTask {
  title: string;
  /** The OSRS activity it belongs to (`ACTIVITIES` in ca.ts), so Combat Achievements can attach to it (ca-01). */
  activity?: string;
  /**
   * Alternatives: the task is complete when ANY option is satisfied; an option is satisfied when
   * ALL its requirements are met. "A or B" → [[A], [B]]; "A and B" → [[A, B]].
   */
  options: DropRequirement[][];
  /**
   * The boss's pet (exact OSRS Wiki item name): owner 2026-10-22, "pet will also clear each boss immediately". One more
   * way to finish the task, outside `options` so a task modifier never raises it (`taskWants` / `taskComplete`).
   */
  pet?: string;
  /** task-pool-02: a family task (several bosses, one goal) — ANY member's pet finishes it, like `pet`. */
  pets?: string[];
  /** task-pool-02: the pool task it came from (`scripts/task-pool-sim.mjs` id, e.g. 'zulrah#1'). */
  pool?: string;
}

/**
 * Special rooms (room-types-01, `docs/DUNGEON-SYSTEMS.md` §7 + §7a): none carries a `task` of its own — the room's
 * behaviour comes from `rules` and its ticket (`room-types-04…16`, `crypt-04`). A
 * crypt's task is drawn when the team starts it; a hall's objectives are `Room.hall`.
 */
export const SPECIAL_KINDS = ['anvil', 'joker', 'shrine', 'vault', 'altar', 'ancient-portal', 'hall', 'crypt'] as const;
export type SpecialKind = (typeof SPECIAL_KINDS)[number];
export const isSpecialKind = (kind: string): kind is SpecialKind => (SPECIAL_KINDS as readonly string[]).includes(kind);

/** 'task' = a Monster Room; 'teleport': no task, the only way to its labyrinth's boss room (boss-teleport-01). */
export type RoomKind = 'start' | 'task' | 'chest' | 'boss' | 'teleport' | SpecialKind;

export interface Room {
  id: RoomId;
  labyrinth: LabyrinthId;
  kind: RoomKind;
  name: string;
  /** Position within its labyrinth's grid (renderers lay labyrinths out side by side). */
  x: number;
  y: number;
  /** Required for task/boss rooms; chest and start rooms have no task. */
  task?: DropTask;
  /** Every team loots its own copy, once, its own roll (owner 2026-10-17); `contents` sets how many items. `mimic` / `mimicTask`: server only, a view shows them only once this team found the mimic (room-types-04). */
  chest?: { contents: ItemType[]; mimic?: boolean; mimicTask?: DropTask };
  /** A crypt's task (crypt-04, from `crypt.taskPool`): tracked only after the team pressed Start, and it holds them until done (§7a). */
  crypt?: { task: DropTask };
  /** A Hall's Combat Achievement objectives (ca tickets; ids for now). */
  /** A Hall of Champions (ca-06): the three difficulties on offer; the CA is drawn when a team picks one. */
  hall?: { slots: DungeonTier[] };
  /** Optional Combat Achievement bonus of a Monster Room (ca-04); counted in parallel with the task, only while in the room (sys-10). */
  caBonus?: { caId: string };
  /** An Ancient Portal's partner (portal-links-01, owner 2026-11-01): the two travel to each other, both ways. */
  portalLink?: RoomId;
  /** Which pair the portal belongs to (0, 1, …), so each pair draws in its own colour (owner 2026-11-02). */
  portalPair?: number;
}

export interface Door {
  /** Inventory item that opens it (a rune, barrier-03), e.g. 'rune:vault'. */
  key: ItemType;
}

export interface Edge {
  from: RoomId;
  to: RoomId;
  /** Locked doors guard optional rooms only (vault, crypt): the validator guarantees a keyless route always exists. */
  door?: Door;
  /** Traversable only from → to (trapdoor / one-way tunnel). */
  oneWay?: boolean;
  /** A teleport (teleport room → boss room): always one-way, used with the teleport action — never walked (boss-teleport-01). */
  teleport?: boolean;
}

/** Visual theme of a labyrinth: the raid that gates it (sandstone / mossy stone / vampyre gothic). */
export type LabyrinthTheme = 'toa' | 'cox' | 'tob';

export interface Labyrinth {
  id: LabyrinthId;
  name: string;
  entry: RoomId;
  boss: RoomId;
  theme?: LabyrinthTheme;
  /** Grid labyrinths: cells fill x∈[0,cols), y∈[0,rows) — or only the '#' positions of `mask` when the labyrinth has a
   * shape (board-layouts-01: L, U…); the boss room sits outside the grid (x = cols). */
  grid?: LabyrinthGrid;
}

export interface LabyrinthGrid {
  cols: number;
  rows: number;
  /** One string per row, one char per column: '#' = a room position, '.' = no room (outside the shape). */
  mask?: string[];
}

/** Whether (x, y) is a room position of the grid: inside the bounds and, with a mask, on a '#'. */
export const inShape = (grid: LabyrinthGrid, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < grid.cols && y < grid.rows && (!grid.mask || grid.mask[y]?.[x] === '#');

export interface Board {
  id: string;
  name: string;
  /** In play order: the boss of labyrinth n gates the entry of labyrinth n+1. */
  labyrinths: Labyrinth[];
  rooms: Record<RoomId, Room>;
  edges: Edge[];
}

/** Everything the server knows about a team's run. */
/**
 * A team's trial in one Hall of Champions (ca-06): the chosen slot (0–2, a difficulty of `Room.hall.slots`), the CA drawn
 * for it at that moment (`caId`, owner 2026-10-16: the team picks the difficulty without knowing the task), and
 * where it stands — `active` until `until` (ISO), then `done` (paid), `expired` (the hour ran out: the team was put back
 * in `from`) or `abandoned` (the team left the Hall). Anything but `active` means the Hall is spent for this team.
 */
export interface HallRun {
  choice: number;
  caId: string;
  state: 'active' | 'done' | 'expired' | 'abandoned';
  at: string;
  until: string;
  from: RoomId;
  /**
   * manual-upload-review (owner 2026-11-30): screenshot claims of this trial's CA an admin has not checked yet. While
   * any waits, the clock running out does not end the trial; the claim is judged at the time it was sent.
   */
  held?: string[];
}

export interface TeamState {
  currentRoom: RoomId;
  /** Current room's task complete (or the room has none): the team may move. */
  currentRoomDone: boolean;
  visited: RoomId[];
  /** Rooms whose task this team completed: re-entering one never asks for the drop again. */
  completed: RoomId[];
  /** Drop progress for the current room, item name (lower-case) → count. Reset on move. */
  progress: Record<string, number>;
  inventory: Record<ItemType, number>;
  /** Doors this team has unlocked, as edge keys (see edgeKey). */
  openedDoors: string[];
  /** Board-wide, not per team: chests already emptied. Kept here for pure evaluation; the server persists it per event. */
  finished: boolean;

  // --- dungeon systems (`docs/DUNGEON-SYSTEMS.md` §5, sys-03). Minimal shapes: each feature ticket fills in its own.
  /** Shape version of this saved state; `normalizeState` upgrades older ones (see STATE_VERSION). */
  stateVersion: number;
  /** Write counter: raised by every saved change (sys-16). A team action carries the `rev` its player saw and is
   *  refused as stale when the team changed since — a teammate's move, a drop, a rival's item, an admin fix. */
  rev: number;
  /** The room the team was in before the current one, whatever the way in (Smoke Bomb). Null at the start. */
  previousRoom: RoomId | null;
  /** Rooms passed with a Cloak: passable for this team, NOT completed, no reward (item-02). */
  bypassed: RoomId[];
  /** Armed items waiting for their trigger (Greedy Hands, Scavenger Bag, Mimic Lure); out of the inventory. */
  armed: { item: ItemType; since: string }[];
  /** Units per item protected from theft by a Sealed Pouch (item-08). */
  pouched: Record<ItemType, number>;
  /** Knowledge beyond the fog, per room (sys-06). */
  intel: Record<RoomId, RoomIntel>;
  /** Tracking Rune snapshots (the last use replaces the previous; sys-06 / item-11). */
  sightings: Sighting[];
  /** Footprints answers per room (sys-06 / item-11). */
  footprints: Record<RoomId, Footprints>;
  /** Compass hints, newest last (sys-06 / item-09). */
  hints: Hint[];
  /** Changes to task requirements: Curse of Burden, Cursed Shrine, Blood Altar (sys-08). */
  taskModifiers: TaskModifier[];
  /** Better rewards for a later room / boss: Blood Altar, Cursed Shrine (reward-02). */
  rewardModifiers: RewardModifier[];
  /** Active Blood Contract: while set, no dungeon task progresses (contract-03). */
  contract: ContractState | null;
  /** Mimic fight or bait trap, tracked before the room's own task (room-types-04 / 07). */
  encounter: EncounterState | null;
  /** Reward offers waiting for the team's choice (reward-02). */
  pendingRewards: PendingReward[];
  /** Ancient Portal rooms this team activated (room-types-15). */
  portals: RoomId[];
  /** Uses of Anvil / Joker / Altar rooms, per room (room-types-08 / 09 / 14). */
  specialUses: Record<RoomId, number>;
  /** Cursed Shrine activated for the next boss (room-types-10). */
  shrine: { room: RoomId } | null;
  /** The crypt the team started and has not finished (crypt-04): no way out until its task is done (§7a). */
  cryptRun: { room: RoomId; progress: Record<string, number> } | null;
  /** Labyrinths whose crypt this team opened (crypt-04): no more Bone Rune Shards drop there (§7a). */
  crypts: LabyrinthId[];
  /** Relics earned in crypts (§7a, crypt-02): permanent passive buffs, never stolen or lost. */
  relics: RelicId[];
  /** Forager's Pouch fill (crypt-03): logged drops that counted toward no task, since the last payout. */
  pouch: number;
  /** Combat Achievement objectives: room bonuses earned, Hall choices, Challenge Doors opened (ca-*). */
  ca: { roomBonus: RoomId[]; halls: Record<RoomId, HallRun>; doors: string[] };
  /** room-types-07: Monster Rooms where this team left a Bait Chest (it catches every rival team that walks in). */
  traps: RoomId[];
  /** room-types-07: rooms whose rival Bait Chest this team beat or blocked (it never catches the team there again). */
  baited: RoomId[];
  /** contract-02: the 3 tasks a held Blood Contract offers, rolled once on the server so a refresh cannot reroll;
   *  `coins` = Blood Contracts held when it was rolled (fewer now = one was spent or lost: the offer is void). */
  contractOffer: { tasks: string[]; rolledAt: string; coins: number } | null;
  /** contract-02: offers rolled so far (part of the next offer's seed). */
  contractOffers: number;
  /** sys-09: each member's last reported kill count per boss this event (`killSeenKey` → Dink's `extra.count`); a kill
   *  message is worth the increase since then (`killIncrease`), never the total. */
  killSeen: Record<string, number>;
}

export interface RoomIntel {
  /** The room's kind is known (e.g. Boss Locator, Ancient Compass). */
  kind?: true;
  /** Its task / content is known (Clairvoyance, Oracle Eye, Blood Altar); implies `kind`. */
  content?: true;
  /** Its exits are known (Cartographer's Ink). */
  exits?: true;
  /** Which sides it opens to is known (Clairvoyance; owner 2026-11-25) — unlike `exits`, the rooms beyond stay unknown. */
  sides?: true;
  /** Whether the chest is a mimic, once this team knows: opening it (true), or the Mimic Detector's answer (true / false). */
  mimic?: boolean;
  /** room-types-05: the Mimic Detector answered for this chest (a detected mimic may be stolen from). */
  detected?: true;
  /** room-types-07: a rival's Bait Chest caught this team here (the board shows the mimic until the team beats it). */
  bait?: true;
  /** room-types-06: this team's Mimic Lure turned the chest into its own mimic (other teams see a normal chest). */
  lured?: true;
}

/** Tracking Rune snapshot of one rival team (sys-06 / item-11). */
export interface Sighting {
  teamId: string;
  room: RoomId;
  /** ISO time of the snapshot. */
  at: string;
}

/** Footprints' answer for one room (item-11): have rivals passed through / completed it. */
export interface Footprints {
  passed: boolean;
  completed: boolean;
  /** Team names, only when `rules.footprints.nameTeams`. */
  teams?: string[];
  at: string;
}

/** A compass hint (item-09): taken from `from`, pointing at `room` or in a direction, as text for the panel. */
export interface Hint {
  item: ItemType;
  from: RoomId;
  text: string;
  room?: RoomId;
  direction?: 'N' | 'E' | 'S' | 'W';
  at: string;
}

export interface TaskModifier {
  id: string;
  target: { room: RoomId } | 'next-monster' | 'next-boss';
  delta: number;
  source: string;
}

export interface RewardModifier {
  id: string;
  target: 'next-monster' | 'next-boss';
  extraRolls: number;
  minRarity?: string;
  legendaryChanceBonus?: number;
  source: string;
}

export interface ContractState {
  id: string;
  /** The pool task it came from (`CONTRACT_POOL` id). */
  taskId?: string;
  task: DropTask;
  progress: Record<string, number>;
  lockedRoom: RoomId | null;
  /** Team id of the caster. */
  by: string;
}

export interface EncounterState {
  kind: 'mimic' | 'bait';
  room: RoomId;
  task: DropTask;
  progress: Record<string, number>;
}

/**
 * A reward offer waiting for the team (reward-02, `docs/DUNGEON-SYSTEMS.md` §6). `choose-pool`: the team picks Buff or
 * Sabotage; `offer`: the rolled items wait for Accept. Unanswered offers resolve themselves when the team leaves `room`.
 */
export interface PendingReward {
  id: string;
  /** 'monster' (a completed Monster Room), 'pouch' (a full Forager's Pouch, crypt-03); chests, boss places, vault, CA, anvil, joker and the Scavenger Bag add theirs. */
  source: string;
  stage: 'choose-pool' | 'offer';
  /** The room it was earned in (and must be answered in). */
  room: RoomId;
  pool?: RewardPool;
  /** The offer: one item normally; several with extra rolls (take all) or Greedy Hands (pick one). */
  items: { item: ItemType; rarity: Rarity }[];
  mode: 'all' | 'pick-one';
  /** `pick-one`: the first `choice` items are the alternatives (Greedy Hands); everything after them is granted as well. */
  choice?: number;
  /** The generator call that made the offer, so a Lucky Coin repeats it exactly (reward-04). */
  roll?: RewardRollSpec;
  /** Lucky Coin rerolls spent on this offer. */
  rerolls?: number;
  /** Boss placement offers (boss-reward-01): the place the clear earned. */
  place?: number;
  /** Combat Achievement offers (ca-02): the CA that paid it. */
  ca?: string;
  /** The reward modifiers this roll consumed (by source), logged on accept. */
  modifiers: string[];
  /** ISO time. */
  createdAt: string;
}

/** One offer's roll: `count` base rolls (a forced `rarity`, else `minRarity` + a legendary bonus), `extra` modifier rolls, `greedy` alternatives for the first roll. */
export interface RewardRollSpec {
  pool: RewardPool;
  rarity?: Rarity;
  minRarity: Rarity;
  legendaryBonus: number;
  count: number;
  extra: number;
  /** Greedy Hands fired on this offer: the first roll is this many alternatives. */
  greedy?: number;
  /** The floor of the `extra` rolls when it differs from the base roll's (room-types-14: a Blood Altar's extra item is ≥ rare, the room's own item is not lifted). */
  extraMinRarity?: Rarity;
  /** One more item of each of these rarities after the base rolls (room-types-11: a vault's further guaranteed items). */
  more?: Rarity[];
}

export type EngineResult<T = TeamState> = { ok: true; state: T } | { ok: false; reason: string };
