import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { portalTravelTeam, viewForTeam, type GameContext } from '../service.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
// portal-links-01: a linked pair in the second labyrinth, and a portal of its other pair
const [p1, p2, other] = (() => {
  const ps = Object.values(board.rooms).filter((r) => r.kind === 'ancient-portal' && r.labyrinth === 'catacombs').sort((a, b) => a.id.localeCompare(b.id));
  const a = ps[0]!;
  return [a.id, a.portalLink!, ps.find((r) => r.id !== a.id && r.id !== a.portalLink)!.id] as [string, string, string];
})();

/** room-types-15 / portal-links-01 end to end: a portal leads to its partner only, unvisited or not; each team its own state. */
describe.skipIf(!handle)('Ancient Portals (room-types-15, linked pairs)', () => {
  let event: typeof schema.events.$inferSelect;
  const ctx: Record<'red' | 'blue', GameContext> = {} as never;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'portal test', boardId: board.id, status: 'running' }).returning()) as [typeof event];
    for (const [name, at] of [['red', p1], ['blue', other]] as const) {
      const team = (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
      ctx[name] = { event, board, team, rules: DEFAULT_RULES };
      const state: TeamState = { ...initialState(board), currentRoom: at, currentRoomDone: true, visited: [at], portals: [at] };
      await db.insert(schema.teamState).values({ teamId: team.id, state });
    }
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const state = async (c: GameContext) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, c.team.id) }))!.state as TeamState;

  it('a portal shows its never-visited partner as a shadowy preview (kind only) and travels there and back', async () => {
    const view = await viewForTeam(handle!.db, ctx.red);
    expect(view.state.portalTargets).toEqual([p2]);
    const glimpse = view.rooms.find((r) => r.id === p2)!;
    expect(glimpse).toMatchObject({ portalGlimpse: true, kind: 'ancient-portal', intel: { kind: true }, visited: false });
    expect(glimpse.name).toBe('');
    const r = await portalTravelTeam(handle!.db, ctx.red, p2);
    expect(r.ok && r.view.state.currentRoom).toBe(p2);
    expect(await state(ctx.red)).toMatchObject({ currentRoom: p2, previousRoom: p1 });
    expect((await portalTravelTeam(handle!.db, ctx.red, p1)).ok).toBe(true);
  });

  it('only the partner: a portal of the other pair is refused', async () => {
    expect(await portalTravelTeam(handle!.db, ctx.red, other)).toEqual({ ok: false, reason: 'this portal leads elsewhere' });
    expect((await viewForTeam(handle!.db, ctx.blue)).state.portalTargets).toEqual([board.rooms[other]!.portalLink]);
    expect((await state(ctx.red)).currentRoom).toBe(p1);
  });
});
