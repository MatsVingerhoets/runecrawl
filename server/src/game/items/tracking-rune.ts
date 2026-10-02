import { setSightings } from '@runecrawl/shared';
import { allTeamTokens } from '../service.js';
import type { ItemHandler } from './types.js';

/**
 * Tracking Rune (item-11): a snapshot of where every other team of the event stands right now (all labyrinths), kept as
 * `sightings` until the next rune replaces it. Read inside the use's transaction; only team id + room + time are copied.
 * Not hostile: the tracked teams are not told. Refused (kept) when the event has no other team.
 */
export const trackingRuneHandler: ItemHandler = {
  async validate({ ctx }, { tx }) {
    const others = (await allTeamTokens(tx, ctx.event.id, ctx.board)).filter((t) => t.teamId !== ctx.team.id);
    return others.length ? null : 'no rival team to track';
  },
  async apply({ ctx, now }, { tx, get, set }) {
    const others = (await allTeamTokens(tx, ctx.event.id, ctx.board)).filter((t) => t.teamId !== ctx.team.id);
    const at = now.toISOString();
    set(ctx.team.id, setSightings(get(ctx.team.id), others.map((t) => ({ teamId: t.teamId, room: t.room, at }))));
    return { outcome: 'applied', detail: { teams: others.length } };
  },
};
