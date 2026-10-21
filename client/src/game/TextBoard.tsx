import { agoLabel } from './ago';
import { itemName, ordinal, requirementScore, type DropTask, type TeamView } from '@runecrawl/shared';
import { Feed } from './Feed';
import { RewardHistory } from './RewardHistory';
import { itemLabel } from './Hotbar';
import type { GameSnapshot } from './useGame';

/** Placeholder rendering until the PixiJS board lands: what you know, where you are, where you can go. */
export interface TextBoardProps {
  game: GameSnapshot;
  error: string | null;
  onMove: (to: string) => void;
  onUseKey: (to: string) => void;
  onOpenChest: () => void;
  lastLoot: string[] | null;
  /** The boss-flow prompt this room offers (BossPrompts.tsx), and how to bring it back after "Not now". */
  bossPrompt?: 'teleport' | 'continue';
  onBossPrompt?: () => void;
  /** reward-02: an offer waits ("Later" closed its modal); the button brings the modal back. */
  onOpenReward?: () => void;
}


export function TextBoard({ game, error, onMove, onUseKey, onOpenChest, lastLoot, bossPrompt, onBossPrompt, onOpenReward }: TextBoardProps) {
  if (!game.event) return <p className="status">No event is running, or you are not on a team yet.</p>;
  const view = game.view!;
  const here = view.rooms.find((r) => r.id === view.state.currentRoom)!;
  const name = (id: string) => view.rooms.find((r) => r.id === id)?.name || id;
  const hasKey = (key?: string) => !!key && (view.state.inventory[key] ?? 0) > 0;
  // same rule as the board's fog: a room is named only when visited or joined to the current room by a corridor —
  // a room out of view shows nothing, not even its name (owner, 2026-09-29)
  const cur = view.state.currentRoom;
  const inView = view.rooms.filter((r) => r.visited || r.id === cur || view.edges.some((e) => (e.from === cur && e.to === r.id) || (e.to === cur && e.from === r.id)));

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
            Task: <em>{here.task.title}</em> — {taskProgress(view, here.task, here.taskBase)}{here.taskModifiers?.length ? <> · <span className="task-modified">{modifierNote(here.taskModifiers)}</span></> : null}
          </>
        )}
      </p>
      {here.chest && (
        <p>
          There is a chest here.{' '}
          {here.chest.emptied ? <em>It has already been emptied.</em> : <button onClick={onOpenChest}>Open chest</button>}
        </p>
      )}
      {bossPrompt && (
        <p>
          <button onClick={onBossPrompt}>{bossPrompt === 'teleport' ? 'Use the portal…' : 'Go through the great door…'}</button>
        </p>
      )}
      {lastLoot && <p className="loot">You found: {lastLoot.map(itemLabel).join(', ') || 'nothing'}</p>}
      {!!view.state.armed?.length && <p className="status">Armed: {view.state.armed.map(itemName).join(', ')}</p>} {/* reward-05/06: out of the hotbar until they trigger */}
      {!!view.pendingRewards?.length && onOpenReward && (
        <p>
          <button className="reward-waiting" onClick={onOpenReward}>Claim your reward…</button> <span className="status">(it resolves itself when you leave the room)</span>
        </p>
      )}
      {view.state.finished && <p>You cleared the dungeon!</p>}
      <p>
        Moves:{' '}
        {view.state.moves.filter((m) => !m.teleport).map((m) => ( // the teleport is taken through its prompt
          <span key={m.to}>
            <button disabled={!!m.blocked} title={m.blocked ?? ''} onClick={() => onMove(m.to)}>
              {name(m.to)}
              {m.door ? ' 🔒' : ''}
              {m.blocked ? ` (${m.blocked})` : ''}
            </button>
            {m.blocked === 'locked' && hasKey(m.door) && <button onClick={() => onUseKey(m.to)}>Use {itemLabel(m.door!)}</button>}
          </span>
        ))}
      </p>
      {error && <p className="error">{error}</p>}
      {!!view.hints?.length && <p className="status">Hints: {view.hints.slice(-3).reverse().map((h) => h.text).join(' · ')}</p>} {/* item-09: newest first, the last three */}
      {inView.length <= 12 && <p className="status">Known rooms: {inView.map((r) => `${r.name}${r.visited ? '' : '?'}`).join(', ')}</p>}
      <p className="status">
        Teams:{' '}
        {game.teams!.map((t) => (
          <span key={t.teamId}>
            <span className="swatch" style={{ background: t.color }} /> {t.name} ({t.roomsVisited} rooms){t.finished ? ' 🏁' : ''}
            {t.ghost ? ` — seen ${agoLabel(t.ghost.at)}` : !t.room ? ' — out of sight' : ''}{' '}
          </span>
        ))}
      </p>
      {!!view.bossStandings?.length && (
        <p className="status standings">
          Boss clears:{' '}
          {view.bossStandings.map((b) => (
            <span key={b.room} className="standing">
              <strong>{b.name}</strong> — {b.clears.map((c) => `${ordinal(c.place)} ${c.team.name} (${agoLabel(c.at)})`).join(', ')}{' '}
            </span>
          ))}
        </p>
      )} {/* boss-reward-02: public places, never the item */}
      {view.feed && <Feed entries={view.feed} />} {/* sys-11 */}
      <RewardHistory rev={view.state.rev} /> {/* reward-07 */}
    </section>
  );
}

/** "0/3 (was 2) Bones" when a modifier changed the count (sys-08): the board's requirement sits at the same option / index. */
function taskProgress(view: TeamView, task: DropTask, base?: DropTask): string {
  return task.options
    .map((group, gi) => group.map((r, ri) => {
      const was = base?.options[gi]?.[ri]?.count;
      return `${requirementScore(r, view.state.progress)}/${r.count}${was !== undefined && was !== r.count ? ` (was ${was})` : ''} ${r.label ?? (r.items.length === 1 ? r.items[0] : `of ${r.items.length} items`)}`;
    }).join(' + '))
    .join('  OR  ');
}

/** The modifiers on the current room, by source: "Curse of Burden +1" (sys-08). */
const modifierNote = (mods: { source: string; delta: number }[]) => mods.map((m) => `${itemName(m.source)} ${m.delta > 0 ? '+' : ''}${m.delta}`).join(', ');
