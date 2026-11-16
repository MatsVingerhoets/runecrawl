import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { initialState, type TeamState, visibleRooms } from '@runecrawl/shared';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { chestCell, firstTaskNeighbour, lockedDoor, openNeighbour } from './boards/probe.js';

// Integration test (self-skips without DATABASE_*): a running event on the placeholder board,
// Red (p1) and Green (p3) teams; p2 has no team. Cells are discovered from the generated board.
const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  p1: { sub: 'game-p1', username: 'p1', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  p2: { sub: 'game-p2', username: 'p2', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  p3: { sub: 'game-p3', username: 'p3', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
};
const provider: AuthProvider = {
  async startLogin() {
    return { url: 'https://kc.example/auth', state: 'st', nonce: 'nc', verifier: 'vf' };
  },
  async completeLogin(url) {
    return ids[url.searchParams.get('code') ?? '']!;
  },
  endSessionUrl() {
    return null;
  },
};

const start = placeholderBoard.labyrinths[0]!.entry;
const first = firstTaskNeighbour(placeholderBoard);
const door = lockedDoor(placeholderBoard);
const chest = chestCell(placeholderBoard, 'shield'); // a plain (non-mimic) chest of the first labyrinth

describe.skipIf(!handle)('game API', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let eventId = '';
  let redTeamId = '';
  let greenTeamId = '';
  let pausedEvents: string[] = [];
  const cookies: Record<string, { [SESSION_COOKIE]: string }> = {};

  const login = async (who: string) => {
    const s = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: s.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookies[who] = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
  };

  /** Puts a team somewhere with a given inventory (bypassing play) so chest/door rules can be tested directly. */
  const place = async (teamId: string, currentRoom: string, extra: Partial<TeamState> = {}) => {
    const state = { ...initialState(placeholderBoard), currentRoom, currentRoomDone: true, visited: [start, first, currentRoom], ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };

  beforeAll(async () => {
    const db = handle!.db;
    pausedEvents = (await db.update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    for (const who of Object.keys(ids)) await login(who);
    const [ev] = await db.insert(schema.events).values({ name: 'fog test', boardId: placeholderBoard.id, status: 'running' }).returning();
    eventId = ev!.id;
    const [red] = await db.insert(schema.teams).values({ eventId, name: 'Red', color: '#c33' }).returning();
    redTeamId = red!.id;
    const [green] = await db.insert(schema.teams).values({ eventId, name: 'Green', color: '#3c3' }).returning();
    greenTeamId = green!.id;
    const user = async (who: string) => (await db.query.users.findFirst({ where: eq(schema.users.keycloakSub, ids[who]!.sub) }))!.id;
    await db.insert(schema.teamMembers).values({ teamId: redTeamId, userId: await user('p1') });
    await db.insert(schema.teamMembers).values({ teamId: greenTeamId, userId: await user('p3') });
  });

  afterAll(async () => {
    const db = handle!.db;
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    for (const id of Object.values(ids)) await db.delete(schema.users).where(eq(schema.users.keycloakSub, id.sub));
    await app.close();
  });

  it('requires login', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/game' })).statusCode).toBe(401);
  });

  it('tells a player without a team there is nothing to play', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p2 })).json()).toEqual({ event: null });
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p2, payload: { to: first } })).statusCode).toBe(409);
  });

  it('returns only the fogged view: visited + adjacent cells, no chest contents, no unexplored ids', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.team.name).toBe('Red');
    const roomIds = body.view.rooms.map((r: { id: string }) => r.id);
    expect(roomIds).toContain(start);
    expect(roomIds).toContain(first);
    expect(roomIds.length).toBeLessThanOrEqual(3); // a corner start has at most two neighbours
    expect(body.view.state.currentRoom).toBe(start);
    expect(body.view.board.labyrinths[0]).toEqual({ id: 'sewers', name: 'The Sunken Tombs', theme: 'toa', grid: { cols: 9, rows: 9 } });
    expect(body.teams).toContainEqual(expect.objectContaining({ name: 'Red', room: start, roomsVisited: 1 }));
    const raw = JSON.stringify(body);
    expect(raw).not.toContain('contents');
    expect(raw).not.toContain('-boss');
  });

  it("hides a rival standing out of sight ('in-sight', sys-07): no room id in the payload, public stats kept; a rune sighting shows as a ghost", async () => {
    await place(redTeamId, start, { visited: [start] });
    const seen = visibleRooms(placeholderBoard, { ...initialState(placeholderBoard), visited: [start] });
    const far = Object.values(placeholderBoard.rooms).find((r) => r.labyrinth === placeholderBoard.rooms[start]!.labyrinth && r.kind === 'task' && !seen.has(r.id))!.id;
    await place(greenTeamId, far);
    const hidden = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 })).json();
    expect(hidden.teams).toContainEqual(expect.objectContaining({ name: 'Green', room: '', roomsVisited: 3 }));
    expect(JSON.stringify(hidden.teams)).not.toContain(far);
    // the rival itself still sees where it stands
    expect((await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p3 })).json().teams).toContainEqual(expect.objectContaining({ name: 'Green', room: far }));
    // Red reads a Tracking Rune: Green's ghost appears at `far`, and stays there after Green moves on
    await place(redTeamId, start, { visited: [start], inventory: { 'tracking-rune': 1 } });
    const rune = await app.inject({ method: 'POST', url: '/api/game/use-item', cookies: cookies.p1, payload: { item: 'tracking-rune' } });
    expect(rune.statusCode).toBe(200);
    expect(rune.json().teams).toContainEqual(expect.objectContaining({ name: 'Green', room: far, ghost: { at: expect.any(String) } }));
    const far2 = Object.values(placeholderBoard.rooms).find((r) => r.labyrinth === placeholderBoard.rooms[start]!.labyrinth && r.kind === 'task' && !seen.has(r.id) && r.id !== far)!.id;
    await place(greenTeamId, far2);
    const after = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 })).json();
    expect(after.teams).toContainEqual(expect.objectContaining({ name: 'Green', room: far, ghost: { at: expect.any(String) } }));
    expect(JSON.stringify(after.teams)).not.toContain(far2);
    // Green steps into sight: the live token wins and the ghost is gone
    await place(greenTeamId, first);
    const live = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 })).json();
    const g = live.teams.find((t: { name: string }) => t.name === 'Green');
    expect(g).toMatchObject({ room: first });
    expect(g.ghost).toBeUndefined();
    await handle!.db.update(schema.teamState).set({ state: initialState(placeholderBoard) }).where(eq(schema.teamState.teamId, redTeamId)); // back to the untouched fixture state
  });

  it('never reveals the board to players, even with ?reveal=1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/game?reveal=1', cookies: cookies.p1 });
    expect(res.json().revealAll).toBe(false);
    expect(res.json().view.rooms.length).toBeLessThanOrEqual(3);
  });

  it('moves one cell, persists it, and refuses illegal moves', async () => {
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: 'sewers-boss' } })).statusCode).toBe(400);
    const ok = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: first } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().view.state.currentRoom).toBe(first);
    expect(ok.json().view.state.currentRoomDone).toBe(false);
    const onward = openNeighbour(placeholderBoard, first, start);
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: onward } })).json()).toEqual({ error: 'task-incomplete' });
    const again = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(again.json().view.state.currentRoom).toBe(first);
    expect(JSON.stringify(again.json())).not.toContain('contents');
  });

  it('every team opens a chest once, its own roll (owner 2026-10-17): the next team finds it full', async () => {
    await place(redTeamId, chest);
    await place(greenTeamId, chest);
    expect((await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p2 })).statusCode).toBe(409);

    const red = await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p1 });
    expect(red.statusCode).toBe(200);
    expect(red.json()).toMatchObject({ mimic: false });
    expect(red.json().items).toHaveLength(1);
    expect(red.json().view.state.inventory).toEqual({ [red.json().items[0]]: 1 });
    expect(red.json().view.rooms.find((r: { id: string }) => r.id === chest).chest).toEqual({ emptied: true });
    expect((await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p1 })).json()).toEqual({ error: 'your team has emptied this chest' });

    const before = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p3 });
    expect(before.json().view.rooms.find((r: { id: string }) => r.id === chest).chest).toEqual({ emptied: false });
    const green = await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p3 });
    expect(green.statusCode).toBe(200);
    expect(green.json().items).toHaveLength(1);
    expect(green.json().view.rooms.find((r: { id: string }) => r.id === chest).chest).toEqual({ emptied: true });

    await place(redTeamId, first, { inventory: { [door.key]: 1 } });
    expect((await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p1 })).json()).toEqual({ error: 'no chest here' });
  });

  it('uses a key to open a locked door for this team only, then allows the move', async () => {
    await place(redTeamId, door.from, { inventory: { [door.key]: 1 } });
    await place(greenTeamId, door.from);
    const locked = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(locked.json().view.state.moves).toContainEqual({ to: door.to, blocked: 'locked', door: door.key });

    expect((await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p3, payload: { to: door.to } })).json()).toEqual({ error: `needs ${door.key}` });

    const used = await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p1, payload: { to: door.to } });
    expect(used.statusCode).toBe(200);
    expect(used.json().view.state.inventory).toEqual({ [door.key]: 0 });
    expect(used.json().view.edges.find((e: { door?: unknown }) => e.door).door).toEqual({ key: door.key, open: true });
    expect((await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p1, payload: { to: door.to } })).json()).toEqual({ error: 'door already open' });
    const plain = openNeighbour(placeholderBoard, door.from);
    expect((await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p1, payload: { to: plain } })).json()).toEqual({ error: 'no door there' });

    const moved = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: door.to } });
    expect(moved.json().view.state.currentRoom).toBe(door.to);
    // Green's door is still locked: doors open per team
    const greenView = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p3 });
    expect(greenView.json().view.state.moves).toContainEqual({ to: door.to, blocked: 'locked', door: door.key });
  });

  it('refuses a move sent with an old rev as stale (409) and still accepts one without a rev (sys-16)', async () => {
    await place(redTeamId, start, { visited: [start] });
    const seen = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 })).json().view.state.rev as number;
    const stale = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: first, rev: seen + 7 } });
    expect(stale.statusCode).toBe(409);
    expect(stale.json()).toEqual({ error: 'stale' });
    const fresh = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: first, rev: seen } });
    expect(fresh.statusCode).toBe(200);
    expect(fresh.json().view.state.rev).toBe(seen + 1);
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: start } })).statusCode).not.toBe(409);
  });

  it('uses items through /api/game/use-item: 400 for an item you do not hold, a key opens its door and nudges with the team (sys-04)', async () => {
    await place(redTeamId, door.from, { inventory: { [door.key]: 1 } });
    const none = await app.inject({ method: 'POST', url: '/api/game/use-item', cookies: cookies.p1, payload: { item: 'blood-contract' } });
    expect(none.statusCode).toBe(400);
    expect(none.json()).toEqual({ error: 'pick a team and a task' }); // contract-02: the Blood Contract is usable now and asks for its target
    const missing = await app.inject({ method: 'POST', url: '/api/game/use-item', cookies: cookies.p1, payload: { item: 'null-shard', target: { to: door.to } } });
    expect(missing.statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 })).json().view.state.inventory).toEqual({ [door.key]: 1 });

    const sent: unknown[] = [];
    const broadcast = app.live.broadcast.bind(app.live);
    app.live.broadcast = (msg) => (sent.push(msg), broadcast(msg));
    try {
      const used = await app.inject({ method: 'POST', url: '/api/game/use-item', cookies: cookies.p1, payload: { item: door.key, target: { to: door.to } } });
      expect(used.statusCode).toBe(200);
      expect(used.json()).toMatchObject({ outcome: 'applied', view: { state: { inventory: { [door.key]: 0 } } } });
    } finally {
      app.live.broadcast = broadcast;
    }
    expect(sent).toEqual([{ type: 'update', eventId, teams: [redTeamId] }]);
    const rows = await handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.teamId, redTeamId));
    expect(rows.at(-1)).toMatchObject({ item: door.key, outcome: 'applied' });
    expect(rows.at(-1)!.userId).not.toBeNull(); // the member who used it (sys-16)
  });

  it('teleports from the teleport room to the boss room, one way; refuses anywhere else (boss-teleport-01)', async () => {
    const lab = placeholderBoard.labyrinths[0]!;
    const tp = Object.values(placeholderBoard.rooms).find((r) => r.labyrinth === lab.id && r.kind === 'teleport')!;
    await place(redTeamId, first);
    expect((await app.inject({ method: 'POST', url: '/api/game/teleport', cookies: cookies.p1 })).json()).toEqual({ error: 'no teleport here' });
    await place(redTeamId, tp.id);
    const here = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(here.json().view.state.moves).toContainEqual({ to: lab.boss, teleport: true });
    expect(here.json().view.rooms.some((r: { id: string }) => r.id === lab.boss)).toBe(false); // blacked out until reached
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: lab.boss } })).json()).toEqual({ error: 'use-teleport' });
    const went = await app.inject({ method: 'POST', url: '/api/game/teleport', cookies: cookies.p1 });
    expect(went.statusCode).toBe(200);
    expect(went.json().view.state.currentRoom).toBe(lab.boss);
    expect(went.json().view.state.moves.map((m: { to: string }) => m.to)).toEqual([placeholderBoard.labyrinths[1]!.entry]); // no way back
  });

  it("ignores any team id a client tries to smuggle in: actions always hit the caller's own team", async () => {
    await place(redTeamId, door.from, { inventory: { [door.key]: 1 } });
    await place(greenTeamId, door.from);
    const forged = await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p3, payload: { to: door.to, teamId: redTeamId } });
    expect(forged.statusCode).toBe(400);
    const redView = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(redView.json().view.state.inventory).toEqual({ [door.key]: 1 });
  });
});
