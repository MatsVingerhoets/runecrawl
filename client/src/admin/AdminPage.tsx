import { useCallback, useEffect, useState } from "react";
import { useAdminClaims } from "./ClaimsPage";
import {
  itemName,
  RARITIES,
  RELIC_TEXT,
  RELICS,
  requirementScore,
  REWARD_POOLS,
  type EventRules,
  type TeamState,
} from "@runecrawl/shared";

interface Overview {
  event: {
    id: string;
    name: string;
    status: "draft" | "running" | "finished";
    boardId: string;
    startsAt: string | null;
    endsAt: string | null;
  } | null;
  users: {
    id: string;
    username: string;
    displayName: string | null;
    rsn: string | null;
    isAdmin: boolean;
    lastLoginAt: string | null;
  }[];
  teams: {
    id: string;
    name: string;
    color: string;
    members: string[];
    state: TeamState | null;
  }[];
  passwords: { day: string; password: string }[];
  drops: {
    id: string;
    teamId: string;
    userId: string | null;
    tileId: string;
    itemName: string;
    quantity: number;
    source: string;
    status: string;
    createdAt: string;
  }[];
  /** Debug (owner 2026-11-17): the newest Dink messages as received, with the server's answer. */
  dink?: {
    id: string;
    userId: string | null;
    type: string;
    boss: string | null;
    payload: unknown;
    status: number;
    result: unknown;
    createdAt: string;
  }[];
  board: {
    id: string;
    rooms: { id: string; name: string; labyrinth: string; kind: string }[];
  };
  limits: { maxTeams: number; maxTeamSize: number };
}

