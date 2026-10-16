---
title: Show the Trial Chamber challenge and progress
status: done
created: 2026-10-01
updated: 2026-10-16
---

**CLOSED 2026-10-16, REMOVED (owner: "the trial chamber can be removed").** The Hall of Champions covers the optional hard challenge. The kind, its rules, state fields, tracker and generator placement were deleted from the code. Kept for history only.

**Goal:** Players see a Trial Chamber's challenge and reward, accept or leave it, and follow its progress on the panel and the board.

**Description:** Owner brief 2026-10-01: Trial Chamber shows the challenge and its known premium reward, Accept or Leave. `docs/DUNGEON-SYSTEMS.md` §7 trial row. Unlike a Monster Room, the panel never blocks the move buttons.

**Functional requirements:**
- Panel entry in `room-types-03`: challenge title + requirement, reward preview, Accept / Leave.
- After Accept: progress bar (count / target, or per requirement for multi-option tasks), "paused while outside" note when the team is elsewhere and `keepProgress` is on.
- Completed state: "Trial complete" + the reward offer (`reward-03-pool-choice-ui` / pending reward panel).
- Board marker on trial rooms: unknown / available / accepted (with progress) / completed for this team.
- Hotbar or header badge while a trial is accepted, linking back to the chamber.
- Reload safe: everything from `TeamView` (`trial`, `trialsDone`, `room.trial`).

**Technical notes:**
- `client/src/game/SpecialRoomPanel.tsx` entry `trial`; progress reuses the room task progress component in the game page.
- Marker via `client/src/game/roomKit.ts` `CONTENT_SLOTS.marker` placeholder until `room-types-17` art.
- `shared/src/game/view.ts`: `TeamView.state.trial` and per-room `trial` view (task + reward preview; only visited/intel rooms).

**Dependencies:** Blocked by: `room-types-12-trial-chamber-engine`, `room-types-03-special-room-panel`

Acceptance criteria:
- [ ] Panel shows challenge + reward; Accept / Leave call the room action
- [ ] Progress updates live after a drop (WS nudge) and after reload
- [ ] Board marker reflects the four states (component/layout test)
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone), console clean

**Test scenarios:**
- Given an accepted trial at 20/50, when the team leaves, then the badge shows 20/50 (paused).
- Given the trial completes, then the panel switches to the reward offer.
- Given a teammate accepts on another device, then this device shows the accepted state after the nudge.
- Given an adjacent unvisited trial room, then no challenge text is shown.
