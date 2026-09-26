import { useCallback, useEffect, useState } from 'react';
import type { TeamToken, TeamView } from '@runecrawl/shared';

export interface GameSnapshot {
  event: { id: string; name: string; endsAt: string | null } | null;
  team?: { id: string; name: string; color: string };
  view?: TeamView;
  teams?: TeamToken[];
}

/** Fetches /api/game and refetches whenever the live socket says something changed. */
export function useGame(enabled: boolean) {
  const [game, setGame] = useState<GameSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch('/api/game');
    if (res.ok) setGame((await res.json()) as GameSnapshot);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetch('/api/game')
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
  }, [enabled, refresh]);

  const move = useCallback(
    async (to: string) => {
      setError(null);
      const res = await fetch('/api/game/move', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to }) });
      if (!res.ok) setError(((await res.json()) as { error: string }).error);
      else await refresh();
    },
    [refresh],
  );

  return { game, error, move, refresh };
}
