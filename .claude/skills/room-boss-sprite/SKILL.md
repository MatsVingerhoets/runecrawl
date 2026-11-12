---
name: room-boss-sprite
description: Make a Monster Room boss for the RuneCrawl board end to end — Retro Diffusion still from the OSRS Wiki render, its RD idle animation, the floor shadow, and installing it so rooms show it by the task's pool id. Use when the owner asks for the next boss sprite (Zulrah, a GWD general, …), a room boss's idle or shadow, or "do the next boss". The recipe was proven on Vorkath (task-pool-04, 2026-11-03); the canvas rule was fixed on Zulrah.
---

# Room boss sprite (still → idle → shadow → board)

One boss at a time, the owner approves each RESULT (look, size, motion). **No prompt OK needed** (owner 2026-11-04: "i do
not think i need to approve your prompts to rd anymore"): check the cost (`scripts/rd-send.mjs <json> check`, free), send
the still / idle straight away and report what it cost. The recipe is meant to one-shot; if a take misses, report it, fix
it for free where possible, and **ask before paying for a retake** of the same sprite.

Reference: Vorkath — `art/gen/candidates/room-boss/vorkath-take4.json` (still), `vorkath-idle-take1.json` (idle),
`art/PROMPTS.md` rows 109–113, DECISIONS 2026-11-03. Zulrah: rows 114–116 (the canvas rule).

## 0. Which boss

The key is the task's `pool` id before `#` (`shared/src/game/taskPool.ts`: `"pool":"zulrah#1"` → `zulrah`). Multi-boss
rooms (`mzv#1` …) have no look yet — not this skill. Read the boss's OSRS Wiki page for its look (wiki = source).

## 1. The render (free)

```
node scripts/room-boss-render.mjs <key> "<Wiki page>" [File:Name.png]
```

Saves the page's main image **untouched** to `art/gen/candidates/room-boss/osrs-<key>.png` and prints the boss's room size
(its aspect fitted into the 92 × 48 content area) and the RD canvas: always drawn at 2× and never narrower than 104 px (batch 5, 2026-11-05: 48–80 px canvases cut and squeezed tall bosses; the same bosses on 104–128 came out whole),
with 15 % spare room on both axes, rounded up, never narrower than the render. Check the image is the right form (e.g. Zulrah has three forms — pass
`File:` to pick). **Never downscale, crop, frame or pixelate the render** (owner: "this is RD's job"; a pre-shrunk input
lost all detail).

## 2. The still — ONE take (0.18 USD), sent without asking

`art/gen/candidates/room-boss/<key>-take1.json`, sent from that folder with `node ../../../../scripts/rd-send.mjs`:

```json
{
 "prompt": "<Boss>, the <what it is> from Old School RuneScape, as in the reference render: the whole <boss> from <one end> to <the other>, <view and pose>, <3–6 distinctive features with colours>. <Its widest parts, e.g. both fists / both fins> fully inside the image, empty space on every side. The render only shows its look; do not copy the 3D shading. Draw it in the clean bold-outlined pixel style of the two small characters, filling the image with a thin white border, nothing touching the edges; bold dark outline, 3-4 tones per material, no dithering, plain white background",
 "prompt_style": "rd_pro__default", "width": <canvas w>, "height": <canvas h>, "num_images": 1,
 "remove_bg": true, "return_non_bg_removed": true, "bypass_prompt_expansion": true,
 "reference_images": ["@osrs-<key>.png", "@../warden/style-ref-thurgo.png", "@../warden/style-ref-duradel.png"]
}
```

- Canvas = the printed one. Describe colours and named parts (as Graardor / K'ril / Duke), never textures ("muscular", "shaggy fur", "scaly" pushed batch 5 to realism). `rd_pro__pixelate` was tried (row 168): it copies the 3D render, no outline — not for bosses. When the owner sends a picture of the boss, it IS the reference (paint over any logo, nothing else). Why: RD draws the boss as big as the canvas and ignores the border it is asked for, and it
  can place it off-centre; every cut so far (Vorkath take 1, Zulrah takes 1–2) came from a canvas narrower than the render
  (Zulrah's 0.83 vs its 0.90 cut the fin while 10 px stayed empty on the right). Tall bosses at 40 × 48 lost their head.
  Graardor take 1 (canvas right, but no "empty space on every side" line) still reached the left edge: keep that line. A
  small cut is fixed for free: `node scripts/room-boss-close-edge.mjs <in> <out>` closes it with the outline colour.
- **Tall, slim subjects (render aspect below ~0.6) need a tall canvas** — keep the 104-px minimum width and raise the height to match the render's aspect (e.g. 104 × 200), not the printed 104 × 112: RD fills the canvas, so the Tormented Demon (aspect 0.48) came out as wide as he is tall on 104 × 112, twice (owner 2026-11-10: "squished af").
- Prompt ≤ ~800 characters (rd_pro 502s on long prompts). Check the cost, then send.
- Do NOT use `rd_pro__edit` / `rd_pro__pixelate` (muddy render copies, Vorkath takes 2–3).
- `rd-send.mjs` answers 202 → `node scripts/rd-poll.mjs <task_id> art/gen/candidates/room-boss/<key>-take1` (from the repo root).

Then the free checks + previews:

```
node scripts/room-boss-check.mjs <key> art/gen/candidates/room-boss/<key>-take1-0.png
```

Loose specks (e.g. a "pool" that came out as dots): `node scripts/room-boss-despeck.mjs <in> <out> [max px]` removes
every small group not attached to the body — only removes, never redraws.

FAIL on an edge = cropped → report, don't present as good. "exceeds 92 × 48" is expected with the spare room / 2× —
show it unshrunk first; once the owner approves the look, offer size options (`node scripts/room-boss-sizes.mjs <key> <still> <key>-sizes-vN 60 70 80`: k_centroid shrinks side by side in the
room; Graardor: 46 / 60 / 70 %; the owner picked 70 % = 65 × 73 on the board, "the size is perfect" — the
reference for big humanoids) and shrink it to the room size with RD's `k_centroid_downscale`
(`run_edit_tool`, 0.001 USD; the pixel-art resize the owner approved) and re-run the check on the result. **White bosses (the Olm, 2026-11-12):** run the shrink with `HALO=once` (the repeated halo clearing eats a white body) and first close holes the background remover cut into the body: `node scripts/room-boss-fill-holes.mjs <in> <out>`. Never an RD
retake for size: `node scripts/room-boss-shrink.mjs <in> <out> <percent>` (keeps the transparency, clears the white
halo k_centroid leaves). Tall bosses may rise over the top wall (owner 2026-11-03, Zulrah at 90 % of its 2× take: about
89 × 87, standing on the enemy contact point, its top over the wall band; `tall: true`, up to `ROOM_BOSS_TALL_H` = 96). A
boss that lives in water (Zulrah's swamp) gets a small RD puddle prop under its base — plain, NO outline (the owner preferred
it without), with a scripted ripple (`scripts/zulrah-ripples.mjs`: ONE big ring from just outside the footprint to the rim,
the puddle's mid tones, 16 frames at 8 fps; owner: "that is so good"). Mock the pair with
`node scripts/room-boss-base-mock.mjs <key> <still> <prop> <cx>`. Small hand fixes on the still (e.g. Zulrah's see-through
chest, `scripts/zulrah-chest-fix.mjs`: fill enclosed transparent holes with the neighbouring material) are fine; never restyle. Look at
both images yourself, then give the owner the full links it prints (`https://runecrawl-dev.matsv.me/art/<key>-still-room.png`,
`…-still-8x.png`). Log the take in `art/PROMPTS.md` (next row number), commit.

## 3. The idle — after the still and its size are approved (0.14 USD, sent without asking)

```
node scripts/room-boss-anim-in.mjs art/gen/candidates/room-boss/<key>-still.png art/gen/candidates/room-boss/<key>
```

`<key>-still.png` = the approved still at its room size (after the k_centroid shrink). Trims + pads it 12 px (no scaling) → `<key>-anim-in.png` (+ its own palette `<key>-anim-palette.png`); note its size.
`<key>-idle-take1.json`:

```json
{
 "prompt": "<the boss> breathing slowly and menacingly: <2–4 small motions — chest rises and falls, tail tip sways, head dips a little>; <its feet / base> stay planted in the same place, the body does not move sideways, same size and colours",
 "prompt_style": "rd_advanced_animation__idle", "width": <anim-in w>, "height": <anim-in h>, "frames_duration": 8,
 "return_spritesheet": true, "num_images": 1, "input_image": "@<key>-anim-in.png", "input_palette": "@<key>-anim-palette.png"
}
```

**Idle prompt rules (learned on Zilyana, 5 takes, 2026-11-04):** keep the style `rd_advanced_animation__idle` —
`subtle_motion` ($0.25) was tried and dropped (owner: too strict when the prompt pins parts; with a loose prompt it grew two
extra wings and moved the belly). Name the pose that must hold in RD's own terms ("her crossed legs and her feet stay in
the same pose") and never write "walk" / "step", not even negated — it primes stepping. Humanoid bosses with a pose that
reads as mid-step (crossed legs) are the risk; check every frame's legs. Colour swaps (K'ril, Zilyana takes 1) come with
long motion lists: keep it to 3–4 motions, "same size and colours".

RD may round the frame size up (Vorkath 103 × 60 → 104 × 64) and lays the sheet out either way — 2 columns × 4 rows
(Vorkath) or 4 × 2 (Zulrah, 112 × 112 frames): read the sheet's size; the preview page and the install script read the
column count from it.

Preview it live — the owner judges motion only where it plays:

```
cp art/gen/candidates/room-boss/<key>-idle-take1-0.png client/public/art/<key>-idle-raw-sheet.png
cp art/gen/candidates/room-boss/<key>-anim-in.png client/public/art/<key>-still-anim.png
```

→ `https://runecrawl-dev.matsv.me/art/room-boss-idle-preview.html?boss=<key>&w=<frame w>&h=<frame h>` (6 and 8 fps; a base prop shows under it: `client/public/art/<key>-base-sheet.png`, a strip of `&bn=` frames at
`&bfps=`, its centre `&bx=` px right of the boss's left edge). Capture it
(`scripts/cdp-poll.mjs http://workspace:5173/art/…`) to check it renders before sending the link.

**Use RD's raw frames.** Known RD idle faults, each fixed for free with a targeted script: stray pixels outside the outline
(Vorkath, `scripts/vorkath-idle-fix.mjs`); eyes that grow into white blocks and wander (Graardor: paste frame 1's eye patch
into every frame, moved along RD's own eye path, `scripts/graardor-eyes-fix.mjs` — the owner wants frame 1's eyes intact). A loop that jumps from the last frame to the first (Cerberus): play it forward and back (`scripts/cerberus-idle-pingpong.mjs`, 14 frames; preview `&n=14`). The automatic flicker cleanup "destroyed the tail" on Vorkath. Only fix what the owner points at,
with a small targeted script (`scripts/vorkath-idle-fix.mjs` is the model: clear stray pixels outside the outline; where
that would open the outline, use the outline colour) → `<key>-idle-fixed.png`, copied to
`client/public/art/<key>-idle-fixed-sheet.png` (the preview shows it first), plus a before/after image. **6 fps for every
boss** (owner 2026-11-03) — don't ask again.

## 4. Install on the board

```
node scripts/room-boss-install.mjs art/gen/candidates/room-boss/<key>-idle-<fixed|take1-0>.png <frame w> <frame h> 8 <key> "task-pool-04: <Boss> … (owner approved <date>), PROMPTS rows …; <fps> fps (owner)." <fps>
```

Cuts the frames to one shared box → `art/gen/enemy_<key>_f00…f07.png` + `art/manifest.json`, and prints the
`ROOM_BOSS_ART` line with a shadow suggestion. A base prop (a looping strip):

```
node scripts/room-boss-base-install.mjs <strip.png> <frames> <key> <cx> "<comment>" 8
```

→ `enemy_<key>_base_fNN` + the `base: { w, h, frames, fps, x, y }` field (top-left at the boss's left edge + x, the contact
point + y; Zulrah: x 27, y -6 to match the approved mock). A boss with a base gets no shadow; a tall one gets `tall: true`. One wider than 92 px (KBD's idle wings: 101) gets `wide: true` — up to `ROOM_BOSS_WIDE_W` = 104, on the floor 12 px clear of the side walls. Add that line (with a comment: owner notes, PROMPTS rows) to `ROOM_BOSS_ART`
in `client/src/game/roomKit.ts` — that one line gives the content size, the loop, the wide boss slot, the ground shadow and
`enemySpriteFor` (rooms pick the boss by pool id). Then:

```
npm run art:build                                   # boss frames build into their own sheet, client/public/tiles/bosses.{png,json} (≤ 4096 px tall; check `bosses:` in the output)
npx tsc -p client --noEmit
NODE_OPTIONS=--max-old-space-size=1536 npx vitest run --root client --maxWorkers=1
```

Shadow: `node scripts/room-boss-shadow-fit.mjs <key> <a-b> …` (the columns of each foot that stands on the floor — not a claw that hangs in the air) prints the smallest oval that passes `room-boss-shadow-check.mjs` in every frame; a boss in its own water (the Leviathan) gets `shadow: false`.

Find a room with the boss (`curl -s -b /tmp/cj "http://127.0.0.1:5173/api/game?reveal=1"`, rooms whose `task.pool` starts
with `<key>#`) and capture `http://workspace:5173/preview?scene=walk&room=<room id>` (retry until `board: true`); crop and
zoom the room and judge the **shadow**. **The shadow rule (owner 2026-11-04, after five Hydra attempts):** one soft oval DIRECTLY under the
standing boss that covers its whole lower sprite — from the outermost foot/claw to the tail end, and deep enough that every
foot stands on it and the floor between the legs and under the tail is dark (`shadow: { x, w, lift, ry }`; `ry` deepens it
for feet at different depths, e.g. Hydra `{ x: 13, w: 68, lift: 7, ry: 9 }`). A flying/hovering boss: the same oval a bit
off below it. Never shapes traced along the body, never a narrow oval under one part. **Measure it before showing:**
`node scripts/room-boss-shadow-check.mjs art/gen/enemy_<key>_f00.png '<shadow json>' <foot cols a-b> …` must print `ok` for
every foot (every floor pixel around each foot inside the oval — Hydra's v6 "looked fine" to me and left 19 back-foot pixels
outside). Then judge it on the capture: it sits where the feet stand and spans the body (`shadow: { x, w, lift }` — `lift`
raises it when only claw tips reach the bottom row). Vorkath's approved shadow: full width, lift 3. Many-legged bosses (spiders, scorpions): give `room-boss-shadow-fit.mjs` EVERY leg tip, the back legs that end higher up included — fitting only the lowest rows left Venenatis' and Scorpia's back legs off the shadow (owner 2026-11-06: "looks weird").

## 5. Close out

`art/PROMPTS.md` rows, ticket `task-pool-04-room-boss-sprites.md` (boss list), PROGRESS.md, and commit the art, scripts
and docs together. Note the RD balance after each paid call.
