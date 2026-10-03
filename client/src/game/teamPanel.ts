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
