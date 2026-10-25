/**
 * Dev helper: `npm run reset:dev -w server -- <username> [--yes]`
 * Puts a user's team in the running event back at the start: its game state (position, cleared rooms, inventory, …) and
 * everything it did in that event (chest openings, drops, item events, rewards, CA completions, boss clears). Without
 * `--yes` it only prints what it would remove. The team, its name / colour and its members stay.
 */
import { and, eq } from 'drizzle-orm';
import { initDb, schema } from '../db/index.js';

const [username, flag] = process.argv.slice(2);
if (!username) throw new Error('usage: reset:dev <username> [--yes]');
const handle = await initDb();
if (!handle) throw new Error('DATABASE_* not set');
const { db } = handle;

const event = await db.query.events.findFirst({ where: eq(schema.events.status, 'running') });
const user = await db.query.users.findFirst({ where: eq(schema.users.username, username) });
if (!event || !user) throw new Error(!event ? 'no running event' : `unknown user ${username}`);
const [row] = await db
  .select({ team: schema.teams })
  .from(schema.teamMembers)
  .innerJoin(schema.teams, eq(schema.teams.id, schema.teamMembers.teamId))
  .where(and(eq(schema.teamMembers.userId, user.id), eq(schema.teams.eventId, event.id)));
if (!row) throw new Error(`${username} is not on a team in the running event`);
const team = row.team;

const tables = {
  team_state: [schema.teamState, eq(schema.teamState.teamId, team.id)],
  chest_openings: [schema.chestOpenings, and(eq(schema.chestOpenings.eventId, event.id), eq(schema.chestOpenings.teamId, team.id))],
  drops: [schema.drops, and(eq(schema.drops.eventId, event.id), eq(schema.drops.teamId, team.id))],
  item_events: [schema.itemEvents, and(eq(schema.itemEvents.eventId, event.id), eq(schema.itemEvents.teamId, team.id))],
  reward_log: [schema.rewardLog, and(eq(schema.rewardLog.eventId, event.id), eq(schema.rewardLog.teamId, team.id))],
  ca_completions: [schema.caCompletions, and(eq(schema.caCompletions.eventId, event.id), eq(schema.caCompletions.teamId, team.id))],
  boss_clears: [schema.bossClears, and(eq(schema.bossClears.eventId, event.id), eq(schema.bossClears.teamId, team.id))],
} as const;

console.log(`event "${event.name}" — ${username}'s team "${team.name}" (${team.id})`);
await db.transaction(async (tx) => {
  for (const [name, [table, where]] of Object.entries(tables)) {
    const rows = await tx.select().from(table).where(where);
    console.log(`  ${name}: ${rows.length}`);
    if (flag === '--yes' && rows.length) await tx.delete(table).where(where);
  }
});
console.log(flag === '--yes' ? 'reset: the team starts fresh on its next load' : 'dry run — add --yes to remove these');
await handle.close();
