---
title: Boss task card: no group name, alternatives, the pet clears it
status: todo
created: 2026-10-22
updated: 2026-10-22
---

Owner 2026-10-22: "Zulrah" over "Zulrah uniques 3/4" says the boss twice; a boss task is not always "N uniques" (Vorkath: 4 heads or a Dragonbone necklace — the owner said "bonecrusher necklace", the wiki's Vorkath unique is the Dragonbone necklace); a boss's pet clears its task at once.

Mockup (awaiting the owner's pick): https://runecrawl-dev.matsv.me/preview?scene=taskcard and `/preview?scene=layout&card=a|b|c|d&boss=vorkath|zulrah` (`client/src/game/TaskCardMock.tsx`). Icons from the OSRS Wiki in `client/public/art/osrs/` (exact wiki file names; Zulrah's pet is "Pet Snakeling").

Found: at 1280 a tall task card pushes Active effects under the hotbar (the right column overflows) — fix with the chosen look.

Open questions for the owner: does a pet clear every task tied to that boss (monster rooms and end bosses alike)? Pets come from Dink's PET notification, which the server ignores today (`server/src/dink/parse.ts`).

Acceptance criteria (after the pick):
- [ ] The card shows no group name; alternatives read as the chosen look
- [ ] A team's pet drop (Dink PET) clears the boss's task at once; pet names from the wiki per activity
- [ ] The right column never runs under the hotbar at 1280 / 1920
- [ ] Item icons in the checklist (merges `task-checklist-item-icons` if the look uses icons)
