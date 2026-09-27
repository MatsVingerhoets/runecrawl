import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { RsnLockedError } from './rsn.js';
import { setRsn } from './service.js';

// Integration test: runs only where DATABASE_* is present (dev workspace), skipped in CI.
const handle: DbHandle | null = await initDb();

describe.skipIf(!handle)('setRsn against the database', () => {
  const db = () => handle!.db;
  const sub = `test-${crypto.randomUUID()}`;
  let userId = '';
  let eventId = '';
  let pausedEvents: string[] = [];

  beforeAll(async () => {
    // pause any other running event (e.g. the dev seed) for this file; restored in afterAll
    pausedEvents = (await db().update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    const [u] = await db().insert(schema.users).values({ keycloakSub: sub, username: 'tester' }).returning();
    userId = u!.id;
    const [e] = await db()
      .insert(schema.events)
      .values({ name: 'test event', boardId: 'placeholder', status: 'draft' })
      .returning();
    eventId = e!.id;
  });

  afterAll(async () => {
    // restore first: nothing below may leave the dev event paused if a step throws
    for (const id of pausedEvents) await db().update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    if (eventId) await db().delete(schema.events).where(eq(schema.events.id, eventId));
    if (userId) await db().delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  it('updates the RSN while no event is running', async () => {
    await setRsn(db(), userId, 'Zezima');
    const u = await db().query.users.findFirst({ where: eq(schema.users.id, userId) });
    expect(u?.rsn).toBe('Zezima');
  });

  it('rejects the change while an event is running', async () => {
    await db().update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, eventId));
    await expect(setRsn(db(), userId, 'Lynx Titan')).rejects.toBeInstanceOf(RsnLockedError);
    const u = await db().query.users.findFirst({ where: eq(schema.users.id, userId) });
    expect(u?.rsn).toBe('Zezima');
  });
});
