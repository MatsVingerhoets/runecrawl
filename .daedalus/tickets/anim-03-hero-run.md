---
title: Animate heroes running between rooms
status: done
created: 2026-10-01
updated: 2026-10-21
---

**Goal:** When a team moves, its hero visibly runs from the old room through the doorway into the new room, instead of jumping there.

**Description:** Owner, 2026-10-01: "currently the user just jumps to the next room, it would be really cool if you can see him run". Takes "token walking between rooms" out of `anim-02-board-moments`. The stand-in heroes (0x72 sheet, CC0) already have 4-frame run cycles (`knight_m_run_anim_f0…3`, `elf_m_…`, `wizzard_m_…`, `dwarf_m_…` in `client/public/tiles/dungeon-ii-tiles.txt`); the PixelLab roster (`team-characters-roster`) swaps its own walk sheets in later.

**Functional requirements:**
- A move to an adjacent room over a normal edge (open passage, opened door, one-way tunnel): the hero runs feet → doorway → corridor → doorway → feet of the new room, with the run cycle playing and the sprite facing the direction of travel (flipped for west; north/south keep the last facing).
- The hero's name plate (and the speech bubble, if shown) travels with the hero; on arrival it goes back to the idle frame.
- Works for your own team and for rivals you can see (live via the WS refresh); a rival out of sight (`sys-07`) is never animated.
- Teleports are not runs: the boss teleport, Ancient Portals, Recall Stone, Random Teleport, Swap Stone and Smoke Bomb arrivals pop or use their own effect (`sys-15-item-effect-visuals`).
- The game state updates at once: the run never delays or blocks input. Moving again mid-run, or a redraw, jumps the hero to the latest room and starts the next run from there.
- Several teams in the target room: the hero runs to its own spread-out spot.
- Respects `prefers-reduced-motion` (falls back to today's jump).

**Technical notes:**
- `PixiBoard.tsx` rebuilds the `tokens` container on every redraw (~line 821), so keep each team's last world position (`Map<teamId, {room, x, y}>`) across redraws and tween from it when the room changed; the path comes from `mazeLayout` corridor data (doorway midpoints), not a straight line through walls.
- Stand-in run frames: add `hero_*_run` entries next to `hero_*` in `client/src/game/art.ts` (`STANDIN`), played as an `AnimatedSprite` (or frame swap on the ticker).
- Speed and timing as named constants owned by the owner (dev: about 0.6–0.9 s per room, eased start and stop), like `FOG` / `SPEECH`.
- Reuse the tween helper from `anim-01-chest-open` if it lands first; otherwise create it here and anim-01 reuses it.
- Fog: the destination's veil animation (fog-of-war 04) and the run play together; the hero stays above the veil.

**Dependencies:** none (not blocked: shares a tween helper with `anim-01-chest-open`, whichever lands first)

Acceptance criteria:
- [x] Own team: tapping a neighbouring room shows the hero running through the doorway with the run cycle, facing the right way, then idling in the new room
- [x] Rivals in sight run the same way on a live update (dev `__walk.rival(room)` on `/preview?scene=walk`: Team Green runs west into the own room); a rival moving out of sight disappears without a run
- [x] Teleport-style moves do not run (only non-teleport corridors between neighbouring cells; the boss room is never a run target — unit test); moving again mid-run finishes at the latest room and runs on from there (strip checked: east, then south mid-run)
- [x] No name plates any more (owner 2026-10-20); the speech bubble's anchor follows the running hero (`runTicker`), and a move silences the bubble anyway
- [x] Unit test for the path builder (room A feet → doorway → room B feet) on horizontal and vertical moves; a one-way tunnel is a normal edge (`corridorBetween` takes either direction)
- [x] Verified with frozen-run strips mid-run and on arrival at 1280 (`scripts/run-strip.mjs`; the 1920 board does not render in the headless browser); owner approved the speed and look

**Test scenarios:**
- Given the team is in a room with an open east passage, when it moves east, then the hero runs right through the east doorway and the sprite faces right.
- Given a west move, then the sprite is flipped; given a north move after it, then it keeps facing left.
- Given a move, when the team moves again before the run ends, then the hero snaps to the second room's start and runs on to the third.
- Given a rival moves between two rooms both out of sight, then nothing is drawn; given one of them is in sight, then the run is shown.
- Given the team teleports to the boss, then no run plays.
- Given reduced motion is on, then the hero jumps as today.

Built 2026-10-21 (2026 notes: the name plates are gone and the roster characters replaced the stand-ins, so this uses each character's 8-frame walk loop): `client/src/game/heroRun.ts` (`RUN` speed / fps / ease / cap, `runDir`, `runPath`, `runProgress`, `runFacing`, tests in `heroRun.test.ts`); PixiBoard keeps `lastSpot` / `facing` / `runs` across redraws and a `runTicker` moves the token, the speech bubble anchor and the legend's on-screen spot. Runs only over a corridor the viewer knows (`view.edges`, non-teleport) between neighbouring cells; teleports, sightings, a team coming back into view and reduced motion appear in place. After a run the character keeps facing the way it ran. Dev capture: `node scripts/run-strip.mjs <out.png> [room] [fractions]` (frozen run, 2× strip). Checked at 1280 on `/preview?scene=walk` (east + south runs, a redraw mid-run carries on). Owner 2026-10-21: "man that is so fucking cool!" — speed and look approved as built (RUN unchanged). 2026-10-21 later: rival run and a second move mid-run checked on screen — done.
