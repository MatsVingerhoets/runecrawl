import { createHash } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { killBoss, killIncrease, killItem, killSeenKey, pouchRewardOn, routeProgress, seededRng, type TeamState, type Tracker } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import { grantRoomRewards } from '../game/rewardLog.js';
import { withTeamStates, type GameContext } from '../game/service.js';
import type { DinkKill, DinkLoot } from './parse.js';

export interface DropOutcome {
  /** Items that advanced a tracker (room task, encounter, contract, trial — sys-10). */
  counted: { name: string; quantity: number; tracker: Tracker }[];
  ignored: string[];
  /** Why each ignored item counted nothing (for the log). */
  reasons: Record<string, string>;
  /** The same webhook body again inside the replay window: nothing changed. */
  replay: boolean;
  roomDone: boolean;
  /** The room completion earned a Monster reward offer (reward-02). */
  reward: boolean;
  /** contract-03: these units completed the team's Blood Contract. */
  fulfilled?: boolean;
  /** manual-upload-review: the claim was no longer pending (another admin got there first): nothing changed. */
  gone?: boolean;
  state: TeamState;
}

/** Only drops inside the event window count. */
export function withinEventWindow(event: { status: string; startsAt: Date | null; endsAt: Date | null }, now = new Date()): boolean {
  if (event.status !== 'running') return false;
  if (event.startsAt && now < event.startsAt) return false;
  if (event.endsAt && now > event.endsAt) return false;
  return true;
}

const stable = (v: unknown): unknown => (Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])])) : v);

/** Identity of one Dink webhook: sha256 of its body with the keys sorted (Dink has no event id; a retry re-sends the same body). */
export const dinkHash = (body: unknown): string => createHash('sha256').update(JSON.stringify(stable(body))).digest('hex');

/**
 * Applies a Dink loot notification to the team — every item routed to the one tracker that wants it (`routeProgress`) —
 * and records every counted item with its tracker: state and drop rows in one transaction, under the team lock.
 * The same body from the same team inside `rules.dink.replayWindowSeconds` is a Dink retry and changes nothing.
 */
