import type { TeamView } from '@runecrawl/shared';

/**
 * What tapping an item in the hotbar does (ticket inventory-hotbar). Pure, so the rules are tested without a DOM.
 * A key opens a locked door next to the team that takes that key: one door → open it, several → the player picks,
 * none → say why. Items without rules yet say so. The server still decides (use-key validates everything).
 */
export type HotbarAction =
  | { kind: 'use-key'; to: string }
  | { kind: 'choose-door'; doors: { to: string; label: string }[] }
  | { kind: 'message'; text: string };

/** Fixed slot order (the jsonb inventory does not keep pickup order): keys by metal, then the other items, then the rest A–Z. */
const ITEM_ORDER = ['key:bronze', 'key:iron', 'key:steel', 'shield', 'dash', 'skip', 'clairvoyance', 'steal'];

export function hotbarItems(inventory: Record<string, number>): [string, number][] {
  const rank = (item: string) => (ITEM_ORDER.includes(item) ? ITEM_ORDER.indexOf(item) : ITEM_ORDER.length);
  return Object.entries(inventory)
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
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
  if (!item.startsWith('key:')) return { kind: 'message', text: "I don't know how to use this yet." };
  const here = view.state.currentRoom;
  const doors = view.edges
    .filter((e) => (e.from === here || e.to === here) && e.door?.key === item && !e.door.open)
    .map((e) => (e.from === here ? e.to : e.from));
  if (doors.length === 0) return { kind: 'message', text: "None of the doors here take this key." };
  if (doors.length === 1) return { kind: 'use-key', to: doors[0]! };
  return { kind: 'choose-door', doors: doors.map((to) => ({ to, label: `the ${direction(view, here, to)} door` })) };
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
