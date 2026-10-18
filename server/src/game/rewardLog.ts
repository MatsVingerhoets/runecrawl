import { randomUUID } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { autoResolve, baitDoneOn, boneDropOn, bossRewardOn, earnsBossClear, mimicRewardOn, monsterRewardOn, seededRng, type Board, type EventRules, type PendingReward, type TeamState } from '@runecrawl/shared';
import { schema } from '../db/index.js';
import type { Tx } from './service.js';

/** What the reward hooks need of the event: its id (rows), seed (rolls) and rules. */
export interface RewardContext {
  event: { id: string; seed: number };
  rules: EventRules;
}


export async function insertRewardRows(tx: Tx, rows: (typeof schema.rewardLog.$inferInsert)[]): Promise<void> {
  if (rows.length) await tx.insert(schema.rewardLog).values(rows);
}

const rarityOf = (items: PendingReward['items']): string => items.map((i) => i.rarity).sort((a, b) => ['common', 'uncommon', 'rare', 'legendary'].indexOf(b) - ['common', 'uncommon', 'rare', 'legendary'].indexOf(a))[0] ?? 'common';

/** One log row for a granted offer; `granted` (the picked alternative + the rest) when the team chose, else every item. */
export const rewardRow = (ctx: RewardContext, teamId: string, userId: string | null, pending: PendingReward, auto: boolean, now: Date, granted?: readonly string[]): typeof schema.rewardLog.$inferInsert => ({
  eventId: ctx.event.id,
  teamId,
  userId,
  source: pending.source,
  pool: pending.pool ?? null,
  rarity: rarityOf(pending.items),
  items: granted ? granted.map((item) => ({ item, rarity: pending.items.find((i) => i.item === item)?.rarity ?? 'common' })) : pending.items,
  offered: pending.mode === 'pick-one' ? pending.items : null,
  modifiers: pending.modifiers,
  auto,
  pendingId: pending.id,
  room: pending.room,
  createdAt: now,
});

/**
 * The reward side of a room completion (`before` → `after`, one tracker step): creates the Monster offer, rolls the
 * key drop and the Bone Rune Shard drop (crypt-01), logging each drop as its own row. Called by the Dink path and the
 * admin "room done" fix alike.
 */
export async function grantRoomRewards(tx: Tx, ctx: RewardContext, board: Board, teamId: string, before: TeamState, after: TeamState, now = new Date()): Promise<{ state: TeamState; pending: PendingReward | null; key: string | null; bone: string | null; place: number | null }> {
  const id = randomUUID();
  const monster = monsterRewardOn(board, before, after, ctx.rules, seededRng(ctx.event.seed, 'key', teamId, after.currentRoom, after.completed.length), id, now);
  const bone = boneDropOn(board, before, monster.state, ctx.rules, seededRng(ctx.event.seed, 'bone', teamId, after.currentRoom, after.completed.length));
  // room-types-04: the unit that finished a mimic fight pops up its items
  const mimic = mimicRewardOn(board, before, bone.state, ctx.rules, seededRng(ctx.event.seed, 'mimic', teamId, before.encounter?.room ?? ''), { id: `${id}:mimic`, now });
  // room-types-07: the unit that beat a rival's Bait Chest ends that fight (it pays nothing); the room's task counts from now on
  const r = { ...monster, state: baitDoneOn(before, mimic.state), bone: bone.dropped, pending: monster.pending ?? mimic.pending };
  const drop = (source: string, item: string): typeof schema.rewardLog.$inferInsert => ({ eventId: ctx.event.id, teamId, userId: null, source, pool: null, rarity: 'common', items: [{ item, rarity: 'common' }], modifiers: [], auto: false, pendingId: null, room: after.currentRoom, createdAt: now });
  // crypt-04: the unit that finished a started crypt granted its relic (the router did); logged for the feed + history
  const relic = before.cryptRun && !after.cryptRun ? after.relics.find((x) => !before.relics.includes(x)) : undefined;
  const cleared = relic ? [{ ...drop('crypt', relic), rarity: 'legendary', items: [{ item: relic, rarity: 'legendary' as const }], room: before.cryptRun!.room }] : [];
  await insertRewardRows(tx, [...(r.key ? [drop('key', r.key)] : []), ...(r.bone ? [drop('bone', r.bone)] : []), ...cleared]);
  if (!earnsBossClear(board, before, after)) return { ...r, place: null };
  const place = await recordBossClear(tx, ctx.event.id, after.currentRoom, teamId, now);
  if (place === null) return { ...r, place: null };
  const boss = bossRewardOn(r.state, after.currentRoom, place, ctx.rules, seededRng(ctx.event.seed, 'boss', after.currentRoom, place), `${id}:boss`, now);
  return { state: boss.state, pending: boss.pending ?? r.pending, key: r.key, bone: r.bone, place };
}

/**
 * The next place at a boss for this team (boss-reward-01, §9 board-wide races): an advisory lock on (event, boss room)
 * serialises clears that land in the same moment, so two teams never share a place and places never gap. A team whose
 * clear still stands (a re-completion, an admin re-fix) gets null: no second row, no second reward. Voided rows keep
 * their place number — an undone clear never reshuffles the teams behind it — and the team may place again later.
 */
export async function recordBossClear(tx: Tx, eventId: string, bossRoom: string, teamId: string, now = new Date()): Promise<number | null> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${eventId}|${bossRoom}`}))`);
  const rows = await tx.select({ teamId: schema.bossClears.teamId, voided: schema.bossClears.voided }).from(schema.bossClears).where(and(eq(schema.bossClears.eventId, eventId), eq(schema.bossClears.bossRoom, bossRoom)));
  if (rows.some((x) => x.teamId === teamId && !x.voided)) return null;
  const place = rows.length + 1;
  await tx.insert(schema.bossClears).values({ eventId, bossRoom, teamId, place, clearedAt: now });
  return place;
}

/** Admin undo of the clearing drop: the row stays with its place, marked voided (boss-reward-01 rule). */
export async function voidBossClear(tx: Tx, eventId: string, bossRoom: string, teamId: string): Promise<boolean> {
  const r = await tx.update(schema.bossClears).set({ voided: true }).where(and(eq(schema.bossClears.eventId, eventId), eq(schema.bossClears.bossRoom, bossRoom), eq(schema.bossClears.teamId, teamId), eq(schema.bossClears.voided, false))).returning({ id: schema.bossClears.id });
  return r.length > 0;
}

/**
 * A team left its room with offers open: every entry resolves itself (`rewards.autoPool`, first option) and is logged
 * with `auto: true`. Runs inside the same transaction as the move / teleport / relocation (`withTeamStates`).
 */
export async function settleOnLeave(tx: Tx, ctx: RewardContext, teamId: string, before: TeamState, after: TeamState, now = new Date()): Promise<TeamState> {
  if (after.currentRoom === before.currentRoom || after.pendingRewards.length === 0) return after;
  const r = autoResolve(after, ctx.rules, (p) => seededRng(ctx.event.seed, 'reward', p.id, 'auto'));
  await insertRewardRows(
    tx,
    r.resolved.map((x) => rewardRow(ctx, teamId, null, x.pending, true, now, x.granted)),
  );
  return r.state;
}