async function call(
  method: string,
  url: string,
  body?: unknown,
): Promise<{ ok: boolean; error?: string }> {
  // Only send a JSON content type with an actual body: Fastify rejects an empty JSON body with 400.
  const res = await fetch(
    url,
    body === undefined
      ? { method }
      : {
          method,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  if (res.ok) return { ok: true };
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  return { ok: false, error: json.error ?? `HTTP ${res.status}` };
}

export function AdminPage() {
  const [ov, setOv] = useState<Overview | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [rulesRev, setRulesRev] = useState(0); // the CA list follows saved rules (ca.enabled / ca.disabled)
  const reload = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) setOv((await res.json()) as Overview);
    else setMsg(`cannot load admin data (HTTP ${res.status})`);
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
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
    setMsg(r.ok ? "done" : r.error!);
    await reload();
  };

  if (!ov) return <main className="admin">{msg ?? "Loading…"}</main>;
  const ev = ov.event;
  const userName = (id: string) =>
    ov.users.find((u) => u.id === id)?.username ?? id;
  const roomName = (id: string) =>
    ov.board.rooms.find((r) => r.id === id)?.name ?? id;
  const unassigned = ov.users.filter(
    (u) => !ov.teams.some((t) => t.members.includes(u.id)),
  );

  return (
    <main className="admin">
      <h1>Dungeon master</h1>
      <p className="status">
        <a href="/">← board</a> {msg && <span className="msg">{msg}</span>}
      </p>
      <ClaimsLink />

      <section>
        <h2>Event</h2>
        {!ev ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run("POST", "/api/admin/events", { name: f.get("name") });
            }}
          >
            <input name="name" placeholder="Event name" required />{" "}
            <button>Create draft event</button>
          </form>
        ) : (
          <>
            <p>
              <strong>{ev.name}</strong> — {ev.status} · board {ev.boardId}
              {ev.startsAt && (
                <> · starts {new Date(ev.startsAt).toLocaleString()}</>
              )}
              {ev.endsAt && <> · ends {new Date(ev.endsAt).toLocaleString()}</>}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run("PATCH", `/api/admin/events/${ev.id}`, {
                  startsAt: f.get("startsAt") || null,
                  endsAt: f.get("endsAt") || null,
                });
              }}
            >
              <label>
                Starts{" "}
                <input
                  type="datetime-local"
                  name="startsAt"
                  defaultValue={toLocal(ev.startsAt)}
                />
              </label>{" "}
              <label>
                Ends{" "}
                <input
                  type="datetime-local"
                  name="endsAt"
                  defaultValue={toLocal(ev.endsAt)}
                />
              </label>{" "}
              <button>Save dates</button>
            </form>
            {ev.status === "draft" && (
              <button
                onClick={() =>
                  void run("PATCH", `/api/admin/events/${ev.id}`, {
                    status: "running",
                  })
                }
              >
                Start event
              </button>
            )}
            {ev.status === "running" && (
              <button
                onClick={() =>
                  confirm("Finish the event? This cannot be undone.") &&
                  void run("PATCH", `/api/admin/events/${ev.id}`, {
                    status: "finished",
                  })
                }
              >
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
                void run("PUT", `/api/admin/events/${ev.id}/passwords`, {
                  day: f.get("day"),
                  password: f.get("password"),
                });
                e.currentTarget.reset();
              }}
            >
              <input type="date" name="day" required />{" "}
              <input
                name="password"
                placeholder="password of the day"
                required
              />{" "}
              <button>Set</button>
            </form>
          </>
        )}
      </section>

      {ev && (
        <RulesPanel
          key={ev.id}
          eventId={ev.id}
          onSaved={() => setRulesRev((n) => n + 1)}
        />
      )}
      {ev && <CaPanel key={`ca-${ev.id}`} eventId={ev.id} rev={rulesRev} />}
      {ev && (
        <RewardsPanel key={`rw-${ev.id}`} eventId={ev.id} teams={ov.teams} />
      )}

      {ev && (
        <section>
          <h2>
            Teams ({ov.teams.length}/{ov.limits.maxTeams})
          </h2>
          {ov.teams.map((t) => (
            <div key={t.id} className="team">
              <h3>
                <span className="swatch" style={{ background: t.color }} />{" "}
                {t.name}
                {ev.status === "draft" && (
                  <button
                    className="danger"
                    onClick={() =>
                      confirm(`Remove team ${t.name}?`) &&
                      void run("DELETE", `/api/admin/teams/${t.id}`)
                    }
                  >
                    remove
                  </button>
                )}
              </h3>
              <ul>
                {t.members.map((m) => (
                  <li key={m}>
                    {userName(m)}{" "}
                    <button
                      onClick={() =>
                        void run(
                          "DELETE",
                          `/api/admin/teams/${t.id}/members/${m}`,
                        )
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
              {t.members.length < ov.limits.maxTeamSize &&
                unassigned.length > 0 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run("POST", `/api/admin/teams/${t.id}/members`, {
                        userId: new FormData(e.currentTarget).get("userId"),
                      });
                    }}
                  >
                    <select name="userId">
                      {unassigned.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.username}
                        </option>
                      ))}
                    </select>{" "}
                    <button>Add player</button>
                  </form>
                )}
              {t.state && (
                <p className="status">
                  In {roomName(t.state.currentRoom)} (
                  {t.state.currentRoomDone ? "done" : "in progress"}),{" "}
                  {t.state.visited.length} rooms visited, inventory{" "}
                  {JSON.stringify(t.state.inventory)}
                </p>
              )}
              {/* contract-03 / owner 2026-11-17: lift a team's Blood Contract (a miscast, a boss whose kills do not count) */}
              {t.state?.contract && (
                <p className="status">
                  Under a Blood Contract: {t.state.contract.task.title} (
                  {contractHave(t.state.contract)}/
                  {t.state.contract.task.options[0]?.[0]?.count ?? "?"}){" "}
                  <button
                    type="button"
                    onClick={() =>
                      confirm(
                        `Lift the Blood Contract on ${t.name}? Their dungeon tasks open again and both teams read it in the feed.`,
                      ) &&
                      void run("POST", `/api/admin/teams/${t.id}/clear-contract`)
                    }
                  >
                    Lift contract
                  </button>
                </p>
              )}
              <form
                className="fix"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (
                    !confirm(
                      `Move ${t.name} to ${roomName(String(f.get("room")))}?`,
                    )
                  )
                    return;
                  void run("PUT", `/api/admin/teams/${t.id}/state`, {
                    currentRoom: f.get("room"),
                    currentRoomDone: f.get("done") === "on",
                  });
                }}
              >
                Fix position:{" "}
                <select name="room" defaultValue={t.state?.currentRoom}>
                  {ov.board.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.labyrinth} / {r.name} ({r.kind})
                    </option>
                  ))}
                </select>{" "}
                <label>
                  <input type="checkbox" name="done" /> task done
                </label>{" "}
                <button>Apply</button>
              </form>
              {t.state && (
                <form
                  className="fix"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void run("PUT", `/api/admin/teams/${t.id}/state`, {
                      relics: RELICS.filter((r) => f.get(r) === "on"),
                    });
                  }}
                >
                  Relics (until crypts exist):{" "}
                  {RELICS.map((r) => (
                    <label key={r}>
                      <input
                        type="checkbox"
                        name={r}
                        defaultChecked={t.state!.relics?.includes(r)}
                      />{" "}
                      {RELIC_TEXT[r].name}{" "}
                    </label>
                  ))}
                  <button>Save relics</button>
                </form>
              )}
            </div>
          ))}
          {ov.teams.length < ov.limits.maxTeams && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run("POST", `/api/admin/events/${ev.id}/teams`, {
                  name: f.get("name"),
                  color: f.get("color"),
                });
                e.currentTarget.reset();
              }}
            >
              <input name="name" placeholder="Team name" required />{" "}
              <input type="color" name="color" defaultValue="#e63946" />{" "}
              <button>Add team</button>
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
                      void run("PUT", `/api/admin/users/${u.id}/rsn`, {
                        rsn: new FormData(e.currentTarget).get("rsn"),
                      });
                    }}
                  >
                    <input
                      name="rsn"
                      defaultValue={u.rsn ?? ""}
                      maxLength={12}
                      placeholder="not set"
                    />{" "}
                    <button>Save</button>
                  </form>
                </td>
                <td>
                  {u.lastLoginAt
                    ? new Date(u.lastLoginAt).toLocaleString()
                    : "—"}
                </td>
                <td></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="status">
          Players are created automatically on their first login. Add them in
          Keycloak (group runecrawl-players) first.
        </p>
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
                  <td>
                    {ov.teams.find((t) => t.id === d.teamId)?.name ?? "?"}
                  </td>
                  <td>{d.userId ? userName(d.userId) : "—"}</td>
                  <td>{roomName(d.tileId)}</td>
                  <td>
                    {d.quantity} × {d.itemName}
                  </td>
                  <td>{d.source}</td>
                  <td>{d.status}</td>
                  <td>
                    {d.status === "counted" && (
                      <button
                        onClick={() =>
                          confirm("Undo this drop?") &&
                          void run("POST", `/api/admin/drops/${d.id}/undo`)
                        }
                      >
                        undo
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {/* debug (owner 2026-11-17: "put all data dink sends from a boss into the admin panel for now"): every Dink message
          of a known token as received — the Boss / source column is the exact name kill tasks and contracts match on */}
      <section>
        <h2>Dink messages (debug)</h2>
        <p className="status">
          The newest {ov.dink?.length ?? 0} messages Dink sent, whatever the
          server did with them. "Boss / source" is the name exactly as Dink
          sends it. Open "data" for the whole message.
        </p>
        {ov.dink && ov.dink.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Player</th>
                <th>Type</th>
                <th>Boss / source</th>
                <th>Answer</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {ov.dink.map((d) => (
                <tr key={d.id}>
                  <td>{new Date(d.createdAt).toLocaleString()}</td>
                  <td>{d.userId ? userName(d.userId) : "—"}</td>
                  <td>{d.type}</td>
                  <td>{d.boss ?? "—"}</td>
                  <td>
                    {d.status} {dinkAnswer(d.result)}
                  </td>
                  <td>
                    <details>
                      <summary>data</summary>
                      <pre className="dink-raw">
                        {JSON.stringify(
                          { received: d.payload, answered: d.result },
                          null,
                          2,
                        )}
                      </pre>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="status">Nothing received yet.</p>
        )}
      </section>
    </main>
  );
}

/** How far a team is on its Blood Contract: the units counted towards the contract's one requirement. */
const contractHave = (c: NonNullable<TeamState["contract"]>): number => {
  const r = c.task.options[0]?.[0];
  return r ? Math.min(requirementScore(r, c.progress), r.count) : 0;
};

/** The server's answer to a Dink message in a few words: what counted, why it was ignored, or the error. */
export function dinkAnswer(result: unknown): string {
  if (!result || typeof result !== "object") return typeof result === "string" ? result : "";
  const r = result as Record<string, unknown>;
  if (typeof r.error === "string") return `refused: ${r.error}`;
  if (typeof r.ignored === "string") return `ignored: ${r.ignored}`;
  const counted = Array.isArray(r.counted) ? (r.counted as { name?: string; quantity?: number }[]) : [];
  const ca = Array.isArray(r.ca) ? r.ca.length : 0;
  const parts = [
    ...counted.map((c) => `counted ${c.quantity ?? 1} × ${c.name ?? "?"}`),
    ...(ca ? [`${ca} combat achievement${ca === 1 ? "" : "s"}`] : []),
  ];
  return parts.length ? parts.join(", ") : "nothing counted";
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
function RulesPanel({
  eventId,
  onSaved,
}: {
  eventId: string;
  onSaved: () => void;
}) {
  const url = `/api/admin/events/${eventId}/rules`;
  const [data, setData] = useState<RulesResponse | null>(null);
  const [text, setText] = useState("");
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
    const r = await call("PUT", url, override);
    setNote(
      r.ok ? { ok: true, text: "rules saved" } : { ok: false, text: r.error! },
    );
    if (r.ok) {
      await load();
      onSaved();
    }
  };
  const submit = () => {
    try {
      void save(JSON.parse(text || "{}"));
    } catch {
      setNote({ ok: false, text: "not valid JSON" });
    }
  };

  return (
    <section className="rules">
      <h2>Rules</h2>
      <p className="hint">
        Dev defaults from <code>docs/DUNGEON-SYSTEMS.md</code>. Store only what
        you change, e.g.{" "}
        <code>{'{ "nullShard": { "successChance": 0.6 } }'}</code>.
      </p>
      {data?.errors.length ? (
        <p className="bad">
          Stored rules are invalid — the event cannot start:{" "}
          {data.errors.join("; ")}
        </p>
      ) : null}
      <label htmlFor="rules-override">Overrides (JSON)</label>
      <textarea
        id="rules-override"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        spellCheck={false}
      />
      <div>
        <button onClick={submit}>Save rules</button>
        <button
          onClick={() =>
            confirm("Reset every rule to the dev defaults?") && void save({})
          }
        >
          Reset to defaults
        </button>
        {note && <span className={note.ok ? "msg" : "bad"}>{note.text}</span>}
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

/** One recorded CA completion (ca-03). */
interface CaCompletionRow {
  id: string;
  caId: string;
  source: string;
  status: 'counted' | 'undone';
  at: string;
  team: string;
  player: string | null;
}

interface CaRow {
  id: string;
  name: string;
  task: string;
  activityName: string;
  officialTier: string;
  dungeonTier: string;
  contexts: string[];
  expectedMinutes: number;
  detection:
    | { mode: "ca-unlock"; taskName: string }
    | { mode: "kill-time"; boss: string; underSeconds: number }
    | { mode: "manual" };
  notes?: string;
  ownerReview: boolean;
  enabledHere: boolean;
}
const clock = (s: number) =>
  s >= 3600 || s % 60 === 0 && s >= 600
    ? `${Math.floor(s / 60)} min`
    : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const detectionText = (d: CaRow["detection"]) =>
  d.mode === "kill-time"
    ? `${d.boss} kill under ${clock(d.underSeconds)}`
    : d.mode === "ca-unlock"
      ? "CA unlock (Dink)"
      : "screenshot";

/**
 * Combat Achievements (ca-01): the registry, read-only, with each CA's state for this event. Switch CAs on or off with
 * `ca.enabled` / `ca.disabled` in the rules above.
 */
function CaPanel({ eventId, rev }: { eventId: string; rev: number }) {
  const [rows, setRows] = useState<CaRow[] | null>(null);
  const [done, setDone] = useState<CaCompletionRow[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const undo = async (id: string) => {
    const res = await fetch(`/api/admin/ca-completions/${id}/undo`, { method: 'POST' });
    if (!res.ok) setNote(`undo failed (HTTP ${res.status})`);
    setTick((t) => t + 1);
  };
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/events/${eventId}/ca`)
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const body = (await res.json()) as { cas: CaRow[]; completions: CaCompletionRow[] };
          setRows(body.cas);
          setDone(body.completions);
        }
        else setNote(`cannot load Combat Achievements (HTTP ${res.status})`);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [eventId, rev, tick]);
  const caName = (id: string) => rows?.find((c) => c.id === id)?.name ?? id;
  return (
    <section>
      <h2>Combat Achievements</h2>
      <p className="hint">
        Read-only registry. Turn one off for this event with{" "}
        <code>{'{ "ca": { "disabled": ["perfect-doom"] } }'}</code> in
        the rules.
      </p>
      {note && <p className="bad">{note}</p>}
      {rows && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>On</th>
                <th>Name</th>
                <th>Activity</th>
                <th>OSRS tier</th>
                <th>Dungeon tier</th>
                <th>Contexts</th>
                <th>Detection</th>
                <th>~min</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className={c.enabledHere ? "" : "muted"}>
                  <td>{c.enabledHere ? "✓" : "off"}</td>
                  <td title={c.task}>
                    {c.name}
                    <div className="muted">{c.id}</div>
                  </td>
                  <td>{c.activityName}</td>
                  <td>{c.officialTier}</td>
                  <td>{c.dungeonTier}</td>
                  <td>{c.contexts.join(", ")}</td>
                  <td>{detectionText(c.detection)}</td>
                  <td>{c.expectedMinutes}</td>
                  <td>
                    {c.ownerReview && <span className="bad">owner review </span>}
                    {c.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h3>Completions</h3>
      {done.length === 0 ? (
        <p className="hint">None yet. Dink sends a CA unlock (or a timed kill) and it shows up here.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Team</th>
                <th>Player</th>
                <th>CA</th>
                <th>From</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {done.map((d) => (
                <tr key={d.id} className={d.status === 'undone' ? 'muted' : ''}>
                  <td>{new Date(d.at).toLocaleString()}</td>
                  <td>{d.team}</td>
                  <td>{d.player ?? '—'}</td>
                  <td>{caName(d.caId)}</td>
                  <td>{d.source}</td>
                  <td>{d.status}</td>
                  <td>{d.status === 'counted' && <button onClick={() => void undo(d.id)}>Undo</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface RewardRow {
  id: string;
  at: string;
  team: string;
  teamId: string;
  by: string | null;
  source: string;
  pool: string | null;
  rarity: string;
  items: { item: string; rarity: string }[];
  offered: { item: string; rarity: string }[] | null;
  rerolled: { from: string[]; to: string[] }[];
  modifiers: string[];
  auto: boolean;
  room: string | null;
}
interface RewardsResponse {
  rows: RewardRow[];
  total: number;
  page: number;
  pageSize: number;
  stats: {
    pool: string;
    total: number;
    rarities: {
      rarity: string;
      count: number;
      observed: number;
      expected: number;
    }[];
  }[];
}
const SOURCES = [
  "monster",
  "scavenger",
  "boss",
  "key",
  "chest",
  "ca-bonus",
  "ca-hall",
  "ca-door",
  "ca-prestige",
];
const pct = (x: number) => `${Math.round(x * 100)}%`;

/**
 * Reward history (reward-07): every reward of the event, filtered by team / source / pool / rarity, paged, with the
 * per-pool rarity counts next to the share the rules promise — the owner's data for tuning the weights. CSV export.
 */
function RewardsPanel({
  eventId,
  teams,
}: {
  eventId: string;
  teams: { id: string; name: string }[];
}) {
  const [f, setF] = useState({
    team: "",
    source: "",
    pool: "",
    rarity: "",
    page: 1,
  });
  const [data, setData] = useState<RewardsResponse | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const query = new URLSearchParams(
    Object.entries({ ...f, page: String(f.page), pageSize: "25" }).filter(
      ([, v]) => v !== "",
    ),
  ).toString();
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/events/${eventId}/rewards?${query}`)
      .then(async (res) => {
        if (!active) return;
        if (res.ok) setData((await res.json()) as RewardsResponse);
        else setNote(`cannot load rewards (HTTP ${res.status})`);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [eventId, query]);
  const set = (k: string, v: string) =>
    setF((p) => ({ ...p, [k]: v, page: 1 }));
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const items = (list: { item: string; rarity: string }[]) =>
    list.map((i) => itemName(i.item)).join(" + ");
  return (
    <section className="rewards">
      <h2>Rewards</h2>
      <div className="filters">
        <select
          value={f.team}
          onChange={(e) => set("team", e.target.value)}
          aria-label="Team"
        >
          <option value="">All teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={f.source}
          onChange={(e) => set("source", e.target.value)}
          aria-label="Source"
        >
          <option value="">All sources</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={f.pool}
          onChange={(e) => set("pool", e.target.value)}
          aria-label="Pool"
        >
          <option value="">All pools</option>
          {REWARD_POOLS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={f.rarity}
          onChange={(e) => set("rarity", e.target.value)}
          aria-label="Rarity"
        >
          <option value="">All rarities</option>
          {RARITIES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <a href={`/api/admin/events/${eventId}/rewards.csv?${query}`} download>
          Download CSV
        </a>
        {note && <span className="bad">{note}</span>}
      </div>
      {data && data.total === 0 && (
        <p className="muted">No rewards logged yet.</p>
      )}
      {data && data.total > 0 && (
        <>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Team</th>
                  <th>By</th>
                  <th>Source</th>
                  <th>Pool</th>
                  <th>Rarity</th>
                  <th>Items</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.at).toLocaleString()}</td>
                    <td>{r.team}</td>
                    <td>
                      {r.auto ? (
                        <span className="muted">auto</span>
                      ) : (
                        (r.by ?? "—")
                      )}
                    </td>
                    <td>{r.source}</td>
                    <td>{r.pool ?? "—"}</td>
                    <td>{r.rarity}</td>
                    <td>{items(r.items)}</td>
                    <td className="muted">
                      {[
                        r.offered ? `offered ${items(r.offered)}` : null,
                        ...r.rerolled.map(
                          (x) =>
                            `rerolled ${items(x.from.map((item) => ({ item, rarity: "" })))} → ${items(x.to.map((item) => ({ item, rarity: "" })))}`,
                        ),
                        r.modifiers.length
                          ? r.modifiers.map((m) => itemName(m)).join(", ")
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button
              disabled={f.page <= 1}
              onClick={() => setF((p) => ({ ...p, page: p.page - 1 }))}
            >
              ‹ Prev
            </button>
            <span>
              page {data.page} of {pages} · {data.total} rewards
            </span>
            <button
              disabled={f.page >= pages}
              onClick={() => setF((p) => ({ ...p, page: p.page + 1 }))}
            >
              Next ›
            </button>
          </div>
        </>
      )}
      {data && (
        <details className="stats">
          <summary>Pool balance (observed vs configured)</summary>
          <table>
            <thead>
              <tr>
                <th>Pool</th>
                <th>Rewards</th>
                {RARITIES.map((r) => (
                  <th key={r}>{r}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.stats.map((s) => (
                <tr key={s.pool}>
                  <td>{s.pool}</td>
                  <td>{s.total}</td>
                  {s.rarities.map((r) => (
                    <td
                      key={r.rarity}
                      className={
                        s.total >= 10 &&
                        Math.abs(r.observed - r.expected) > 0.15
                          ? "off"
                          : ""
                      }
                      title={`${r.count} of ${s.total}`}
                    >
                      {s.total ? pct(r.observed) : "—"}{" "}
                      <span className="muted">/ {pct(r.expected)}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            Monster Room rolls only (boss places and Scavenger extras have a
            fixed rarity). observed / expected per rarity; highlighted when off
            by more than 15 points with at least 10 rewards.
          </p>
        </details>
      )}
    </section>
  );
}

function toLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** manual-upload-review: the screenshots waiting for a check, one tap away (also on a phone). */
function ClaimsLink() {
  const { claims } = useAdminClaims();
  const n = claims?.length ?? 0;
  return (
    <section className={`claims-link${n ? " has-waiting" : ""}`}>
      <a href="/admin/claims">{n ? `${n} screenshot${n > 1 ? "s" : ""} waiting for a check →` : "Screenshots: none waiting →"}</a>
    </section>
  );
}
