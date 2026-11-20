---
title: Add board feedback for item effects
status: done
created: 2026-10-01
updated: 2026-11-20
---

**Goal:** Item effects are visible on the board: blocks, reflections, reveals, relocations and gate unlocks each get a short Pixi effect.

**Description:** Owner brief 2026-10-01: items must feel real on the board, not only in text. `docs/DUNGEON-SYSTEMS.md` §10 points board visuals to the content kit and the owner's one-part-at-a-time rule (memory: agree a spec, then one effect at a time approved in a real room).

**Functional requirements:**
- Effects, built and approved one at a time in this order (owner may reorder):
  1. Shield / Portal Anchor block: a flash on the protected team's token.
  2. Mirror reflection: a bounce from the target token back toward the user (or just on both tokens when the user is out of sight).
  3. Reveal pulse on rooms revealed by intel (Clairvoyance, Ink, Footprints, compasses).
  4. Teleport / relocation (Random Teleport, Recall Stone, Smoke Bomb, Swap Stone): out-in using the existing portal sprite.
  5. Gate unlock (Key, Lockpick success/failure, Skeleton Key) on the gate sprite.
- Effects are triggered from new feed entries (`sys-11`) or view diffs, play once, and are skipped on first page load.
- An effect for a hidden rival (`sys-07`) is only shown where the viewer can see it; no effect leaks a position.
- Each effect is short (under ~1 s) and never blocks input.

**Technical notes:**
- `client/src/game/PixiBoard.tsx`: an effect layer + ticker (like `doorTicker` / `fogTicker`), driven by an `effects` prop of `{ kind, room | teamId, at }`.
- Reuse sprites: portal (`art/PORTAL.md`, `portal-04-states`), gate sprites (`gate-kit-*`), hero/plate; any new frames go through `art/PROMPTS.md` and the owner first.
- Preview scenes on `/preview?scene=effects&fx=<kind>` so the owner judges each effect in a real room (content kit reference).
- Hostile outcomes come from `sys-05`; reveals from `sys-06` intel.

**Dependencies:** Blocked by: `sys-05-hostile-resolution`, `sys-06-team-intel`

Acceptance criteria:
- [ ] Each effect has a preview scene and the owner's approval recorded in this ticket before the next one starts
- [ ] Effects fire once per new feed entry / view change and not on reload (client test on the trigger function)
- [ ] No effect is drawn in a room the viewer cannot see
- [ ] Works zoomed (0.5× and 3×) and panned
- [ ] Verified with daedalus-browse screenshots (desktop: 1280 and 1920) for every approved effect

**Test scenarios:**
- Given team A's Shield blocks a curse, then A sees the flash on its own token; B (the attacker) sees it only if A's token is visible to B.
- Given a Swap Stone between A and B, then both tokens play out-in and end in each other's rooms.
- Given Clairvoyance reveals a room far in fog, then only that room pulses and nearby fog is unchanged.
- Given three effects arrive in one refresh, then they play in feed order without overlapping on the same token.