export async function recordLoot(
  db: Db,
  ctx: GameContext,
  userId: string,
  loot: DinkLoot,
  raw: Record<string, unknown>,
  hash: string | null = null,
  /** sys-09: works the units out from the team's state under its lock (a kill's worth depends on the last count seen). */
  prepare?: (state: TeamState) => { state: TeamState; items: DinkLoot['items'] },
  /**
   * manual-upload-review: an admin accepts this pending screenshot claim (a `drops` row source `manual`). It is re-checked
   * under the team lock, then becomes the first counted row itself (more trackers = more `manual` rows); when nothing
   * wants it any more it ends `ignored`.
   */
  claim?: { id: string },
): Promise<DropOutcome> {
  const r = await withTeamStates<DropOutcome>(db, ctx.board, [ctx.team.id], async ({ tx, get, set }) => {
    let state = get(ctx.team.id);
    const empty: Omit<DropOutcome, 'replay'> = { counted: [], ignored: [], reasons: {}, roomDone: state.currentRoomDone, reward: false, state };
    if (claim && !(await claimStillPending(tx, claim.id))) return { ok: true, value: { ...empty, replay: false, gone: true } };
    if (hash && ctx.rules.dink.replayWindowSeconds > 0) {
      const since = new Date(Date.now() - ctx.rules.dink.replayWindowSeconds * 1000);
      const seen = await tx
        .select({ id: schema.drops.id })
        .from(schema.drops)
        .where(and(eq(schema.drops.teamId, ctx.team.id), eq(schema.drops.dinkHash, hash), gt(schema.drops.createdAt, since)))
        .limit(1);
      if (seen.length) return { ok: true, value: { ...empty, replay: true } };
    }
    let items = loot.items;
    if (prepare) {
      const prepared = prepare(state);
      if (prepared.state !== state) set(ctx.team.id, prepared.state); // the new baseline is kept even when no task wanted the kill
      state = prepared.state;
      items = prepared.items;
    }
    const routed = routeProgress(
      ctx.board,
      state,
      items.map((i) => ({ item: i.name, quantity: i.quantity, ...(i.priceEach !== null ? { value: i.priceEach * i.quantity } : {}) })),
      ctx.rules,
    );
    const counted = routed.counted.map((c) => ({ name: c.item, quantity: c.quantity, tracker: c.tracker }));
    // contract-03: the unit that completed the Blood Contract cleared it — one logged line for both teams' feeds
    if (routed.fulfilled) {
      const by = /^[0-9a-f-]{36}$/i.test(routed.fulfilled.by) ? routed.fulfilled.by : null;
      await tx.insert(schema.itemEvents).values({ id: randomUUID(), eventId: ctx.event.id, teamId: ctx.team.id, userId, item: 'blood-contract', target: {}, targetTeamId: by, outcome: 'applied', detail: { fulfilled: true, title: routed.fulfilled.task.title, task: routed.fulfilled.taskId ?? null }, createdAt: new Date() });
    }
    // a kill no task asked for is not an ignored item: it never shows in the answer, the log line or the pouch rows
    const ignored = routed.ignored.filter((i) => killBoss(i.item) === null);
    const reasons = Object.fromEntries(ignored.map((i) => [i.item, i.reason]));
    // reward-02: a completed Monster Room offers its reward (and may drop a rune) in the same transaction
    const granted = counted.length ? await grantRoomRewards(tx, ctx, ctx.board, ctx.team.id, state, routed.state) : { state: routed.state, pending: null, key: null, bone: null };
    // crypt-03: off-task drops filled the Forager's Pouch; a full one offers a normal Monster Room reward
    const pouch = pouchRewardOn(granted.state, ctx.rules, randomUUID, new Date(), (id) => seededRng(ctx.event.seed, 'reward', id, 'roll'));
    const rewarded = { ...granted, state: pouch.state, pending: granted.pending ?? pouch.pending[0] ?? null };
    if (counted.length || routed.pouched) set(ctx.team.id, rewarded.state);
    if (claim) await settleClaimRow(tx, claim.id, counted[0] ?? null);
    const rows = claim ? counted.slice(1) : counted;
    if (rows.length) {
      await tx.insert(schema.drops).values(
        rows.map((c) => ({
          eventId: ctx.event.id,
          teamId: ctx.team.id,
          userId,
          tileId: rewarded.state.currentRoom,
          itemName: c.name,
          quantity: c.quantity,
          source: claim ? ('manual' as const) : ('dink' as const),
          status: 'counted' as const,
          tracker: c.tracker,
          npc: loot.source,
          dinkHash: hash,
          raw: claim ? { ...raw, claimOf: claim.id } : raw,
          resolvedAt: new Date(),
        })),
      );
    }
    // items no task wanted are kept as 'ignored' rows only when they filled the Forager's Pouch: the rows carry the Dink
    // hash, so a Dink retry cannot fill it twice (the players' drop list that also showed them is gone, layout-04)
    if (routed.pouched && ignored.length) {
      await tx.insert(schema.drops).values(
        ignored.map((i) => ({
          eventId: ctx.event.id,
          teamId: ctx.team.id,
          userId,
          tileId: rewarded.state.currentRoom,
          itemName: i.item,
          quantity: items.find((x) => x.name === i.item)?.quantity ?? 1,
          source: 'dink' as const,
          status: 'ignored' as const,
          npc: loot.source,
          dinkHash: hash,
          raw,
          resolvedAt: new Date(),
        })),
      );
    }
    return { ok: true, value: { counted, ignored: ignored.map((i) => i.item), reasons, replay: false, roomDone: rewarded.state.currentRoomDone, reward: !!rewarded.pending, ...(routed.fulfilled ? { fulfilled: true } : {}), state: rewarded.state } };
  });
  if (!r.ok) throw new Error(r.reason); // the callback never rejects
  return r.value;
}

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** manual-upload-review: locks the claim row; false when it is no longer pending (accepted or rejected meanwhile). */
export async function claimStillPending(tx: Tx, id: string): Promise<boolean> {
  const [row] = await tx.select({ status: schema.drops.status, source: schema.drops.source }).from(schema.drops).where(eq(schema.drops.id, id)).for('update');
  return row?.status === 'pending' && row.source === 'manual';
}

