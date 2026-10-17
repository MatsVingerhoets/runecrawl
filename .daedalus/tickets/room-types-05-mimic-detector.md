---
title: Add the Mimic Detector
status: done
created: 2026-10-01
updated: 2026-10-17
---

**Goal:** The Mimic Detector reveals whether a known chest is a mimic and, if it is, lets that team steal 1 item from it without the fight.

**Description:** Owner brief 2026-10-01: Mimic Detector reveals the mimic; if it is one the team chooses A fight → 2 items, or B steal 1 item without the encounter. `docs/DUNGEON-SYSTEMS.md` §3 #4, §7 chest row. It differs from Clairvoyance: it only answers "mimic or not" for a chest and unlocks option B, nothing else about the room.

**Functional requirements:**
- Use from the hotbar, target: a chest room the team knows (visited or intel `kind: chest`), not yet emptied.
- Result stored as intel (`intel[room].mimic = true | false`), shown on the board and in the chest panel.
- If mimic: at that chest, the team's panel offers Fight (as `room-types-04`) or Steal (`rules.mimic.stealItems` 1 from `general`, as a pending reward); Steal empties the chest (claim row) with no encounter.
- Not consumed (reason given) when the chest is already opened/emptied, unknown to the team, or already detected by this team.
- Detection is per team; other teams learn nothing.

**Technical notes:**
- Handler `server/src/game/items/mimic-detector.ts` on the `sys-04` pipeline; target picked with `sys-12-board-target-mode` (chest rooms highlighted).
- Writes `TeamState.intel` (`sys-06`); `buildTeamView` exposes `chest.mimic: 'revealed' | 'clear'` only from this team's intel.
- Steal action on the chest panel via `POST /api/game/room-action` (`room-types-03`), validated: intel says mimic, chest not emptied or reserved by another team.
- `rules.mimic.stealItems` (dev 1).

**Dependencies:** Blocked by: `room-types-04-mimic-chests`, `sys-12-board-target-mode`

Acceptance criteria:
- [x] Handler tests: mimic → intel true + item consumed; normal → intel false + consumed; emptied/unknown → rejected, kept
- [x] Steal gives `stealItems` items and empties the chest; no encounter row
- [x] Other teams' views carry no detection result (view test)
- [x] Board marker (the breathing mimic sprite) + modal option B shown; verified with screenshots at 1280 (desktop only, owner rule)

**Test scenarios:**
- Given a detected mimic, when the team enters and picks Steal, then they get 1 item and the chest shows emptied to everyone.
- Given team B is fighting the detected mimic, when team A tries Steal, then A is refused (reserved).
- Given the chest is emptied between detection and arrival, then Steal is refused and the intel stays.
- Given a reload after detection, then the marker and option B are still there.

2026-10-17: BUILT per the ticket, per team (owner's rule from room-types-04). `detectMimic` / `stealFromMimic` in `shared/src/game/mimic.ts`, handler `mimic-detector.ts`, room action `chest.steal`. No reservation (void). No board marker yet (owner's no-new-tags rule: would be a mimic chest sprite, ask first); the modal opens on walking into a detected mimic. A chest whose mimic was found by opening it refuses the Detector. Awaiting the owner; desktop only.

2026-10-17: owner asked for a mimic sprite with an idle animation. Built: `scripts/content-mimic.mjs` → `content_mimic_f00..f31` (the chest with its lid breathing over bone teeth, 2 s loop, 1-px steps), shown whenever the team knows the chest is a mimic (detected or opened); beaten → open chest. Awaiting the owner's verdict on sprite + Detector.

2026-10-17: owner: "the mimic detector is good" → DONE.
