import { randomUUID } from 'node:crypto';
import { wakeShrine } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/** Wake (room-types-10): the next boss asks more of this team and pays it better. */
export const shrineWake: RoomActionHandler = {
  validate: ({ ctx }, { get }) => {
    const r = wakeShrine(ctx.board, get(ctx.team.id), ctx.rules, 'check');
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx }, { get, set }) => {
    const r = wakeShrine(ctx.board, get(ctx.team.id), ctx.rules, randomUUID());
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { detail: { bossDelta: ctx.rules.shrine.bossDelta } };
  },
};
