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
  },
  (t) => [uniqueIndex('team_members_pk').on(t.teamId, t.userId), index('team_members_user_idx').on(t.userId)],
);

/** Authoritative per-team game state. Hidden info lives here and never leaves the server unfiltered. */
export const teamState = pgTable('team_state', {
  teamId: uuid('team_id')
    .primaryKey()
    .references(() => teams.id, { onDelete: 'cascade' }),
  currentTile: text('current_tile').notNull(),
  /** Whether the current tile's drop task is complete (movement allowed). */
  currentTileDone: boolean('current_tile_done').notNull().default(false),
  visitedTiles: jsonb('visited_tiles').$type<string[]>().notNull().default([]),
  /** Doors unlocked, chests opened, discovered warps, shield/sabotage flags, … */
  flags: jsonb('flags').$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const dropSource = pgEnum('drop_source', ['dink', 'manual', 'admin']);
export const dropStatus = pgEnum('drop_status', ['counted', 'pending', 'rejected', 'undone']);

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
    /** Raw webhook payload / upload metadata, never trusted for decisions. */
    raw: jsonb('raw').$type<Record<string, unknown>>(),
    createdAt: createdAt(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (t) => [index('drops_team_idx').on(t.teamId), index('drops_event_status_idx').on(t.eventId, t.status)],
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

/** Team inventory: keys, shield, dash, skip, … Quantity-based. */
export const inventoryItems = pgTable(
  'inventory_items',
  {
    id: id(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    itemType: text('item_type').notNull(),
    quantity: integer('quantity').notNull().default(0),
  },
  (t) => [uniqueIndex('inventory_team_item_idx').on(t.teamId, t.itemType)],
);
