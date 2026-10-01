import { useCallback, useEffect, useState } from 'react';
import type { EventRules, TeamState } from '@runecrawl/shared';

interface Overview {
  event: { id: string; name: string; status: 'draft' | 'running' | 'finished'; boardId: string; startsAt: string | null; endsAt: string | null } | null;
  users: { id: string; username: string; displayName: string | null; rsn: string | null; isAdmin: boolean; lastLoginAt: string | null }[];
  teams: { id: string; name: string; color: string; members: string[]; state: TeamState | null }[];
  passwords: { day: string; password: string }[];
  drops: { id: string; teamId: string; userId: string | null; tileId: string; itemName: string; quantity: number; source: string; status: string; createdAt: string }[];
  board: { id: string; rooms: { id: string; name: string; labyrinth: string; kind: string }[] };
  limits: { maxTeams: number; maxTeamSize: number };
}

async function call(method: string, url: string, body?: unknown): Promise<{ ok: boolean; error?: string }> {
  // Only send a JSON content type with an actual body: Fastify rejects an empty JSON body with 400.
  const res = await fetch(url, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (res.ok) return { ok: true };
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  return { ok: false, error: json.error ?? `HTTP ${res.status}` };
}

export function AdminPage() {
  const [ov, setOv] = useState<Overview | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const reload = useCallback(async () => {
    const res = await fetch('/api/admin/overview');
    if (res.ok) setOv((await res.json()) as Overview);
    else setMsg(`cannot load admin data (HTTP ${res.status})`);
  }, []);
  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview')
      .then(async (res) => {
        if (!active) return;
        if (res.ok) setOv((await res.json()) as Overview);
        else setMsg(`cannot load admin data (HTTP ${res.status})`);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  /** Runs an admin call, shows the outcome, reloads. */
  const run = async (method: string, url: string, body?: unknown) => {
    const r = await call(method, url, body);
    setMsg(r.ok ? 'done' : r.error!);
    await reload();
  };

  if (!ov) return <main className="admin">{msg ?? 'Loading…'}</main>;
  const ev = ov.event;
  const userName = (id: string) => ov.users.find((u) => u.id === id)?.username ?? id;
  const roomName = (id: string) => ov.board.rooms.find((r) => r.id === id)?.name ?? id;
  const unassigned = ov.users.filter((u) => !ov.teams.some((t) => t.members.includes(u.id)));

  return (
    <main className="admin">
      <h1>Dungeon master</h1>
      <p className="status">
        <a href="/">← board</a> {msg && <span className="msg">{msg}</span>}
      </p>

      <section>
        <h2>Event</h2>
        {!ev ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run('POST', '/api/admin/events', { name: f.get('name') });
            }}
          >
            <input name="name" placeholder="Event name" required /> <button>Create draft event</button>
          </form>
        ) : (
          <>
            <p>
              <strong>{ev.name}</strong> — {ev.status} · board {ev.boardId}
              {ev.startsAt && <> · starts {new Date(ev.startsAt).toLocaleString()}</>}
              {ev.endsAt && <> · ends {new Date(ev.endsAt).toLocaleString()}</>}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run('PATCH', `/api/admin/events/${ev.id}`, { startsAt: f.get('startsAt') || null, endsAt: f.get('endsAt') || null });
              }}
            >
              <label>
                Starts <input type="datetime-local" name="startsAt" defaultValue={toLocal(ev.startsAt)} />
              </label>{' '}
              <label>
                Ends <input type="datetime-local" name="endsAt" defaultValue={toLocal(ev.endsAt)} />
              </label>{' '}
              <button>Save dates</button>
            </form>
            {ev.status === 'draft' && <button onClick={() => void run('PATCH', `/api/admin/events/${ev.id}`, { status: 'running' })}>Start event</button>}
            {ev.status === 'running' && (
              <button onClick={() => confirm('Finish the event? This cannot be undone.') && void run('PATCH', `/api/admin/events/${ev.id}`, { status: 'finished' })}>
                Finish event
              </button>
            )}
            <h3>Daily passwords</h3>
            <ul>
              {ov.passwords.map((p) => (
                <li key={p.day}>
                  {p.day}: <code>{p.password}</code>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run('PUT', `/api/admin/events/${ev.id}/passwords`, { day: f.get('day'), password: f.get('password') });
                e.currentTarget.reset();
              }}
            >
              <input type="date" name="day" required /> <input name="password" placeholder="password of the day" required /> <button>Set</button>
            </form>
          </>
        )}
      </section>

      {ev && <RulesPanel key={ev.id} eventId={ev.id} />}

      {ev && (
        <section>
          <h2>
            Teams ({ov.teams.length}/{ov.limits.maxTeams})
          </h2>
          {ov.teams.map((t) => (
            <div key={t.id} className="team">
              <h3>
                <span className="swatch" style={{ background: t.color }} /> {t.name}
                {ev.status === 'draft' && (
                  <button className="danger" onClick={() => confirm(`Remove team ${t.name}?`) && void run('DELETE', `/api/admin/teams/${t.id}`)}>
                    remove
                  </button>
                )}
              </h3>
              <ul>
                {t.members.map((m) => (
                  <li key={m}>
                    {userName(m)} <button onClick={() => void run('DELETE', `/api/admin/teams/${t.id}/members/${m}`)}>×</button>
                  </li>
                ))}
              </ul>
              {t.members.length < ov.limits.maxTeamSize && unassigned.length > 0 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run('POST', `/api/admin/teams/${t.id}/members`, { userId: new FormData(e.currentTarget).get('userId') });
                  }}
                >
                  <select name="userId">
                    {unassigned.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.username}
                      </option>
                    ))}
                  </select>{' '}
                  <button>Add player</button>
                </form>
              )}
              {t.state && (
                <p className="status">
                  In {roomName(t.state.currentRoom)} ({t.state.currentRoomDone ? 'done' : 'in progress'}), {t.state.visited.length} rooms visited, inventory{' '}
                  {JSON.stringify(t.state.inventory)}
                </p>
              )}
              <form
                className="fix"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (!confirm(`Move ${t.name} to ${roomName(String(f.get('room')))}?`)) return;
                  void run('PUT', `/api/admin/teams/${t.id}/state`, { currentRoom: f.get('room'), currentRoomDone: f.get('done') === 'on' });
                }}
              >
                Fix position:{' '}
                <select name="room" defaultValue={t.state?.currentRoom}>
                  {ov.board.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.labyrinth} / {r.name} ({r.kind})
                    </option>
                  ))}
                </select>{' '}
                <label>
                  <input type="checkbox" name="done" /> task done
                </label>{' '}
                <button>Apply</button>
              </form>
            </div>
          ))}
          {ov.teams.length < ov.limits.maxTeams && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run('POST', `/api/admin/events/${ev.id}/teams`, { name: f.get('name'), color: f.get('color') });
                e.currentTarget.reset();
              }}
            >
              <input name="name" placeholder="Team name" required /> <input type="color" name="color" defaultValue="#e63946" /> <button>Add team</button>
            </form>
          )}
        </section>
      )}

      <section>
        <h2>Players</h2>
        <table>
          <thead>
            <tr>
              <th>Keycloak user</th>
              <th>RSN</th>
              <th>Last login</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {ov.users.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.username}
                  {u.isAdmin && <span className="badge">admin</span>}
                </td>
                <td>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run('PUT', `/api/admin/users/${u.id}/rsn`, { rsn: new FormData(e.currentTarget).get('rsn') });
                    }}
                  >
                    <input name="rsn" defaultValue={u.rsn ?? ''} maxLength={12} placeholder="not set" /> <button>Save</button>
                  </form>
                </td>
                <td>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}</td>
                <td></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="status">Players are created automatically on their first login. Add them in Keycloak (group runecrawl-players) first.</p>
      </section>

      {ev && (
        <section>
          <h2>Recent drops</h2>
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Team</th>
                <th>Player</th>
                <th>Room</th>
                <th>Item</th>
                <th>Source</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {ov.drops.map((d) => (
                <tr key={d.id}>
                  <td>{new Date(d.createdAt).toLocaleString()}</td>
                  <td>{ov.teams.find((t) => t.id === d.teamId)?.name ?? '?'}</td>
                  <td>{d.userId ? userName(d.userId) : '—'}</td>
                  <td>{roomName(d.tileId)}</td>
                  <td>
                    {d.quantity} × {d.itemName}
                  </td>
                  <td>{d.source}</td>
                  <td>{d.status}</td>
                  <td>{d.status === 'counted' && <button onClick={() => confirm('Undo this drop?') && void run('POST', `/api/admin/drops/${d.id}/undo`)}>undo</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}

interface RulesResponse {
  override: Record<string, unknown>;
  effective: EventRules | null;
  defaults: EventRules;
  errors: string[];
}

/**
 * Event rules (sys-01): the event stores only what differs from the dev defaults; the server validates every save and
 * rejects it whole when anything is wrong. The effective rules (defaults + overrides) are shown read-only.
 */
function RulesPanel({ eventId }: { eventId: string }) {
  const url = `/api/admin/events/${eventId}/rules`;
  const [data, setData] = useState<RulesResponse | null>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const apply = useCallback((json: RulesResponse) => {
    setData(json);
    setText(JSON.stringify(json.override, null, 2));
  }, []);
  const load = useCallback(async () => {
    const res = await fetch(url);
    if (res.ok) apply((await res.json()) as RulesResponse);
    else setNote({ ok: false, text: `cannot load rules (HTTP ${res.status})` });
  }, [url, apply]);
  useEffect(() => {
    let active = true;
    fetch(url)
      .then(async (res) => {
        if (active && res.ok) apply((await res.json()) as RulesResponse);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [url, apply]);

  const save = async (override: unknown) => {
    const r = await call('PUT', url, override);
    setNote(r.ok ? { ok: true, text: 'rules saved' } : { ok: false, text: r.error! });
    if (r.ok) await load();
  };
  const submit = () => {
    try {
      void save(JSON.parse(text || '{}'));
    } catch {
      setNote({ ok: false, text: 'not valid JSON' });
    }
  };

  return (
    <section className="rules">
      <h2>Rules</h2>
      <p className="hint">Dev defaults from <code>docs/DUNGEON-SYSTEMS.md</code>. Store only what you change, e.g. <code>{'{ "lockpick": { "successChance": 0.6 } }'}</code>.</p>
      {data?.errors.length ? <p className="bad">Stored rules are invalid — the event cannot start: {data.errors.join('; ')}</p> : null}
      <label htmlFor="rules-override">Overrides (JSON)</label>
      <textarea id="rules-override" value={text} onChange={(e) => setText(e.target.value)} rows={6} spellCheck={false} />
      <div>
        <button onClick={submit}>Save rules</button>
        <button onClick={() => confirm('Reset every rule to the dev defaults?') && void save({})}>Reset to defaults</button>
        {note && <span className={note.ok ? 'msg' : 'bad'}>{note.text}</span>}
      </div>
      {data?.effective && (
        <details>
          <summary>Effective rules</summary>
          <pre>{JSON.stringify(data.effective, null, 2)}</pre>
        </details>
      )}
    </section>
  );
}

function toLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
