import { compareItems, inShape, isGateRune, itemDef, itemName, VAULT_RUNE, type Direction, type TeamToken, type TeamView } from '@runecrawl/shared';

/**
 * What tapping an item in the hotbar can lead to (ticket inventory-hotbar). Pure, so the rules are tested without a
 * DOM. Owner, 2026-10-01: an item is never used on the tap itself — the item-use modal (itemModal.ts, item-modal-03)
 * reads this and asks. A key offers the locked doors next to the team that take it; a target-less item offers "use
 * it"; anything that cannot be used from here explains why. The server still decides (use-key / use-item validate
 * everything).
 */
export type HotbarAction =
  /** A rune: the barriers next to you that take it (at least one). */
  | { kind: 'doors'; doors: { to: string; label: string }[] }
  /** An item without a target: offer to use it. */
  | { kind: 'use-item'; item: string }
  /** An item used on a place: the board's select mode with the rooms that qualify (sys-12). */
  | { kind: 'select-target'; item: string; targetKind: TargetKind; valid: string[] }
  /** An item aimed in a direction (Oracle Eye): the modal's direction step (sys-13). */
  | { kind: 'pick-direction'; item: string; directions: DirectionChoice[] }
  /** An item used on a rival team: the modal's team step (sys-13) — names and colours only, never positions. */
  | { kind: 'pick-team'; item: string; teams: TeamChoice[] }
  /** A Blood Contract (contract-04): the modal's task step (the three offered tasks), then its team step. */
  | { kind: 'pick-contract'; item: string; teams: TeamChoice[] }
  /** An item used on one of your own items (Sealed Pouch): the modal's item step (sys-13). */
  | { kind: 'pick-item'; item: string; items: ItemChoice[] }
  /** Cannot be used from the hotbar (now): why. */
  | { kind: 'info'; note: string };

export interface DirectionChoice { dir: Direction; label: string; enabled: boolean }
export interface TeamChoice { teamId: string; name: string; color: string; /** Cannot be picked, and why (contract-04: already under a contract, or finished). */ blocked?: string }
export interface ItemChoice { item: string; name: string; count: number }
export const NO_RIVAL_NOTE = 'There is no rival team to use it on.';
export const NO_RIVAL_HERE_NOTE = 'No rival team is in this labyrinth to swap with.';
export const NO_FREE_RIVAL_NOTE = 'Every rival team is already under a contract or has finished.';
export const NO_OWN_ITEM_NOTE = 'There is nothing in my inventory to use it on.';

/** The rival teams an item can be used on: every other team of the event, by name and colour (sys-13; positions never matter here). */
export const teamChoices = (rivals: readonly TeamToken[]): TeamChoice[] => [...new Map(rivals.map((t) => [t.teamId, t])).values()].map((t) => ({ teamId: t.teamId, name: t.name, color: t.color })).sort((a, b) => a.name.localeCompare(b.name));

/** The own items an item can be used on. Sealed Pouch: unpouched units of anything but another pouch. */
export function itemChoices(view: TeamView, item: string): ItemChoice[] {
  if (item !== 'sealed-pouch') return [];
  return hotbarItems(view.state.inventory)
    .filter(([id]) => id !== 'sealed-pouch')
    .map(([id, n]) => ({ item: id, name: itemName(id), count: n - (view.state.pouched?.[id] ?? 0) }))
    .filter((c) => c.count > 0);
}
const DIRECTIONS: { dir: Direction; label: string; dx: number; dy: number }[] = [
  { dir: 'N', label: 'North', dx: 0, dy: -1 }, { dir: 'E', label: 'East', dx: 1, dy: 0 }, { dir: 'S', label: 'South', dx: 0, dy: 1 }, { dir: 'W', label: 'West', dx: -1, dy: 0 },
];

/** The four directions from the hero; one is enabled when a room position lies next door that way (grid shape, else a known room). */
export function directionChoices(view: TeamView): DirectionChoice[] {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  if (!here) return DIRECTIONS.map(({ dir, label }) => ({ dir, label, enabled: false }));
  const grid = view.board.labyrinths.find((l) => l.id === here.labyrinth)?.grid;
  return DIRECTIONS.map(({ dir, label, dx, dy }) => ({
    dir, label,
    enabled: grid ? inShape(grid, here.x + dx, here.y + dy) : view.rooms.some((r) => r.labyrinth === here.labyrinth && r.x === here.x + dx && r.y === here.y + dy),
  }));
}

/** Board targets (spec §3 `target`): a room, a known chest, or the room behind a locked gate next to the hero. */
export type TargetKind = 'room' | 'known-chest' | 'adjacent-gate';
export const NO_TARGET_NOTE = "There's nothing on the board to use it on right now.";

