import type { EventRules } from './rules.js';
import type { Board, TeamState } from './types.js';
import { knownRooms, visibleRooms, type TeamToken } from './view.js';

/**
 * Rival visibility (sys-07): which team tokens a viewer gets, and where. Own team always; with `rules.visibility.rivals`
 * 'in-sight' a rival's room is only sent when it stands in a room the viewer can currently see (visited or fog-adjacent),
 * otherwise its token keeps the public facts (name, colour, finished, rooms visited) with an empty `room`. A Tracking
 * Rune sighting (item-11) stands in for a hidden rival as a ghost at the room it was seen in — never when the live
 * token shows, and only when the viewer's map can place it (a known room; a sighting also makes its room known).
 */
export function visibleTokens(board: Board, viewer: TeamState, viewerTeamId: string, tokens: readonly TeamToken[], rules: Pick<EventRules, 'visibility'>, revealAll = false): TeamToken[] {
  if (revealAll || rules.visibility.rivals === 'always') return tokens.map((t) => ({ ...t, ghost: undefined }));
  const seen = visibleRooms(board, viewer);
  const known = knownRooms(board, viewer);
  return tokens.map((t) => {
    if (t.teamId === viewerTeamId || seen.has(t.room)) return { ...t, ghost: undefined };
    const sighting = viewer.sightings.find((s) => s.teamId === t.teamId);
    if (sighting && known.has(sighting.room)) return { ...t, room: sighting.room, ghost: { at: sighting.at } };
    return { ...t, room: '', ghost: undefined };
  });
}
