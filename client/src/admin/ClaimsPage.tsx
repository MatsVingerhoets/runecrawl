import { useCallback, useEffect, useState } from 'react';

/**
 * manual-upload-review (owner 2026-11-28): the admin checks screenshot claims here — also on a PHONE (the one page that
 * is not desktop-only). Each card: the screenshot (tap = full screen), what is claimed, team, player, room, when, and
 * the password of the player's day in big letters to compare with the chat in the picture. Accept counts it like Dink;
 * reject counts nothing (the owner tells the team himself).
 */
export interface AdminClaim {
  id: string;
  team: { id: string; name: string; color: string };
  player: string | null;
  kind: 'item' | 'kill' | 'ca';
  label: string;
  quantity: number;
  room: string;
  at: string;
  day: string;
  password: string | null;
  image: string | null;
}

/** The pending claims, refetched whenever the live socket says something changed. */
export function useAdminClaims(enabled = true): { claims: AdminClaim[] | null; reload: () => Promise<void> } {
  const [claims, setClaims] = useState<AdminClaim[] | null>(null);
  const reload = useCallback(async () => {
    const res = await fetch('/api/admin/claims').catch(() => null);
    if (res?.ok) setClaims(((await res.json()) as { claims: AdminClaim[] }).claims);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let closed = false, socket: WebSocket | null = null, timer: ReturnType<typeof setTimeout> | null = null;
    const first = setTimeout(() => void reload(), 0);
    const connect = () => {
      socket = new WebSocket(`${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/api/ws`);
      socket.onmessage = (ev) => {
        try {
          if ((JSON.parse(String(ev.data)) as { type: string }).type === 'update') void reload();
        } catch { /* pong */ }
      };
      socket.onclose = () => { if (!closed) timer = setTimeout(connect, 3000); };
    };
    connect();
    return () => { closed = true; clearTimeout(first); if (timer) clearTimeout(timer); socket?.close(); };
  }, [enabled, reload]);
  return { claims, reload };
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function ClaimsPage({ preview }: { preview?: AdminClaim[] }) {
  const live = useAdminClaims(!preview);
  const [gone, setGone] = useState<string[]>([]); // preview only: answered cards disappear
  const claims = preview ? preview.filter((c) => !gone.includes(c.id)) : live.claims;
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [big, setBig] = useState<AdminClaim | null>(null);

  const answer = async (c: AdminClaim, what: 'accept' | 'reject') => {
    if (what === 'reject' && !window.confirm(`Reject "${c.label}" from ${c.team.name}? Nothing counts; tell the team yourself.`)) return;
    setBusy(c.id);
    const name = `${c.label}${c.quantity > 1 ? ` ×${c.quantity}` : ''} (${c.team.name})`;
    if (preview) {
      setGone((g) => [...g, c.id]);
      setMsg({ text: what === 'accept' ? `Accepted ${name}. It counted.` : `Rejected ${name}.` });
      setBusy(null);
      return;
    }
    const res = await fetch(`/api/admin/claims/${c.id}/${what}`, { method: 'POST' }).catch(() => null);
    const body = (await res?.json().catch(() => ({}))) as { counted?: boolean; roomDone?: boolean; error?: string } | undefined;
    if (res?.ok) {
      setMsg({
        text: what === 'reject' ? `Rejected ${name}.`
          : body?.counted ? `Accepted ${name}. It counted${body.roomDone ? ' and the room is done' : ''}.`
          : `Accepted ${name}, but nothing wants it any more, so it counted nothing.`,
      });
    } else {
      setMsg({ text: body?.error === 'already-checked' ? `${name} was already checked by another admin.` : `It did not go through: ${body?.error ?? `HTTP ${res?.status ?? 'offline'}`}.`, bad: true });
    }
    setBusy(null);
    await live.reload();
  };

  return (
    <main className="admin claims-page">
      <p className="claims-back"><a href="/admin">← Dungeon master</a> · <a href="/">board</a></p>
      <h1>Screenshots{claims && claims.length > 0 ? ` (${claims.length})` : ''}</h1>
      <p className={`claims-msg${msg?.bad ? ' is-bad' : ''}`} role="status">{msg?.text ?? ''}</p>
      {claims === null ? (
        <p className="muted">Loading…</p>
      ) : claims.length === 0 ? (
        <p className="claims-empty">No screenshots waiting.</p>
      ) : (
        <ol className="claims-list">
          {claims.map((c) => (
            <li key={c.id} className="claim-card">
              {c.image ? (
                <button type="button" className="claim-shot" onClick={() => setBig(c)} aria-label="Show the screenshot full screen">
                  <img src={c.image} alt={`Screenshot for ${c.label}`} loading="lazy" />
                </button>
              ) : (
                <div className="claim-shot is-missing">No image</div>
              )}
              <div className="claim-info">
                <p className="claim-what">{c.label}{c.quantity > 1 && <span className="claim-qty"> ×{c.quantity}</span>}</p>
                <p className="claim-pw">
                  <span className="claim-k">Password {c.day}</span>
                  {c.password ? <b>{c.password}</b> : <b className="is-missing">none set for that day</b>}
                </p>
                <p><span className="swatch" style={{ background: c.team.color }} /> {c.team.name} · {c.player ?? 'unknown player'}</p>
                <p className="muted">{c.room} · {when(c.at)}</p>
                <div className="claim-actions">
                  <button type="button" className="claim-accept" disabled={busy !== null} onClick={() => void answer(c, 'accept')}>{busy === c.id ? '…' : 'Accept'}</button>
                  <button type="button" className="claim-reject" disabled={busy !== null} onClick={() => void answer(c, 'reject')}>Reject</button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {big?.image && (
        <div className="claim-big" role="dialog" aria-label="Screenshot" onClick={() => setBig(null)} onKeyDown={(e) => e.key === 'Escape' && setBig(null)}>
          <img src={big.image} alt={`Screenshot for ${big.label}`} />
          <p className="claim-big-bar">
            <span>Password {big.day}: <b>{big.password ?? 'none'}</b></span>
            <a href={big.image} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Open full size</a>
            <button type="button" onClick={() => setBig(null)}>Close</button>
          </p>
        </div>
      )}
    </main>
  );
}

/** A stand-in screenshot for the dev preview: a dark game frame with the password in the chat box. */
const fakeShot = (pw: string, item: string, w = 765, h = 503) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#2b3a26"/><rect x="40" y="60" width="300" height="200" fill="#3d4f35"/><text x="60" y="170" fill="#ff981f" font-family="monospace" font-size="18">Valuable drop: ${item}</text><rect y="${h - 140}" width="519" height="140" fill="#c8b48a" stroke="#4d3d24" stroke-width="4"/><text x="12" y="${h - 110}" font-family="monospace" font-size="14" fill="#000">Player: ${pw}</text><text x="12" y="${h - 88}" font-family="monospace" font-size="14" fill="#7f0000">Valuable drop: ${item} (1,234,567 coins)</text></svg>`)}`;

/** Dev preview (`/admin/claims?preview`, `&empty`): three claims as the API sends them. */
export const CLAIMS_PREVIEW: AdminClaim[] = [
  { id: 'p1', team: { id: 't1', name: 'Red Fangs', color: '#c0392b' }, player: 'Zezima', kind: 'item', label: 'Twisted bow', quantity: 1, room: 'Chambers of Xeric', at: '2026-11-28T13:12:00Z', day: '2026-11-28', password: 'blue lobster', image: fakeShot('blue lobster', 'Twisted bow') },
  { id: 'p2', team: { id: 't2', name: 'Iron Tide', color: '#2e86c1' }, player: 'B0aty', kind: 'kill', label: 'Great Olm kill', quantity: 1, room: 'Olm Lair', at: '2026-11-28T14:02:00Z', day: '2026-11-28', password: 'blue lobster', image: fakeShot('blue lobster', 'Olmlet', 1920, 1080) },
  { id: 'p3', team: { id: 't1', name: 'Red Fangs', color: '#c0392b' }, player: 'Zezima', kind: 'item', label: 'Dragon bones', quantity: 12, room: 'Dragon Lair', at: '2026-11-27T23:40:00Z', day: '2026-11-27', password: null, image: fakeShot('green crab', 'Dragon bones', 400, 900) },
];
