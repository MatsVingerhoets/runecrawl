import { eq } from 'drizzle-orm';
import { schema, type Db } from '../db/index.js';
import { canChangeRsn, RsnLockedError } from './rsn.js';

export async function getRunningEvent(db: Db) {
  return db.query.events.findFirst({ where: eq(schema.events.status, 'running') });
}

/** Admin sets a player's RSN; refused while an event is running. */
export async function setRsn(db: Db, userId: string, rsn: string | null): Promise<void> {
  if (!canChangeRsn(await getRunningEvent(db))) throw new RsnLockedError();
  await db.update(schema.users).set({ rsn }).where(eq(schema.users.id, userId));
}
