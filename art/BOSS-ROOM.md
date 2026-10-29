# Boss room — visual specification (owner brief, 2026-09-29)

> **Superseded in look by `art/BOARD-HD.md` (2026-10-29, board-hd-09).** The boss room is now the Board HD kit: wall B
> `boss_wall_top_03`, `boss_path_03`, `boss_dais_03`, `boss_pillar_03`, the brazier `boss_brazier_03` (+ its fire
> loop), the exit door `boss_door_02_*` with the lit emblems, and the HD Warden `boss_warden_02` (hover, breathing
> idle, core-overload defeat). The half-size parts named below (`*_01`, `scripts/boss-kit.mjs`, the old Warden and
> its crumble death, `scripts/warden-kit.mjs`) were removed; this file stays for the composition rules.

> Binding for the `boss-kit-*` tickets. The boss room is the most important room of a labyrinth and must read as
> such at a glance — through **architecture and composition, not props** — while clearly belonging to the room kit
> (`art/ROOM-KIT.md` is the strict reference). Game rules (teleport, visibility before it is found) live in
> `boss-teleport-00-spec`; this file is only the look.

## Keep (identical to the room kit)

Pixel density (authored ½, shown ×2), strict flat orthographic top-down, even lighting (no cast shadows across the
floor, no glow halos), the kit palette, dark-brown `#2c1f10` lines (never black), wall → floor on a solid 2 px base
line, a calm low-contrast floor, labels in the Pixi text layer. Same readability: the boss, the label and the team
tokens must stay the clearest things in the room.

## Make it important through

| lever | how |
|---|---|
| **symmetry** | the room is mirror-symmetric about its vertical centre line: back wall, dais, pillars, braziers, floor pattern |
| **imposing back wall** | the top band is **twice as tall** (48 px vs 24) and ornate: a heavy cornice, two carved registers of glyphs that face the centre (mirrored, as on real ceremonial walls), two engaged pilasters and a **winged sun disk** over the centre, then a double course of blocks |
| **ceremonial floor** | a **processional path** inlaid in the floor from the bottom wall to the dais: two thin border lines + slightly different stone inside, subtle (no bright inlay) |
| **focal point** | a stepped **dais** under the sun disk, centred at the top of the floor: the boss stands on it |
| **ceremonial architecture** | **four pillars** flanking the path (two per side, one of them may be a broken stump); **two braziers** flanking the dais |
| **atmosphere** | contrast in the architecture (darker risers, deeper joints), not in effects; the only warm light is the two braziers' fire and the sun disk — both **animated** (owner, 2026-09-29): a 4-frame fire loop in each brazier, out of step; a slow ping-pong glow pulse on the disk (≈ 2 s) |

## Composition (screen px, room 368 × 368 = 2 × 2 cells + the gap)

```
 y 0   ┌──────────────── back wall 48 px: cornice · glyph registers · pilasters · sun disk · block courses ───────────────┐
 y 48  │ side wall 16 │            brazier    [ dais 160 × 80, 3 steps ]    brazier             │ side wall 16 │
       │              │     pillar                                                    pillar       │              │
       │              │                         ║ processional ║                                   │              │
       │              │     pillar (or stump)   ║     path      ║                  pillar          │              │
       │              │                         ║   ≈ 48 wide   ║          (tokens stand here)      │              │
 y 352 │              │                     label band (boss name)                                │              │
 y 368 └──────────────────────────────── bottom wall 16 px (kit strip) ─────────────────────────────────────────────┘
```

- **Clear areas:** the dais top (boss), the lower half of the path and the floor either side of it (tokens), the label
  band at the bottom. Pillars and braziers sit ≥ 24 px from the path and the dais so nothing crowds them.
- Side walls, bottom wall and bottom corners are the kit parts (walked by `tileRun()`); the top corners become 48 px tall.

## Palette

The kit's own tones only — `#896a3e #745c3a #6a512e #5f4828 #543e23 #443118 #352615 #2c1f10 #2b1f10` (walls) and the
floor's working colours `#715836 #6a512f #634b2b #5c4527 #523c20 #48351e`. Accents stay the kit's accent row and stay
tiny: faded red `#a53f2a` (the sun disk, the brazier embers), faded teal `#5b7d8a` (at most a few pixels of wing
detail). **No gold, no bright highlights, no white**; the lightest stone tone in the room is `#896a3e`, as in every room.
**Glow exception (owner asked for a glowing orb):** the sun disk's pulse alone may use two ember tones, `#b8562f` (a
semi-transparent halo of 1–2 px on the stone) and `#c8703a` (the disk at its peak); nothing else in the room glows. **Door flare** (owner, 2026-09-30: "a bigger orb flare"): only during the exit door's reveal, `boss_sunglow_01_flare` — a ≈ 6-px round halo in `#b8562f` (dithered at its rim) and `#e0935a` at the disk's centre.

## Parts (one at a time, each judged in the real boss room before the next)

