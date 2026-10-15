import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildTeamView, DEFAULT_RULES, initialState, move, teleport, type Board, type TeamState } from '@runecrawl/shared';
import { buildPlaceholder } from '../../../server/src/game/boards/placeholder';
import type { Speech } from './hotbarUse';
import { PixiBoard } from './PixiBoard';
import { useCaBonusLine } from './useCaBonusLine';
import { previewTeams } from './previewFixture';

/**
 * Dev preview `/preview?scene=walk` (uncleared barriers, owner 2026-10-15): the real dev board and the real engine,
 * played in the browser with nothing stored. Click a neighbour to walk there, click your own room to clear it.
 */
export default function ClearWalk() {
  const board = useMemo<Board>(() => buildPlaceholder(DEFAULT_RULES), []);
  // `&room=<id>` starts the walk in that room (e.g. a CA bonus room, ca-05)
  const [state, setState] = useState<TeamState>(() => {
    const s = initialState(board), at = new URLSearchParams(window.location.search).get('room');
    return at && board.rooms[at] ? { ...s, currentRoom: at, visited: [at], currentRoomDone: false } : s;
  });
  const view = useMemo(() => buildTeamView(board, state, []), [board, state]);
  const [speech, setSpeech] = useState<Speech | null>(null);
  useCaBonusLine(view, setSpeech);
  const onMove = useCallback((to: string) => setState((s) => {
    const r = move(board, s, to);
    if (r.ok) return r.state;
    if (r.reason === 'use-teleport') { const tp = teleport(board, s); if (tp.ok) return tp.state; }
    return s;
  }), [board]);
  const onHere = useCallback(() => setState((s) => (s.currentRoomDone ? s : { ...s, currentRoomDone: true, completed: [...s.completed, s.currentRoom] })), []);
  useEffect(() => { (window as unknown as { __walk: object }).__walk = { move: onMove, clear: onHere, state }; }, [onMove, onHere, state]); // headless checks drive the walk
  const teams = useMemo(() => [{ ...previewTeams[0]!, room: state.currentRoom }], [state.currentRoom]);
  return (
    <main className="splash">
      <p className="hint">Click a neighbouring room to walk in · click your own room to clear it · <a href="/preview?scene=walk">start over</a></p>
      <PixiBoard view={view} teams={teams} myTeamId="me" speech={speech} onMove={onMove} onHere={onHere} clearBarriers />
    </main>
  );
}
