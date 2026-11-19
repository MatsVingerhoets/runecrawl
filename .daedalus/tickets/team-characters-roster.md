---
title: Add a roster of 10 OSRS team characters with idle and run animations
status: done
created: 2026-09-27
updated: 2026-11-19
---

**Goal:** Every team plays as one of 10 OSRS characters, idling in its room and running between rooms, instead of the 0x72 stand-in heroes.

**Description:** Rescoped by the owner on 2026-10-18. The roster is **Wise Old Man, Nieve, Bob the Cat, Durial321, Duradel, Thurgo, Gnome child, King Roald, Awowogei and Sir Amik Varze** (owner 2026-10-19: Sir Amik Varze replaces Hans — "he looks like a generic guy"). Teams get a character assigned at random (no admin pick). The art is Retro Diffusion rather than PixelLab (Claude generates it). Characters are made **one at a time with the owner**: the still first, then its idle loop, then its run loop. Each step gets prompt review and owner approval before the next character starts (memories `rd-prompt-review-first`, `motion-show-live`). References come from the OSRS Wiki's infobox renders (`osrs-wiki-source`).

**Functional requirements:**
- 10 characters, each a still plus an idle loop and a walk loop. Each character records which way its art faces (`faces: left | right`; the Wise Old Man faces left); the sprite is mirrored whenever the team moves the other way, so it always faces the way it walks (owner, 2026-10-18), and keeps its last facing on north/south moves.
- Each character is about the stand-in hero's size (about 40 px tall on the board, feet on the room's floor spot), and the name plate sits just over its head.
- Random assignment: a team's character comes from its id. Teams in one event never share a character while there are 10 or fewer teams.
- Idle loop on the board for every visible team (ghosts too, at half alpha). The run loop is used by `anim-03-hero-run`.
- Fallback: an unknown or missing character shows a stand-in, never a broken sprite.

**Technical notes:**
- RD: still with `rd_pro__default` at 48 × 48 on white, with the wiki render plus a room crop as `reference_images` ($0.18). Idle with `rd_advanced_animation__idle` and run with `rd_advanced_animation__walking` (prompt "running"), 8 frames, the still padded onto a 64 × 64 transparent canvas ($0.14 each). The RD output is final (only white → transparent).
- Files: `art/gen/hero_<id>_{still,idle,run}` → frames in the atlas (`hero_<id>_idle_f00…`, `hero_<id>_run_f00…`), and a roster in `client/src/game/art.ts` replacing `STANDIN` `hero_*` / `heroFor`.
- Preview: `/preview?scene=heroes` shows the roster idling and running in a real room, so the owner can judge the motion live.
- Prompts are logged in `art/PROMPTS.md`.

**Dependencies:** none (`board-32px-foundation` done). The run loop feeds `anim-03-hero-run`.

Acceptance criteria:
- [x] 10 characters, each still + idle + run, approved by the owner one by one (2026-10-20; review page client/public/art/heroes/index.html)
- [x] Teams get distinct random characters (unit test: 10 teams → 10 different, stable per team id) — `assignHeroes` in client/src/game/art.ts, client/src/game/heroes.test.ts
- [x] Idle loop plays on the board (PixiBoard tokens, on the clock); live previews: `/preview?scene=heroes` (10 rooms of the real board, each team idling in its character's room) and `/preview?scene=heroes-walk` (walk loops pacing on the floor tile, mirrored by direction — a 2D canvas, one canvas per page: the headless browser stops painting a WebGL board beside a second canvas)
- [x] Captures at 1280 and 1920 × 950 in a real room; tests green (2026-11-19: `scripts/cdp-poll.mjs` captures `/preview?scene=heroes` at 1920 × 950 with all ten characters; suite 839 green)

**Test scenarios:**
- Given 3 teams in an event, then each has a different character, and reloading keeps the same ones.
- Given 12 teams, then characters repeat only after all 10 are used.

**Progress (2026-10-20):** all 10 approved; hero atlas `client/public/tiles/heroes-64.{png,json}` built from `art/heroes-manifest.json` (sheets in `art/gen/heroes/<id>_{idle,walk}.png`); `HERO_ROSTER` (feet, head, faces, idleFps) + `heroFrames` + `assignHeroes` in `client/src/game/art.ts`; board tokens play the idle loop with the plate over the head. **Left:** mirroring by move direction and the walk loop between rooms on the board (belongs with `anim-03-hero-run`), the 1920 capture.

2026-10-20: back to todo while `layout-01` runs. All 10 characters are approved and on the board; only the 1920 capture box is open (`scripts/cdp-cap.mjs` with `DSF=0.67` captures the layout at 1920, but the board's WebGL comes out blank at that size).

2026-11-19: last box closed — the 1920 capture works with `scripts/cdp-poll.mjs`. Done.