/** A cell under the mist as a target key (sys-12): no room id is known there, only the labyrinth and the grid position. */
export const posKey = (labyrinth: string, x: number, y: number) => `pos:${labyrinth}:${x},${y}`;
export const parsePosKey = (key: string): { labyrinth: string; x: number; y: number } | null => {
  const m = /^pos:(.+):(\d+),(\d+)$/.exec(key);
  return m ? { labyrinth: m[1]!, x: Number(m[2]), y: Number(m[3]) } : null;
};

/** Every grid position of the current labyrinth with no known room on it: the cells still under the mist. */
function mistCells(view: TeamView): string[] {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  const grid = here && view.board.labyrinths.find((l) => l.id === here.labyrinth)?.grid;
  if (!here || !grid) return [];
  const taken = new Set(view.rooms.filter((r) => r.labyrinth === here.labyrinth).map((r) => `${r.x},${r.y}`));
  const out: string[] = [];
  for (let y = 0; y < grid.rows; y++) for (let x = 0; x < grid.cols; x++) if (inShape(grid, x, y) && !taken.has(`${x},${y}`)) out.push(posKey(here.labyrinth, x, y));
  return out;
}

/**
 * The rooms an item can be used on, from what the view shows (sys-12). Registry-derived per item; the server still
 * validates. `null` = the item takes no board target.
 */
export function validTargets(view: TeamView, item: string): { targetKind: TargetKind; valid: string[] } | null {
  const def = itemDef(item);
  const here = view.state.currentRoom;
  if (!def || isGateRune(item) || def.activation === 'carried') return null; // runes keep their barrier step in the modal
  if (def.target === 'adjacent-gate') {
    const valid = view.edges.filter((e) => (e.from === here || e.to === here) && e.door && !e.door.open && e.door.key === VAULT_RUNE).map((e) => (e.from === here ? e.to : e.from)); // a Null Shard never breaks a crypt barrier (§7a)
    return { targetKind: 'adjacent-gate', valid: [...new Set(valid)].sort() };
  }
  if (def.target === 'known-chest') return { targetKind: 'known-chest', valid: view.rooms.filter((r) => r.chest && !r.chest.emptied).map((r) => r.id).sort() };
  if (def.target !== 'room') return null;
  const rooms = view.rooms.filter((r) => {
    switch (item) {
      case 'clairvoyance': return !r.visited && !(r.intel?.content && (r.intel?.sides || r.intel?.exits)); // something still unknown: its content or the sides it opens to
      case 'cartographers-ink': return !r.visited && !r.intel?.exits; // exits still unknown
      case 'bait-chest': return !!r.completed && r.kind === 'task' && !r.bypassed && !r.bait?.mine; // a Monster Room this team completed, not trapped by it yet (room-types-07)
      case 'footprints': return !r.footprints; // any known room, once
      default: return true;
    }
  });
  // the scouting items also reach into the mist (owner, 2026-10-02): every unexplored cell of the labyrinth qualifies
  const mist = item === 'clairvoyance' || item === 'cartographers-ink' ? mistCells(view) : [];
  return { targetKind: 'room', valid: [...rooms.map((r) => r.id).sort(), ...mist] };
}

/** The hero's line for a refusal from the server (most item effects arrive ticket by ticket). */
export const refusalLine = (reason: string): string => (reason === 'not usable yet' ? "I don't know how to use this yet." : `I can't: ${reason}.`);

/**
 * The hero's line after a use that the board cannot show by itself (item-07): what was stolen, a protection that
 * blocked it, a Mirror Charm that sent it back. Items whose effect shows on the board (hints, intel, a move) say nothing.
 */
/** What the hero says when an arm item is armed (its trigger comes later, so the line names it). */
const ARMED_LINES: Record<string, string> = {
  'scavenger-bag': 'Bag armed. The next Monster Room we clear gives an extra find.',
  'greedy-hands': 'Hands armed. Our next reward offers three, and we keep one.',
  'mimic-lure': 'Lure armed. Our next chest will be a mimic.',
};

