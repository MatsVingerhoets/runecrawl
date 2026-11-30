import { randomUUID } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { caBonusOn, caBonusState, casCompletedBy, hallOn, releaseHall, seededRng, type CaSignal } from '@runecrawl/shared';
import { schema, type Db } from '../../db/index.js';
import { withTeamStates, type GameContext } from '../service.js';
import { claimStillPending } from '../../dink/service.js';

export interface CaOutcome {
  /** CAs this notification completed for the team: one new `counted` row each. */
  counted: string[];
  /** CAs it matched that the team already completed inside `rules.ca.teamWindowSeconds` (another member's Dink of the same kill). */
  duplicates: string[];
  /** The same webhook body again from this team inside `rules.dink.replayWindowSeconds`: nothing changed. */
  replay: boolean;
  /** CAs that earned the bonus of the Monster Room the team stands in (ca-04): each left a reward offer there. */
  bonus: string[];
  /** CAs that completed the team's running Hall trial (ca-06): each left a reward offer in the Hall. */
  hall: string[];
  /** manual-upload-review: the claim was no longer pending: nothing changed. */
  gone?: boolean;
}

/**
 * Records the Combat Achievements a Dink signal completes for the player's team (ca-03, §8 Detection): only CAs enabled
 * for the event, under the team lock so two members' notifications of one kill make one row. A CA that is the bonus
 * of the room the team stands in pays its tier reward there (ca-04, `caBonusOn`), in the same transaction.
 */
export async function recordCaCompletion(
  db: Db,
  ctx: GameContext,
  userId: string,
  signal: CaSignal | null,
  raw: Record<string, unknown>,
  hash: string | null = null,
  /**
   * manual-upload-review: an admin accepts this pending screenshot claim of `caId`. Judged at the claim's time `at` (a
   * Hall trial's clock), re-checked under the team lock; the claim row ends `counted` (a completion) or `ignored`
   * (the team already had it inside `ca.teamWindowSeconds`). Owner 2026-11-30: it pays the room's bonus / the Hall
   * trial of the room it was sent from, even when the team has moved on, and a Blood Contract that landed after it
   * does not freeze it; it stops holding the Hall trial open.
   */
  claim?: { id: string; caId: string; at: Date; room: string },
): Promise<CaOutcome> {
  const source = claim ? ('manual' as const) : signal?.kind === 'ca-unlock' ? ('dink-ca' as const) : ('dink-kill' as const);
  const matched = claim ? [claim.caId] : signal ? casCompletedBy(ctx.rules, signal).map((d) => d.id) : [];
  const none: CaOutcome = { counted: [], duplicates: [], replay: false, bonus: [], hall: [] };
  if (!matched.length) return none;
  const now = () => claim?.at ?? new Date();
  const r = await withTeamStates(db, ctx.board, [ctx.team.id], async ({ tx, get, set }) => {
    const recent = (seconds: number) => new Date(Date.now() - seconds * 1000);
    if (claim && !(await claimStillPending(tx, claim.id))) return { ok: true, value: { ...none, gone: true } };
    if (hash && ctx.rules.dink.replayWindowSeconds > 0) {
      const seen = await tx
        .select({ id: schema.caCompletions.id })
        .from(schema.caCompletions)
        .where(and(eq(schema.caCompletions.teamId, ctx.team.id), eq(schema.caCompletions.dinkHash, hash), gt(schema.caCompletions.createdAt, recent(ctx.rules.dink.replayWindowSeconds))))
        .limit(1);
      if (seen.length) return { ok: true, value: { ...none, replay: true } };
    }
    const counted: string[] = [];
    const duplicates: string[] = [];
    for (const caId of matched) {
      const window = ctx.rules.ca.teamWindowSeconds;
      const already = window > 0
        ? await tx
            .select({ id: schema.caCompletions.id })
            .from(schema.caCompletions)
            .where(and(eq(schema.caCompletions.teamId, ctx.team.id), eq(schema.caCompletions.caId, caId), eq(schema.caCompletions.status, 'counted'), gt(schema.caCompletions.createdAt, recent(window))))
            .limit(1)
        : [];
      if (already.length) duplicates.push(caId);
      else counted.push(caId);
    }
    const bonus: string[] = [];
    const hall: string[] = [];
    let state = get(ctx.team.id);
    const at = claim?.room ?? state.currentRoom, judged = claim ? { claim: { room: claim.room } } : {};
    if (counted.length) {
      // option B (owner 2026-10-15): a cleared room's bonus still pays if the drop that cleared it landed inside
      // `ca.clearGraceSeconds` — one kill's drop and kill time are two Dinks in either order. A done room counts no more
      // room drops, so its latest counted room drop is the clearing one.
      let justCleared = false;
      const grace = ctx.rules.ca.clearGraceSeconds;
      if (grace > 0 && caBonusState(state, state.currentRoom) === 'missed') {
        const clearing = await tx
          .select({ id: schema.drops.id })
          .from(schema.drops)
          .where(and(eq(schema.drops.teamId, ctx.team.id), eq(schema.drops.tileId, state.currentRoom), eq(schema.drops.status, 'counted'), eq(schema.drops.tracker, 'room'), gt(schema.drops.resolvedAt, recent(grace))))
          .limit(1);
        justCleared = clearing.length > 0;
      }
      await tx.insert(schema.caCompletions).values(counted.map((caId) => ({ eventId: ctx.event.id, teamId: ctx.team.id, userId, caId, source, tileId: state.currentRoom, dinkHash: hash, raw })));
      // contract-03: under a Blood Contract the optional objectives are frozen too (`contract.locksOptional`): the
      // completion is logged, but neither the room's CA bonus nor a Hall trial pays
      const frozen = !claim && !!state.contract && ctx.rules.contract.locksOptional; // a claim is judged as it stood when sent
      for (const caId of frozen ? [] : counted) {
        const earned = caBonusOn(ctx.board, state, caId, ctx.rules, seededRng(ctx.event.seed, 'ca-bonus', ctx.team.id, at, caId), { id: randomUUID(), now: now(), justCleared, ...judged });
        if (earned.pending) bonus.push(caId);
        state = earned.state;
        // ca-06: the team's running Hall trial, when it is this CA and inside its time
        const trial = hallOn(ctx.board, state, caId, ctx.rules, seededRng(ctx.event.seed, 'ca-hall', ctx.team.id, at, caId), { id: randomUUID(), now: now(), ...judged });
        if (trial.pending) hall.push(caId);
        state = trial.state;
      }
    }
    if (claim) state = releaseHall(ctx.board, state, claim.room, claim.id, new Date());
    if (state !== get(ctx.team.id)) set(ctx.team.id, state);
    if (claim) await tx.update(schema.drops).set({ status: counted.length ? 'counted' : 'ignored', resolvedAt: new Date() }).where(eq(schema.drops.id, claim.id));
    return { ok: true, value: { counted, duplicates, replay: false, bonus, hall } };
  });
  if (!r.ok) throw new Error(r.reason); // the callback never rejects
  return r.value;
}
