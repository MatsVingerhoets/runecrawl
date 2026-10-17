import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;

/** room-types-06: the Mimic Lure arms through the real pipeline; one at a time. */
describe.skipIf(!handle)('mimic lure (room-types-06)', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'room-types-06 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    red = { event, board, team, rules: DEFAULT_RULES };
    const state = { ...initialState(board), inventory: { 'mimic-lure': 2 } };
    await db.insert(schema.teamState).values({ teamId: team.id, state });
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;

  it('arms one lure; a second is refused and kept while one waits', async () => {
    expect(await useItem(handle!.db, red, { userId: null, item: 'mimic-lure' })).toMatchObject({ ok: true });
    const s = await state();
    expect(s.armed.map((a) => a.item)).toEqual(['mimic-lure']);
    expect(s.inventory['mimic-lure']).toBe(1);
    expect(await useItem(handle!.db, red, { userId: null, item: 'mimic-lure' })).toEqual({ ok: false, reason: 'A Mimic Lure is already armed' });
    expect((await state()).inventory['mimic-lure']).toBe(1);
  });
});
