import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import type { GameContext } from './service.js';
import { logDrops } from './teamDrops.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;

/** item-log-widget: the log's Drops tab — the team's own counted drops, newest first, without kill units. */
describe.skipIf(!handle)('log drops', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-log test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    green = { event, board, team: await team('Green'), rules: DEFAULT_RULES };
    const row = (teamId: string, itemName: string, minute: number, extra: Partial<typeof schema.drops.$inferInsert> = {}) =>
      ({ eventId: event.id, teamId, tileId: 'room-1', itemName, quantity: 1, source: 'dink' as const, status: 'counted' as const, createdAt: new Date(Date.UTC(2026, 10, 20, 12, minute)), ...extra });
    await db.insert(schema.drops).values([
      row(red.team.id, 'Magic fang', 1, { npc: 'Zulrah' }),
      row(red.team.id, 'kill:Zulrah', 2),
      row(red.team.id, 'Dragon bones', 3, { quantity: 2 }),
      row(red.team.id, 'Bones', 4, { status: 'ignored' }),
      row(red.team.id, 'Tanzanite fang', 5, { status: 'undone' }),
      row(green.team.id, 'Serpentine visage', 6, { npc: 'Zulrah' }),
    ]);
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  it("lists the team's counted drops newest first: no kills, no ignored or undone drops, no other team's", async () => {
    const drops = await logDrops(handle!.db, red);
    expect(drops.map((d) => [d.item, d.quantity, d.source, d.by])).toEqual([['Dragon bones', 2, null, 'a teammate'], ['Magic fang', 1, 'Zulrah', 'a teammate']]);
    expect((await logDrops(handle!.db, green)).map((d) => d.item)).toEqual(['Serpentine visage']);
  });
});
