import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { applyDrop, DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { undoDrop } from '../admin/service.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { grantRoomRewards } from './rewardLog.js';
import { withTeamStates } from './service.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const boss = board.labyrinths[0]!.boss;
const bossItem = board.rooms[boss]!.task!.options[0]![0]!.items[0]!;
const bossCount = board.rooms[boss]!.task!.options[0]![0]!.count; // one Dink line carrying the whole count (ToA asks 2 purples)

/** boss-reward-01: places at a boss are assigned under an advisory lock inside the completing transaction. */
describe.skipIf(!handle)('boss clears', () => {
  let event: typeof schema.events.$inferSelect;
  const teams: string[] = [];
  const ctx = () => ({ event, rules: DEFAULT_RULES });

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'boss-reward-01 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    for (const name of ['A', 'B', 'C', 'D']) teams.push((await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!.id);
    for (const teamId of teams) {
      const state: TeamState = { ...initialState(board), currentRoom: boss, currentRoomDone: false, visited: [boss] };
      await db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
    }
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  /** Completes the boss task for a team the way Dink does: route the drop, then the reward hook, in one transaction. */
  const clear = (teamId: string) =>
    withTeamStates(handle!.db, board, [teamId], async ({ tx, get, set }) => {
      const before = get(teamId);
      const step = applyDrop(board, before, bossItem, bossCount, DEFAULT_RULES);
      if (!step.ok) return step;
      const r = await grantRoomRewards(tx, ctx(), board, teamId, before, step.state);
      set(teamId, r.state);
      await tx.insert(schema.drops).values({ eventId: event.id, teamId, userId: null, tileId: boss, itemName: bossItem, quantity: bossCount, source: 'dink', status: 'counted', tracker: 'room', resolvedAt: new Date() });
      return { ok: true, value: { place: r.place, pending: r.pending } };
    });
  const rows = () => handle!.db.select().from(schema.bossClears).where(and(eq(schema.bossClears.eventId, event.id), eq(schema.bossClears.bossRoom, boss))).orderBy(schema.bossClears.place);
  const state = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state;

  it('two clears fired in parallel get places 1 and 2; later clears 3 and 4; rewards legendary / rare / common / none', async () => {
    const [a, b] = await Promise.all([clear(teams[0]!), clear(teams[1]!)]);
    expect(a.ok && b.ok).toBe(true);
    const places = [a, b].map((r) => (r.ok ? r.value.place : null)).sort();
    expect(places).toEqual([1, 2]);
    const c = await clear(teams[2]!);
    const d = await clear(teams[3]!);
    expect(c.ok && c.value.place).toBe(3);
    expect(d.ok && d.value.place).toBe(4);
    expect((await rows()).map((r) => r.place)).toEqual([1, 2, 3, 4]);
    const byPlace = new Map((await rows()).map((r) => [r.place, r.teamId]));
    for (const [place, rarity] of [[1, 'legendary'], [2, 'rare'], [3, 'common']] as const) {
      const s = await state(byPlace.get(place)!);
      expect(s.pendingRewards).toHaveLength(1);
      expect(s.pendingRewards[0]).toMatchObject({ source: 'boss', stage: 'offer', place, items: [{ rarity }] });
    }
    expect((await state(byPlace.get(4)!)).pendingRewards).toEqual([]);
    expect(d.ok && d.value.pending).toBeNull();
  });

  it('a re-completion never writes a second row or a second offer', async () => {
    const teamId = (await rows())[0]!.teamId;
    // an admin re-opens and the team completes again: before = not done
    const again = await withTeamStates(handle!.db, board, [teamId], async ({ tx, get, set }) => {
      const s = get(teamId);
      const before: TeamState = { ...s, currentRoomDone: false, completed: s.completed.filter((r) => r !== boss), pendingRewards: [] };
      const r = await grantRoomRewards(tx, ctx(), board, teamId, before, { ...before, currentRoomDone: true, completed: [...before.completed, boss] });
      set(teamId, r.state);
      return { ok: true, value: r };
    });
    expect(again.ok && again.value.place).toBeNull();
    expect(again.ok && again.value.pending).toBeNull();
    expect(await rows()).toHaveLength(4);
  });

  it('undoing the clearing drop voids the row and withdraws the offer; the other places stay', async () => {
    const second = (await rows()).find((r) => r.place === 2)!;
    const drop = (await handle!.db.select().from(schema.drops).where(and(eq(schema.drops.teamId, second.teamId), eq(schema.drops.status, 'counted'))))[0]!;
    const r = await undoDrop(handle!.db, drop.id);
    expect(r.recomputed).toBe(true);
    const after = await rows();
    expect(after.map((x) => [x.place, x.voided])).toEqual([[1, false], [2, true], [3, false], [4, false]]);
    const s = await state(second.teamId);
    expect(s.currentRoomDone).toBe(false);
    expect(s.pendingRewards).toEqual([]);
    // a later genuine clear by that team gets a fresh place at the end; the voided row keeps its number
    const re = await clear(second.teamId);
    expect(re.ok && re.value.place).toBe(5);
    expect(re.ok && re.value.pending).toBeNull(); // 5th: no reward
    expect((await rows()).map((x) => [x.place, x.voided, x.teamId === second.teamId])).toEqual([[1, false, false], [2, true, true], [3, false, false], [4, false, false], [5, false, true]]);
  });
});
