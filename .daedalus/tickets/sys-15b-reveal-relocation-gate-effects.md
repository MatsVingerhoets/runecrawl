---
title: Add board effects for reveals, relocations and gate unlocks
status: doing
created: 2026-11-20
updated: 2026-11-26
---

The rest of `sys-15-item-effect-visuals` (closed by the owner 2026-11-20 after the Shield and Mirror Charm effects). Same rules: one effect at a time, approved in a real room; the owner wants Retro Diffusion to design the look from a text prompt (3–5 designs, then the animation from his pick) — see the Progress notes of `sys-15`.

Acceptance criteria:
- [x] Reveal pulse on rooms revealed by intel (Clairvoyance, Ink, Footprints, compasses), approved by the owner
- [x] Teleport / relocation out-in (Random Teleport, Recall Stone, Smoke Bomb, Swap Stone), approved by the owner
- [ ] Gate unlock (Key, Lockpick success/failure, Skeleton Key) on the gate sprite, approved by the owner
- [ ] Each fires once per new feed entry / view change, never on reload, never in a room the viewer cannot see
- [ ] Captures at 1280 and 1920 and at zoom 0.5× and 3×

**Progress:**
- 2026-11-20 — Teleport first (owner: "yes go ahead"). Mechanics built and tested, inert until `/art/fx/teleport_01.png` exists: a seen character that changes room with no corridor gets a flash where it left and one where it arrives (about 1 s in all), preview `/preview?fx=teleport`. Proposed to the owner, not sent: three RD stills of the flash ($0.15) — A "a tall column of violet magic light rising from a glowing rune circle on the floor, small sparks drifting upward", B "a tall spinning vortex of blue-white magic wind and tiny stars around an empty middle", C "a burst of purple magic smoke with bright sparks and small arcs of lightning", each "…, game spell effect, centered, on a plain black background" — then one animation from his pick ($0.25).
- 2026-11-20 — Owner: "i would like to use osrs teleport animation for this" — the three flash designs dropped. Built from the OSRS Wiki teleport (reference in `art/ref/`): RD bubble still ($0.05) + one RD shrink animation ($0.25, first take kept) → `client/src/game/fx/teleport_01.png`. A see-through pink bubble closes around the character where it left, both shrink to a point, and the reverse where it arrives (~1.7 s). Live at `/preview?fx=teleport`; waiting for the owner's verdict.
- 2026-11-20 — Teleport APPROVED by the owner ("i like the teleport"). No arms-spread pose: it would need more hero animations, which he does not want. Next: reveal pulse.
- 2026-11-20 — Reveal pulse: three RD stills made ($0.15) — A eye, B ring, C dust (`art/gen/reveal_*_v1.png`, side by side in `client/public/art/reveal-designs-v1.png`). Waiting for the owner's pick, then one animation ($0.25).
- 2026-11-21 — Owner picked the eye (A). One RD animation ($0.25, first take kept): the eye opens over each room an item just told the team about, looks, closes (~1.7 s). Live at `/preview?fx=reveal`; waiting for the owner's verdict. Open point: a Tomb-Seer's Eye holder would see it on every step.
- 2026-11-22 — Owner on the eye: "it misses flair", add rays. v2: RD sunburst still ($0.05) + one closing animation ($0.25), 96-px frames, installed; waiting for his verdict.
- 2026-11-22 — Owner on v2: not rays out of the eye — "rays like sunshine on the rooms". v3: the first eye again plus RD sunbeams ($0.05) lighting the room under it (fade in/out). Waiting for his verdict.
- 2026-11-22 — Owner on v3: wrong idea — "i want the eye to be above the room shining rays downwards". v4: RD picture of exactly that ($0.05); the eye hovers at the room's top wall, a cone of light falls on the room. Waiting for his verdict.
- 2026-11-22 — Owner on v4: make the light cover all corners "like a pyramid". RD take failed (a solid pyramid block, $0.05). v5: code-made pyramid of light from the eye (40 px above the room) to the four corners, RD eye unchanged. Waiting for his verdict.
- 2026-11-22 — Owner on v5: "too literally" — wants a cylinder beam down into the room, room lit as now. v6: RD column beam with a pool of light ($0.05) under the eye at the top wall + the room-wide glow. Waiting for his verdict.
- 2026-11-22 — v6 rejected ("lits up like a square"; stop sending RD prompts, write the idea out first). Owner confirmed the written picture: real colours, whole room at once, eye at the top wall. v7 (no RD): a fan of rays from the eye lifts the darkness off the room, so the stone shows in its own lit colours along the rays. Waiting for his verdict.
- 2026-11-23 — Worked the look out with the owner: his reference is the old League of Legends Clairvoyance (`art/ref/lol_clairvoyance_screenshot.jpg`) — an eye of gold light, a thin beam down, a swirl on the floor, the room brightening softly around the beam in its real colours, no open/close. First RD take ($0.05) is on the board (v9); eye too big, beam too wide. Waiting for his verdict.
- 2026-11-23 — Owner on v9: too big, too on the nose, more translucent. v10 (free): the same RD picture at half size, beam lengthened, dark halo keyed away, drawn at 70 %. Waiting for his verdict.
- 2026-11-24 — v10–v12 (same RD eye smaller / toned) rejected: "everything is filled in, it needs to be almost astral like". Agreed reading: an eye drawn by thin lines of light, nothing filled. v13: new RD take drawn that way at native size ($0.05), on the board. Waiting for his verdict.
- 2026-11-24 — v13/v14 (astral line eye) rejected as "the same but worse"; the owner has had enough of this effect for now. Reveal pulse PARKED on the v10 look (the last one he called better), not approved. Do not restart unasked; gate unlock still open.
- 2026-11-25 — Owner reopened the reveal and picked a new direction from my written ideas: the mist parts + a ring of light + motes, and "visible for a while longer". v15, drawn in code, no eye: a gold ring spreads from the room's centre, the room shows in its real colours inside it and stays lit about 4 s while gold sparks rise, then eases back under its veil (6.4 s). Live at `/preview?fx=reveal`; waiting for his verdict.
- 2026-11-25 — Owner on v15: "i like it", ring "a bit slower" → the ring now takes 1.4 s (was 0.9), 6.9 s in all. Waiting for his word on the speed; zoom / theme / real-item checks still open.
- 2026-11-25 — Owner: the ring "feels a bit weird", add easing. The ring now swells out of the centre, runs, eases off without crawling, fades in at the start and out only once past the walls (same 1.4 s). Waiting for his verdict.
- 2026-11-25 — Owner: a bit faster, and "more a circular wave than a ring" with drag. The ring now crosses in 1.1 s as a wave: bright crest, a wake dragging behind it (longer the faster it moves), one faint ripple following. Waiting for his verdict.
- 2026-11-25 — Rule change alongside (owner): Clairvoyance also shows which sides the room opens to (doorways only; the rooms beyond stay hidden); both preview rooms show them.
- 2026-11-25 — Reveal APPROVED by the owner ("we are done with it"): the v16 wave, plus Clairvoyance's doorways. Clairvoyance stays rare. Unused eye art, scripts and old captures deleted; checked in the cox and tob themes. Next: gate unlock (ask the owner what he pictures first).
- 2026-11-26 — Gate unlock built from the owner's pick "1+2" (throw + crack and shatter), drawn in code: the item's icon flies from the hero onto the emblem, a flash, cracks run out from the hit, and the barrier breaks into the pieces the cracks drew, which drop and fade (~1.6 s). A failed Null Shard: short cracks, one flare, the cracks close, and the shard's bits drop (~1.2 s). Vault in gold, crypt in grey. Own team only, because barriers open per team. Live at `/preview?fx=gate` (`&only=open|fail`, `&gate=crypt`); waiting for the owner's verdict.
