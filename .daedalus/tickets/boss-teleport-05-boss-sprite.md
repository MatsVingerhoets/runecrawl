---
title: Boss teleport 5: large boss sprite for the ToA boss room
status: doing
created: 2026-09-29
updated: 2026-09-30
---

Blocked by: nothing now (boss-teleport-03 done). Note: the server does not send the boss room before arrival, so the silhouette needs only the labyrinth's boss sprite name client-side (or a tiny `boss` hint in the board summary) — never its task or room id. The labyrinth's raid boss (ToA first) as a large front-facing figure ≈ 2× enemy size, same recipe as the enemy prototype (OSRS Wiki render as reference, content palette, kit room as reference), judged in the standalone boss room.

Acceptance criteria:
- [x] Boss chosen with the owner (OSRS Wiki as the source), cost estimated and approved first — Tumeken's Warden (owner: "the wardens, only one will suffice"), one take $0.18
- [x] Sprite passes content-check (bone exemption where it applies) and stands on the boss contact point
- [x] Before the team has teleported in, the boss shows as a dark SILHOUETTE under the boss room's veil (owner 2026-09-30, option B: a tease — something big waits there, no details); full sprite on arrival
- [ ] Owner approves in the real boss room

Progress 2026-09-30: `boss_warden_01` (84 × 100 on screen) installed via `BOSS_ART` (theme → sprite) and drawn on `BOSS_CONTACT`; black-tinted under the veil before arrival; fades out during the exit door's activation cue (`exitDoorAt().boss`) and is gone once the door is open, since it stands in front of the door. Its head covers the sun disk (the red eye sits on the orb). Captures `/art/boss-warden-room.png`, `/art/boss-warden-silhouette.png`, `/art/boss-warden-fade.png`. Waiting on the owner's verdict.

Update 2026-09-30 (owner: "an idle animation, and when it dies it crumbles"): idle loop `boss_warden_01_idle_f01…f12` (6 fps, derived from the sprite by `scripts/warden-kit.mjs`: upper body settles 1 px, eye + core pulse; also under the veil as the silhouette). Beaten, it no longer fades: it shudders, breaks into 111 stone blocks (4 × 4 authored px, `client/src/game/wardenChunks.json`) that fall onto the dais (`crumblePlan` / `pieceAt` in roomKit.ts, deterministic) and stay as a rubble heap with the feet still standing — the open room shows the same pile. Captures `/art/boss-warden-idle.png`, `/art/boss-warden-crumble.png`. No credits spent.
