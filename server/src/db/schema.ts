import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type { PendingReward, RulesOverride, TeamState } from '@runecrawl/shared';
import { randomBytes } from 'node:crypto';

const id = () => uuid('id').primaryKey().defaultRandom();
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

/** Players and admins. Identity comes from Keycloak (sub); RSN is set by the admin. */
export const users = pgTable('users', {
  id: id(),
  keycloakSub: text('keycloak_sub').notNull().unique(),
  username: text('username').notNull(),
  displayName: text('display_name'),
  /** Old School RuneScape name used to match Dink drops. Locked while an event runs. */
  rsn: text('rsn'),
  /** Cached from the last login's Keycloak client roles (`admin`). Authority is the token. */
  isAdmin: boolean('is_admin').notNull().default(false),
  /** Personal secret in the player's Dink webhook URL (Dink cannot send auth headers). */
  dinkToken: text('dink_token')
    .notNull()
    .unique()
    .$defaultFn(() => randomBytes(18).toString('base64url')),
  createdAt: createdAt(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
});

/** Server-side login sessions (BFF): the browser only holds the opaque id. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Keycloak client roles at login time (`user`, `admin`). */
    roles: jsonb('roles').$type<string[]>().notNull().default([]),
    /** Kept only as the `id_token_hint` for Keycloak's end-session endpoint on logout. */
    idToken: text('id_token'),
    keycloakSessionId: text('keycloak_session_id'),
    createdAt: createdAt(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('sessions_user_idx').on(t.userId), index('sessions_expires_idx').on(t.expiresAt)],
);

export const eventStatus = pgEnum('event_status', ['draft', 'running', 'finished']);

/** One event runs at a time. */
export const events = pgTable('events', {
  id: id(),
  name: text('name').notNull(),
  status: eventStatus('status').notNull().default('draft'),
  /** Board definition id (placeholder board until real content exists). */
  boardId: text('board_id').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  /** Overrides of the dev-default rules (sys-01, `shared/src/game/rules.ts`); `{}` = the defaults. */
  rules: jsonb('rules').$type<RulesOverride>().notNull().default({}),
  /** Seed for the server's random rolls (rewards, Null Shards, …), fixed per event so tests and replays are deterministic. */
  seed: integer('seed').notNull().default(sql`floor(random() * 2147483647)::integer`),
  createdAt: createdAt(),
});

/** Daily password that must be visible in manual screenshot uploads. */
export const eventPasswords = pgTable(
  'event_passwords',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    day: date('day').notNull(),
    password: text('password').notNull(),
  },
  (t) => [uniqueIndex('event_passwords_event_day_idx').on(t.eventId, t.day)],
);

export const teams = pgTable(
  'teams',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('teams_event_name_idx').on(t.eventId, t.name)],
);

export const teamMembers = pgTable(
  'team_members',
  {
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** feed-catch-up: the newest feed moment this member has seen on the board (null = never looked). Per member, so each teammate is told once what happened while they were away. */
    feedSeenAt: timestamp('feed_seen_at', { withTimezone: true }),
  },
  (t) => [uniqueIndex('team_members_pk').on(t.teamId, t.userId), index('team_members_user_idx').on(t.userId)],
);