export function resultLine(outcome: string, detail: Record<string, unknown>): string | null {
  const stole = typeof detail.stole === 'string' ? itemName(detail.stole) : null;
  switch (outcome) {
    case 'applied':
      if (typeof detail.sealed === 'string') return `Our ${itemName(detail.sealed)} is sealed away. No thief can take it.`;
      if (typeof detail.takeOut === 'string') return `Our ${itemName(detail.takeOut)} is out of its pouch. A thief could take it again.`;
      if (detail.swapped === true) return 'Swapped! We stand where they stood, and they where we did.';
      if (detail.cursed === 'room') return 'Cursed! Their task just got heavier.';
      if (detail.cursed === 'next-monster') return 'Cursed! Their next task will be heavier.';
      if (detail.picked === true) return 'The barrier broke.'; // plain, like the fail line (owner 2026-11-27)
      if (detail.mimic === true) return 'That chest is a mimic! Now we know how to rob it.'; // room-types-05
      if (detail.mimic === false) return 'That chest is just a chest.';
      if (typeof detail.title === 'string' && typeof detail.task === 'string') return `Signed in blood. They are bound until they finish it: ${detail.title}.`; // contract-04
      if (detail.bait === true) return 'The bait is set. Every rival who walks in has to fight it.'; // room-types-07
      return stole ? `Got it! Their ${stole} is ours now.` : null;
    case 'armed':
      return ARMED_LINES[String(detail.armed)] ?? 'Armed and waiting.';
    case 'no-effect':
      if (detail.picked === false) return 'It failed. The barrier is unharmed.'; // said once the shard's break has played (gate effect, sys-15b; owner picked it 2026-11-27)
      if (typeof detail.task === 'string') return 'The contract bound no one.';
      return detail.nothingToSteal ? 'They had nothing I could take.' : 'Nothing happened.';
    case 'blocked:shield':
      return 'Their Shield blocked it.';
    case 'blocked:portal-anchor':
      return 'Their Portal Anchor held them in place.';
    case 'reflected': {
      const back = 'A Mirror Charm sent it back at us';
      if (detail.reflected === 'blocked:shield') return `${back}, but our Shield blocked it.`;
      if (detail.reflected === 'blocked:portal-anchor') return `${back}, but our Portal Anchor held us.`;
      if (typeof detail.title === 'string' && typeof detail.task === 'string') return `${back}! We are bound until we finish it: ${detail.title}.`;
      if (typeof detail.task === 'string') return `${back}, but it bound no one.`;
      if (detail.effect === 'no-effect') return `${back}, but we had nothing they could take.`;
      if (detail.cursed === 'room') return `${back}! Our own task just got heavier.`;
      if (detail.cursed === 'next-monster') return `${back}! Our next task will be heavier.`;
      return stole ? `${back}! They took our ${stole}.` : `${back}!`;
    }
    default:
      return null;
  }
}

/** How many units of `item` sit sealed in a pouch (item-08). */
export const pouchedCount = (view: TeamView, item: string): number => Math.min(view.state.pouched?.[item] ?? 0, view.state.inventory[item] ?? 0);

/** The modal's note under the description for a pouched item (item-08); null when none is sealed. */
export function pouchedNote(view: TeamView, item: string): string | null {
  const sealed = pouchedCount(view, item);
  if (sealed < 1) return null;
  const all = sealed >= (view.state.inventory[item] ?? 0);
  return all ? (sealed === 1 ? 'Sealed in a pouch: no thief can take it.' : `All ${sealed} sealed in pouches: no thief can take them.`) : `${sealed} of ${view.state.inventory[item]} sealed in a pouch: a thief can only take the loose ones.`;
}

/** Slot order comes from the item registry (`compareItems`: keys by metal, then rarity, then name; unknown ids last). */
export function hotbarItems(inventory: Record<string, number>): [string, number][] {
  return Object.entries(inventory)
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => compareItems(a, b));
}

/**
 * sys-14: the hotbar row and the bag. Up to `slots` item types fill the row; with more, the row keeps `slots - 1` and its
 * last slot opens the bag, which holds the rest in the same order (registry order, never reshuffled).
 */
export function splitHotbar(items: readonly [string, number][], slots: number): { bar: [string, number][]; bag: [string, number][] } {
  if (items.length <= slots) return { bar: [...items], bag: [] };
  return { bar: items.slice(0, slots - 1), bag: items.slice(slots - 1) };
}

/** Compass direction from one room to a neighbour, by grid position. */
export function direction(view: TeamView, from: string, to: string): string {
  const a = view.rooms.find((r) => r.id === from);
  const b = view.rooms.find((r) => r.id === to);
  if (!a || !b) return 'that way';
  if (b.y < a.y) return 'north';
  if (b.y > a.y) return 'south';
  return b.x > a.x ? 'east' : 'west';
}

