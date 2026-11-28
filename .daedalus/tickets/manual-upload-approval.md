---
title: Let players claim a drop, kill or CA with a screenshot
status: done
created: 2026-09-26
updated: 2026-11-28
---

Fallback when Dink missed something (owner 2026-11-28, see DECISIONS). One screenshot per claim, showing that day's event password in the in-game chat. The claim is PENDING: it counts for nothing and the team cannot finish that room's task until an admin accepts it (no counting first and rewinding later). Desktop only, like the rest of the play screen. The admin side is `manual-upload-review`.

Acceptance criteria:
- [x] Opened from the task plaque (no new text panel): a small modal picks the claim — an item drop for the room's task, a kill, or a Combat Achievement — and one image; today's password is shown in it
- [x] The image is stored under DAEDALUS_DATA_DIR (never in the repo), size / type checked; image metadata kept in `raw`, never trusted
- [x] Server writes one pending claim (`drops` source `manual` / status `pending`, or a pending CA claim) + the `uploads` row; nothing counts yet
- [x] While a claim on the room is pending the hero says so plainly when the team tries to move on; items and everything else still work
- [x] Tests: pending never counts, never completes a task, never opens a room; one image per claim
- [x] Checked at 1280 and 1920

**Progress:**
- 2026-11-28 — Built. Shared `claims.ts` (`claimChoices` = what the active task would count, through the same router as Dink; `checkClaim`, `claimUnit`). Server `game/claims.ts` + `POST /api/game/claim` (multipart: kind, name, quantity, day, image; png/jpeg/webp by their bytes, 8 MB; stored as `<DAEDALUS_DATA_DIR>/claims/<event>/<id>.<ext>`; one `drops` row source `manual` / status `pending` with `itemName` = item, `kill:<boss>` or `ca:<id>` and `raw.claim` + the browser's file info, plus its `uploads` row). The view carries `claims`, `claimChoices`, `passwords` (yesterday / today / tomorrow UTC; the client shows its own local day's). Client: `ClaimButton` under the task card ("Dink missed a drop?" / "1 screenshot waiting for a check"), `ClaimModal` in the approved frame (what, amount for drops, screenshot picker with preview, today's password, what is waiting), hero lines "Screenshot sent. It counts once an admin accepts it." and, on a tap at a blocked way out while a claim of the room waits, "We wait here until an admin accepts our screenshot." Multipart moved before the game routes in `app.ts`. Tests: shared + server integration (pending, image on disk, other team blind, refusals); 880 green. Captured at 1280 / 1920 via `/preview?scene=claim` (`&waiting`, `&closed`, `&nopw`, `&err=<code>`); the live page itself cannot be captured headless (pre-existing freeze). A real browser upload reaches the server's checks (dev game: `not-claimable` / `not-an-image`, nothing written). Waiting for the owner's look before done. For the review ticket: a CA claim is a `drops` row too (`ca:<id>`) and must become a `ca_completions` row (source `manual`) on accept; a Hall trial should be judged at the claim's time, not the accept's.
- 2026-11-28 — Owner: the inputs did not fit the modal. Rebuilt from the modal's own inset-panel recipe: a choice list with OSRS icons (brass = picked, dotted = keyboard focus), − / + around an inset count, a click / drop / paste (Ctrl+V) screenshot zone with the preview inside; wider modal (680 px) in two columns so it fits 1280×800. Captured at 1280×800 and 1920×950. Waiting for his look.
- 2026-11-28 — Owner approved the rebuilt modal ("that looks hella sexy"). 880 tests green. Done.
