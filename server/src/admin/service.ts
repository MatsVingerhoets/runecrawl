import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import { ACTIVITIES, CA_REGISTRY, caEnabled, DEFAULT_RULES, effectiveTask, normalizeState, RELICS, resolveEventRules, reverseUnit, RulesError, taskComplete, validateBoard, validateRules, withdrawRoomRewards, type EventRules, type RulesOverride, type TeamState, type Tracker } from '@runecrawl/shared';
import { grantRoomRewards, voidBossClear } from '../game/rewardLog.js';
import { schema, type Db } from '../db/index.js';
import { recentDink } from '../dink/log.js';
import { boardShape, getBoard } from '../game/boards/index.js';
import { placeholderBoard } from '../game/boards/placeholder.js';
import { withTeamStates } from '../game/service.js';
import { setRsn } from '../users/service.js';

export const MAX_TEAMS = 4;
export const MAX_TEAM_SIZE = 4; // owner 2026-10-29: 4-player teams (was 3)

export class AdminError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

export async function logAdmin(db: Db, adminUserId: string, action: string, details: Record<string, unknown> = {}): Promise<void> {
  await db.insert(schema.adminLog).values({ adminUserId, action, details });
}

/** The event being prepared or played (at most one that is not finished). */
export async function currentEvent(db: Db) {
  return db.query.events.findFirst({ where: ne(schema.events.status, 'finished'), orderBy: desc(schema.events.createdAt) });
}

export async function overview(db: Db) {
  const event = await currentEvent(db);
  const users = await db.select().from(schema.users).orderBy(schema.users.username);
  const teams = event ? await db.select().from(schema.teams).where(eq(schema.teams.eventId, event.id)).orderBy(schema.teams.createdAt) : [];
  const members = teams.length ? await db.select().from(schema.teamMembers).where(inArray(schema.teamMembers.teamId, teams.map((t) => t.id))) : [];
  const passwords = event ? await db.select().from(schema.eventPasswords).where(eq(schema.eventPasswords.eventId, event.id)).orderBy(schema.eventPasswords.day) : [];
  const drops = event ? await db.select().from(schema.drops).where(and(eq(schema.drops.eventId, event.id), inArray(schema.drops.status, ['counted', 'pending', 'rejected', 'undone']))).orderBy(desc(schema.drops.createdAt)).limit(50) : []; // 'ignored' rows only guard the Forager's Pouch against Dink retries, not the admin's
  const states = teams.length ? await db.select().from(schema.teamState).where(inArray(schema.teamState.teamId, teams.map((t) => t.id))) : [];
  const board = event ? getBoard(event.boardId, rulesProblems(event.rules).length ? DEFAULT_RULES : resolveEventRules(event.rules)) : placeholderBoard;
  return {
    event,
    users: users.map((u) => ({ id: u.id, username: u.username, displayName: u.displayName, rsn: u.rsn, isAdmin: u.isAdmin, lastLoginAt: u.lastLoginAt })),
    teams: teams.map((t) => ({
      ...t,
      members: members.filter((m) => m.teamId === t.id).map((m) => m.userId),
      state: states.find((s) => s.teamId === t.id)?.state ?? null,
    })),
    passwords: passwords.map((p) => ({ day: p.day, password: p.password })),
    drops,
    /** Debug (owner 2026-11-17): the newest Dink messages as received, with the answer each got. */
    dink: await recentDink(db),
    /** Admins see the whole board: needed to fix positions. Never reuse this shape for players. */
    board: { id: board.id, rooms: Object.values(board.rooms).map((r) => ({ id: r.id, name: r.name, labyrinth: r.labyrinth, kind: r.kind })) },
    limits: { maxTeams: MAX_TEAMS, maxTeamSize: MAX_TEAM_SIZE },
  };
}

export async function updateUserRsn(db: Db, userId: string, rsn: string | null): Promise<void> {
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user) throw new AdminError('unknown user', 404);
  const clean = rsn?.trim() || null;
  if (clean && clean.length > 12) throw new AdminError('RSN is at most 12 characters');
  try {
    await setRsn(db, userId, clean);
  } catch (err) {
    throw new AdminError((err as Error).message, 409);
  }
}

