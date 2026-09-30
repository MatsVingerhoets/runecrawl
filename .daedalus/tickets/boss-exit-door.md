---
title: Implement boss-room hidden exit door reveal and opening animation
status: done
created: 2026-09-30
updated: 2026-09-30
---

Owner brief, 2026-09-30. After the boss is defeated, a hidden exit door in the boss room's back wall reveals itself and slides open, as if a sealed stone passage is unlocked by the boss's defeat. It must read as part of the ancient room architecture, never as a new object popping in. Spec + parts: `art/BOSS-ROOM.md` (boss kit), `scripts/boss-kit.mjs`.

**Where:** the top-centre section of `boss_wall_top_01`, between the two pilasters, under the winged sun disk (the red orb, already pulsing via `boss_sunglow_01_*`). That central panel is the hidden door.

**Before defeat (sealed):** it looks like sealed wall, integrated into the back wall; it may hint that something important is there, but it is not a doorway.

**Sequence after defeat:** boss defeated → short activation cue (200–500 ms) → the red orb / central mechanism reacts (a brief glow pulse) → the sealed panel begins to move → it slides open (800–1800 ms; heavy and deliberate, not instant) → a dark passage behind it becomes visible → it stays open and passable. Total ≈ 1–2.5 s.

**Motion (choose what fits the existing art, keep it clear):** a large stone panel / framed slab slides upward, OR side sections retract left / right. Cues: stone slabs moving, the orb activating, a dark passage revealed; dust, small debris or subtle particles and an optional subtle shake are allowed, not overdone. Audio (stone grinding, low rumble) optional; the visuals must communicate the change alone.

**Open state:** a clearly traversable exit — a dark doorway / passage with open architectural framing.

**Style:** same retro pixel-art style, pixel density (authored ½, ×2), orthographic 2D view, Egyptian tomb palette and architecture as the boss kit. Do not: make a modern / automatic or sci-fi door, use flashy magic beams as the main motion, redesign the boss room layout, or add clutter that hurts readability. Preserve the existing boss room art rather than replace it.

**Implementation:** triggered by the boss-defeated state; data-driven door state `sealed` | `opening` | `open` (e.g. `{ bossDefeated: true, exitDoorState: 'opening' }`). Not passable until the sequence reaches the right point; once open, progression goes through the exit. Ties in with the existing "Go through the door / Not yet" prompt (`BossPrompts.tsx`, boss-teleport-01): the prompt should come once the door is open, and clicking the open door is the way through. Process (owner rule for board art): show the sealed + open frames in the real boss room for approval first, then the in-between frames and effects.

Acceptance criteria:
- [x] 1. Before boss defeat, the exit area looks sealed and integrated into the back wall
- [x] 2. After boss defeat, the hidden exit door begins opening automatically
- [x] 3. The animation clearly communicates that the wall itself is opening
- [x] 4. The opening feels like ancient stone architecture, not a new object appearing
- [x] 5. The open state clearly reveals a traversable exit
- [x] 6. The player can visually understand progression is now available
- [x] 7. The animation fits the established pixel-art Egyptian tomb style
- [x] 8. The animation is readable at gameplay scale
- [x] 9. The opening timing feels deliberate and satisfying, not too fast
- [x] 10. The door remains open after the sequence completes
- [x] 11. Explicit states (sealed / opening / open)
- [x] 12. Existing boss room art is preserved rather than replaced entirely

Test scenarios:
- [x] A. Enter the boss room before defeating the boss: the exit stays sealed
- [x] B. Defeat the boss: activation starts automatically, the orb / mechanism reacts, the panel slides open, the passage is revealed
- [x] C. After the animation: the player can move through the new exit
- [x] D. Reload / revisit after the boss is defeated: the door is open (no replay)

Important visual note: a hidden ceremonial passage built into the boss room — more dramatic than a normal dungeon door, but the same architecture.

Progress 2026-09-30 — step 1, the two end states (awaiting the owner): `boss_door_01_sealed` / `_open` by `exitDoor(wall, lift)` in `scripts/boss-kit.mjs` — a 72 × 22 gate (authored 36 × 11 at (66, 13)) under the winged sun disk: 3-px carved jambs + lintel; sealed = one slab with an inset carved border and a cartouche with a red eye, its joints not running on from the wall courses; open = the slab lifted behind the lintel (its lower edge still showing), a dark passage darker inward with a lit sill. The same function draws any lift, so the opening frames are ready once the end states are approved. Data: `RoomView.exitDoor` 'sealed' | 'open' (server: this team completed the boss; survives reloads), `bossRoomParts(..., door)`, `BOSS_DOOR`. Scene `/preview?scene=boss-door`; captures `/art/boss-door-sealed.png`, `/art/boss-door-open.png`, `/art/boss-door-x8.png`. First take was 48 px wide (read as a niche next to the 160 dais) → widened to 72 with heavier jambs.

Progress 2026-09-30 — step 2, the reveal (owner approved the end states: "that seems cool"): frames `boss_door_01_f1…f7` between sealed and open (same `exitDoor(wall, lift)`); `EXIT_DOOR_TIMING` (activation 450 ms → move 1500 ms, eased heavy → settle 150 ms = 2.1 s) + pure `exitDoorAt(t)` (frame, orb flare, shake, dust, open) in roomKit.ts, tested; `doorTicker` in PixiBoard plays it from the moment the view turns sealed → open (a room first seen open — reload, revisit — is simply open): the slab frames, the disk's brightest glow frame flaring on top, a ±1-px rumble of the boss room, stone-toned 2-px dust sifting from the lintel and puffing off the threshold. The "continue?" prompt waits until the door is fully open; clicking the open gate asks it too. Scene `/preview?scene=boss-door` loops sealed → reveal → open (`&hold=1&freeze=<ms>` for captures). Capture `/art/boss-door-reveal.png` (t = 0, 300, 800, 1150, 1450, 1800, 2100 ms). Awaiting the owner's verdict on the motion (criteria 7 and 9 are theirs to judge). The server lets a team move on as soon as the boss is done; the door's 'opening' state is client-side (the prompt is the gate).

Owner feedback 2026-09-30: "i would only do a bigger orb flare" → `boss_sunglow_01_flare` (≈ 6-px halo, brighter centre, `FLARE_RECT`), the flare holds at full through the first quarter of the move, then fades. Everything else stays.

Owner 2026-09-30: "make the animation a bit slower too, drag out the drama" → activation 800 ms, slab 2400 ms, settle 300 ms = 3.5 s (was 2.1 s; deliberately longer than the brief's 1–2.5 s).

Approved by the owner 2026-09-30: "this is fantastic".
