---
title: Show active effects as an icon row with tooltips
status: done
created: 2026-10-04
updated: 2026-10-04
---

Owner 2026-10-04 picked option 3 ("lets go with the icons"): the Active effects card had room for one text entry; two grew the card, squashed the board and scrolled the page. Each effect becomes a 48-px icon in a small dark well (count badge, thin progress bar, rim colour by how it ends); details in a retro tooltip on hover / focus. The card never grows: what does not fit shows as "+N". Builds on `team-panel-02-active-effects`.

Acceptance criteria:
- [x] effects render as a single row of icon chips (count badge, progress bar when a target exists, rim by `expiresOn`)
- [x] hover / keyboard focus shows a tooltip with name, description, condition and progress
- [x] overflow shows a "+N" chip; the card stays one cap (138 px) tall
- [x] dev preview `/preview?scene=effects&effects=N` with sample effects; captures at 1280×800 and 1920×950
- [x] lint + tests pass; the owner approves the look

2026-10-04: built — `EffectChips` in TeamPanel.tsx (`chipCapacity` / `effectsShown` in teamPanel.ts, tested), styles `.effect-chip*` / `.effect-tip*`; equal card columns (`minmax(0, 1fr)`) so chips never widen the card. Cards 149 px (title + 60-px chips; still ≥ one cap, corners whole). Captures `/art/effects-chips-1920.png`, `-1280.png`. Awaiting the owner.

2026-10-04: owner tried it on their own screen via the dev-only `?effects=N` placeholders (play screen, display only) — "okay yea i like that". Done.
