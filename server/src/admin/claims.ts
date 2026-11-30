import path from 'node:path';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { caById, killItem, releaseHall, type ClaimKind } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import { claimStillPending, recordLoot } from '../dink/service.js';
import { recordCaCompletion } from '../game/ca/service.js';
import { dataDir } from '../game/claims.js';
import { getBoard } from '../game/boards/index.js';
import { rulesFor } from '../game/rules.js';
import { withTeamStates, type GameContext } from '../game/service.js';
import { AdminError } from './service.js';

/**
 * manual-upload-review (owner 2026-11-28): the admin's side of screenshot claims. Accept counts the claim through the
 * same paths as Dink (`recordLoot` for an item or a kill, `recordCaCompletion` for a CA); reject marks it `rejected`
 * and nothing counts — the owner tells the team himself. Both are re-checked under the team lock, so two admins at
 * once cannot both win. Works from a phone (the page is `/admin/claims`).
 */

interface StoredClaim { kind: ClaimKind; name: string; quantity: number; day: string | null }

export interface AdminClaim {
  id: string;
  team: { id: string; name: string; color: string };
  player: string | null;
  kind: ClaimKind;
  /** The claim as the admin reads it (a CA by its OSRS name). */
  label: string;
  quantity: number;
  room: string;
  at: string;
  /** The player's own day when they sent it, and that day's password (null when the event has none for it). */
  day: string;
  password: string | null;
  image: string | null;
}

const storedClaim = (raw: unknown): StoredClaim | null => ((raw as { claim?: StoredClaim } | null)?.claim ?? null);

export function claimText(kind: ClaimKind, name: string): string {
  return kind === 'ca' ? `Combat Achievement: ${caById(name)?.name ?? name}` : kind === 'kill' ? `${name} kill` : name;
}

/** The current event's pending claims, oldest first (the order they were sent). */
export async function listClaims(db: Db, eventId: string): Promise<AdminClaim[]> {
  const rows = await db
    .select({ drop: schema.drops, team: schema.teams, user: schema.users, upload: schema.uploads })
    .from(schema.drops)
    .innerJoin(schema.teams, eq(schema.teams.id, schema.drops.teamId))
    .leftJoin(schema.users, eq(schema.users.id, schema.drops.userId))
    .leftJoin(schema.uploads, eq(schema.uploads.dropId, schema.drops.id))
    .where(and(eq(schema.drops.eventId, eventId), eq(schema.drops.source, 'manual'), eq(schema.drops.status, 'pending')))
    .orderBy(asc(schema.drops.createdAt));
  if (!rows.length) return [];
  const event = (await db.query.events.findFirst({ where: eq(schema.events.id, eventId) }))!;
  const board = getBoard(event.boardId, rulesFor(event));
  const days = rows.map((r) => storedClaim(r.drop.raw)?.day ?? r.drop.createdAt.toISOString().slice(0, 10));
  const pw = await db.select().from(schema.eventPasswords).where(and(eq(schema.eventPasswords.eventId, eventId), inArray(schema.eventPasswords.day, [...new Set(days)])));
  return rows.map(({ drop, team, user, upload }, i) => {
    const c = storedClaim(drop.raw);
    const kind = c?.kind ?? 'item', name = c?.name ?? drop.itemName;
    return {
      id: drop.id,
      team: { id: team.id, name: team.name, color: team.color },
      player: user ? user.rsn ?? user.displayName ?? user.username : null,
      kind,
      label: claimText(kind, name),
      quantity: drop.quantity,
      room: board.rooms[drop.tileId]?.name ?? drop.tileId,
      at: drop.createdAt.toISOString(),
      day: days[i]!,
      password: pw.find((p) => p.day === days[i])?.password ?? null,
      image: upload ? `/api/admin/claims/${drop.id}/image` : null,
    };
  });
}

/** How many claims wait in the current event (the count on the Admin link). */
export async function pendingClaimCount(db: Db, eventId: string): Promise<number> {
  const rows = await db
    .select({ id: schema.drops.id })
    .from(schema.drops)
    .where(and(eq(schema.drops.eventId, eventId), eq(schema.drops.source, 'manual'), eq(schema.drops.status, 'pending')));
  return rows.length;
}

