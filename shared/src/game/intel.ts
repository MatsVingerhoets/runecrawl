import type { Footprints, Hint, RoomId, RoomIntel, Sighting, TeamState } from './types.js';

/**
 * Intel layers (sys-06, `docs/DUNGEON-SYSTEMS.md` §5 `intel`): what a team knows about rooms beyond the fog. Item
 * handlers write through these pure helpers only; `buildTeamView` (view.ts) projects exactly this knowledge.
 */
const withRoom = (state: TeamState, room: RoomId, patch: Partial<RoomIntel>): TeamState => ({
  ...state,
  intel: { ...state.intel, [room]: { ...state.intel[room], ...patch } },
});

/** The room's kind becomes known (Boss Locator, Ancient Compass, Treasure Map). */
export const revealKind = (state: TeamState, room: RoomId): TeamState => withRoom(state, room, { kind: true });

/** The room's task / chest becomes known — and so its kind (Clairvoyance, Oracle Eye). */
export const revealContent = (state: TeamState, room: RoomId): TeamState => withRoom(state, room, { kind: true, content: true });

/** Which sides the room opens to becomes known (Clairvoyance) — the rooms beyond stay under the mist. */
export const revealSides = (state: TeamState, room: RoomId): TeamState => withRoom(state, room, { sides: true });

/** The room's exits become known (Cartographer's Ink). Its neighbours show as bare positions only. */
export const revealExits = (state: TeamState, room: RoomId): TeamState => withRoom(state, room, { exits: true });

/** Mimic Detector's answer for a chest room: the only way the mimic flag ever reaches a team. */
export const revealMimic = (state: TeamState, room: RoomId, mimic: boolean): TeamState => withRoom(state, room, { kind: true, mimic });

/** Tracking Rune: this snapshot replaces the previous one. */
export const setSightings = (state: TeamState, sightings: Sighting[]): TeamState => ({ ...state, sightings: [...sightings] });

/** Footprints: the answer for one room (a repeat use of the same room is rejected by the handler, not here). */
export const recordFootprints = (state: TeamState, room: RoomId, answer: Footprints): TeamState => ({
  ...state,
  footprints: { ...state.footprints, [room]: answer },
});

/** A compass hint joins the list (newest last). */
export const addHint = (state: TeamState, hint: Hint): TeamState => ({ ...state, hints: [...state.hints, hint] });

/** Does the team know anything about this room beyond the fog? */
export const hasIntel = (state: TeamState, room: RoomId): boolean => Object.keys(state.intel[room] ?? {}).length > 0;
