import { applyDrop, type TeamState } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import { withTeamStates, type GameContext } from '../game/service.js';
import type { DinkLoot } from './parse.js';

export interface DropOutcome {
  /** Items that advanced the current room's task. */
  counted: { name: string; quantity: number }[];
  ignored: string[];
  roomDone: boolean;
  state: TeamState;
}

/** Only drops inside the event window count. */
export function withinEventWindow(event: { status: string; startsAt: Date | null; endsAt: Date | null }, now = new Date()): boolean {
  if (event.status !== 'running') return false;
  if (event.startsAt && now < event.startsAt) return false;
  if (event.endsAt && now > event.endsAt) return false;
  return true;
}

/** Applies a Dink loot notification to the team's current room and records every counted item — state and drop rows in one transaction. */
export async function recordLoot(db: Db, ctx: GameContext, userId: string, loot: DinkLoot, raw: Record<string, unknown>): Promise<DropOutcome> {
  const r = await withTeamStates(db, ctx.board, [ctx.team.id], async ({ tx, get, set }) => {
    let state = get(ctx.team.id);
    const counted: DropOutcome['counted'] = [];
    const ignored: string[] = [];
    for (const item of loot.items) {
      const step = applyDrop(ctx.board, state, item.name, item.quantity, ctx.rules);
      if (step.ok) {
        state = step.state;
        counted.push({ name: item.name, quantity: item.quantity });
      } else ignored.push(item.name);
    }
    if (counted.length) {
      set(ctx.team.id, state);
      await tx.insert(schema.drops).values(
        counted.map((c) => ({
          eventId: ctx.event.id,
          teamId: ctx.team.id,
          userId,
          tileId: state.currentRoom,
          itemName: c.name,
          quantity: c.quantity,
          source: 'dink' as const,
          status: 'counted' as const,
          raw,
          resolvedAt: new Date(),
        })),
      );
    }
    return { ok: true, value: { counted, ignored, roomDone: state.currentRoomDone, state } };
  });
  if (!r.ok) throw new Error(r.reason); // the callback never rejects
  return r.value;
}
