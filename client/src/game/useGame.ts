import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublicRules, TeamToken, TeamView } from '@runecrawl/shared';

export interface GameSnapshot {
  event: { id: string; name: string; startsAt: string | null; endsAt: string | null } | null;
  revealAll?: boolean;
  team?: { id: string; name: string; color: string };
  view?: TeamView;
  teams?: TeamToken[];
  rules?: PublicRules;
  /** feed-catch-up: up to when this player has seen the feed (null on a first look). */
  feedSeenAt?: string | null;
}

/** Fetches /api/game and refetches whenever the live socket says something changed. */
const REVEAL_KEY = 'runecrawl.reveal';
const FREE_MOVE_KEY = 'runecrawl.freeMove';

/** `onStale`: the server refused an action because the team changed since (sys-16); gets the refreshed view. */
export function useGame(enabled: boolean, onStale?: (view: TeamView) => void) {
  const [game, setGame] = useState<GameSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Default ON while the board is being designed (admins only get anything from it anyway).
  const [reveal, setRevealState] = useState(() => localStorage.getItem(REVEAL_KEY) !== '0');
  const url = reveal ? '/api/game?reveal=1' : '/api/game';

  const refresh = useCallback(async (): Promise<GameSnapshot | null> => {
    const res = await fetch(url);
    if (!res.ok) return null;
    const snapshot = (await res.json()) as GameSnapshot;
    setGame(snapshot);
    return snapshot;
  }, [url]);
  // the rev of the board on screen goes with every action (sys-16), and the latest stale handler
  const seen = useRef<{ rev?: number; view?: TeamView; onStale?: typeof onStale }>({});
  useEffect(() => {
    seen.current = { rev: game?.view?.state.rev, view: game?.view, onStale };
  });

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

  /**
   * POSTs a team action with the rev of the board the player sees; on success the fresh view replaces the snapshot.
   * A stale refusal (the team changed meanwhile: a teammate, a drop) refreshes the board and calls `onStale` instead
   * of showing an error — the player looks and taps again if they still want to.
   */
  const act = useCallback(
    async (
      path: 'move' | 'use-key' | 'use-item' | 'take-out' | 'contract-offer' | 'open-chest' | 'teleport' | 'portal-travel' | 'room-action' | 'dev-move' | `rewards/${string}/choose-pool` | `rewards/${string}/accept` | `rewards/${string}/reroll`,
      body: Record<string, unknown> = {},
      /** Handles a refusal itself (e.g. the hero says it) instead of the error line. */
      onRefused?: (reason: string, view: TeamView | undefined) => void,
    ): Promise<Record<string, unknown> | null> => {
      setError(null);
      const { rev, onStale: stale } = seen.current;
      const res = await fetch(path === 'dev-move' ? '/api/dev/move' : `/api/game/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, rev }) });
      const json = (await res.json()) as Record<string, unknown>;
      if (res.status === 409 && json.error === 'stale') {
        const fresh = await refresh();
        if (fresh?.view) stale?.(fresh.view);
        return null;
      }
      if (!res.ok) {
        if (onRefused) onRefused(String(json.error ?? res.status), seen.current.view);
        else setError(String(json.error ?? res.status));
        return null;
      }
      await refresh();
      return json;
    },
    [refresh],
  );

  return { game, error, act, refresh, reveal, setReveal, freeMove, setFreeMove };
}
