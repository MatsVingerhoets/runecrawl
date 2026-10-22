---
title: Boss task card: no group name, alternatives, the pet clears it
status: doing
created: 2026-10-22
updated: 2026-10-22
---

Owner 2026-10-22: "Zulrah" over "Zulrah uniques 3/4" says the boss twice; a boss task is not always "N uniques" (Vorkath: 4 heads or a Dragonbone necklace — the owner said "bonecrusher necklace", the wiki's Vorkath unique is the Dragonbone necklace); a boss's pet clears its task at once.

Mockup (awaiting the owner's pick): https://runecrawl-dev.matsv.me/preview?scene=taskcard and `/preview?scene=layout&card=a|b|c|d&boss=vorkath|zulrah` (`client/src/game/TaskCardMock.tsx`). Icons from the OSRS Wiki in `client/public/art/osrs/` (exact wiki file names; Zulrah's pet is "Pet Snakeling").

Found: at 1280 a tall task card pushes Active effects under the hotbar (the right column overflows) — fix with the chosen look.

Open questions for the owner: does a pet clear every task tied to that boss (monster rooms and end bosses alike)? Pets come from Dink's PET notification, which the server ignores today (`server/src/dink/parse.ts`).

Owner 2026-10-22: "i like C the most". Pet scope not answered: built as every task that names a `pet` (the placeholder's boss and boss-like tasks: ToA, CoX, ToB, KBD, Bandos, Corrupted Gauntlet, Araxxor, Doom).

Acceptance criteria:
- [x] The card shows no group name; look C: "Get one of these", a section per way to finish (icon, name, count right, checklist), the pet last
- [x] A team's pet (Dink PET, `extra.petName`) clears the task at once; `DropTask.pet` with exact wiki names; never raised by modifiers (engine, parse and route tests)
- [x] The right column never runs under the hotbar: the task card scrolls inside its frame in a short window (checked at 1280×800)
- [x] OSRS Wiki icons on single-item lines and the pet (`scripts/osrs-icons.ts`); the checklist rows keep their tick boxes as in look C
- [x] Typecheck, lint, full suite (701 tests); preview checked at 1280 (Vorkath, Zulrah)
- [ ] Screenshot of the live screen and 1920 × 950: the headless browser wedged (needs a workspace restart); the live view data was checked over the API (ToA: pet "Tumeken's guardian")
