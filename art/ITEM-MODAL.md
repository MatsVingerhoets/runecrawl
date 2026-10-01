# Item-use modal — spec (DRAFT, owner brief 2026-10-01)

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
| Target items (Clairvoyance, Thief's Hand, Swap Stone, Blood Contract…) | enabled | picker (`sys-12` / `sys-13`), then confirm the pick |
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

Still to agree in `item-modal-00`: the UI-neutral palette rows.