export async function createEvent(db: Db, input: { name?: string; boardId?: string }) {
  if (await currentEvent(db)) throw new AdminError('an event is already being prepared or played', 409);
  const name = input.name?.trim();
  if (!name) throw new AdminError('name is required');
  const boardId = input.boardId ?? placeholderBoard.id;
  getBoard(boardId); // throws on unknown board
  const [event] = await db.insert(schema.events).values({ name, boardId, status: 'draft' }).returning();
  return event!;
}

export async function updateEvent(db: Db, eventId: string, patch: { name?: string; startsAt?: string | null; endsAt?: string | null; status?: 'running' | 'finished' }) {
  const event = await db.query.events.findFirst({ where: eq(schema.events.id, eventId) });
  if (!event) throw new AdminError('unknown event', 404);
  const set: Partial<typeof schema.events.$inferInsert> = {};
  if (patch.name !== undefined) {
    if (!patch.name.trim()) throw new AdminError('name is required');
    set.name = patch.name.trim();
  }
  const date = (v: string | null | undefined) => (v ? new Date(v) : null);
  if (patch.startsAt !== undefined) set.startsAt = date(patch.startsAt);
  if (patch.endsAt !== undefined) set.endsAt = date(patch.endsAt);
  if (patch.status !== undefined) {
    if (patch.status === 'running') {
      if (event.status !== 'draft') throw new AdminError('only a draft event can be started', 409);
      const teams = await db.select().from(schema.teams).where(eq(schema.teams.eventId, eventId));
      if (teams.length === 0) throw new AdminError('add at least one team before starting', 409);
      const bad = rulesProblems(event.rules);
      if (bad.length) throw new AdminError(`fix the event rules before starting: ${bad.join('; ')}`, 409);
      set.status = 'running';
      if (!event.startsAt && patch.startsAt === undefined) set.startsAt = new Date();
    } else if (patch.status === 'finished') {
      if (event.status !== 'running') throw new AdminError('only a running event can be finished', 409);
      set.status = 'finished';
      if (!event.endsAt && patch.endsAt === undefined) set.endsAt = new Date();
    }
  }
  const [updated] = await db.update(schema.events).set(set).where(eq(schema.events.id, eventId)).returning();
  return updated!;
}

const rulesProblems = (override: unknown): string[] => {
  try {
    resolveEventRules(override);
    return [];
  } catch (err) {
    if (err instanceof RulesError) return err.errors;
    throw err;
  }
};

/** Stored overrides, the effective rules and the defaults side by side (sys-01). Invalid stored rules are reported, not thrown. */
export async function eventRules(db: Db, eventId: string): Promise<{ override: RulesOverride; effective: EventRules | null; defaults: EventRules; errors: string[] }> {
  const event = await db.query.events.findFirst({ where: eq(schema.events.id, eventId) });
  if (!event) throw new AdminError('unknown event', 404);
  const errors = rulesProblems(event.rules);
  return { override: event.rules, effective: errors.length ? null : resolveEventRules(event.rules), defaults: DEFAULT_RULES, errors };
}

/** The Combat Achievement registry with each CA's enabled state for this event (ca-01, read-only). */
export async function eventCas(db: Db, eventId: string) {
  const event = await db.query.events.findFirst({ where: eq(schema.events.id, eventId) });
  if (!event) throw new AdminError('unknown event', 404);
  const rules = rulesProblems(event.rules).length ? DEFAULT_RULES : resolveEventRules(event.rules);
  const activity = (id: string) => ACTIVITIES.find((a) => a.id === id)?.name ?? id;
  // ca-03: every completion this event recorded, newest first, with who and which team
  const completions = await db
    .select({ id: schema.caCompletions.id, caId: schema.caCompletions.caId, source: schema.caCompletions.source, status: schema.caCompletions.status, at: schema.caCompletions.createdAt, team: schema.teams.name, player: schema.users.username })
    .from(schema.caCompletions)
    .innerJoin(schema.teams, eq(schema.teams.id, schema.caCompletions.teamId))
    .leftJoin(schema.users, eq(schema.users.id, schema.caCompletions.userId))
    .where(eq(schema.caCompletions.eventId, eventId))
    .orderBy(desc(schema.caCompletions.createdAt));
  return { cas: CA_REGISTRY.map((d) => ({ ...d, activityName: activity(d.activity), enabledHere: caEnabled(rules, d) })), completions };
}

