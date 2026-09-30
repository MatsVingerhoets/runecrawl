import { useSyncExternalStore } from 'react';

// the boss's death + exit door sequence plays once per browser (boss-exit-door): a kill that lands while nobody watches
// (Dink, a hidden tab, a closed laptop) still shows the first time the room is seen open, and never again after that

/** localStorage key for "this browser has shown the sequence of this team's boss room on this board". */
export function replayKey(boardId: string, teamId: string, roomId: string): string {
  return `rc:bossSeen:${boardId}:${teamId}:${roomId}`;
}

/** Whether the sequence was already shown here; no storage (private mode, blocked) counts as seen, so nothing waits on it. */
export function bossSeen(key: string, store: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): boolean {
  try {
    return !store || store.getItem(key) === '1';
  } catch {
    return true;
  }
}

export function markBossSeen(key: string, store: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    store?.setItem(key, '1');
  } catch {
    /* no storage: the sequence simply shows again next time */
  }
}

// boss room id → performance.now() the board's sequence ends; the "continue?" prompt waits for it (BossPrompts.tsx)
const until = new Map<string, number>();
const listeners = new Set<() => void>();
let version = 0;

export function setReplayEnd(roomId: string, end: number): void {
  if (until.get(roomId) === end) return;
  until.set(roomId, end);
  version++;
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** When the board's sequence in this room ends (performance.now ms; 0 when none played). */
export function useReplayEnd(roomId: string | undefined): number {
  useSyncExternalStore(subscribe, () => version);
  return roomId ? (until.get(roomId) ?? 0) : 0;
}
