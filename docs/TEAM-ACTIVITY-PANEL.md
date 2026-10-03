# Team Activity & Active Effects panel — owner spec (2026-10-03)

Owner brief, recorded verbatim in substance. Tickets: `team-panel-01-latest-drops`, `team-panel-02-active-effects`.
This panel is the one list the owner wants on the play screen (it supersedes the "no text lists" rule for this
secondary HUD element only — see DECISIONS 2026-10-03).

## Goal

Replace the previously planned team-status area with a panel that shows (1) the latest drops obtained by members of
the current team and (2) the current active effects affecting the team. Useful throughout normal gameplay, never
exposing another team's information. It answers: who on our team got the latest drop, what, from which boss/activity;
what effects are active on our team, what they wait for, and any progress.

Visually secondary to the dungeon board and the current task.

## Panel structure

Two clearly separated sections — LATEST TEAM DROPS (left / top) and ACTIVE EFFECTS (right / bottom). Side by side on
wide screens, stacked on narrow ones.

```
┌──────────────────────────────┬──────────────────────────────┐
│ LATEST TEAM DROPS            │ ACTIVE EFFECTS               │
│ Mats                         │ Shield                       │
│ Magic Fang                   │ Blocks next hostile effect   │
│ Zulrah · 2m ago              │                              │
│ Jonathan                     │ Blood Contract               │
│ Serpentine Visage            │ Kill 50 Vorkath              │
│ Zulrah · 6m ago              │ 18 / 50                      │
│ Lisa                         │                              │
│ Dragon pickaxe               │ Scavenger Bag                │
│ KQ · 12m ago                 │ +1 Common on next mob clear  │
└──────────────────────────────┴──────────────────────────────┘
```

## Section 1 — Latest team drops

Rolling feed of the latest relevant OSRS drops received by members of the current team. Each entry: player name,
item name, source / activity / boss, relative time (just now, 2m ago, 15m ago …), optional item icon, optional
unique / rare accent.

Display rules: ~5–8 most recent by default, compact, never dominating; scroll or expand for more; new drops appear
automatically; newest first. Only the logged-in player's team.

What counts: the game's existing OSRS tracking data (Dink drops). Prefer meaningful loot — uniques, task-relevant,
rare, notable — not every common resource. Filtering is configurable, never hardcoded in the UI:

```
dropFeed: { maxVisible: 6, showUniquesOnly: false, showTaskRelevant: true, showCommonDrops: false }
```

Entry design: compact — `[icon] Mats / Magic Fang / Zulrah · 2m ago` or a two-column form; subtle separators,
pixel font, icon where available, small rarity accent. No big cards, no excessive animation, no flashing for normal
drops. A major unique may get a subtle highlight / brief accent / optional sound if the project already supports it.

## Section 2 — Active effects

All persistent, pending or conditional effects affecting the team: what is active, what it does, when it triggers or
ends, progress where relevant. Candidates: Shield (blocks next hostile item), Sealed Pouch (protects one item),
Portal Anchor (blocks one forced teleport / Swap Stone), Cursed Shrine (next boss harder, better boss reward),
Scavenger Bag (+1 Common on next Monster Room completion), Blood Contract (task locked; contract task + progress),
Curse of Burden (requirement increased), Mimic Lure (next chest is a mimic, better reward), Mirror Charm (reflects
next hostile item). Any future persistent effect uses the same data-driven presentation.

Entry: icon, name, short description, trigger / expiry condition, progress where meaningful (optional small pixel
progress bar; none for Shield-like effects). Lifecycle: gained / consumed / completed / removed / reflected / blocked
→ the panel updates immediately. Empty state: `ACTIVE EFFECTS — No active effects` (the section never disappears, to
avoid layout shift).

## Real-time, privacy, style, layout

Live via the project's existing event synchronisation (no new polling). Only the current team's data: own drops,
effects, contract progress, shrine modifiers, protections — never other teams' inventories, effects, progress, drops
(unless explicitly public elsewhere) or hidden map data.

Style: generic RuneCrawl HUD — retro pixel art, dark neutral panel, subtle borders, existing game font, muted
gold / brown accents, crisp nearest-neighbour icons. Not theme-bound (no Egyptian-only decoration, no excessive
parchment, no huge framed cards, no modern glass, no rounded mobile components, no neon).

HUD hierarchy: board → current task → hotbar → this panel → secondary controls / logs → admin controls. Responsive:
side by side on desktop, narrower on medium, stacked on mobile; no page-wide horizontal scroll; long history scrolls
inside the list or expands; no very tall permanent panel.

## Data model

```
drop:   { id, teamId, playerId, playerName, itemId, itemName, sourceId, sourceName, timestamp, rarity }
effect: { id, type, name, icon, description, progress?, target?, expiresOn }
```

Rendering is data-driven: one generic component, each effect exposes its metadata; no one-off UI per effect.

## Acceptance criteria (owner)

1. Latest drops of the current team's players are shown. 2. Each entry identifies player, item, source, time.
3. The list updates live on a teammate's tracked drop. 4. Visible entries are limited to a configurable number.
5. Other teams' drops are never shown. 6. Active Effects lists every persistent / pending effect on the team.
7. Each effect has icon, name, useful short description. 8. Effects with progress show it. 9. Blood Contract progress
updates live. 10. Consumed / completed effects disappear automatically. 11. The empty state displays cleanly.
12. Existing retro pixel-art style. 13. Generic across themes. 14. Board readability is not significantly reduced.
15. Works on desktop and narrow screens. 16. No hidden information from other teams leaks.

## Test scenarios (owner)

A new team drop (Mats, Magic Fang, Zulrah, relative time, at the top). B multiple teammates in order. C overflow:
latest visible, older reachable. D Shield appears, blocks, disappears. E Blood Contract 0 / 50 → live progress →
50 / 50 disappears and the task unlocks. F Cursed Shrine appears, consumed on the boss, disappears. G no effects →
"No active effects". H privacy: another team's drop is not shown.