/** Admin undo of a CA completion (ca-03): the row stays, marked `undone`. What a completion grants is undone by its feature (ca-04 …). */
export async function undoCaCompletion(db: Db, id: string) {
  const row = await db.query.caCompletions.findFirst({ where: eq(schema.caCompletions.id, id) });
  if (!row) throw new AdminError('unknown completion', 404);
  if (row.status === 'undone') throw new AdminError('already undone', 409);
  const [done] = await db.update(schema.caCompletions).set({ status: 'undone', undoneAt: new Date() }).where(eq(schema.caCompletions.id, id)).returning();
  return done!;
}

/** Replaces the event's overrides. Invalid input is rejected whole (400) and the stored rules stay as they were. */
export async function setEventRules(db: Db, eventId: string, override: unknown): Promise<EventRules> {
  const event = await db.query.events.findFirst({ where: eq(schema.events.id, eventId) });
  if (!event) throw new AdminError('unknown event', 404);
  if (typeof override !== 'object' || override === null || Array.isArray(override)) throw new AdminError('rules must be a JSON object');
  const shape = validateRules(override, { partial: true });
  const errors = shape.length ? shape : rulesProblems(override);
  if (errors.length) throw new AdminError(errors.join('; '));
  const next = resolveEventRules(override);
  // room-types-02: room / crypt rules shape the board; a running event keeps the board its teams stand on
  if (event.status === 'running' && boardShape(next) !== boardShape(resolveEventRules(event.rules))) {
    throw new AdminError('room, crypt and CA rules shape the board: they cannot change while the event is running', 409);
  }
  const check = validateBoard(getBoard(event.boardId, next));
  if (!check.ok) throw new AdminError(`these rules generate a broken board: ${check.problems.slice(0, 3).join('; ')}`);
  await db.update(schema.events).set({ rules: override as RulesOverride }).where(eq(schema.events.id, eventId));
  return next;
}

export async function setPassword(db: Db, eventId: string, day: string, password: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new AdminError('day must be YYYY-MM-DD');
  if (!password.trim()) throw new AdminError('password is required');
  await db
    .insert(schema.eventPasswords)
    .values({ eventId, day, password: password.trim() })
    .onConflictDoUpdate({ target: [schema.eventPasswords.eventId, schema.eventPasswords.day], set: { password: password.trim() } });
}

export async function createTeam(db: Db, eventId: string, input: { name?: string; color?: string }) {
  const event = await db.query.events.findFirst({ where: eq(schema.events.id, eventId) });
  if (!event) throw new AdminError('unknown event', 404);
  const name = input.name?.trim();
  if (!name) throw new AdminError('name is required');
  const color = input.color && /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : '#888888';
  const existing = await db.select().from(schema.teams).where(eq(schema.teams.eventId, eventId));
  if (existing.length >= MAX_TEAMS) throw new AdminError(`at most ${MAX_TEAMS} teams`, 409);
  if (existing.some((t) => t.name.toLowerCase() === name.toLowerCase())) throw new AdminError('team name already used', 409);
  const [team] = await db.insert(schema.teams).values({ eventId, name, color }).returning();
  return team!;
}

export async function deleteTeam(db: Db, teamId: string) {
  const team = await db.query.teams.findFirst({ where: eq(schema.teams.id, teamId) });
  if (!team) throw new AdminError('unknown team', 404);
  const event = (await db.query.events.findFirst({ where: eq(schema.events.id, team.eventId) }))!;
  if (event.status !== 'draft') throw new AdminError('teams can only be removed before the event starts', 409);
  await db.delete(schema.teams).where(eq(schema.teams.id, teamId));
}

export async function addMember(db: Db, teamId: string, userId: string) {
  const team = await db.query.teams.findFirst({ where: eq(schema.teams.id, teamId) });
  if (!team) throw new AdminError('unknown team', 404);
  if (!(await db.query.users.findFirst({ where: eq(schema.users.id, userId) }))) throw new AdminError('unknown user', 404);
  const teams = await db.select({ id: schema.teams.id }).from(schema.teams).where(eq(schema.teams.eventId, team.eventId));
  const memberships = await db
    .select()
    .from(schema.teamMembers)
    .where(inArray(schema.teamMembers.teamId, teams.map((t) => t.id)));
  if (memberships.some((m) => m.userId === userId)) throw new AdminError('user is already on a team in this event', 409);
  if (memberships.filter((m) => m.teamId === teamId).length >= MAX_TEAM_SIZE) throw new AdminError(`a team has at most ${MAX_TEAM_SIZE} players`, 409);
  await db.insert(schema.teamMembers).values({ teamId, userId });
}

