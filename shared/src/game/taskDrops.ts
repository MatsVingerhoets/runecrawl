import { norm } from './engine.js';

/** One drop that counted towards the current attempt (task-card-drop-checklist): what, how many units, which member. */
export interface TaskDrop {
  item: string;
  quantity: number;
  by: string;
  at: string;
}

/**
 * task-card-drop-checklist (owner 2026-10-21): which of a team's counted drops in a room belong to the CURRENT attempt.
 * Progress resets on every arrival and there is no arrival log, so walk the room's counted drops newest first and take
 * units until they add up to the live progress per item; older drops (a previous attempt, before the team left) fall
 * outside. An undone drop is not counted any more (its status changed), so it never shows. Oldest first.
 */
export function attemptDrops(newestFirst: readonly TaskDrop[], progress: Readonly<Record<string, number>>): TaskDrop[] {
  const left = new Map(Object.entries(progress).map(([k, v]) => [norm(k), v]));
  const out: TaskDrop[] = [];
  for (const d of newestFirst) {
    const k = norm(d.item);
    const need = left.get(k) ?? 0;
    if (need <= 0) continue;
    const take = Math.min(d.quantity, need);
    left.set(k, need - take);
    out.push({ ...d, quantity: take });
  }
  return out.reverse();
}

/** One of the team's counted OSRS drops, for the play screen's log (item-log-widget, Drops tab): what, how many, which
 * member, and the boss / activity it came from as Dink named it (null when unknown). Kill units are not drops. */
export interface LogDrop {
  id: string;
  item: string;
  quantity: number;
  by: string;
  source: string | null;
  at: string;
}
