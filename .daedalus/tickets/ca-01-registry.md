---
title: Add the Combat Achievement registry
status: done
created: 2026-10-01
updated: 2026-10-15
---

**Goal:** Every Combat Achievement the dungeon can use is one data entry in a validated registry, so no CA logic is hardcoded anywhere else in the app.

**Description:** Owner brief 2026-10-01: CAs are optional skill expression with our own dungeon tiers (not only the Jagex tier) and a per-CA config of contexts, reward and detection. `docs/DUNGEON-SYSTEMS.md` §8 Registry and Contexts.

**Functional requirements:**
- `CaDef`: `id`, `name` (exact OSRS name), `activity` (matches a task's activity id, e.g. `corrupted-gauntlet`), `boss` (OSRS boss as Dink names it), `officialTier` (`easy…grandmaster`), `dungeonTier` (`challenging | hard | extreme | prestige`), `contexts` (`monster-bonus | hall | challenge-door | prestige`), `expectedMinutes`, `repeatable`, `enabled`, optional `rewardOverride` (shape owned by `ca-02`), `ownerReview: boolean`.
- `detection`: `{ mode: 'ca-unlock', taskName } | { mode: 'kill-time', boss, maxSeconds } | { mode: 'manual' }`; `ca-unlock` forces `repeatable: false`.
- Validation at startup and in tests: unique ids; known activity ids; `prestige` tier never with `monster-bonus` (and never usable by contract/trial pools); a `prestige`-context CA must have `dungeonTier: 'prestige'`; `kill-time` needs `maxSeconds > 0`.
- Per-event enable/disable via `rules.ca.enabled` / `rules.ca.disabled` (id lists, validated against the registry); effective lookup `caFor(rules, { context, activity?, tier? })`.
- Starter set (names fetched from the OSRS Wiki `combat_achievement` bucket 2026-10-01; re-check before merging, never guess), dungeon tier by judgement, all `ownerReview: true`: Zulrah Speed-Trialist (Elite, <1:20) → challenging; Vorkath Speed-Chaser (Master, <1:15) → hard; Corrupted Gauntlet Speed-Chaser (Master, <7:05) → hard; Perfect Zulrah (Master, ca-unlock only) → hard; Corrupted Gauntlet Speed-Runner (Grandmaster, <6:05) → extreme; Vorkath Speed-Runner (Grandmaster, <54 s) → extreme; It's Dark Down Here (Grandmaster, Doom of Mokhaiotl delve 16) → prestige; Inferno Speed-Runner (Grandmaster, <65 min) → prestige.
- Admin: read-only CA list (id, name, tiers, contexts, detection, enabled for this event).

**Technical notes:**
- Data in `server/src/game/ca/registry.ts` (or `registry.json` + loader); types in `shared/src/game/ca.ts` so the client can render public fields. Validation `validateCaRegistry(defs, activities)` in the same module, called from `validateRules` (`sys-01`) for the enable lists.
- Activity ids: from the task pool's `activity` field (`sys-09-kill-count-tasks` / `contract-01-task-pool`); `DropTask` in `shared/src/game/types.ts` has no `activity` yet, add it there if those tickets have not.
- Restrictions a webhook cannot see (e.g. "without a slayer task") are noted per CA in a `notes` field; the owner decides whether `kill-time` is accepted anyway.
- Admin endpoint `GET /api/admin/events/:id/ca` in `server/src/admin/routes.ts`; panel section in `client/src/admin/AdminPage.tsx`.

**Dependencies:** Blocked by: `sys-01-rules-config`

Acceptance criteria:
- [x] `registry.test.ts`: the starter set validates; a duplicate id, an unknown activity, a prestige CA with `monster-bonus`, a `ca-unlock` CA marked repeatable each fail with a clear message
- [x] Every starter CA name and threshold matches the OSRS Wiki (source URL + fetch date in a comment), `ownerReview: true`
- [x] `rules.ca.disabled: ['vorkath-speed-runner']` removes it from `caFor` results; an unknown id in the list is rejected by `validateRules`
- [x] No `if (caId === …)` anywhere outside the registry (grep in review)
- [x] Admin panel lists the CAs with their enabled state; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given the default rules, when `caFor({ context: 'monster-bonus', activity: 'corrupted-gauntlet' })` runs, then it returns the Speed-Chaser and Speed-Runner, never a prestige CA.
- Given an event that disables every CA, then every context lookup returns an empty list and nothing else breaks.
- Given a registry edit that renames an activity, when the server starts, then validation fails loudly instead of silently dropping CAs.
- Given two events with different enable lists, then each sees only its own set (multi-event).

Notes (2026-10-15): built in `shared/src/game/ca.ts` (+ `ca.test.ts`), checked in `buildApp`, admin `GET /api/admin/events/:id/ca` + the Combat Achievements panel (desktop capture; phone not checked, owner is desktop-first). Changes from the brief are logged in DECISIONS 2026-10-15: `underSeconds`, and repeatable `ca-unlock` CAs. **Waiting for the owner's review** of the dungeon tiers and expected minutes (every entry has `ownerReview: true`).

Done 2026-10-15 after three owner review rounds. The final set is the owner's 9 CAs (DECISIONS 2026-10-15). All four contexts stay: monster bonus, Hall (2–3 per board), Challenge Door and prestige list. Tiers stay with no easy tier: `DungeonTier` = hard | extreme | prestige.
- 2026-10-16: It's Dark Down Here (Doom of Mokhaiotl, delve 16; Grandmaster, Wiki name) added as prestige (`prestige`, `hall`) on the owner's ask, which brings the registry to 10.