export async function removeMember(db: Db, teamId: string, userId: string) {
  await db.delete(schema.teamMembers).where(and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, userId)));
}

/**
 * Lifts a team's Blood Contract (contract-03): its dungeon tasks are open again with the progress they had, exactly as
 * when the contract is fulfilled. Logged as a `blood-contract` item event (`detail.cleared`) so both teams read it.
 */
export async function clearContract(db: Db, teamId: string) {
  const team = await db.query.teams.findFirst({ where: eq(schema.teams.id, teamId) });
  if (!team) throw new AdminError('unknown team', 404);
  const event = (await db.query.events.findFirst({ where: eq(schema.events.id, team.eventId) }))!;
  const board = getBoard(event.boardId, resolveEventRules(event.rules));
  const r = await withTeamStates<{ title: string; taskId: string | null; by: string }>(db, board, [teamId], async ({ tx, get, set }) => {
    const state = get(teamId);
    if (!state.contract) return { ok: false, reason: 'this team is under no Blood Contract' };
    const { contract } = state;
    set(teamId, { ...state, contract: null });
    const by = /^[0-9a-f-]{36}$/i.test(contract.by) ? contract.by : null;
    await tx.insert(schema.itemEvents).values({ eventId: event.id, teamId, userId: null, item: 'blood-contract', target: {}, targetTeamId: by, outcome: 'applied', detail: { cleared: true, title: contract.task.title, task: contract.taskId ?? null } });
    return { ok: true, value: { title: contract.task.title, taskId: contract.taskId ?? null, by: contract.by } };
  });
  if (!r.ok) throw new AdminError(r.reason, 409);
  return { eventId: event.id, teamId, ...r.value };
}

/** Marks a drop undone and recomputes the team's progress if it concerns the room they are in. One transaction. */
/**
 * Reverses one counted drop — exactly the tracker it advanced (sys-10). A room drop recomputes the room from the drops
 * still counted there (against the task as the team faces it); encounter / contract drops take their units back off
 * that tracker's progress; a CA bonus drops the room's bonus mark.
 */
export async function undoDrop(db: Db, dropId: string) {
  const drop = await db.query.drops.findFirst({ where: eq(schema.drops.id, dropId) });
  if (!drop) throw new AdminError('unknown drop', 404);
  if (drop.status !== 'counted') throw new AdminError(`drop is ${drop.status}`, 409);
  if (drop.source === 'manual' && drop.itemName.startsWith('ca:')) throw new AdminError('an accepted CA claim is undone from the Combat Achievements list', 409);
  const event = (await db.query.events.findFirst({ where: eq(schema.events.id, drop.eventId) }))!;
  const rules = resolveEventRules(event.rules);
  const board = getBoard(event.boardId, rules);
  const r = await withTeamStates<{ recomputed: boolean; tracker: Tracker | 'trial'; state: TeamState }>(db, board, [drop.teamId], async ({ tx, get, set }) => {
    // re-checked under the team lock: two admins undoing the same drop at once must not both win
    const marked = await tx
      .update(schema.drops)
      .set({ status: 'undone', resolvedAt: new Date() })
      .where(and(eq(schema.drops.id, dropId), eq(schema.drops.status, 'counted')))
      .returning({ id: schema.drops.id });
    if (marked.length === 0) return { ok: false, reason: 'drop is undone' };
    const state = get(drop.teamId);
    if (drop.tracker === 'trial') return { ok: true, value: { recomputed: false, tracker: drop.tracker, state } }; // the Trial Chamber is gone (2026-10-16)
    if (drop.tracker !== 'room') {
      const next = reverseUnit(state, drop.tracker, drop.itemName, drop.quantity, drop.tileId);
      if (next === state) return { ok: true, value: { recomputed: false, tracker: drop.tracker, state } };
      set(drop.teamId, next);
      return { ok: true, value: { recomputed: true, tracker: drop.tracker, state: next } };
    }
    if (state.currentRoom !== drop.tileId) return { ok: true, value: { recomputed: false, tracker: drop.tracker, state } };

    const counted = await tx
      .select()
      .from(schema.drops)
      .where(and(eq(schema.drops.teamId, drop.teamId), eq(schema.drops.tileId, drop.tileId), eq(schema.drops.status, 'counted'), eq(schema.drops.tracker, 'room')));
    const progress: Record<string, number> = {};
    for (const d of counted) {
      const k = d.itemName.trim().toLowerCase();
      progress[k] = (progress[k] ?? 0) + d.quantity;
    }
    const room = board.rooms[drop.tileId]!;
    const done = room.task ? taskComplete(effectiveTask(room.task, state, room.id, rules), progress) : true;
    // boss-reward-01: an undone boss clear keeps its place but is voided; the teams behind it keep theirs
    if (!done && room.kind === 'boss') await voidBossClear(tx, drop.eventId, room.id, drop.teamId);
    const next: TeamState = {
      ...(done ? state : withdrawRoomRewards(state, room.id)), // reward-02: an unanswered offer of a room no longer done is withdrawn
      progress,
      currentRoomDone: done,
      completed: done ? state.completed : state.completed.filter((id) => id !== room.id),
      finished: done ? state.finished : false,
    };
    set(drop.teamId, next);
    return { ok: true, value: { recomputed: true, tracker: drop.tracker, state: next } };
  });
  if (!r.ok) throw new AdminError(r.reason, 409);
  return r.value;
}

