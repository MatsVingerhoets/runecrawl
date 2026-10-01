---
title: Show the Hall of Champions
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** The Hall of Champions feels prestigious: a dedicated panel with three trial cards, a deliberate choose-one confirm, and clear progress and completed states.

**Description:** Owner brief 2026-10-01: the team chooses ONE of three trials and the other two become unavailable; it should feel special and optional. `docs/DUNGEON-SYSTEMS.md` §7 (`hall`), §8 Contexts (Hall of Champions), §10 Sync.

**Functional requirements:**
- Panel opens when the team stands in the hall (special-room panel of `room-types-03`): three cards Trial I / II / III with CA name, OSRS activity, dungeon tier (shared tier colours), reward summary, expected time, detection hint (one-time unlock note for `ca-unlock` CAs).
- Choose → confirm dialog "Only one trial: the other two close for your team"; disabled while the request runs; 409 shows "Your team already chose".
- After choosing: the chosen card shows "In progress — counts anywhere", the others "Closed"; completed shows the reward and a done seal.
- Outside the hall: a compact entry in the team's objectives list keeps the chosen trial visible.
- Board: the hall room uses the Hall art from `room-types-17-special-room-art` (placeholder until the owner approves, per the one-part-at-a-time rule); hall rooms before discovery look like any fogged room.
- Reload safe: state comes from the team view; a completion while away shows on load.

**Technical notes:**
- View: `TeamView` hall data `{ room, trials: [{ caId, name, activity, dungeonTier, reward, expectedMinutes }], choice, state }` from `shared/src/game/view.ts`; only for halls the team has seen.
- New `client/src/game/HallPanel.tsx`, hooked into the panel host of `room-types-03`; data via `client/src/game/useGame.ts`.
- Card frame distinct from normal task panels but shares the tier colour map with `ca-05` / `ca-10`.

**Dependencies:** Blocked by: `ca-06-hall-of-champions-engine`, `room-types-03-special-room-panel`

Acceptance criteria:
- [ ] Three cards render with tier, reward and expected time; choose → confirm → two cards closed
- [ ] A second member's stale choose shows the 409 message, no crash
- [ ] In-progress trial visible outside the hall; completed state after reload
- [ ] An unseen hall does not leak its trials (view test)
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone: cards stack vertically), console clean

**Test scenarios:**
- Given the team cancels the confirm dialog, then nothing is chosen and all three stay open.
- Given team B enters a hall where team A already chose, then team B still sees three open trials (multi-team).
- Given the chosen trial is completed while no one has the tab open, then the next load shows the done seal and the pending reward.
- Given a 390 px phone, then each card fits without horizontal scrolling.
