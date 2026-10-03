---
title: Design-system page: every sprite in a grid
status: done
created: 2026-10-03
updated: 2026-10-03
---

Owner, 2026-10-03 (after approving item-icons pass 3): "I would like to have a design system page where I can see all the sprites made in a grid-like fashion."

Built 2026-10-03: dev route `/design` (`client/src/docs/DesignPage.tsx`, linked from the spec pages' nav). Sections: Palettes (kit palette + the item palette rows), Item icons (every registry item + the three keys in a hotbar slot at the 56 / 48 / 40 px sizes, rarity, stand-ins marked "not drawn yet"), UI chrome, Room kit, Room content, Boss room, Portal, Wear overlays (collapsed). A family card shows a sprite with its frames / states / parts as a strip (Warden: 23 more; portal: 32 frames; boss door: 17 states); hover shows the manifest note. Data: `scripts/design-index.mjs` (part of `npm run art:build`) writes `client/public/art/design/index.json` from `art/manifest.json` + the `ui_*` sprites with each PNG inlined as a data URI — one request instead of 250 image fetches, which ran the headless browser out of resources (`ERR_INSUFFICIENT_RESOURCES`). Styles `.design-*` in `styles.css`. Verified: desktop (1280) and 390 px, console clean. Captures `/art/design-system.png`, `/art/design-system-phone.png`.

Acceptance criteria:
- [x] Every sprite in `art/manifest.json` and every `ui_*` sprite appears, grouped by section, at pixel scale
- [x] Items listed from the registry; missing icons show the stand-in and say so
- [x] Palettes shown as swatches
- [x] Rebuilds with `npm run art:build`; desktop + phone verified, console clean
