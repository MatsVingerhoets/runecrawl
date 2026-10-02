import { addHint, knownRooms, recordFootprints } from '@runecrawl/shared';
import { allTeamStates } from '../service.js';
import type { ItemHandler } from './types.js';

/**
 * Footprints (item-11): pick a room you know in this labyrinth; learn whether rival teams passed through it
 * (`visited`, a Cloak pass included) or completed it, and with `rules.footprints.nameTeams` who. Read inside the use's
 * transaction; only the two booleans (and names when allowed) reach this team. One answer per room: a repeat is refused.
 */
export const footprintsHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    const state = get(ctx.team.id);
    const room = ctx.board.rooms[target.room!];
    if (!room || room.labyrinth !== ctx.board.rooms[state.currentRoom]!.labyrinth || !knownRooms(ctx.board, state).has(room.id)) return 'you do not know that room';
    if (state.footprints[room.id]) return 'you already checked that room';
    return null;
  },
  async apply({ ctx, target, now }, { tx, get, set }) {
    const state = get(ctx.team.id);
    const room = ctx.board.rooms[target.room!]!;
    const rivals = (await allTeamStates(tx, ctx.event.id, ctx.board)).filter((r) => r.team.id !== ctx.team.id);
    const passedBy = rivals.filter((r) => r.state.visited.includes(room.id));
    const completed = rivals.some((r) => r.state.completed.includes(room.id));
    const teams = ctx.rules.footprints.nameTeams && passedBy.length ? passedBy.map((r) => r.team.name).sort() : undefined;
    const answer = { passed: passedBy.length > 0, completed, ...(teams ? { teams } : {}), at: now.toISOString() };
    const verdict = completed ? 'a rival team completed it' : answer.passed ? 'rivals passed through, none completed it' : 'no rival has been there';
    const text = `Footprints (${room.name || 'that room'}): ${verdict}${teams ? ` — ${teams.join(', ')}` : ''}.`;
    set(ctx.team.id, addHint(recordFootprints(state, room.id, answer), { item: 'footprints', from: state.currentRoom, text, room: room.id, at: answer.at }));
    return { outcome: 'applied', detail: { room: room.id, passed: answer.passed, completed } };
  },
};