/** The accepted claim row: counted on the tracker of its first counted part, or `ignored` when nothing wants it now. */
export async function settleClaimRow(tx: Tx, id: string, first: { quantity: number; tracker: Tracker } | null): Promise<void> {
  await tx
    .update(schema.drops)
    .set(first ? { status: 'counted', tracker: first.tracker, quantity: first.quantity, resolvedAt: new Date() } : { status: 'ignored', resolvedAt: new Date() })
    .where(eq(schema.drops.id, id));
}

/**
 * A Dink `KILL_COUNT` as task progress (sys-09): the kill is one unit `kill:<boss>` worth the increase of this player's
 * count since their last message this event (`killIncrease`), routed like a drop. The player's new count is saved even
 * when no task wanted the kill, so a later kill task never counts the kills made in between.
 */
export async function recordKill(db: Db, ctx: GameContext, userId: string, kill: DinkKill, raw: Record<string, unknown>, hash: string | null = null): Promise<DropOutcome> {
  return recordLoot(db, ctx, userId, { type: 'LOOT', playerName: kill.playerName, source: kill.boss, items: [] }, raw, hash, killUnits(userId, kill.boss, kill.count, []));
}

/** The `prepare` step of one message that reports a kill: the kill unit (worth the increase of the player's count) next to the message's own items. */
const killUnits = (userId: string, boss: string, count: number | null, items: DinkLoot['items']) => (state: TeamState) => {
  const key = killSeenKey(userId, boss);
  const { add, seen } = killIncrease(state.killSeen[key], count);
  const next = seen === undefined || seen === state.killSeen[key] ? state : { ...state, killSeen: { ...state.killSeen, [key]: seen } };
  return { state: next, items: add > 0 ? [...items, { name: killItem(boss), quantity: add, id: null, priceEach: null }] : items };
};

/**
 * A Dink LOOT message (owner 2026-11-19: "lets go with loot"): its items as drops and — for loot an NPC dropped, with
 * its source and kill count — the kill as well: one unit under the same name and the same per-player count a
 * `KILL_COUNT` message feeds, so a player without Dink's Kill Count notifier still gets their boss kills and nobody gets
 * one twice.
 *
 * Only `category: NPC` counts. Read in Dink's source (KillCountService, 2026-11-19): `killCount` on a loot message is
 * Dink's own running number — it adds 1 on EVERY loot event and only corrects upward from the game's chat line, kept for
 * 10 minutes. For an NPC a loot event IS a kill. For an EVENT source it is not: the Corrupted Gauntlet's chest also opens
 * after a death, and within 10 minutes of the last chest Dink would report one more (the owner's death test showed no
 * rise only because 13 minutes had passed). So activities (the Gauntlet, raids, Barrows) count from the game's own
 * completion line alone, the `KILL_COUNT` message. Loot without a count (a pickpocket, a clue) is only its items.
 */
export async function recordLootAndKill(db: Db, ctx: GameContext, userId: string, loot: DinkLoot, raw: Record<string, unknown>, hash: string | null = null): Promise<DropOutcome> {
  const boss = loot.source?.trim();
  if (!boss || loot.category !== 'NPC' || loot.killCount === null || loot.killCount === undefined) return recordLoot(db, ctx, userId, loot, raw, hash);
  return recordLoot(db, ctx, userId, loot, raw, hash, killUnits(userId, boss, loot.killCount, loot.items));
}
