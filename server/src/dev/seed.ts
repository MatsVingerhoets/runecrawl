/**
 * Dev helper: `npm run seed:dev -w server`
 * Creates (or reuses) a running event on the placeholder board with one team per existing user,
 * so the board can be played before the admin panel exists. Safe to re-run.
 */
import { eq } from 'drizzle-orm';
import { initDb, schema } from '../db/index.js';
import { placeholderBoard } from '../game/boards/placeholder.js';

const handle = await initDb();
if (!handle) throw new Error('DATABASE_* not set');
const { db } = handle;

let event = await db.query.events.findFirst({ where: eq(schema.events.status, 'running') });
if (!event) {
  [event] = await db.insert(schema.events).values({ name: 'Dev event', boardId: placeholderBoard.id, status: 'running', startsAt: new Date() }).returning();
  console.log('created running event', event!.id);
} else console.log('reusing running event', event.id);

const colors = ['#e63946', '#2a9d8f', '#e9c46a', '#8338ec'];
const users = await db.select().from(schema.users);
const members = await db.select().from(schema.teamMembers);
let n = (await db.select().from(schema.teams).where(eq(schema.teams.eventId, event!.id))).length;
for (const u of users) {
  if (members.some((m) => m.userId === u.id)) continue;
  const [team] = await db.insert(schema.teams).values({ eventId: event!.id, name: `Team ${u.username}`, color: colors[n++ % colors.length]! }).returning();
  await db.insert(schema.teamMembers).values({ teamId: team!.id, userId: u.id });
  console.log(`added ${u.username} to new team ${team!.name}`);
}
await handle.close();