async function pendingRow(db: Db, id: string) {
  const drop = await db.query.drops.findFirst({ where: eq(schema.drops.id, id) });
  if (!drop || drop.source !== 'manual') throw new AdminError('unknown claim', 404);
  if (drop.status !== 'pending') throw new AdminError('already-checked', 409);
  return drop;
}

export interface AcceptOutcome {
  eventId: string;
  teamId: string;
  claim: string;
  /** False when nothing wants it any more (the room was cleared meanwhile, the CA already counted): the claim ends `ignored`. */
  counted: boolean;
  roomDone: boolean;
}

/** Accepts one claim: it counts exactly like the Dink message that went missing. */
export async function acceptClaim(db: Db, id: string, adminId: string): Promise<AcceptOutcome> {
  const drop = await pendingRow(db, id);
  const event = (await db.query.events.findFirst({ where: eq(schema.events.id, drop.eventId) }))!;
  const team = (await db.query.teams.findFirst({ where: eq(schema.teams.id, drop.teamId) }))!;
  const rules = rulesFor(event);
  const ctx: GameContext = { event, team, rules, board: getBoard(event.boardId, rules) };
  const c = storedClaim(drop.raw) ?? { kind: 'item' as const, name: drop.itemName, quantity: drop.quantity, day: null };
  const userId = drop.userId ?? adminId;
  const raw = { claimOf: drop.id, acceptedBy: adminId };
  const claim = claimText(c.kind, c.name);
  if (c.kind === 'ca') {
    const r = await recordCaCompletion(db, ctx, userId, null, raw, null, { id: drop.id, caId: c.name, at: drop.createdAt, room: drop.tileId });
    if (r.gone) throw new AdminError('already-checked', 409);
    return { eventId: event.id, teamId: team.id, claim, counted: r.counted.length > 0, roomDone: false };
  }
  const unit = c.kind === 'kill' ? killItem(c.name) : c.name;
  const r = await recordLoot(db, ctx, userId, { type: 'LOOT', playerName: '', source: null, items: [{ name: unit, quantity: c.kind === 'kill' ? 1 : drop.quantity, id: null, priceEach: null }] }, raw, null, undefined, { id: drop.id });
  if (r.gone) throw new AdminError('already-checked', 409);
  return { eventId: event.id, teamId: team.id, claim, counted: r.counted.length > 0, roomDone: r.roomDone };
}

/** Rejects one claim: nothing counts; the owner tells the team himself (the game shows no reason). */
export async function rejectClaim(db: Db, id: string): Promise<{ eventId: string; teamId: string; claim: string }> {
  const drop = await pendingRow(db, id);
  const event = (await db.query.events.findFirst({ where: eq(schema.events.id, drop.eventId) }))!;
  const board = getBoard(event.boardId, rulesFor(event));
  // under the team lock: an accept at the same moment cannot also win, and a Hall trial it held open is let go
  const r = await withTeamStates(db, board, [drop.teamId], async ({ tx, get, set }) => {
    if (!(await claimStillPending(tx, id))) return { ok: false, reason: 'already-checked' };
    await tx.update(schema.drops).set({ status: 'rejected', resolvedAt: new Date() }).where(eq(schema.drops.id, id));
    const before = get(drop.teamId), after = releaseHall(board, before, drop.tileId, id, new Date());
    if (after !== before) set(drop.teamId, after);
    return { ok: true, value: null };
  }, undefined, { event, rules: rulesFor(event) }); // a trial that ends here puts the team back: its open offers settle like any move
  if (!r.ok) throw new AdminError(r.reason, 409);
  const c = storedClaim(drop.raw);
  return { eventId: drop.eventId, teamId: drop.teamId, claim: claimText(c?.kind ?? 'item', c?.name ?? drop.itemName) };
}

/** The claim's screenshot on disk (admins only); the path never leaves the data dir. */
export async function claimImage(db: Db, id: string): Promise<{ file: string; mime: string } | null> {
  const [up] = await db.select().from(schema.uploads).where(eq(schema.uploads.dropId, id)).orderBy(desc(schema.uploads.createdAt)).limit(1);
  if (!up) return null;
  const root = path.resolve(dataDir()), file = path.resolve(root, up.path);
  if (!file.startsWith(root + path.sep)) return null;
  return { file, mime: up.mimeType };
}
