import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, type TeamState } from '@runecrawl/shared';
import { fixTeamState } from '../admin/service.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { moveTeam, openChestForTeam, STALE, withTeamStates, type GameContext } from './service.js';

const handle: DbHandle | null = await initDb();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const board = placeholderBoard;

/** sys-03: every state change runs in one transaction with the team rows locked in team-id order. */
describe.skipIf(!handle)('withTeamStates', () => {
  let event: typeof schema.events.$inferSelect;
  const teams: (typeof schema.teams.$inferSelect)[] = [];

  beforeAll(async () => {
    const db = handle!.db;
    // a finished event: invisible to the running game and to the admin panel's current event
    [event] = await db.insert(schema.events).values({ name: 'sys-03 test', boardId: board.id, status: 'finished' }).returning() as [typeof event];
    for (const name of ['Alpha', 'Bravo', 'Charlie']) teams.push((await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!);
  });

  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const row = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;

  it('creates a missing row from the initial state and writes the change', async () => {
    const id = teams[0]!.id;
    expect(await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, id) })).toBeUndefined();
    const r = await withTeamStates(handle!.db, board, [id], ({ get, set }) => {
      set(id, { ...get(id), inventory: { shield: 1 } });
      return { ok: true, value: null };
    });
    expect(r.ok).toBe(true);
    expect((await row(id)).state.inventory).toEqual({ shield: 1 });
  });

  it('two concurrent updates of the same team both survive (a slow drop + an admin inventory fix)', async () => {
    const id = teams[0]!.id;
    const drop = withTeamStates(handle!.db, board, [id], async ({ get, set }) => {
      const s = get(id);
      await sleep(150); // holds the lock while the admin fix arrives
      set(id, { ...s, progress: { bones: 2 } });
      return { ok: true, value: null };
    });
    await sleep(30);
    const fix = fixTeamState(handle!.db, id, { inventory: { shield: 1, 'rune:vault': 1 } });
    await Promise.all([drop, fix]);
    const s = (await row(id)).state as TeamState;
    expect(s.progress).toEqual({ bones: 2 });
    expect(s.inventory).toEqual({ shield: 1, 'rune:vault': 1 });
  });

  it('two actions locking the same two teams in opposite order finish without a deadlock, one after the other', async () => {
    const [a, b] = [teams[1]!.id, teams[2]!.id];
    // rows exist beforehand: only the FOR UPDATE locks can serialise the two (a fresh insert would wait on its own)
    await withTeamStates(handle!.db, board, [a, b], () => ({ ok: true, value: null }));
    const spans: Record<string, [number, number]> = {};
    const swap = (label: string, ids: string[]) =>
      withTeamStates(handle!.db, board, ids, async ({ get, set }) => {
        const start = Date.now();
        const [x, y] = [get(ids[0]!), get(ids[1]!)];
        await sleep(100);
        set(ids[0]!, { ...x, inventory: { ...x.inventory, [label]: (x.inventory[label] ?? 0) + 1 } });
        set(ids[1]!, { ...y, inventory: { ...y.inventory, [label]: (y.inventory[label] ?? 0) + 1 } });
        spans[label] = [start, Date.now()];
        return { ok: true, value: null };
      });
    const results = await Promise.all([swap('ab', [a, b]), swap('ba', [b, a])]);
    expect(results.every((r) => r.ok)).toBe(true);
    for (const id of [a, b]) expect((await row(id)).state.inventory).toEqual({ ab: 1, ba: 1 });
    const [first, second] = Object.values(spans).sort((p, q) => p[0] - q[0]);
    expect(second![0]).toBeGreaterThanOrEqual(first![1]); // serialised by the locks, not interleaved
  });

  it('a rejected callback writes nothing: no state change, no event rows', async () => {
    const id = teams[0]!.id;
    const before = await row(id);
    const chest = Object.values(board.rooms).find((r) => r.chest)!;
    const r = await withTeamStates(handle!.db, board, [id], async ({ tx, get, set }) => {
      await tx.insert(schema.chestOpenings).values({ eventId: event.id, roomId: chest.id, teamId: id });
      set(id, { ...get(id), inventory: {} });
      return { ok: false, reason: 'changed my mind' };
    });
    expect(r).toEqual({ ok: false, reason: 'changed my mind' });
    const after = await row(id);
    expect(after.updatedAt).toEqual(before.updatedAt);
    expect(after.state).toEqual(before.state);
    expect(await handle!.db.query.chestOpenings.findFirst({ where: eq(schema.chestOpenings.eventId, event.id) })).toBeUndefined();
  });

  it('refuses to touch a team it did not lock', async () => {
    await expect(withTeamStates(handle!.db, board, [teams[0]!.id], ({ get }) => (get(teams[1]!.id), { ok: true, value: null }))).rejects.toThrow('was not locked');
  });

  it('two players of one team opening the same chest at once: the team lock lets one in, the items once', async () => {
    const team = teams[0]!;
    const chest = Object.values(board.rooms).find((r) => r.chest && !r.chest.mimic)!;
    await withTeamStates(handle!.db, board, [team.id], ({ get, set }) => {
      set(team.id, { ...get(team.id), currentRoom: chest.id, currentRoomDone: true, inventory: {} });
      return { ok: true, value: null };
    });
    const ctx: GameContext = { event, board, team, rules: DEFAULT_RULES };
    const [x, y] = await Promise.all([openChestForTeam(handle!.db, ctx), openChestForTeam(handle!.db, ctx)]);
    expect([x.ok, y.ok].sort()).toEqual([false, true]);
    expect([x, y].find((o) => !o.ok)).toEqual({ ok: false, reason: 'your team has emptied this chest' });
    const got = [x, y].find((o) => o.ok)!;
    const inv: Record<string, number> = {};
    for (const item of got.ok ? got.items : []) inv[item] = (inv[item] ?? 0) + 1;
    expect(Object.values(inv).reduce((a, b) => a + b, 0)).toBe(chest.chest!.contents.length);
    expect((await row(team.id)).state.inventory).toEqual(inv);
  });

  it('raises rev on every write that changes something, from players, admin fixes and anyone else (sys-16)', async () => {
    const id = teams[1]!.id;
    const rev0 = (await row(id)).state.rev ?? 0;
    await withTeamStates(handle!.db, board, [id], ({ get, set }) => (set(id, { ...get(id), progress: { tar: 1 } }), { ok: true, value: null }));
    expect((await row(id)).state.rev).toBe(rev0 + 1);
    await withTeamStates(handle!.db, board, [id], ({ get, set }) => (set(id, get(id)), { ok: true, value: null })); // no change, no write
    expect((await row(id)).state.rev).toBe(rev0 + 1);
    await fixTeamState(handle!.db, id, { inventory: { shield: 2 } });
    expect((await row(id)).state.rev).toBe(rev0 + 2);
  });

  it('refuses an action based on an old rev as stale, before it runs and without writing (sys-16)', async () => {
    const id = teams[1]!.id;
    const before = await row(id);
    let ran = false;
    const r = await withTeamStates(handle!.db, board, [id], () => ((ran = true), { ok: true, value: null }), { teamId: id, rev: before.state.rev - 1 });
    expect(r).toEqual({ ok: false, reason: STALE });
    expect(ran).toBe(false);
    expect((await row(id)).updatedAt).toEqual(before.updatedAt);
    expect((await withTeamStates(handle!.db, board, [id], () => ({ ok: true, value: 1 }), { teamId: id, rev: before.state.rev })).ok).toBe(true);
  });

  it('two members of one team tap two different rooms on the same board: one move lands, the other is stale (sys-16)', async () => {
    const team = teams[2]!;
    const start = initialStateRoom();
    await withTeamStates(handle!.db, board, [team.id], ({ get, set }) => (set(team.id, { ...get(team.id), currentRoom: start.room, currentRoomDone: true, visited: [start.room] }), { ok: true, value: null }));
    const rev = (await row(team.id)).state.rev;
    const ctx: GameContext = { event, board, team, rules: DEFAULT_RULES };
    const [x, y] = await Promise.all([moveTeam(handle!.db, ctx, start.a, rev), moveTeam(handle!.db, ctx, start.b, rev)]);
    expect([x.ok, y.ok].sort()).toEqual([false, true]);
    expect([x, y].find((o) => !o.ok)).toEqual({ ok: false, reason: STALE });
    const s = (await row(team.id)).state as TeamState;
    expect([start.a, start.b]).toContain(s.currentRoom);
    expect(s.visited).toHaveLength(2); // moved once
  });
});

/** A room with two open, task-free-to-leave neighbours (the entrance of the first labyrinth has no task). */
function initialStateRoom(): { room: string; a: string; b: string } {
  const room = board.labyrinths[0]!.entry;
  const next = board.edges
    .filter((e) => !e.door && !e.teleport && !e.oneWay && (e.from === room || e.to === room))
    .map((e) => (e.from === room ? e.to : e.from));
  if (next.length < 2) throw new Error('entrance needs two open exits');
  return { room, a: next[0]!, b: next[1]! };
}
