import { useCallback, useEffect, useState } from 'react';
import type { TeamToken, TeamView } from '@runecrawl/shared';

export interface GameSnapshot {
  event: { id: string; name: string; endsAt: string | null } | null;
  revealAll?: boolean;
  team?: { id: string; name: string; color: string };
  view?: TeamView;
  teams?: TeamToken[];
}

/** Fetches /api/game and refetches whenever the live socket says something changed. */
const REVEAL_KEY = 'runecrawl.reveal';
const FREE_MOVE_KEY = 'runecrawl.freeMove';

export function useGame(enabled: boolean) {
  const [game, setGame] = useState<GameSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Default ON while the board is being designed (admins only get anything from it anyway).
  const [reveal, setRevealState] = useState(() => localStorage.getItem(REVEAL_KEY) !== '0');
  const url = reveal ? '/api/game?reveal=1' : '/api/game';

  const refresh = useCallback(async () => {
    const res = await fetch(url);
    if (res.ok) setGame((await res.json()) as GameSnapshot);
  }, [url]);

  const setReveal = useCallback((on: boolean) => {
    localStorage.setItem(REVEAL_KEY, on ? '1' : '0');
    setRevealState(on);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetch(url)
      .then(async (res) => {
        if (active && res.ok) setGame((await res.json()) as GameSnapshot);
      })
      .catch(() => undefined);
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    let socket: WebSocket | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let closed = false;
    const connect = () => {
      socket = new WebSocket(`${proto}://${window.location.host}/api/ws`);
      socket.onmessage = (ev) => {
        try {
          if ((JSON.parse(String(ev.data)) as { type: string }).type === 'update') void refresh();
        } catch {
          /* ignore non-JSON (pong) */
        }
      };
      socket.onclose = () => {
        if (!closed) timer = setTimeout(connect, 3000);
      };
    };
    connect();
    return () => {
      active = false;
      closed = true;
      if (timer) clearTimeout(timer);
      socket?.close();
    };
  }, [enabled, refresh, url]);

  /** Dev only (admins): walk along any passage, ignoring tasks, locks and one-ways (`/api/dev/move`). */
  const [freeMove, setFreeMoveState] = useState(() => import.meta.env.DEV && localStorage.getItem(FREE_MOVE_KEY) === '1');
  const setFreeMove = useCallback((on: boolean) => {
    localStorage.setItem(FREE_MOVE_KEY, on ? '1' : '0');
    setFreeMoveState(on);
  }, []);

  /** POSTs a team action; on success the fresh view comes back and replaces the snapshot. */
  const act = useCallback(
    async (path: 'move' | 'use-key' | 'open-chest' | 'teleport' | 'dev-move', body: Record<string, string> = {}): Promise<Record<string, unknown> | null> => {
      setError(null);
      const res = await fetch(path === 'dev-move' ? '/api/dev/move' : `/api/game/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        setError(String(json.error ?? res.status));
        return null;
      }
      await refresh();
      return json;
    },
    [refresh],
  );

  return { game, error, act, refresh, reveal, setReveal, freeMove, setFreeMove };
}
