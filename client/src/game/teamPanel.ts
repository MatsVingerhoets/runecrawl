import type { TeamDrop } from '@runecrawl/shared';

/** The two lines under a drop's player name (team-panel-01): "Magic Fang" / "Zulrah · 2m ago" — quantity only when it is not one. */
export function dropLines(d: TeamDrop, ago: string): { item: string; meta: string } {
  return { item: d.quantity > 1 ? `${d.quantity} × ${d.itemName}` : d.itemName, meta: `${d.sourceName} · ${ago}` };
}

/** Which drops the panel shows: the first `visible` unless expanded; `hidden` = how many "older" wait. */
export function visibleDrops(list: { visible: number; drops: TeamDrop[] }, expanded: boolean): { shown: TeamDrop[]; hidden: number } {
  const shown = expanded ? list.drops : list.drops.slice(0, list.visible);
  return { shown, hidden: list.drops.length - shown.length };
}

/**
 * team-panel-03 (owner 2026-10-04, "lets go with the icons"): Active effects is ONE row of icon chips that never grows
 * the card. `capacity` = how many chips fit the row's width (EFFECT_CHIP px each, EFFECT_GAP between); when the effects
 * do not all fit, the last place becomes a "+N" chip for the rest.
 */
export const EFFECT_CHIP = 60;
export const EFFECT_GAP = 6;
export const chipCapacity = (rowWidth: number): number => Math.max(1, Math.floor((rowWidth + EFFECT_GAP) / (EFFECT_CHIP + EFFECT_GAP)));
export function effectsShown<T>(effects: readonly T[], capacity: number): { shown: T[]; more: number } {
  if (effects.length <= capacity) return { shown: [...effects], more: 0 };
  const room = Math.max(0, capacity - 1);
  return { shown: effects.slice(0, room), more: effects.length - room };
}
