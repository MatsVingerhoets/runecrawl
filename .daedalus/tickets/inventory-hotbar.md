---
title: Team inventory hotbar (Minecraft-style)
status: doing
created: 2026-09-29
updated: 2026-10-01
---

Owner, 2026-09-29: the team inventory (backend done in `team-inventory`) is shown as a fixed hotbar of slots at the bottom of the board, visually like Minecraft's: a row of framed slots, each with the item icon and a stack count, in the tomb palette. Clicking an item uses it where it can be used (key on a locked door next to you); unusable items say why. Replaces the "Inventory:" text line. Blocked by: item-icons-01 (prototype at least).

Acceptance criteria:
- [x] Hotbar of N slots (count agreed with the owner) pinned to the screen (not the board: no pan/zoom), mobile-friendly tap targets
- [x] Icon + stack count per slot, empty slots drawn; tooltip / long-press shows the item name
- [x] Use from the hotbar goes through the existing server actions (e.g. use-key); errors shown; live updates via the WS refresh
- [ ] Hooks for the chest animation: an item flies into its slot (`anim-01-chest-open`)
- [ ] Verified with shots (desktop + 390 px wide); owner approves

2026-10-01 step 1 (awaiting the owner): owner — under the board, never over it. `Hotbar.tsx` (9 touching DOM slots, 56 px = 28×28 authored after the owner asked 20 % bigger twice, steps down to 48 px `_m` below 560 px and 40 px `_s` below 460 px; stack count from 2 in Tiny5 parchment, title = item name; items without an icon show a short name), `ui_slot_01` 20×20 authored by `scripts/hotbar-kit.mjs`, shown on `/preview?scene=hotbar` only (not in the game yet). Captures `/art/hotbar-01.png`, `/art/hotbar-01-x3.png`; fits 390 px. Open: owner's verdict on the slot look; then wire into the game (replace the text "Inventory:" line) and use-on-click.

2026-10-01 step 2: owner approved the look and the 56-px size ("thats better"). Wired under the real board in `App.tsx` (the TextBoard "Inventory:" line removed). Tap rules in `client/src/game/hotbarUse.ts` + tests: a key opens the one locked door next to you that takes it, asks "the north / east … door" when several fit, otherwise says why; other items "do nothing yet"; fixed slot order (keys by metal, then shield, dash, skip, clairvoyance, steal, then A–Z) because jsonb does not keep pickup order. Verified: game page shot (empty bar under the board), preview tap shows the note. Not yet tried live with a real key (the owner's team holds none). Left: the chest-animation hook (anim-01) and the owner's final OK.

2026-10-01 step 3 (owner): hotbar feedback is a speech bubble over the hero, as if it talks to you — not text under the bar. `drawSpeech()` in `PixiBoard.tsx` (`speech` prop, own layer over the board; parchment, 2-px joint-brown outline, chamfered corners, stepped tail onto the name plate; fonts `FONT.speech` / `FONT.answer`), lines first-person ("None of the doors here take this key.", "I don't know how to use this yet."); a remark fades after 3.5 s, a question ("Which door should I open with the bronze key?") stays with tappable answers + "never mind"; a move or new item silences it (`speechStamp`). Preview `/preview?scene=hotbar` (`&ask=1` = sample question). Captures `/art/speech-remark.png`, `/art/speech-ask.png`, `/art/speech-ask-x3.png`, `/art/speech-ask-phone.png`. Not verified: tapping an answer in the canvas (the sample's answers do nothing; real ones call use-key).
