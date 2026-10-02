import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { viewForTeam, type GameContext } from './service.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;

/** sys-11: the feed a view carries — newest `rules.feed.size`, own + suffered uses, named members, nothing for third teams. */
describe.skipIf(!handle)('event feed', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;
  let blue: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'sys-11 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    green = { event, board, team: await team('Green'), rules: DEFAULT_RULES };
    blue = { event, board, team: await team('Blue'), rules: DEFAULT_RULES };
    for (const t of [red, green, blue]) await db.insert(schema.teamState).values({ teamId: t.team.id, state: initialState(board) });
    const [ben] = await db.insert(schema.users).values({ keycloakSub: `sys11-${event.id}`, username: 'ben', displayName: 'Ben' }).returning();
    const t0 = Date.parse('2026-10-02T10:00:00Z');
    const rows: (typeof schema.itemEvents.$inferInsert)[] = Array.from({ length: 25 }, (_, i) => ({ eventId: event.id, teamId: red.team.id, userId: null, item: 'tracking-rune', target: {}, targetTeamId: null, outcome: 'applied' as const, detail: { teams: 2 }, createdAt: new Date(t0 + i * 1000) }));
    rows.push({ eventId: event.id, teamId: red.team.id, userId: ben!.id, item: 'thiefs-hand', target: { team: green.team.id }, targetTeamId: green.team.id, outcome: 'applied', detail: { stole: 'smoke-bomb' }, createdAt: new Date(t0 + 60_000) });
    await db.insert(schema.itemEvents).values(rows);
  });
  afterAll(async () => {
    if (event) {
      await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
      await handle!.db.delete(schema.users).where(eq(schema.users.keycloakSub, `sys11-${event.id}`));
    }
    await handle!.close();
  });

  it('holds the newest rules.feed.size entries, newest first, naming the member who acted', async () => {
    const feed = (await viewForTeam(handle!.db, red)).feed!;
    expect(feed).toHaveLength(DEFAULT_RULES.feed.size);
    expect(feed[0]).toMatchObject({ kind: 'item', item: 'thiefs-hand', outcome: 'applied', text: "Ben used a Thief's Hand on Green: took their Smoke Bomb.", mine: true, byTeam: red.team.id });
    expect(feed[1]!.text).toBe('Your team used a Tracking Rune.');
    expect(Date.parse(feed[1]!.at)).toBeGreaterThan(Date.parse(feed[2]!.at));
  });

  it('the target sees the use on it (with the attacker by rule), a third team sees nothing', async () => {
    const g = (await viewForTeam(handle!.db, green)).feed!;
    expect(g).toEqual([expect.objectContaining({ text: "Red used a Thief's Hand on you: they took your Smoke Bomb.", mine: false, byTeam: red.team.id })]);
    const hidden = { ...green, rules: { ...DEFAULT_RULES, hostile: { ...DEFAULT_RULES.hostile, revealAttacker: false } } };
    const h = (await viewForTeam(handle!.db, hidden)).feed!;
    expect(h[0]!.text).toBe("A rival team used a Thief's Hand on you: they took your Smoke Bomb.");
    expect(h[0]!.byTeam).toBeUndefined();
    expect((await viewForTeam(handle!.db, blue)).feed).toEqual([]);
  });
});
