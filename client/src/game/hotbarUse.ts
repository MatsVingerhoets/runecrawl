import { compareItems, itemDef, type TeamView } from '@runecrawl/shared';

/**
 * What tapping an item in the hotbar does (ticket inventory-hotbar). Pure, so the rules are tested without a DOM.
 * Owner, 2026-10-01: an item is never used on the tap itself — the hero always says what it is and does, and asks.
 * A key offers the locked doors next to the team that take it; a target-less item offers "use it"; anything that
 * cannot be used from here explains why. The server still decides (use-key / use-item validate everything).
 */
export type HotbarAction =
  /** A key: the locked doors next to you that take it (at least one). */
  | { kind: 'doors'; doors: { to: string; label: string }[] }
  /** An item without a target: offer to use it. */
  | { kind: 'use-item'; item: string }
  /** Cannot be used from the hotbar (now): why. */
  | { kind: 'info'; note: string };

/** One answer in the item bubble; `none` just closes it. */
export type ItemAnswer = { label: string } & ({ act: 'use-key'; to: string } | { act: 'use-item'; item: string } | { act: 'none' });

/** The hero's question for a tapped item: name + what it does, then the ask (always, owner 2026-10-01). */
export function itemPrompt(item: string, action: HotbarAction): { text: string; answers: ItemAnswer[] } {
  const def = itemDef(item);
  const about = def ? `${def.name}: ${def.description}` : item;
  const notNow: ItemAnswer = { label: 'not now', act: 'none' };
  switch (action.kind) {
    case 'doors': {
      if (action.doors.length === 1) {
        const d = action.doors[0]!;
        return { text: `${about}\nShall I open ${d.label}?`, answers: [{ label: 'yes, open it', act: 'use-key', to: d.to }, notNow] };
      }
      return { text: `${about}\nWhich door shall I open?`, answers: [...action.doors.map((d): ItemAnswer => ({ label: d.label, act: 'use-key', to: d.to })), notNow] };
    }
    case 'use-item':
      return { text: `${about}\nShall I use it?`, answers: [{ label: 'yes, use it', act: 'use-item', item }, notNow] };
    case 'info':
      return { text: `${about}\n${action.note}`, answers: [{ label: 'ok', act: 'none' }] };
  }
}

/** The hero's line for a refusal from the server (most item effects arrive ticket by ticket). */
export const refusalLine = (reason: string): string => (reason === 'not usable yet' ? "I don't know how to use this yet." : `I can't: ${reason}.`);

/** Slot order comes from the item registry (`compareItems`: keys by metal, then rarity, then name; unknown ids last). */
export function hotbarItems(inventory: Record<string, number>): [string, number][] {
  return Object.entries(inventory)
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => compareItems(a, b));
}

/** Compass direction from one room to a neighbour, by grid position. */
function direction(view: TeamView, from: string, to: string): string {
  const a = view.rooms.find((r) => r.id === from);
  const b = view.rooms.find((r) => r.id === to);
  if (!a || !b) return 'that way';
  if (b.y < a.y) return 'north';
  if (b.y > a.y) return 'south';
  return b.x > a.x ? 'east' : 'west';
}

export function hotbarAction(view: TeamView, item: string): HotbarAction {
  if (!item.startsWith('key:')) {
    const def = itemDef(item);
    if (def?.activation === 'held') return { kind: 'info', note: 'It works on its own while I carry it.' };
    // items that need a target wait for the pickers (sys-12 / sys-13)
    if (!def || (def.target !== 'none' && def.target !== 'current-room')) return { kind: 'info', note: "I don't know how to use this yet." };
    return { kind: 'use-item', item };
  }
  const here = view.state.currentRoom;
  const doors = view.edges
    .filter((e) => (e.from === here || e.to === here) && e.door?.key === item && !e.door.open)
    .map((e) => (e.from === here ? e.to : e.from));
  if (doors.length === 0) return { kind: 'info', note: 'None of the doors here take this key.' };
  return { kind: 'doors', doors: doors.map((to) => ({ to, label: `the ${direction(view, here, to)} door` })) };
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

/** What the hero says when a click was refused because the team changed meanwhile (sys-16). */
export const STALE_LINE = 'My team just moved. Let me look first.';
