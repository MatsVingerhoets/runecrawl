import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { firstTaskNeighbour } from '../boards/probe.js';
import { moveTeam, type GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const den = firstTaskNeighbour(board);
const entry = board.labyrinths[0]!.entry;

/** room-types-07: placed through the item pipeline, sprung on a rival's arrival (every rival, each once). */
describe.skipIf(!handle)('bait chest (room-types-07)', () => {
  let event: typeof schema.events.$inferSelect;
  const ctx: Record<'red' | 'blue' | 'green', GameContext> = {} as never;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'room-types-07 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    for (const name of ['red', 'blue', 'green'] as const) {
      const team = (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
      ctx[name] = { event, board, team, rules: DEFAULT_RULES };
    }
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });
  const put = async (c: GameContext, extra: Partial<TeamState>) => {
    const state = { ...initialState(board), ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId: c.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async (c: GameContext) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, c.team.id) }))!.state as TeamState;
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(ctx.red, { currentRoom: den, currentRoomDone: true, completed: [den], visited: [entry, den], inventory: { 'bait-chest': 2 } });
    await put(ctx.blue, {});
    await put(ctx.green, { inventory: { shield: 1 } });
  });

  it('is refused on a room the team has not completed, and twice in one room (item kept)', async () => {
    expect(await useItem(handle!.db, ctx.red, { userId: null, item: 'bait-chest', target: { room: entry } })).toEqual({ ok: false, reason: 'pick a Monster Room' });
    expect(await useItem(handle!.db, ctx.red, { userId: null, item: 'bait-chest', target: { room: den } })).toMatchObject({ ok: true, outcome: 'applied' });
    expect(await useItem(handle!.db, ctx.red, { userId: null, item: 'bait-chest', target: { room: den } })).toEqual({ ok: false, reason: 'that room already holds a Bait Chest' });
    expect((await state(ctx.red)).inventory['bait-chest']).toBe(1);
  });

  it('catches a rival walking in, a Shield blocks it for another; both events logged for the placer and the victim', async () => {
    expect(await useItem(handle!.db, ctx.red, { userId: null, item: 'bait-chest', target: { room: den } })).toMatchObject({ ok: true });
    const blue = await moveTeam(handle!.db, ctx.blue, den);
    expect(blue.ok).toBe(true);
    expect((await state(ctx.blue)).encounter).toMatchObject({ kind: 'bait', room: den });
    if (blue.ok) expect(blue.view.rooms.find((r) => r.id === den)?.bait?.task).toBeTruthy();
    expect(await moveTeam(handle!.db, ctx.green, den)).toMatchObject({ ok: true });
    const green = await state(ctx.green);
    expect(green.encounter).toBeNull();
    expect(green.inventory.shield).toBe(0);
    expect(green.baited).toEqual([den]);
    const rows = (await handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id))).filter((r) => r.detail.sprung);
    expect(rows.map((r) => [r.teamId, r.targetTeamId, r.outcome]).sort()).toEqual([[ctx.red.team.id, ctx.blue.team.id, 'applied'], [ctx.red.team.id, ctx.green.team.id, 'blocked:shield']].sort());
  });
});
