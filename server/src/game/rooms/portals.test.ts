import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { portalTravelTeam, viewForTeam, type GameContext } from '../service.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const [p1, p2] = Object.values(board.rooms).filter((r) => r.kind === 'ancient-portal' && r.labyrinth === 'catacombs').map((r) => r.id).sort() as [string, string];

/** room-types-15 end to end: travel between two awake portals; each team its own awake list. */
describe.skipIf(!handle)('Ancient Portals (room-types-15)', () => {
  let event: typeof schema.events.$inferSelect;
  const ctx: Record<'red' | 'blue', GameContext> = {} as never;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'portal test', boardId: board.id, status: 'running' }).returning()) as [typeof event];
    for (const [name, portals] of [['red', [p1, p2]], ['blue', [p1]]] as const) {
      const team = (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
      ctx[name] = { event, board, team, rules: DEFAULT_RULES };
      const state: TeamState = { ...initialState(board), currentRoom: p1, currentRoomDone: true, visited: [...portals], portals: [...portals] };
      await db.insert(schema.teamState).values({ teamId: team.id, state });
    }
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const state = async (c: GameContext) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, c.team.id) }))!.state as TeamState;

  it('a team with two awake portals travels to the other and back; the view lists the way', async () => {
    expect((await viewForTeam(handle!.db, ctx.red)).state.portalTargets).toEqual([p2]);
    const r = await portalTravelTeam(handle!.db, ctx.red, p2);
    expect(r.ok && r.view.state.currentRoom).toBe(p2);
    expect(await state(ctx.red)).toMatchObject({ currentRoom: p2, previousRoom: p1 });
    expect((await portalTravelTeam(handle!.db, ctx.red, p1)).ok).toBe(true);
  });

  it("another team's awake portals are not its own: blue, with one awake, cannot follow", async () => {
    expect(await portalTravelTeam(handle!.db, ctx.blue, p2)).toEqual({ ok: false, reason: 'your team has not woken that portal yet' });
    expect((await viewForTeam(handle!.db, ctx.blue)).state.portalTargets).toEqual([]);
    expect((await state(ctx.blue)).currentRoom).toBe(p1);
  });
});
