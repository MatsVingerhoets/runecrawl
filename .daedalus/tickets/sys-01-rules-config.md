---
title: Add configurable event rules with dev defaults
status: done
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** Every tunable number of the dungeon systems lives in one typed, validated `EventRules` object with dev defaults and per-event overrides.

**Description:** Owner brief 2026-10-01: values like Lockpick odds, mimic chance and reward weights are starting points the owner will balance. `docs/DUNGEON-SYSTEMS.md` §2 defines the shape: defaults in code, overrides per event in the database, read through one function.

**Functional requirements:**
- `EventRules` type and `DEFAULT_RULES` with the dev defaults from the spec (§3 `lockpick.successChance` 0.5, `oracleEye.rooms` 3; §4 `hostile.order` `['portal-anchor','mirror-charm','shield']`, `hostile.revealAttacker` true; §6 pools, `rewards.rarityFallback`, `rewards.autoPool` 'buff', `rewards.keyDropChance` 0.15, `luckyCoin.keepRarity` false, `bossPlacement.rewards`; §7 `rooms.*`, `mimic.*`, `anvil.usesPerTeam` 1 …; §8 `ca.*`; `visibility.rivals` per `sys-00`).
- Groups not built yet may start as typed stubs; their tickets fill them in, never as constants in handlers.
- Validation: unknown keys rejected, numbers in range (chances 0–1, weights ≥ 0, counts ≥ 0 integers), enums checked; clear error path (e.g. `lockpick.successChance must be 0..1`).
- Per-event override in `events.rules` (jsonb, default `{}`), deep-merged over `DEFAULT_RULES` (objects merge, arrays and scalars replace), validated on save and on load.
- `rulesFor(event)` on the server; pure engine functions take `rules` as an argument.
- Public subset sent to the client (only what it renders, e.g. Lockpick odds); the rest stays server-side.
- Admin: read-only view of the effective rules + a JSON override editor that rejects invalid input with the error.

**Technical notes:**
- New `shared/src/game/rules.ts` (export from `shared/src/game/index.ts`): `EventRules`, `DEFAULT_RULES`, `validateRules`, `mergeRules`, `publicRules`.
- Migration `server/drizzle/0003_*.sql` + `events.rules` column in `server/src/db/schema.ts`.
- `rulesFor` in `server/src/game/service.ts` (or a new `server/src/game/rules.ts`); `GameContext` gains `rules`, filled in `contextForUser`.
- Admin endpoints next to the event routes in `server/src/admin/routes.ts` (`GET`/`PUT /api/admin/events/:id/rules`), logged with `logAdmin`.
- Add `rules` (public subset) to `TeamView` in `shared/src/game/view.ts` or to `GET /api/game`.

**Dependencies:** Blocked by: `sys-00-spec-signoff`

Acceptance criteria:
- [x] `rules.test.ts`: defaults validate; deep merge replaces arrays; invalid overrides are rejected with a path
- [x] Migration adds `events.rules`; an event without overrides gets exactly `DEFAULT_RULES`
- [x] `PUT /api/admin/events/:id/rules` with an invalid value returns 400 and leaves the stored rules unchanged (routes test)
- [x] `GET /api/game` only carries the public subset (test asserts a server-only key is absent)
- [x] Admin panel shows the effective rules and saves a valid override; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given an override `{ lockpick: { successChance: 0.8 } }`, when rules are loaded, then `successChance` is 0.8 and every other key is the default.
- Given an override `{ hostile: { order: ['shield'] } }`, then the merged order is `['shield']` (array replaced, not concatenated).
- Given a stored override that became invalid after a code change, when the event loads, then the server logs the error and refuses to start the event with bad rules rather than silently using half of them.
- Given a non-admin user, when they call the rules endpoints, then they get 403.

2026-10-01 done: `shared/src/game/rules.ts` (`EventRules`, `DEFAULT_RULES` = the spec's dev defaults for every group, `mergeRules`, `validateRules` (shape from the defaults + range/enum checks by path, open records for item weights, cross-key checks), `resolveRules`, `RulesError`, `publicRules`); migration `0003_event_rules` adds `events.rules` (jsonb, `{}`) and `events.seed` (random int, for the server's rolls); `rulesFor` in `server/src/game/rules.ts`, `GameContext.rules`; `GET`/`PUT /api/admin/events/:id/rules` (logged as `event.rules`), starting an event with invalid stored rules is refused; `GET /api/game` carries `rules` = public subset; admin panel "Rules" section (overrides JSON editor, reset, effective rules). Tests: `rules.test.ts` (13) + admin routes. Verified desktop + 390 px (the page's horizontal scroll at 390 px comes from the older Players / drops tables, not this panel). The owner's dev event keeps `{}` = the defaults.
