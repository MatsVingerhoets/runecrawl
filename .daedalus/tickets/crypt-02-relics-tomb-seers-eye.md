---
title: Add relics and the Tomb-Seer's Eye
status: doing
created: 2026-10-11
updated: 2026-10-11
---

Relics are permanent passive buffs (`TeamState.relics`). The first: rooms two steps from a visited room show their kind. Spec: `docs/DUNGEON-SYSTEMS.md` §7a. Granted for now by an admin/dev action until crypts exist (crypt-04).

Acceptance criteria:
- [ ] `relics: RelicId[]` in TeamState (migrated by `normalizeState`), never stolen or lost
- [ ] with `tomb-seers-eye`, `buildTeamView` adds the ring two steps out with `kind` only (no task, name, chest or exits)
- [ ] relic chip in the team's effects row with name + description
- [ ] admin/dev can grant a relic to a team (logged in `admin_log`)
- [ ] view tests prove kind-only; owner sees the extra ring on the dev board; lint + tests pass
