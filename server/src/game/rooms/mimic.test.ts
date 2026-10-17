import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { recordLoot } from '../../dink/service.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { openChestForTeam, type GameContext } from '../service.js';
import { useItem } from '../useItem.js';
import { roomAction } from './index.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const mimic = Object.values(board.rooms).find((r) => r.chest?.mimic && r.chest.mimicTask?.title === 'Mimic: 2 Bones')!;

/** room-types-04 end to end: open reveals, Fight starts it, Dink drops win it, the items pop up; every team its own mimic. */
describe.skipIf(!handle)('mimic chests (room-types-04)', () => {
  let event: typeof schema.events.$inferSelect;
  const ctx: Record<'red' | 'blue', GameContext> = {} as never;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'mimic test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const user = (await db.insert(schema.users).values({ keycloakSub: `mimic-${Date.now()}`, username: `mimic-${Date.now()}`, displayName: 'Mimic tester' }).returning())[0]!;
    userId = user.id;
    for (const name of ['red', 'blue'] as const) {
      const team = (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
      ctx[name] = { event, board, team, rules: DEFAULT_RULES };
      const state: TeamState = { ...initialState(board), currentRoom: mimic.id, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, mimic.id] };
      await db.insert(schema.teamState).values({ teamId: team.id, state });
    }
    await db.insert(schema.teamMembers).values({ teamId: ctx.red.team.id, userId });
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  const state = async (c: GameContext) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, c.team.id) }))!.state as TeamState;
  const fight = (c: GameContext) => roomAction(handle!.db, c, { userId, room: mimic.id, action: 'fight' });
  const bones = (n: number) => recordLoot(handle!.db, ctx.red, userId, { type: 'LOOT', playerName: 'x', source: 'Skeleton', items: [{ name: 'Bones', quantity: n, id: null, priceEach: null }] }, {});

  it('red opens it: a mimic, nothing given; Fight before finding it is refused for blue', async () => {
    const r = await openChestForTeam(handle!.db, ctx.red);
    expect(r).toMatchObject({ ok: true, mimic: true, items: [] });
    expect(r.ok && r.view.rooms.find((x) => x.id === mimic.id)?.chest).toEqual({ emptied: false, mimic: { task: mimic.chest!.mimicTask, items: 2 } });
    expect(await fight(ctx.blue)).toEqual({ ok: false, reason: 'there is no mimic here' });
  });

  it('red fights; drops count for the fight, the win pops up 2 items and empties the chest for red only', async () => {
    expect(await fight(ctx.red)).toMatchObject({ ok: true });
    await bones(1);
    expect((await state(ctx.red)).encounter?.progress).toEqual({ bones: 1 });
    await bones(1);
    const s = await state(ctx.red);
    expect(s.encounter).toBeNull();
    expect(s.pendingRewards).toEqual([expect.objectContaining({ source: 'mimic', stage: 'offer', room: mimic.id })]);
    expect(s.pendingRewards[0]!.items).toHaveLength(2);
    expect(s.specialUses[mimic.id]).toBe(1);
    expect(await openChestForTeam(handle!.db, ctx.red)).toEqual({ ok: false, reason: 'your team has emptied this chest' });
  });

  it('blue meets its own mimic in the same chest (no reservation)', async () => {
    expect(await openChestForTeam(handle!.db, ctx.blue)).toMatchObject({ ok: true, mimic: true });
    expect(await fight(ctx.blue)).toMatchObject({ ok: true });
    expect((await state(ctx.blue)).encounter).toMatchObject({ kind: 'mimic', room: mimic.id });
  });

  it('Mimic Detector (room-types-05): blue checks the second mimic chest, then steals one item from it without the fight', async () => {
    const other = Object.values(board.rooms).find((r) => r.chest?.mimic && r.id !== mimic.id && r.labyrinth === mimic.labyrinth)!;
    await handle!.db.update(schema.teamState).set({ state: { ...initialState(board), currentRoom: other.id, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, other.id], inventory: { 'mimic-detector': 1 } } }).where(eq(schema.teamState.teamId, ctx.blue.team.id));
    const used = await useItem(handle!.db, ctx.blue, { userId: null, item: 'mimic-detector', target: { room: other.id } });
    expect(used).toMatchObject({ ok: true, detail: { room: other.id, mimic: true } });
    expect((await state(ctx.blue)).inventory['mimic-detector']).toBe(0);
    expect(used.ok && used.view.rooms.find((x) => x.id === other.id)?.chest?.mimic?.steal).toBe(1);
    expect(await roomAction(handle!.db, ctx.blue, { userId, room: other.id, action: 'steal' })).toMatchObject({ ok: true });
    const s = await state(ctx.blue);
    expect(s.pendingRewards).toEqual([expect.objectContaining({ source: 'mimic-steal', room: other.id })]);
    expect(s.specialUses[other.id]).toBe(1);
    expect(await roomAction(handle!.db, ctx.red, { userId, room: other.id, action: 'steal' })).toMatchObject({ ok: false }); // red is not there, and found nothing
  });
});
