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

  it('boss clears reach every team with place and rarity, never the item; voided clears vanish; standings on the view', async () => {
    const boss = board.labyrinths[0]!.boss;
    await handle!.db.insert(schema.bossClears).values([
      { eventId: event.id, bossRoom: boss, teamId: red.team.id, place: 1, clearedAt: new Date('2026-10-03T10:00:00Z') },
      { eventId: event.id, bossRoom: boss, teamId: green.team.id, place: 2, clearedAt: new Date('2026-10-03T10:05:00Z'), voided: true },
      { eventId: event.id, bossRoom: boss, teamId: blue.team.id, place: 3, clearedAt: new Date('2026-10-03T10:06:00Z') },
    ]);
    const name = board.rooms[boss]!.name;
    const b = await viewForTeam(handle!.db, blue);
    expect(b.feed!.map((e) => e.text)).toEqual([`Your team cleared ${name}: 3rd, Common reward.`, `Red cleared ${name}: 1st, Legendary reward.`]);
    expect(b.feed![1]).toMatchObject({ kind: 'boss', mine: false, byTeam: red.team.id });
    expect(JSON.stringify(b.feed)).not.toContain('boss-locator');
    expect(b.bossStandings).toEqual([{ room: boss, name, clears: [{ team: { id: red.team.id, name: 'Red', color: '#123456' }, place: 1, at: '2026-10-03T10:00:00.000Z' }, { team: { id: blue.team.id, name: 'Blue', color: '#123456' }, place: 3, at: '2026-10-03T10:06:00.000Z' }] }]);
    const r = await viewForTeam(handle!.db, red);
    expect(r.feed!.some((e) => e.text === `Your team cleared ${name}: 1st, Legendary reward.`)).toBe(true);
    await handle!.db.delete(schema.bossClears).where(eq(schema.bossClears.eventId, event.id));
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
