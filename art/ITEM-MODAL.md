# Item-use modal — spec (AGREED 2026-10-01, owner brief 2026-10-01)

One reusable, theme-neutral confirmation window for every item. Replaces the hero's speech-bubble item prompt
(`itemPrompt`). Visual target: `art/ref/item-modal-target.png` (owner's reference — a mock, not a source asset).
Tickets `item-modal-00…05`.

## 1. Flow (every item, no exceptions)

Hotbar tap → modal opens (never uses the item) → name, big sprite, what it does → "Use this item now?" →
**Use item** / **Cancel** → if the item needs a target or a choice, that selection UI opens **after** Use item →
the effect. Cancel (button, Escape, tap on the dimmed backdrop) closes it and consumes nothing.

| Item kind | Use item | Then |
|---|---|---|
| No target (Smoke Bomb, Tracking Rune, Recall Stone…) | enabled when usable | request `use-item` |
| Arm (Greedy Hands, Scavenger Bag, Mimic Lure) | enabled | request `use-item` (arms it) |
| Key / gate opener | enabled when a fitting locked door is next to you | one door → open it; several → door choice |
| Target items (Clairvoyance, Thief's Hand, Swap Stone, Blood Contract…) | enabled ("Pick a target") | picker (`sys-12` board select mode / `sys-13` modal steps), then **this modal again** naming the pick ("Use the Footprints on Cave slimes?") — never a bubble question (owner 2026-10-02) |
| Held (Shield, Mirror Charm, Portal Anchor, Lucky Coin) | **disabled** | — ("works on its own while you carry it" / "spent from a reward's Reroll button") |
| Not usable right now / effect not built yet | **disabled** | — (reason shown, modal stays open) |

## 2. Layout (fixed hierarchy)

```
        ◆ (small red gem crest, top centre)
 ┌ [ ITEM NAME — title plaque ] ┐
 │      [ LARGE ITEM SPRITE ]   │   integer-scaled icon, faint neutral halo, corner ticks
 │  rarity (small, under the sprite or in the plaque)
 │ ┌ description panel ───────┐ │   1–3 short sentences from item data
 │ └──────────────────────────┘ │   optional warning line (hostile / one-way), why-not line when disabled
 │ ──────── ◆ ────────          │   divider
 │      Use this item now?      │
 │   [   USE ITEM   ] primary   │   red / brass
 │   [    CANCEL    ] neutral   │   dark brown / brass
 └──────────────────────────────┘
```

## 3. Look

- Neutral, not dungeon-themed: aged parchment / light-stone panel with subtle cracks and wear, dark iron corner
  brackets with rivets, restrained brass accents, simple geometric ornament, one small red gem at the top.
- **Forbidden:** hieroglyphs, ankhs, scarabs, any biome motif (tomb, ice, forest, lava, demon), Material/rounded
  UI, glass, smooth gradients, high-res art.
- Same apparent pixel density as the board (2 screen px per art px), nearest-neighbour, chunky borders.
- Backdrop: dim the board (no heavy blur); the modal is the only focus.
- Rarity: small text or a tiny accent (gem / plaque rivet tint) — never recolour the whole modal. Must not rely on
  hue alone (shared with the `item-12` rarity cue).
- Palette: new **UI neutral** rows (parchment, stone, iron, brass, gem red, button red/brown) added to
  `art/CONTENT-KIT.md`; content-check rules apply except the warm-only rule where the iron greys need it (to agree).

## 3b. UI neutral palette (AGREED 2026-10-01, item-modal-00)

Sampled from the reference and snapped to the kit where a kit tone fits. Review page `/art/ui-palette.html`,
capture `/art/ui-palette-proposal.png` (flat colour test with CSS boxes — not the frame art).

| row | tones (dark → light) | use |
|---|---|---|
| outline | `#2c1f10` | every outline and the text ink (kit joint brown, never black) |
| parchment | `#a8875a` `#b8955f` `#c29d68` `#d6b882` `#e3c590` `#e8d9b0` `#ecd3a2` | cracks, panel edge, description panel, page, highlight; `#e8d9b0` = the board label parchment (§9) |
| stone frame | `#6f5a40` `#977c5a` `#b89b75` `#cdb48c` | border blocks and their bevel |
| iron | `#3a3430` `#4b4642` `#6a625a` `#8a8178` | corner brackets, rivet plates — warm greys (R > G > B) |
| brass | `#6b5a30` `#7a5c28` `#9a7830` `#b8923c` `#d0a048` | trims, rivets, divider gem — the kit's worn gold + one light tone |
| gem red | `#5a1a16` `#a02622` `#c8402e` `#e88a6a` | the top gem only (2-px glint) |
| button red | `#5c1a18` `#7e2120` `#a2392e` | Use item: shadow, fill, top light |
| button brown | `#3f2c20` `#604330` `#7d5a40` | Cancel, same three roles |
| backdrop | `#1e150a` at 72 % | dims the board |

Disabled Use item: stone `#6f5a40` fill, parchment `#a8875a` text, brass `#6b5a30` trim (plus the reason line — never
colour alone). Rarity: the small text line in brass `#6b5a30`; any tint is a later `item-12` decision.

Rule exceptions vs `CONTENT-KIT.md` §3 (UI chrome, like the board labels — not board art):
- the **luminance caps (150 / 120)** do not apply: parchment is light by design;
- **saturation up to 0.80** for the gem and button reds (the kit cap 0.70 makes them read brown);
- everything else holds: no black (outline `#2c1f10`), every neutral warm (R ≥ G ≥ B), the item sprite itself still
  passes `content-check`.

## 4. Size and motion

- About 35–50 % of the desktop viewport width, max width ~ 420 px, centered; narrow screens: up to ~92 % of the
  width, everything wraps (long names, long descriptions), buttons ≥ 44 px tall.
- Sprite ~100–160 px apparent, integer scale of the source icon (24 px icon × 5 = 120 px).
- Open: fade + scale 0.96 → 1 in ~160 ms; close: fade ~120 ms; no bounce; `prefers-reduced-motion` → no scale.

## 5. Data (no per-item modal code)

From the item registry (`shared/src/game/items.ts`): `name`, `rarity`, `description` (rewritten to 1–3 short
sentences), optional `warning`, `icon` (by naming rule `ui_item_<id>_01`). Availability comes from one function
(client pre-check, the server still decides): usable / disabled + reason. No `requiresConfirmation` flag — every
item confirms (owner, 2026-10-01).

## 5b. Idle animation

Every item gets a small whimsical idle loop (owner, 2026-10-01: "a key can move up and down, the cloak can shimmer")
— ticket `item-anim-01-idle-loops`, drawn from the approved `item-12` icon. The modal plays it on the big sprite
(integer scale, crisp); reduced motion shows the still icon. **The hotbar never animates** (owner, 2026-10-01): slots
always show the still icon.

## 6. Decisions (owner, 2026-10-01)

1. Items without an icon yet: a **neutral stand-in sprite** (`item-modal-05`) until `item-12` draws the real one.
2. Built as a **DOM overlay** over the board (like the hotbar) with authored pixel-art frame pieces.
3. Fonts: **Jersey 10** for the title, the text and the buttons.
4. Idle loops: **modal only**; the hotbar never animates.
5. Order: `sys-05-hostile-resolution` first, then the modal tickets.
6. Density: the board's **blocky 2× pixels**, not the reference's finer detail (owner, 2026-10-01: "lets try with the somewhat blockier style we use now").

First piece (`item-modal-01`, **approved** 2026-10-01): stone border + iron corner plates, `scripts/modal-kit.mjs` →
`ui_modal_frame_01` (9-slice: 18-px corners, 10-px edges) and the capture `/art/modal-frame-01.png`.

Palette rows agreed with the first frame piece (owner, 2026-10-01: "oh i like that approach").
