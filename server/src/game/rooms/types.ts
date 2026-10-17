import type { Room, SpecialKind } from '@runecrawl/shared';
import type { GameContext, TeamStatesTx } from '../service.js';

/** One press in a special room's modal (room-types-03): `POST /api/game/room-action` `{ room, action, args }`. */
export interface RoomAction {
  ctx: GameContext;
  userId: string | null;
  /** The team's current room (checked under the lock before any handler runs). */
  room: Room;
  action: string;
  /** Free-form per action (picked items, an offering, a portal); each handler checks its own shape. */
  args: Record<string, unknown>;
  /** Seeded from the event seed + this action's id (spec §9): the only randomness a handler may use. */
  rng: () => number;
  now: Date;
}

/**
 * One action of one special room kind (`server/src/game/rooms/<kind>.ts`, added by each room ticket). The router does
 * the common part: the caller's team, the stale guard, the lock, "is the team in that room", the view after.
 */
export interface RoomActionHandler {
  /** A reason refuses the press (shown in the modal); nothing is written. */
  validate?(a: RoomAction, states: TeamStatesTx): string | null | Promise<string | null>;
  /** Changes the team's state through `states.set` (and writes its own log rows through `states.tx`). */
  apply(a: RoomAction, states: TeamStatesTx): Promise<RoomActionResult> | RoomActionResult;
}

export interface RoomActionResult {
  /** What happened, for the hero's line (e.g. the forged item). */
  detail?: Record<string, unknown>;
}

/** Special rooms, plus the chest for a mimic the team found (room-types-04). */
export type RoomHandlers = Partial<Record<SpecialKind | 'chest', Record<string, RoomActionHandler>>>;