**Progress:**
- 2026-11-19 — **Effect 1 (Shield / Portal Anchor block) built, waiting for the owner's approval.** A pixel barrier snaps up around the protected character (white hit, then the protection's colour: Shield blue, Portal Anchor violet) with a ripple on the floor, 0.9 s. Drawn in code on the sprites' pixel grid (`pixelOval`, `FX_PIXEL`), no new art. Trigger: feed entries with `onTeam` + a block outcome (`client/src/game/boardFx.ts`, tested: once per new entry, nothing on first load). Never drawn on a ghost or a character out of sight. Reduced motion: barrier fades only. Preview: `/preview?fx=shield`, `/preview?fx=anchor` (replays every 2.4 s). Captured at 1920×950 and 1280×800; zoom 0.5×/3× not captured yet (drawn in the world layer, so it scales with the board). Effect 2 does not start before the owner approves this one.
- 2026-11-19 — **Owner's idea, built for his verdict: the Shield shows all the time and breaks.** "when a team uses a shield it always shows around the char and when someone breaks it with an action we see that break animation". While the own team holds a Shield its barrier stands around the own character (slow breathing alpha); a block lights it white and its rim flies apart in nine pieces that fall and fade (0.9 s, `breakStep`). With a second Shield held the barrier returns after 0.6 s. The caster sees the same break on the rival. Portal Anchor keeps the snap-up barrier. **Own team only for now:** the view carries no rival's protections; showing rivals a held Shield is a rules change (it tells attackers not to waste an item) — owner to decide. Preview `/preview?fx=shield` (stands, breaks every 4 s, returns).
- 2026-11-19 — Owner: "can you try to let rd make it" (the break). Proposed, not yet sent: `rd_advanced_animation__custom_action`, 64×64, 8 frames, $0.25, start frame `art/gen/shield_barrier_in.png`, prompt: "a bubble of blue magic glass shatters: cracks run across it, then it bursts into small blue glass shards that fly outward in all directions, fall and fade away until nothing is left, on a plain black background". Waiting for the owner's OK on prompt and cost.
- 2026-11-19 — Owner: "i want rd to make the barrier too not only the break". **RD barrier still, take 1 ($0.10, `rd_core__default` image-to-image from my barrier, strength 0.6): `art/gen/shield_barrier_rd_v1.png`.** Keyed to glass (`scripts/shield-barrier-key.mjs` → `client/src/game/fx/shield_barrier_01.png`) and installed as the standing barrier (sprite, 1 px per world unit). The break is still the coded shards. Waiting: owner's verdict on the still; then the RD break from it (`custom_action`, 64×64, 8 frames, $0.25). RD spent on this effect so far: $0.10.
- 2026-11-19 — Owner: "i never asked to have rd use your take, let it try 4-5 different shields, i do want them to look like magical shields." **Five RD designs, text only (`rd_lite__default`, 64×64, $0.05 each = $0.25):** a rune arch, b hexagon bubble, c gold-and-blue rune rings, d four spectral shields on a ring, e crystal shell (`art/gen/shield_magic_*_v1.png`). Each prompt: the design in one sentence + "the middle is empty and dark so a person could stand inside it, game spell effect, centered, on a plain black background". Live: `/preview?fx=shield&shield=a…e`. Waiting for the owner's pick. Also found and saved: an RD break of barrier v1 that was sent at 22:38 UTC ($0.25) but never installed (`art/gen/shield_break_rd_job7f62_v1.png`). RD spent on this effect so far: $0.60.
- 2026-11-20 — Owner: "use the initial design of rd with your take and apply its break to it. i feel like you are missing alot of details here." **Installed:** RD barrier v1 as the standing barrier, re-keyed so its cracks and highlight show (key gamma 0.75, floor 55), and RD's 8-frame break (`art/gen/shield_break_rd_job7f62_v1.png` → `client/src/game/fx/shield_break_01.png`) played over 0.9 s in place of the coded shards (`breakFrame`). Reduced motion: frame 1 fades. Preview `/preview?fx=shield`. Waiting for the owner's verdict.
- 2026-11-20 — Owner: v1 + RD break is "the vibe i want to go with", but the shield is too small and the rim too thick; asked for 3 more RD versions in the same category from a prompt only. **Sent (`rd_lite__default`, 64×80, $0.15):** all three start "a magic barrier spell seen from the front: a large tall egg-shaped bubble of clear blue magic glass, its edge is one thin bright blue line of light, the inside is almost empty and very dark…" and end "roomy enough for a person to stand inside, game spell effect, centered, on a plain black background"; A adds fine crack lines, B wisps of light and sparkles along the inner edge, C big flat gem facets. Live `/preview?fx=shield&shield=a|b|c`. Waiting for the owner's pick. RD spent on this effect so far: $0.75.
- 2026-11-20 — Owner picked glass barrier **A**; installed as the standing barrier. **RD break from A, take 1 ($0.25):** `custom_action`, 96×112 (A padded on black), 8 frames, prompt "a tall egg-shaped bubble of blue magic glass shatters: it stays upright and keeps its shape while cracks run across it, then it bursts into small blue glass shards that fly outward in all directions, fall and fade away until nothing is left, on a plain black background". RD drew sparks + the bubble sinking into the floor and dissolving (no outward burst). Installed and playing in `/preview?fx=shield`; waiting for the owner's verdict. RD spent on this effect so far: $1.00.
- 2026-11-20 — Owner on take 1: "retake". **RD break take 2 ($0.25)**, same start frame, prompt "a bubble of blue magic glass is hit and explodes: a bright white flash at its centre, then the whole bubble bursts apart at once into small blue glass shards that fly outward in all directions and fade away until nothing is left, on a plain black background" → a real burst (`art/gen/shield_glass_a_break_v2.png`), installed. Waiting for the owner's verdict. RD spent on this effect so far: $1.25.
- 2026-11-20 — **Effect 1 (Shield) APPROVED by the owner: "this looks good enough"** — RD glass barrier A standing around the own character, RD break take 2 when it blocks. Checked at 1280 and 1920×950; full suite 855 green. Portal Anchor keeps the coded snap-up barrier. Next: effect 2 (Mirror reflection), as RD designs first (owner's way of working on effect 1).
- 2026-11-20 — Owner's idea for effect 2: "maybe we can have a mirror float alongside and around the char?" **Built for his verdict (no RD spend):** while the own team holds a Mirror Charm, the item's own icon at half size circles the character — in front on the near half, behind on the far half, a wider ring outside the glass when the Shield stands too. Preview `/preview?fx=mirror`, `/preview?fx=both`. The reflect moment is not built yet.
- 2026-11-20 — Owner: "yes try it" (the reflect flash). **Effect 2 built, waiting for his verdict:** RD animation take 1 ($0.25, `custom_action`, 64×64, 8 frames, from the floating mirror on a clear canvas), prompt "a small silver hand mirror reflects a spell: its glass flashes bright white and a burst of white and violet light rays shoots out of it in all directions, then the mirror breaks apart into small glittering silver shards that fly outward and fade away until nothing is left". Plays on the team whose Mirror Charm reflected (feed outcome `reflected`), where the mirror floated; 0.9 s. Preview `/preview?fx=reflect`. Full suite 858 green. RD spent on sys-15 so far: $1.50.
- 2026-11-20 — Owner on effect 2: "the mirror teleports before crashing, the animation itself is cool." Fixed: the flash now starts where the mirror was last seen floating (it used the side spot, because the charm is already spent when the feed entry arrives); measured in the page, same pixel. Waiting for his re-check.
- 2026-11-20 — **Effect 2 (Mirror Charm: floats while held, RD flash when it reflects) APPROVED: "yea this is better, i think we can close this."** Closed on the owner's word with effects 1–2 done. Effects 3–5 (reveal pulse, relocation, gate unlock) were not built: moved to `sys-15b-reveal-relocation-gate-effects` (todo). Unticked boxes above apply to those; zoom 0.5×/3× captures were never taken.