/** Admin override of a team's position/state. Everything is validated against the board. */
export async function fixTeamState(db: Db, teamId: string, patch: { currentRoom?: string; currentRoomDone?: boolean; inventory?: Record<string, number>; relics?: string[] }) {
  const team = await db.query.teams.findFirst({ where: eq(schema.teams.id, teamId) });
  if (!team) throw new AdminError('unknown team', 404);
  const event = (await db.query.events.findFirst({ where: eq(schema.events.id, team.eventId) }))!;
  const rules = resolveEventRules(event.rules);
  const board = getBoard(event.boardId, rules);
  const r = await withTeamStates(db, board, [team.id], async ({ tx, get, set }) => {
    const state = get(team.id);
    let next: TeamState = { ...state };
    if (patch.currentRoom !== undefined) {
      const room = board.rooms[patch.currentRoom];
      if (!room) throw new AdminError('unknown room');
      next = {
        ...next,
        previousRoom: next.currentRoom === room.id ? next.previousRoom : next.currentRoom,
        currentRoom: room.id,
        visited: next.visited.includes(room.id) ? next.visited : [...next.visited, room.id],
        progress: {},
        currentRoomDone: !room.task || next.completed.includes(room.id),
      };
    }
    if (patch.currentRoomDone !== undefined) {
      next.currentRoomDone = patch.currentRoomDone;
      const room = board.rooms[next.currentRoom]!;
      if (patch.currentRoomDone && room.task && !next.completed.includes(room.id)) next.completed = [...next.completed, room.id];
      if (!patch.currentRoomDone) next.completed = next.completed.filter((r) => r !== room.id);
    }
    if (patch.inventory !== undefined) {
      const inv: Record<string, number> = {};
      for (const [item, n] of Object.entries(patch.inventory)) {
        if (typeof n !== 'number' || n < 0 || !Number.isInteger(n)) throw new AdminError(`bad quantity for ${item}`);
        if (n > 0) inv[item.trim()] = n;
      }
      next.inventory = inv;
    }
    if (patch.relics !== undefined) {
      // crypt-02: until crypts exist (crypt-04) relics are granted / taken here; the set replaces the team's list
      if (!Array.isArray(patch.relics) || patch.relics.some((r) => !(RELICS as readonly string[]).includes(r))) throw new AdminError(`relics must be a list of ${RELICS.join(', ')}`);
      next.relics = RELICS.filter((r) => patch.relics!.includes(r));
    }
    next = normalizeState(board, next);
    // reward-02: an admin confirming "room done" is a completion like any other — the offer and the key roll follow
    next = (await grantRoomRewards(tx, { event, rules }, board, team.id, state, next)).state;
    set(team.id, next);
    return { ok: true, value: next };
  }, undefined, { event, rules });
  if (!r.ok) throw new AdminError(r.reason);
  return r.value;
}
