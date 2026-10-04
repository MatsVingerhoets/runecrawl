---
title: Show active effects as an icon row with tooltips
status: doing
created: 2026-10-04
updated: 2026-10-04
---

Owner 2026-10-04 picked option 3 ("lets go with the icons"): the Active effects card had room for one text entry; two grew the card, squashed the board and scrolled the page. Each effect becomes a 48-px icon in a small dark well (count badge, thin progress bar, rim colour by how it ends); details in a retro tooltip on hover / focus. The card never grows: what does not fit shows as "+N". Builds on `team-panel-02-active-effects`.

Acceptance criteria:
- [ ] effects render as a single row of icon chips (count badge, progress bar when a target exists, rim by `expiresOn`)
- [ ] hover / keyboard focus shows a tooltip with name, description, condition and progress
- [ ] overflow shows a "+N" chip; the card stays one cap (138 px) tall
- [ ] dev preview `/preview?scene=effects&effects=N` with sample effects; captures at 1280×800 and 1920×950
- [ ] lint + tests pass; the owner approves the look
