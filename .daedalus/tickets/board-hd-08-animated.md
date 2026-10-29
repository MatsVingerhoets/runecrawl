---
title: Quote and redo the animated ToA pieces in HD
status: done
created: 2026-10-11
updated: 2026-10-29
---

Boss door frames, the Warden (idle + death parts) and the portal: priced separately before anything is spent. Blocked by: board-hd-07-boss-room.

Acceptance criteria:
- [x] cost quote given and owner OK'd
- [x] animations play at the same timing as now (exception, owner-seen: the death phase is 300 ms longer for the core overload)

2026-10-27: board-hd-07 done (wall B from RD row 96, its slab gate at the axis). Inputs for this ticket: the door frames must lift/open wall B's own gate (the old slab and open gate no longer match — /art/boss-door-check-v1.png); the brazier (`boss_brazier_03`, a still) needs its fire loop; the Warden idle + death parts and the portal as before. Quote first, nothing spent.

2026-10-27: owner: "lets continue" → started; quote (RD prices checked free, balance $6.73):
1. Exit door from wall B's slab gate — slab lift frames + open state scripted from the wall ($0); the old flare is dropped or redone later.
2. Brazier fire loop — free route first: hand-scripted flicker of the cut brazier's flame pixels ($0); RD `subtle_motion` 8 frames as fallback ($0.25 per take).
3. Warden in HD — today half-size (84 × 100 at 2×): one RD still ($0.18, room + old Warden as reference) + RD idle 8 frames ($0.14); death parts cut from the still by script ($0). ≈ $0.32 if the first takes land.
4. Portal — already native resolution (56 × 68 at 1×): no redo unless the owner wants it.
Awaiting the owner's pick / OK.

2026-10-28: owner picked item 1 (exit door), option C (the parting doors) + "the glowing wall". Built free by script (`scripts/boss-door-02.mjs`, $0): `boss_door_02_f00…f16` (46 × 42, wall B's gate panels x 145–190 rows 23–64) — the outer panels slide 1 px a frame behind the jambs, the middle one sinks into the sill, a dark stair passage behind; `boss_eyes_02_lit` (150 × 31) — both Eye of Horus panels lit turquoise with a soft halo, sputtering on in the orb beat and staying lit (also in the static open state). The old red seal eye, the orb flare and `boss_door_01_*` are no longer used. Dust/chips moved to the new lintel / sill / jamb edges. Live: /preview?scene=boss-door (2nd labyrinth, right). Awaiting the owner's look; not yet confirmed: warm light from the opening, more dust.

2026-10-28: owner on the door: "dude you fucking nailed it". Then: light ALL emblems → `boss_{lotus,ankhs,eyes}_02_lit` (one overlay per mirrored pair, same script), `EMBLEM_GLOWS` in roomKit lights them in a cascade toward the gate (lotus 300 ms ahead of the eyes, ankhs 150 ms, eyes on the orb beat); all stay lit when open. Awaiting the owner's look.

2026-10-28: owner: "that is so fucking good!" → **item 1 (exit door + emblem cascade) DONE.** Old art retired: `boss_door_01_*`, `boss_sunglow_01_*` (23 PNGs, manifest entries, `SUNGLOW_*`, their code in `scripts/boss-kit.mjs`). Next: item 2, the brazier fire loop (free scripted flicker first).

2026-10-28: item 2 brazier fire, free route: `scripts/boss-brazier-fire.mjs` → `boss_brazier_03_f0…f5` (the still's own two reds only: tongue x 11–18 sways / breathes per hand-set column tops, two rising sparks, a quarter of the coal pixels swap tone each frame); `BRAZIER_FRAMES` at 6 fps, the two braziers phase 0 / 3. Checked live (frames advance, out of step). Preview https://runecrawl-dev.matsv.me/art/brazier-preview.html. Awaiting the owner's look; RD subtle_motion ($0.25) stays the fallback.

2026-10-28: owner "let rd try" → RD subtle_motion take 1 ($0.25, balance $6.48), cut by `scripts/boss-brazier-rd.mjs`; owner picked loop C (bowl locked to the still), called it "glitchy" → `scripts/boss-brazier-smooth.mjs` (steady coals, reordered frames + in-betweens, slow embers, white spark → orange) → `boss_brazier_03_sm_f0…f15`, 16 frames at 12 fps on the board. Owner: "looks good" → **item 2 (brazier fire) DONE.** Next: item 3, the Warden HD (RD prompt review first, ≈ $0.32).

2026-10-28: item 3 Warden HD — prompt drafted, NOT sent (PROMPTS row 99): RD `image_edit` ($0.18) paints the Warden into the live empty room (centre 184 × 184, `art/gen/candidates/warden/warden-hd-input.png`, palette room + old Warden, 56 colours) so view and light match the room (lesson: separate takes don't fit); the figure is then cut out by diffing against the input. Idle + crumble pieces scripted from the new still ($0, as `scripts/warden-kit.mjs` does today); RD idle only as fallback. Review image /art/warden-hd-draft.png. Awaiting the owner's prompt OK.

2026-10-29: item 3 Warden HD — the 85 % HD Warden (`boss_warden_02`, 88 × 80, from RD row 100 take 2 + scripted edge fixes) breathes with the cleaned RD idle (row 103, `boss_warden_02_idle_f0…f7`, 6 fps, owner's pick), hovers like the portal (0–6 px, 2 s) over a shadow on the dais. Preview only: /preview?scene=boss-door&warden=hd. Still to do: wire it in as the real toa boss (BOSS_ART: idle, silhouette before arrival) and cut its crumble pieces for the death.

2026-10-29: item 3 Warden defeat — owner picked RD destroy take "core overload" (row 105) and the drama mock ("looks really good"). On the board: `boss_warden_02_die_f0…f11` (f0 = the still), roomKit `WARDEN_DEFEAT` / `defeatAt` / `DEFEAT_DEBRIS` (tested): slower build-up with tremble + red glow while the hover dies down, held peak, flash (white 0.5 → orange), blast shake, red floor light, 22 chunks + embers (chunks stay with the remains), frames rise 14 px under the burst so the remains lie on the dais. Door death phase 1800 → 2100 ms (EXIT_DOOR_MS 5200). Door scene: /preview?scene=boss-door (pan `__rc.world.x -= 620`).

2026-10-29: owner on the defeat in the room: "looks good!" → **item 3 (HD Warden: still, hover, breathing idle, core-overload defeat) DONE.** Item 4, the portal: checked live in /preview?scene=portal — `portal_01_f*` is already native 1× pixel art (56 × 68, 32 frames) and sits well in the HD rooms; quote stands: no redo ($0) unless the owner wants one. Awaiting the owner's call; if kept, this ticket is done.

2026-10-29: owner: "yea lets keep it" (the portal) → item 4 kept as is ($0). **Ticket DONE** — all four items: exit door + emblem cascade, brazier fire, HD Warden (still, hover, breathing, core-overload defeat), portal unchanged. RD spend on this ticket: brazier $0.25, Warden stills/idle/destroy takes (PROMPTS rows 99–108). Next on the board: board-hd-09-cleanup.
