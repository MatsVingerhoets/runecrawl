import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildTeamView, DEFAULT_RULES, initialState, move, teleport, type Board, type TeamState } from '@runecrawl/shared';
import { buildPlaceholder } from '../../../server/src/game/boards/placeholder';
import { PixiBoard } from './PixiBoard';
import { previewTeams } from './previewFixture';

/**
 * Dev preview `/preview?scene=walk` (uncleared barriers, owner 2026-10-15): the real dev board and the real engine,
 * played in the browser with nothing stored. Click a neighbour to walk there, click your own room to clear it. The
 * shortcut doors are left out: purple here means "not cleared yet", never a lock.
 */
export default function ClearWalk() {
  const board = useMemo<Board>(() => {
    const b = buildPlaceholder(DEFAULT_RULES);
    return { ...b, edges: b.edges.map((e) => (e.door?.key === 'rune:shortcut' ? { from: e.from, to: e.to } : e)) };
  }, []);
  const [state, setState] = useState<TeamState>(() => initialState(board));
  const view = useMemo(() => buildTeamView(board, state, []), [board, state]);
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
      <PixiBoard view={view} teams={teams} myTeamId="me" onMove={onMove} onHere={onHere} clearBarriers />
    </main>
  );
}
