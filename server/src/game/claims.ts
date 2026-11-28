import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { checkClaim, claimChoices, claimUnit, type ClaimKind, type PendingClaim } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import { loadState, type GameContext } from './service.js';

/**
 * Screenshot claims (manual-upload-approval, owner 2026-11-28): a player claims a drop, a kill or a Combat Achievement
 * Dink missed, with ONE screenshot showing the day's password in the game chat. The claim is a `drops` row with source
 * `manual` and status `pending` (+ its `uploads` row): it counts for nothing until an admin accepts it
 * (`manual-upload-review`), so the team simply cannot finish that task before then. No rewinds, ever.
 */

/** Where uploads live: the persistent data dir (DAEDALUS_DATA_DIR, `/data`), never the repo or the container. */
export const dataDir = (): string => process.env.DAEDALUS_DATA_DIR || '/data';
export const claimsDir = (eventId: string): string => path.join(dataDir(), 'claims', eventId);

/** The image types a claim may carry, recognised by their first bytes (the client's file name and type are never trusted). */
export function sniffImage(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

/** `YYYY-MM-DD` (UTC) of `d` shifted by `days`. */
const dayOf = (d: Date, days = 0): string => new Date(d.getTime() + days * 86_400_000).toISOString().slice(0, 10);

/** The event's passwords for yesterday, today and tomorrow (UTC): the client shows the one of its own local day. */
export async function passwordsNear(db: Db, ctx: GameContext, now = new Date()): Promise<{ day: string; password: string }[]> {
  const days = [dayOf(now, -1), dayOf(now), dayOf(now, 1)];
  const rows = await db.select().from(schema.eventPasswords).where(and(eq(schema.eventPasswords.eventId, ctx.event.id), inArray(schema.eventPasswords.day, days)));
  return rows.map((r) => ({ day: r.day, password: r.password })).sort((a, b) => a.day.localeCompare(b.day));
}

/** What a pending claim row stores in `raw.claim`. */
interface StoredClaim { kind: ClaimKind; name: string; quantity: number; day: string | null }

/** The team's claims no admin has checked yet, oldest first. */
export async function pendingClaims(db: Db, ctx: GameContext): Promise<PendingClaim[]> {
  const rows = await db
    .select()
    .from(schema.drops)
    .where(and(eq(schema.drops.teamId, ctx.team.id), eq(schema.drops.eventId, ctx.event.id), eq(schema.drops.source, 'manual'), eq(schema.drops.status, 'pending')))
    .orderBy(desc(schema.drops.createdAt));
  return rows.reverse().map((r) => {
    const c = (r.raw as { claim?: StoredClaim } | null)?.claim;
    return { id: r.id, kind: c?.kind ?? 'item', name: c?.name ?? r.itemName, quantity: r.quantity, room: r.tileId, at: r.createdAt.toISOString() };
  });
}

export type ClaimOutcome = { ok: true; claim: PendingClaim } | { ok: false; reason: string };

/**
 * Stores one claim: checked against what the team's active task would count right now (`claimChoices`), the image
 * written under the data dir, then the pending drop + upload rows. Nothing about the team's state changes.
 */
export async function submitClaim(
  db: Db,
  ctx: GameContext,
  userId: string,
  input: { kind?: unknown; name?: unknown; quantity?: unknown; day?: unknown },
  file: { data: Buffer; filename?: string; mimetype?: string } | null,
): Promise<ClaimOutcome> {
  if (!file || file.data.length === 0) return { ok: false, reason: 'no-image' };
  const image = sniffImage(file.data);
  if (!image) return { ok: false, reason: 'not-an-image' };
  const state = await loadState(db, ctx);
  if (state.finished) return { ok: false, reason: 'not-claimable' };
  const claim = checkClaim(claimChoices(ctx.board, state, ctx.rules), input);
  if ('error' in claim) return { ok: false, reason: claim.error };
  const day = typeof input.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.day) ? input.day : null; // the player's own day, for the admin's password check

  const id = randomUUID(), dir = claimsDir(ctx.event.id), file_ = path.join(dir, `${id}.${image.ext}`);
  await mkdir(dir, { recursive: true });
  await writeFile(file_, file.data, { mode: 0o640 });
  try {
    const stored: StoredClaim = { kind: claim.kind, name: claim.name, quantity: claim.quantity, day };
    const now = new Date();
    await db.transaction(async (tx) => {
      await tx.insert(schema.drops).values({
        id,
        eventId: ctx.event.id,
        teamId: ctx.team.id,
        userId,
        tileId: state.currentRoom,
        itemName: claimUnit(claim),
        quantity: claim.quantity,
        source: 'manual',
        status: 'pending',
        // what the browser said about the file: shown to the admin, never used for a decision
        raw: { claim: stored, file: { name: typeof file.filename === 'string' ? file.filename.slice(0, 200) : null, type: file.mimetype ?? null, size: file.data.length } },
        createdAt: now,
      });
      await tx.insert(schema.uploads).values({ dropId: id, userId, path: path.relative(dataDir(), file_), mimeType: image.mime, sizeBytes: file.data.length, createdAt: now });
    });
    return { ok: true, claim: { id, kind: claim.kind, name: claim.name, quantity: claim.quantity, room: state.currentRoom, at: now.toISOString() } };
  } catch (err) {
    await unlink(file_).catch(() => undefined); // no row, no orphan file
    throw err;
  }
}
