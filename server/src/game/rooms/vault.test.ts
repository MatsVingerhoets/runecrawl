import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { DEFAULT_RULES, edgeKey, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { moveTeam, type GameContext } from '../service.js';
import { acceptRewardForTeam } from '../rewards.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const vault = Object.values(board.rooms).find((r) => r.kind === 'vault')!;
const door = board.edges.find((e) => (e.from === vault.id || e.to === vault.id) && e.door)!;
const outside = door.from === vault.id ? door.to : door.from;

/** room-types-11 end to end: walking into the vault through its opened barrier pops up its treasure, once per team, logged once taken. */
describe.skipIf(!handle)('the Sealed Vault (room-types-11)', () => {
  let event: typeof schema.events.$inferSelect;
  const ctx: Record<'red' | 'blue', GameContext> = {} as never;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'vault test', boardId: board.id, status: 'running' }).returning()) as [typeof event];
    const user = (await db.insert(schema.users).values({ keycloakSub: `vault-${Date.now()}`, username: `vault-${Date.now()}`, displayName: 'Vault tester' }).returning())[0]!;
    userId = user.id;
    for (const name of ['red', 'blue'] as const) {
      const team = (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
      ctx[name] = { event, board, team, rules: DEFAULT_RULES };
      const state: TeamState = { ...initialState(board), currentRoom: outside, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, outside], openedDoors: [edgeKey(door.from, door.to)] };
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

  it('walking in pops up the treasure; it survives a reload, is logged once taken, and walking in again pays nothing', async () => {
    expect((await moveTeam(handle!.db, ctx.red, vault.id)).ok).toBe(true);
    const s = await state(ctx.red);
    expect(s.pendingRewards).toEqual([expect.objectContaining({ source: 'vault', stage: 'offer', room: vault.id })]);
    const offer = s.pendingRewards[0]!;
    expect(offer.items).toHaveLength(2);
    expect(offer.items[0]!.rarity).toBe('rare');
    expect((await state(ctx.red)).pendingRewards[0]).toEqual(offer); // a reload shows the same offer
    expect(await acceptRewardForTeam(handle!.db, ctx.red, userId, offer.id, undefined)).toMatchObject({ ok: true });
    const rows = await handle!.db.select().from(schema.rewardLog).where(and(eq(schema.rewardLog.eventId, event.id), eq(schema.rewardLog.source, 'vault')));
    expect(rows).toEqual([expect.objectContaining({ room: vault.id, items: offer.items, teamId: ctx.red.team.id })]);
    expect((await moveTeam(handle!.db, ctx.red, outside)).ok).toBe(true);
    expect((await moveTeam(handle!.db, ctx.red, vault.id)).ok).toBe(true);
    expect((await state(ctx.red)).pendingRewards).toEqual([]);
  });

  it('another team loots its own copy', async () => {
    expect((await moveTeam(handle!.db, ctx.blue, vault.id)).ok).toBe(true);
    expect((await state(ctx.blue)).pendingRewards).toEqual([expect.objectContaining({ source: 'vault', room: vault.id })]);
  });

  it('walking out without taking it takes it for the team (auto-resolve), logged auto', async () => {
    expect((await moveTeam(handle!.db, ctx.blue, outside)).ok).toBe(true);
    expect((await state(ctx.blue)).pendingRewards).toEqual([]);
    const rows = await handle!.db.select().from(schema.rewardLog).where(and(eq(schema.rewardLog.teamId, ctx.blue.team.id), eq(schema.rewardLog.source, 'vault')));
    expect(rows).toEqual([expect.objectContaining({ auto: true })]);
  });
});
