import { randomUUID } from 'node:crypto';
import { isSpecialKind, seededRng } from '@runecrawl/shared';
import type { Db } from '../../db/index.js';
import { viewForTeam, withTeamStates, type GameContext } from '../service.js';
import { altarOffer } from './altar.js';
import { anvilForge } from './anvil.js';
import { cryptStart } from './crypt.js';
import { hallChoose } from './hall.js';
import { jokerSwap } from './joker.js';
import { mimicFight, mimicSteal } from './mimic.js';
import { shrineWake } from './shrine.js';
import type { RoomHandlers } from './types.js';

/**
 * The special rooms' actions, per kind (room-types-03). Empty until the room tickets add theirs (anvil `room-types-08`,
 * joker `-09`, shrine `-10`, vault `-11`, altar `-14`, portals `-15`, crypt `crypt-04`).
 */
export const ROOM_ACTIONS: RoomHandlers = {
  altar: { offer: altarOffer },
  anvil: { forge: anvilForge },
  chest: { fight: mimicFight, steal: mimicSteal }, // room-types-04 / 05: a mimic the team found
  crypt: { start: cryptStart },
  hall: { choose: hallChoose },
  joker: { swap: jokerSwap },
  shrine: { wake: shrineWake },
};

export type RoomActionOutcome = { ok: true; view: Awaited<ReturnType<typeof viewForTeam>>; detail: Record<string, unknown> } | { ok: false; reason: string };

/**
 * `POST /api/game/room-action`: one press in the special room the team stands in. Checked under the team's lock: the
 * room must still be the team's current room (a teammate may have walked on), so a stale modal can never act.
 */
export async function roomAction(
  db: Db,
  ctx: GameContext,
  input: { userId: string | null; room: unknown; action: unknown; args?: unknown; rev?: number },
): Promise<RoomActionOutcome> {
  if (typeof input.room !== 'string' || typeof input.action !== 'string') return { ok: false, reason: 'room and action are required' };
  const room = ctx.board.rooms[input.room];
  if (!room || !(isSpecialKind(room.kind) || room.kind === 'chest')) return { ok: false, reason: 'nothing to do there' };
  const handler = ROOM_ACTIONS[room.kind as keyof RoomHandlers]?.[input.action];
  if (!handler) return { ok: false, reason: 'nothing to do with that here' };
  const args = typeof input.args === 'object' && input.args !== null && !Array.isArray(input.args) ? (input.args as Record<string, unknown>) : {};
  const id = randomUUID();
  const a = { ctx, userId: input.userId, room, action: input.action, args, rng: seededRng(ctx.event.seed, id), now: new Date() };
  const r = await withTeamStates(
    db,
    ctx.board,
    [ctx.team.id],
    async (states) => {
      if (states.get(ctx.team.id).currentRoom !== room.id) return { ok: false as const, reason: 'you are not in that room any more' };
      const reason = (await handler.validate?.(a, states)) ?? null;
      if (reason) return { ok: false as const, reason };
      const result = await handler.apply(a, states);
      return { ok: true as const, value: result.detail ?? {} };
    },
    input.rev === undefined ? undefined : { teamId: ctx.team.id, rev: input.rev },
  );
  if (!r.ok) return r;
  return { ok: true, view: await viewForTeam(db, ctx), detail: r.value };
}
