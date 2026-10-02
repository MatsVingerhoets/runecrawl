import { randomUUID } from 'node:crypto';
import { type TaskModifier, type TeamState } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

const SOURCE = 'curse-of-burden';
const curses = (state: TeamState) => state.taskModifiers.filter((m) => m.source === SOURCE);

/**
 * Curse of Burden (item-06, spec §3 row 7, §5 `taskModifiers`): the victim's current Monster task needs
 * `rules.curse.delta` more steps — or, between tasks, their next Monster Room's task does (`'next-monster'`, bound on
 * arrival by the engine; sys-08). Never a boss task, never a completed room, never makes a task complete or un-complete.
 * At most `rules.curse.maxActive` curses per team: over the cap the use is refused and the item kept ("already cursed").
 * The pipeline resolved the protection chain first: `victim` is the target, or the user after a Mirror Charm.
 */
export const curseOfBurdenHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    return curses(get(target.team!)).length >= ctx.rules.curse.maxActive ? 'already cursed' : null;
  },
  apply({ ctx, hostile }, { get, set }) {
    const victim = get(hostile!.victim);
    const room = ctx.board.rooms[victim.currentRoom];
    const onThisRoom = !!room?.task && room.kind !== 'boss' && !victim.currentRoomDone && !victim.completed.includes(room.id);
    const mod: TaskModifier = { id: randomUUID(), target: onThisRoom ? { room: room!.id } : 'next-monster', delta: ctx.rules.curse.delta, source: SOURCE };
    set(hostile!.victim, { ...victim, taskModifiers: [...victim.taskModifiers, mod] });
    return { outcome: 'applied', detail: { cursed: onThisRoom ? 'room' : 'next-monster', delta: mod.delta } };
  },
};