| # | part | size (screen / authored) | how |
|---|---|---|---|
| 1 | `boss_wall_top_01` + `boss_corner_tl_01` / `_tr_01` | 336 × 48 (168 × 24) · 16 × 48 (8 × 24) | authored by `scripts/boss-kit.mjs` from the kit tones |
| 2 | processional path | ≈ 48 × 256, floor overlay | authored (lines + stone tone, on the floor's own colours) |
| 3 | dais | 160 × 80 (platform 120 × 60, room for an 80 × 96 boss) | authored: 3 nested steps, lit top edges `#896a3e`, risers `#543e23` / `#443118` |
| 4 | pillar + broken stump | 40 × 40 each | authored top-down: square plinth, ROUND capital (lit upper-left rim) with a carved ring; stump = the plinth + a narrower shaft with a lighter broken top |
| 5 | brazier | 32 × 32, 4-frame fire loop at 5 fps | authored: bronze-brown bowl seen from above, embers + a small flame tongue flickering (owner: animated), the two braziers out of step |
| 6 | wear + final composition | — | kit wear overlays on the walls / floor edges only, then the owner's sign-off |

Statues are left out on purpose: a statue seen from straight above is a blob at this size; the pilasters and the
carved registers carry the figurative detail instead. The teleport arrival (return teleport) is `boss-teleport-04`.

## Game rules (boss-teleport-00, owner 2026-09-30)

| rule | decision |
|---|---|
| way in | ONLY a teleport room (kind `teleport`, no task) in one of the ~25 % rooms farthest from the start by walking distance (locked doors not counted), random per seed; no passage from the grid |
| using it | arriving in the teleport room asks "Teleport to the boss / Not now"; there is **no way back** (the prompt says so) |
| before arrival | the boss room is always drawn beside the grid but **blacked out** like unvisited rooms; the server sends nothing about it |
| after the boss | a big, impressive door appears in the boss room with the question to continue to the next labyrinth |
| locked doors | optional extras, never needed for the teleport: treasure, shortcut, lookout, mimic (`locked-rooms-01-rules`); count scales with board size |
| boards | three rectangles, same for every team: 7×7 (start top-left), 6×8 (bottom-left), 10×5 (top-right) |
| server | `RoomKind 'teleport'`, `Edge.teleport` (one-way, taken with `POST /api/game/teleport`, never walked); the boss room / teleport edge are only in the view once visited |

## Status

- 2026-09-29 — spec written; part 1 (back wall) approved by the owner ("ooh i like the back wall").
- 2026-09-29 — part 2 (processional path) approved ("it looks good"); the floor tile is centred on the axis so the whole room is mirror-symmetric.
- 2026-09-29 — part 3 (dais) approved ("this looks good!") after enlarging it so the boss fits (platform 120 × 60 for `BOSS_SPRITE` 80 × 96, contact `BOSS_CONTACT`).
- 2026-09-29 — part 4 (pillars) approved ("i think they work"): round capitals on square plinths (a square top read as a floor tile), lower right a broken stump.
- 2026-09-29 — part 5 (braziers) approved ("they look good!"): stone plinth + muted-bronze bowl + four embers, 24 px either side of the dais.
- 2026-09-29 — part 6: kit wear on the outer walls and floor edges only (`bossWearParts()`); final shot beside normal rooms `/art/boss-room-final.png`. Awaiting the owner's sign-off.
- 2026-09-29 — braziers animated (owner): a slow 4-frame fire loop, the two out of step; still no glow.
- 2026-09-29 — animation (owner): brazier fire loop `boss_brazier_01` + `_f1…_f3` (5 fps, the two braziers out of step) and the sun-disk glow `boss_sunglow_01_f1…_f5` (ping-pong at 4 fps, an overlay derived from the wall's own disk pixels), played as `AnimatedSprite`s from `Part.frames`. Captures `/art/boss-glow-peak-x3.png`, `/art/boss-glow-low-x3.png`, `/art/boss-anim-room.png`. Awaiting the owner.
- 2026-09-30 — exit door (ticket `boss-exit-door`): sealed + open end states `boss_door_01_sealed` / `_open` (a 72 × 22 gate under the sun disk, slab lifts up), awaiting the owner before the opening frames.
- 2026-09-30 — exit door end states approved ("that seems cool"); reveal built: 9 slab frames, 2.1-s sequence (orb flare → heavy slab lift with a 1-px rumble and stone dust → open), `/preview?scene=boss-door`, capture `/art/boss-door-reveal.png`. Awaiting the owner.
- 2026-09-30 — owner: only change = a bigger orb flare → `boss_sunglow_01_flare` (wide ember halo + a brighter centre), holding at full while the slab starts to move. Capture `/art/boss-door-reveal.png`.
- 2026-09-30 — owner: slower ("drag out the drama") → the reveal takes 3.5 s: activation 0.8 s, slab 2.4 s, settle 0.3 s.
- 2026-09-30 — owner brief (boss-exit-door-02, "an ancient hidden mechanism"): the sequence is now collapse 1.2 s (the Warden crumbles) → pause 0.4 s → the orb sputters awake and flares 0.45 s → jolt 0.2 s (±2 px, grit shaken out of the seams, the slab's seal eye lights) → the slab grinds up 1.8 s (slow start, steady middle, easing in; 1-px screen frames `boss_door_01_s01…s15`; ±1-px rumble, grit from the lintel, chips off its edge) → settle 0.25 s (1-px thud, a last puff) = 4.3 s. The passage behind is darker (`#120c06` far → `#241a0d` near → the sill). Captures `/art/boss-door-sequence.png`, `/art/boss-door-grinding.png`.
- 2026-09-30 — (superseded by the line above) owner: "make the door wait a bit longer" → activation 2 s (the Warden crumbles in ≈ 1.15 s, the orb builds to its full flare, the rumble starts at 1.2 s), then the slab 2.4 s: 4.7 s in total.
- 2026-09-30 — exit door approved ("this is fantastic"); ticket `boss-exit-door` done.
