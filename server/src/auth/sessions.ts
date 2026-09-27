import { randomBytes } from 'node:crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import { schema, type Db } from '../db/index.js';
import type { Identity } from './provider.js';
import { isAdmin } from './roles.js';

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** How often the sliding expiry is written back (avoid a write per request). */
const TOUCH_INTERVAL_MS = 60 * 60 * 1000;

export interface AuthContext {
  sessionId: string;
  userId: string;
  username: string;
  displayName: string | null;
  rsn: string | null;
  roles: string[];
  isAdmin: boolean;
  dinkToken: string;
}

/** Upserts the user by Keycloak sub (anyone in the realm with the player role is invited) and opens a session. */
export async function createSession(db: Db, identity: Identity): Promise<string> {
  const now = new Date();
  const [user] = await db
    .insert(schema.users)
    .values({
      keycloakSub: identity.sub,
      username: identity.username,
      displayName: identity.displayName,
      isAdmin: isAdmin(identity.roles),
      lastLoginAt: now,
    })
    .onConflictDoUpdate({
      target: schema.users.keycloakSub,
      set: { username: identity.username, displayName: identity.displayName, isAdmin: isAdmin(identity.roles), lastLoginAt: now },
    })
    .returning({ id: schema.users.id });

  const id = randomBytes(32).toString('base64url');
  await db.insert(schema.sessions).values({
    id,
    userId: user!.id,
    roles: identity.roles,
    idToken: identity.idToken,
    keycloakSessionId: identity.keycloakSessionId,
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
  });
  return id;
}

export async function resolveSession(db: Db, sessionId: string): Promise<AuthContext | null> {
  const now = new Date();
  const rows = await db
    .select({ session: schema.sessions, user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, sessionId), gt(schema.sessions.expiresAt, now)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;

  if (now.getTime() - row.session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
    await db
      .update(schema.sessions)
      .set({ lastSeenAt: now, expiresAt: new Date(now.getTime() + SESSION_TTL_MS) })
      .where(eq(schema.sessions.id, sessionId));
  }
  return {
    sessionId,
    userId: row.user.id,
    username: row.user.username,
    displayName: row.user.displayName,
    rsn: row.user.rsn,
    dinkToken: row.user.dinkToken,
    roles: row.session.roles,
    isAdmin: isAdmin(row.session.roles),
  };
}

export async function deleteSession(db: Db, sessionId: string): Promise<string | null> {
  const [row] = await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionId)).returning({ idToken: schema.sessions.idToken });
  return row?.idToken ?? null;
}

export async function purgeExpiredSessions(db: Db): Promise<void> {
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));
}