/** Authoritative per-team game state (the engine's TeamState). Hidden info lives here and never leaves the server unfiltered. */
export const teamState = pgTable('team_state', {
  teamId: uuid('team_id')
    .primaryKey()
    .references(() => teams.id, { onDelete: 'cascade' }),
  state: jsonb('state').$type<TeamState>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Race rule: the first team to open a chest empties it for the whole event. */
export const chestOpenings = pgTable(
  'chest_openings',
  {
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    roomId: text('room_id').notNull(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    openedAt: timestamp('opened_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('chest_openings_event_room_idx').on(t.eventId, t.roomId)],
);

export const dropSource = pgEnum('drop_source', ['dink', 'manual', 'admin']);
export const dropStatus = pgEnum('drop_status', ['counted', 'pending', 'rejected', 'undone', 'ignored']); // ignored: a Dink item no task wanted, kept only when it filled the Forager's Pouch (retry guard)
/** Which tracker the drop advanced (sys-10 progress router); admin undo reverses exactly that one. */
export const dropTracker = pgEnum('drop_tracker', ['room', 'encounter', 'contract', 'trial', 'ca-bonus', 'crypt']);

/** Every detected or claimed drop; auto (Dink) counts immediately, manual waits for approval. */
export const drops = pgTable(
  'drops',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    tileId: text('tile_id').notNull(),
    itemName: text('item_name').notNull(),
    quantity: integer('quantity').notNull().default(1),
    source: dropSource('source').notNull(),
    status: dropStatus('status').notNull(),
    tracker: dropTracker('tracker').notNull().default('room'),
    /** The Dink `extra.source` (boss / activity name) as sent. */
    npc: text('npc'),
    /** sha256 of the Dink body: the same body again from this team inside `rules.dink.replayWindowSeconds` is a retry. */
    dinkHash: text('dink_hash'),
    /** Raw webhook payload / upload metadata, never trusted for decisions. */
    raw: jsonb('raw').$type<Record<string, unknown>>(),
    createdAt: createdAt(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (t) => [index('drops_team_idx').on(t.teamId), index('drops_event_status_idx').on(t.eventId, t.status), index('drops_team_hash_idx').on(t.teamId, t.dinkHash)],
);

/** How an item use ended (spec §4); rejected uses are not logged. */
export const itemOutcome = pgEnum('item_outcome', ['applied', 'armed', 'blocked:shield', 'blocked:portal-anchor', 'reflected', 'no-effect']);

/** One row per item use that consumed an item (sys-04): the source of the team feed (sys-11) and the admin history. */
export const itemEvents = pgTable(
  'item_events',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    /** The team that used the item. */
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    /** The member who used it (sys-16: the feed names them). */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    item: text('item').notNull(),
    /** The target as sent (room / team / direction / item …), validated. */
    target: jsonb('target').$type<Record<string, unknown>>().notNull().default({}),
    /** The other team it was aimed at, if any (the feed shows it to them too). */
    targetTeamId: uuid('target_team_id').references(() => teams.id, { onDelete: 'cascade' }),
    outcome: itemOutcome('outcome').notNull(),
    /** What the handler did (e.g. which item was stolen), for the feed and the admin. */
    detail: jsonb('detail').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [index('item_events_team_idx').on(t.teamId), index('item_events_target_idx').on(t.targetTeamId), index('item_events_event_idx').on(t.eventId)],
);

/** Screenshot uploads for manual drops; the file lives under DAEDALUS_DATA_DIR. */
export const uploads = pgTable('uploads', {
  id: id(),
  dropId: uuid('drop_id')
    .notNull()
    .references(() => drops.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  path: text('path').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  createdAt: createdAt(),
});

/** Audit trail of everything an admin changes (who, what, details). */
export const adminLog = pgTable('admin_log', {
  id: id(),
  adminUserId: uuid('admin_user_id').references(() => users.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
});

/** Every reward granted (reward-02): Monster pools, keys, later chests / boss places / vault / trial / CA. Feeds the feed and the admin. */
export const rewardLog = pgTable(
  'reward_log',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    /** The member who answered; null for an automatic resolve or a key drop. */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    /** 'monster' | 'key' | later 'chest' | 'boss' | … */
    source: text('source').notNull(),
    pool: text('pool'),
    rarity: text('rarity').notNull(),
    /** The items granted (one per row normally; extra rolls land in one row). */
    items: jsonb('items').$type<PendingReward['items']>().notNull().default([]),
    /** The whole offer when the team picked one of several (Greedy Hands): the discarded ids, for balancing. */
    offered: jsonb('offered').$type<PendingReward['items']>(),
    /** Reward modifiers consumed (by source). */
    modifiers: jsonb('modifiers').$type<string[]>().notNull().default([]),
    /** True when the team left the room and the offer resolved itself. */
    auto: boolean('auto').notNull().default(false),
    pendingId: text('pending_id'),
    room: text('room'),
    createdAt: createdAt(),
  },
  (t) => [index('reward_log_event_team_idx').on(t.eventId, t.teamId)],
);

/** Boss clears in order (boss-reward-01): the place decides the placement reward. A voided row (admin undo) keeps its place. */
/** How a CA completion reached us (ca-03): a Dink CA unlock, a Dink kill under the CA's time, a screenshot claim, an admin. */
export const caSource = pgEnum('ca_source', ['dink-ca', 'dink-kill', 'manual', 'admin']);
export const caStatus = pgEnum('ca_status', ['counted', 'undone']);

/**
 * One row per Combat Achievement a team completed during an event (ca-03, docs/DUNGEON-SYSTEMS.md §8). CAs are
 * repeatable (owner, Q7), so a team may have several counted rows per CA; the same CA from the same team inside
 * `rules.ca.teamWindowSeconds` is one completion (a group kill sends one Dink per member). Admin undo marks it `undone`.
 */
export const caCompletions = pgTable(
  'ca_completions',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    caId: text('ca_id').notNull(),
    source: caSource('source').notNull(),
    status: caStatus('status').notNull().default('counted'),
    /** The room the team stood in: the monster bonus / Hall read it (ca-04, ca-06). */
    tileId: text('tile_id').notNull(),
    /** sha256 of the Dink body: the same body again from this team is a retry. */
    dinkHash: text('dink_hash'),
    /** Raw webhook payload / claim metadata, never trusted for decisions. */
    raw: jsonb('raw').$type<Record<string, unknown>>(),
    createdAt: createdAt(),
    undoneAt: timestamp('undone_at', { withTimezone: true }),
  },
  (t) => [index('ca_completions_team_idx').on(t.teamId, t.caId), index('ca_completions_event_idx').on(t.eventId)],
);

export const bossClears = pgTable(
  'boss_clears',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    bossRoom: text('boss_room').notNull(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    place: integer('place').notNull(),
    clearedAt: timestamp('cleared_at', { withTimezone: true }).notNull().defaultNow(),
    voided: boolean('voided').notNull().default(false),
  },
  // one standing clear per team and boss: a voided clear keeps its place number, a later genuine clear gets a fresh place
  (t) => [uniqueIndex('boss_clears_team_idx').on(t.eventId, t.bossRoom, t.teamId).where(sql`${t.voided} = false`), uniqueIndex('boss_clears_place_idx').on(t.eventId, t.bossRoom, t.place)],
);

/**
 * Debug log of everything Dink sends (owner 2026-11-17: "for debugging purposes put all data dink sends from a boss into
 * the admin panel for now"): one row per webhook call of a known token, with the payload exactly as received and what
 * the server answered. Only the newest `DINK_LOG_KEEP` rows are kept (server/src/dink/log.ts). Not game state: nothing
 * reads it but the admin page.
 */
export const dinkLog = pgTable(
  'dink_log',
  {
    id: id(),
    /** Rows go with their user (cascade): the test suites share the dev database and delete their users, which used to leave their messages behind in the owner's table. */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    /** Dink's notification type as sent (LOOT, KILL_COUNT, COMBAT_ACHIEVEMENT, …). */
    type: text('type').notNull(),
    /** The boss / source the message is about, when it names one (`extra.boss`, `extra.source`). */
    boss: text('boss'),
    /** The payload as received (`payload_json`). */
    payload: jsonb('payload').$type<unknown>(),
    /** HTTP status and body of the server's answer: what was counted, or why not. */
    status: integer('status').notNull(),
    result: jsonb('result').$type<unknown>(),
    createdAt: createdAt(),
  },
  (t) => [index('dink_log_created_idx').on(t.createdAt)],
);
