import type { TeamView } from '@runecrawl/shared';
import type { GameSnapshot } from './useGame';

/** Placeholder rendering until the PixiJS board lands: what you know, where you are, where you can go. */
export function TextBoard({ game, error, onMove }: { game: GameSnapshot; error: string | null; onMove: (to: string) => void }) {
  if (!game.event) return <p className="status">No event is running, or you are not on a team yet.</p>;
  const view = game.view!;
  const here = view.rooms.find((r) => r.id === view.state.currentRoom)!;
  const name = (id: string) => view.rooms.find((r) => r.id === id)?.name ?? id;

  return (
    <section className="board">
      <h2>
        <span className="swatch" style={{ background: game.team!.color }} /> {game.team!.name} — {game.event.name}
      </h2>
      <p>
        You are in <strong>{here.name}</strong> ({here.kind}).
        {here.task && (
          <>
            {' '}
            Task: <em>{here.task.title}</em> — {taskProgress(view, here.task.requires)}
          </>
        )}
      </p>
      {view.state.finished && <p>You cleared the dungeon!</p>}
      <p>
        Moves:{' '}
        {view.state.moves.map((m) => (
          <button key={m.to} disabled={!!m.blocked} title={m.blocked ?? ''} onClick={() => onMove(m.to)}>
            {name(m.to)}
            {m.door ? ' 🔒' : ''}
            {m.blocked ? ` (${m.blocked})` : ''}
          </button>
        ))}
      </p>
      {error && <p className="error">{error}</p>}
      <p className="status">Known rooms: {view.rooms.map((r) => `${r.name}${r.visited ? '' : '?'}`).join(', ')}</p>
      <p className="status">
        Teams:{' '}
        {game.teams!.map((t) => (
          <span key={t.teamId}>
            <span className="swatch" style={{ background: t.color }} /> {t.name} ({t.roomsVisited} rooms){t.finished ? ' 🏁' : ''}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}

function taskProgress(view: TeamView, requires: { item: string; count: number }[]): string {
  return requires.map((r) => `${view.state.progress[r.item.toLowerCase()] ?? 0}/${r.count} ${r.item}`).join(', ');
}
