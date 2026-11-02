---
title: Make the boss teleport portal more special
status: done
created: 2026-11-02
updated: 2026-11-02
---

Owner 2026-11-02 (while the Ancient Portal pairs got their own colours): "making the boss portal a bit more special is also needed, but make a ticket for that so we do that after this." The boss teleport is the same purple portal loop as the kit portal (`portal_01`), only its colour sets it apart from the Ancient Portals — it should read as the way to the boss at a glance.

To do first: propose 2–3 directions (e.g. a bigger/ornamented ring, a boss-themed rune ring per board, a stronger glow or a beam) as mocks in a real room, owner picks one before any art is made. Keep it clearly apart from both Ancient Portal pair colours (brown/teal, green/gold, red/amber). Mind the board atlas: it is ~99 % full (4059 of 4096 px after portal-links-01) — new animated frames need space found first (trim transparent margins, drop unused frames, or a sheet setup the headless renderer survives).

Acceptance criteria:
- [x] options shown in a real room at gameplay scale, owner picks one (A + B)
- [x] built (scripted), shows on all three boards
- [x] checked on screen (1280, portal scene), owner OK on the identical mock

2026-11-02: owner: "can you give me a preview of each?" → mocks of A (grander ring: bigger, black stone, gold trim, 4 gold crown points), B (purple light beam + rising sparks over today's portal) and C (board stone rim + boss face at the top: Warden / Olm / Verzik), drawn by `scripts/boss-portal-mocks.mjs` with the kit portal's loop, playing in a real ToA room at 3× on https://runecrawl-dev.matsv.me/boss-portal/index.html (strips in client/public/boss-portal/, not in the atlas). Waiting for the owner's pick.
2026-11-02: owner: "can you combine a and b?" → A + B mock (option `ab`) at the top of the same page: A's ring with the beam; the ring hides the beam's base, only ~20 px of it shows above the crown inside the room.
2026-11-02: owner: "yea the A+B looks fucking sick" → built. `node scripts/boss-portal-mocks.mjs game` renders the mock's exact canvas and stores it at ½ size in two layers: `portal_boss_f00…31` (ring + beam, unlifted, top 6 rows cut) and `portal_boss_shadow_0…6` (one per lift). PixiBoard `bossPortal()` doubles both and floats the ring by `portalLift(f)` whole screen px over the matching shadow — verified identical to the approved strip (0 differing pixels over 32 frames). portal_01 left the atlas (only the boss teleport used it); atlas 4018 / 4096 px. A full-size 80 × 112 set did not fit, and a 2048 × 2048 or 1024 × 8192 sheet froze the capture browser.
