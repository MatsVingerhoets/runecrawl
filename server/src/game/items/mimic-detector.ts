import { detectMimic, knownRooms } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * Mimic Detector (room-types-05): asks a chest the team knows whether it is a mimic; this team's intel only. A mimic
 * then offers Steal next to Fight (`room-types/mimic.ts`). Refused (kept) for a chest emptied or already known.
 */
export const mimicDetectorHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    const state = get(ctx.team.id);
    const r = detectMimic(ctx.board, state, target.room ?? '', knownRooms(ctx.board, state));
    return r.ok ? null : r.reason;
  },
  apply({ ctx, target }, { get, set }) {
    const state = get(ctx.team.id);
    const r = detectMimic(ctx.board, state, target.room!, knownRooms(ctx.board, state));
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { outcome: 'applied', detail: { room: target.room!, mimic: r.mimic } };
  },
};
