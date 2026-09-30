---
title: Boss teleport 3: draw the standalone boss room on the board
status: done
created: 2026-09-29
updated: 2026-09-30
---

Blocked by: boss-teleport-00-spec. Replace the flat alcove + corridor in `PixiBoard.tsx` with a standalone boss room (≈ 2 × 2 cells) assembled from room-kit parts (strict kit reference, `art/ROOM-KIT.md`), no corridor to the grid; the boss sprite stands on a scaled contact point; fog rules per the spec.

Acceptance criteria:
- [x] Boss room built from existing kit parts (no painted room), same palette, reads as the same tomb
- [x] Not visually connected to the grid; blacked out under the darker 'revealed' veil (no mist) until the team has been there (owner 2026-09-30, replaces label + "?")
- [x] Verified with shots on `/` and `/preview`; owner approves

2026-09-29 — started on the owner's call ("a 2 by 2 grid made of the same room tiles"), ahead of the spec ticket: `bossRoomParts()` + `tileRun()` in `roomKit.ts` (368 × 368 = 2 cells + the gap, the floor / wall strips / corners walking their seamless parts from the right source offset, no doors, no new art; 5 tests), `bossRoom()` in `PixiBoard.tsx` replaces the flat alcove + corridor, centred on the grid 96 px to its right; label = boss name; frames / tokens work for any kit-room size. Captures `/art/boss-room-01.png` (1×), `/art/boss-room-fog.png`. Dropped from the old alcove: "! BOSS !", the '?', the task text and "then on to the next labyrinth". **Waiting on the owner:** the look; then wear on the big room, whether it shows before it is found (spec 00), boss sprite (05).

2026-09-29 — back to todo: the base 2 × 2 room is on the board; its look continues in the `boss-kit-00…06` epic (owner's epic brief). This ticket closes once the kit is signed off and the fog rules for the room are agreed (spec 00).

Owner, 2026-09-30: the boss room is always drawn but BLACKED OUT like unvisited rooms until the team teleports in (the server no longer sends it before then); the big door after the boss is its own ticket now: `boss-exit-door` (hidden door in the back wall that slides open); the portal (`portalPart()`) shows in teleport rooms (`RoomView.portal`, wired).

Done 2026-09-30: the boss room is always drawn and, until it is in the view (= the team has teleported in; reveal-all shows it), lies under the same darker veil as a room out of view (`FOG.revealedOpacity`, no mist; owner: "not mist, like an unvisited room blacked out" — a first take in the mist was rejected); the veil lifts with the usual tween on arrival. Also, owner 2026-09-30: **no text labels on rooms at all** (cells and the boss name) — the sprites speak for themselves, the task shows in the panel under the board. Corridor key labels ("bronze key") and team name plates stay. Captures `/art/boss-room-hidden.png`, `/art/rooms-no-labels.png`. Boss sprite: boss-teleport-05.
