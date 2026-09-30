import { useState } from 'react';
import type { TeamView } from '@runecrawl/shared';

/**
 * The two deliberate moments of the boss flow (owner, 2026-09-30; boss-teleport-01):
 * - arriving in a teleport room asks whether to use it — there is no way back from the boss;
 * - beating a boss asks whether to go through the great door to the next labyrinth.
 * Either can be put off ("Not now"); the text board keeps a button to bring it back.
 */
export type BossPromptKind = 'teleport' | 'continue';

/** Which prompt the current state calls for, if any. */
export function bossPromptFor(view: TeamView): { kind: BossPromptKind; to?: string } | null {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  if (!here || view.state.finished) return null;
  const tp = view.state.moves.find((m) => m.teleport && !m.blocked);
  if (here.kind === 'teleport' && tp) return { kind: 'teleport' };
  const onward = view.state.moves.find((m) => !m.blocked);
  if (here.kind === 'boss' && view.state.currentRoomDone && onward) return { kind: 'continue', to: onward.to };
  return null;
}

export function useBossPrompt(view: TeamView | undefined) {
  const prompt = view ? bossPromptFor(view) : null;
  const key = view && prompt ? `${view.state.currentRoom}:${prompt.kind}` : '';
  const [dismissed, setDismissed] = useState<string | null>(null);
  const room = view?.state.currentRoom;
  const [seenRoom, setSeenRoom] = useState(room);
  if (room !== seenRoom) { setSeenRoom(room); setDismissed(null); } // entering a room (again) asks again
  return { prompt, open: !!prompt && dismissed !== key, dismiss: () => setDismissed(key), reopen: () => setDismissed(null) };
}

export function BossPrompt({ kind, onYes, onNo }: { kind: BossPromptKind; onYes: () => void; onNo: () => void }) {
  const text =
    kind === 'teleport'
      ? { title: 'A portal hums in the middle of the room', body: 'It leads to the boss of this labyrinth. There is no way back once you step through.', yes: 'Teleport to the boss', no: 'Not now' }
      : { title: 'The boss is defeated!', body: 'A great door grinds open behind the throne. Continue to the next labyrinth?', yes: 'Go through the door', no: 'Not yet' };
  return (
    <div className="prompt-backdrop" role="dialog" aria-modal="true" aria-labelledby="boss-prompt-title">
      <div className="prompt">
        <h2 id="boss-prompt-title">{text.title}</h2>
        <p>{text.body}</p>
        <div className="prompt-actions">
          <button onClick={onYes}>{text.yes}</button>
          <button className="secondary" onClick={onNo}>{text.no}</button>
        </div>
      </div>
    </div>
  );
}
