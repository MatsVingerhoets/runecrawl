import { compareItems, DEFAULT_RULES, itemDef, needsConfirm, type EventRules, type TeamView } from '@runecrawl/shared';

/**
 * What tapping an item in the hotbar does (ticket inventory-hotbar). Pure, so the rules are tested without a DOM.
 * A key opens a locked door next to the team that takes that key: one door → open it, several → the player picks,
 * none → say why. Items without rules yet say so. The server still decides (use-key validates everything).
 */
export type HotbarAction =
  | { kind: 'use-key'; to: string }
  | { kind: 'choose-door'; doors: { to: string; label: string }[] }
  /** An item without a target: use it now, or ask first (rare / legendary / hostile, sys-16). */
  | { kind: 'use-item'; item: string; confirm: boolean }
  | { kind: 'message'; text: string };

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

export function hotbarAction(view: TeamView, item: string, teamControl: EventRules['teamControl'] = DEFAULT_RULES.teamControl): HotbarAction {
  if (!item.startsWith('key:')) {
    const def = itemDef(item);
    if (def?.activation === 'held') return { kind: 'message', text: 'This works on its own while I carry it.' };
    // items that need a target wait for the pickers (sys-12 / sys-13)
    if (!def || def.target !== 'none' && def.target !== 'current-room') return { kind: 'message', text: "I don't know how to use this yet." };
    return { kind: 'use-item', item, confirm: needsConfirm(item, teamControl) };
  }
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

let spoken = 0;
/** Each remark gets a fresh id, so saying the same thing twice shows the bubble again. */
export const nextSpeechId = () => ++spoken;

/** What the hero says when a click was refused because the team changed meanwhile (sys-16). */
export const STALE_LINE = 'My team just moved. Let me look first.';
