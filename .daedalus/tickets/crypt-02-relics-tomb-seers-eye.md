---
title: Add relics and the Tomb-Seer's Eye
status: done
created: 2026-10-11
updated: 2026-10-11
---

Relics are permanent passive buffs (`TeamState.relics`). The first: rooms two steps from a visited room show their kind. Spec: `docs/DUNGEON-SYSTEMS.md` §7a. Granted for now by an admin/dev action until crypts exist (crypt-04).

Acceptance criteria:
- [x] `relics: RelicId[]` in TeamState (migrated by `normalizeState`), never stolen or lost
- [x] with `tomb-seers-eye`, `buildTeamView` adds the ring two steps out with `kind` only (no task, name, chest or exits)
- [x] relic chip in the team's effects row with name + description
- [x] admin/dev can grant a relic to a team (logged in `admin_log`)
- [x] view tests prove kind-only; owner sees the extra ring on the dev board; lint + tests pass

Done 2026-10-11: `TeamState.relics` (STATE_VERSION 6), `grantRelic` / `seerRing` / `RELIC_TEXT` in `shared/src/game/crypt.ts`; the ring is computed in `buildTeamView` as kind-only intel (drawn like other scouted rooms); permanent chips in Active Effects; admin "Relics" checkboxes on the team (via `PUT /api/admin/teams/:id/state`, logged as `team.state.fix`). Owner's dev team holds the Eye for review. Relic icons are placeholders until crypt-06.

2026-10-11 follow-up (owner, option B): the ring also shows the passage from the fog into each ring room; the ring rooms' other exits stay hidden.