/** `rivals`: the other teams of the event (own token left out), for the team step. */
export function hotbarAction(view: TeamView, item: string, rivals: readonly TeamToken[] = []): HotbarAction {
  if (!isGateRune(item)) {
    const def = itemDef(item);
    if (def?.activation === 'held') return { kind: 'info', note: 'It works on its own while I carry it.' };
    if (def?.activation === 'carried' && def.target === 'adjacent-gate') { // the Bone Rune (crypt-04): a rune for its crypt barrier, else its usage line
      const at = keyDoors(view, item);
      if (at) return at;
    }
    if (def?.activation === 'carried') return { kind: 'info', note: def.usage ?? "I don't know how to use this yet." };
    if (!def) return { kind: 'info', note: "I don't know how to use this yet." };
    const targets = validTargets(view, item);
    if (targets) return targets.valid.length ? { kind: 'select-target', item, ...targets } : { kind: 'info', note: NO_TARGET_NOTE };
    if (def.target === 'direction') {
      const directions = directionChoices(view);
      return directions.some((d) => d.enabled) ? { kind: 'pick-direction', item, directions } : { kind: 'info', note: NO_TARGET_NOTE };
    }
    if (def.target === 'team') {
      // a Swap Stone only reaches rivals in the same labyrinth (item-05); the token's labyrinth is public, its room is not
      const here = def.relocates ? view.rooms.find((r) => r.id === view.state.currentRoom)?.labyrinth : undefined;
      const teams = teamChoices(def.relocates ? rivals.filter((t) => t.labyrinth !== undefined && t.labyrinth === here) : rivals);
      if (teams.length) return { kind: 'pick-team', item, teams };
      return { kind: 'info', note: def.relocates && rivals.length ? NO_RIVAL_HERE_NOTE : NO_RIVAL_NOTE };
    }
    if (def.target === 'team+task') {
      // one contract per team (spec §5): a bound or finished rival is listed but cannot be picked
      const teams = teamChoices(rivals).map((c) => {
        const t = rivals.find((r) => r.teamId === c.teamId && !r.ghost) ?? rivals.find((r) => r.teamId === c.teamId)!;
        return t.contracted ? { ...c, blocked: 'already under a contract' } : t.finished ? { ...c, blocked: 'finished the dungeon' } : c;
      });
      if (!teams.length) return { kind: 'info', note: NO_RIVAL_NOTE };
      return teams.some((t) => !t.blocked) ? { kind: 'pick-contract', item, teams } : { kind: 'info', note: NO_FREE_RIVAL_NOTE };
    }
    if (def.target === 'own-item') {
      const items = itemChoices(view, item);
      return items.length ? { kind: 'pick-item', item, items } : { kind: 'info', note: NO_OWN_ITEM_NOTE };
    }
    // items picked by team or direction wait for their pickers (sys-13 / sys-14)
    if (def.target !== 'none' && def.target !== 'current-room') return { kind: 'info', note: "I don't know how to use this yet." };
    return { kind: 'use-item', item };
  }
  return keyDoors(view, item) ?? { kind: 'info', note: 'None of the barriers here take this rune.' };
}

/** The closed doors next to the team that take `item`, as the modal's door step; null when there are none. */
function keyDoors(view: TeamView, item: string): HotbarAction | null {
  const here = view.state.currentRoom;
  const doors = view.edges
    .filter((e) => (e.from === here || e.to === here) && e.door?.key === item && !e.door.open)
    .map((e) => (e.from === here ? e.to : e.from));
  if (doors.length === 0) return null;
  return { kind: 'doors', doors: doors.map((to) => ({ to, label: `the ${direction(view, here, to)} barrier` })) };
}

/**
 * What the team's hero says in its speech bubble over the board (owner, 2026-10-01: item feedback talks to you from
 * the hero, not as text under the bar). `options` make it a question with tappable answers; `stamp` ties it to the
 * room + inventory it was said in, so a move or a new item silences it.
 */
export interface Speech {
  id: number;
  stamp: string;
  text: string;
  options?: { label: string; pick: () => void }[];
}

export const speechStamp = (view: TeamView): string => `${view.state.currentRoom}|${JSON.stringify(view.state.inventory)}`;

let spoken = 0;
/** Each remark gets a fresh id, so saying the same thing twice shows the bubble again. */
export const nextSpeechId = () => ++spoken;

/** The hero's line when select mode opens (sys-12). */
export const targetPrompt = (item: string, kind: TargetKind): string =>
  kind === 'adjacent-gate' ? `Which door do I use the ${itemName(item)} on?` : kind === 'known-chest' ? `Which chest do I use the ${itemName(item)} on?` : `Which room do I use the ${itemName(item)} on?`;

/** The picked place by name for the modal's confirm visit (sys-12): the room's name when the team knows it. */
export const targetLabel = (view: TeamView, room: string): string => (room.startsWith('pos:') ? 'a room still in the mist' : view.rooms.find((x) => x.id === room)?.name || 'that room');

/** What the hero says when a click was refused because the team changed meanwhile (sys-16). */
export const STALE_LINE = 'My team just moved. Let me look first.';
