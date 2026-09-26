---
name: tickets
description: Manage the project ticket board (.daedalus/tickets/ - todo/doing/done, shown in the Tickets tab). Use when planning or breaking down work, starting or finishing a task, turning FEATURES.md or a plan into tickets, reporting progress, or whenever the user mentions tickets, the board, todo/doing/done, or kanban.
---

# Tickets — the project work board

Tickets are the project's unit of work. One markdown file per ticket in .daedalus/tickets/,
rendered to the user as a todo / doing / done board (the Tickets tab in Daedalus). The user
creates, moves, and deletes tickets in that UI too — the files are SHARED STATE: re-read them
before updating, change only the files you mean to change, never rewrite the whole folder.
Every ticket change is committed to the repo, so the board is versioned and durable.

## File format

Filename: short kebab-case slug of the title, ending in .md (example: import-recipe-parser.md).
Content: frontmatter, blank line, body.

    ---
    title: Import recipe parser
    status: todo
    created: 2026-08-15
    updated: 2026-08-15
    ---

    Parse schema.org Recipe JSON-LD from a pasted URL into the structured recipe form.

    Acceptance criteria:
    - [ ] JSON-LD extraction works against the saved Dagelijkse Kost fixture
    - [ ] Ingredient lines split into amount/unit/name (nullable amount/unit)
    - [ ] Unit + integration tests pass

Rules:
- title: short and imperative ("Add share tokens", not "Sharing functionality").
- status: exactly one of todo | doing | done.
- created / updated: YYYY-MM-DD. Bump updated on EVERY change, including status moves.
- Body: 1-3 sentences of context, then an "Acceptance criteria:" checklist. The criteria are
  the definition of done - concrete and verifiable (a test passes, a URL responds, a behavior
  is observable). Tick the boxes as you complete them.
- No other frontmatter keys. Keep the body under ~30 lines; a ticket is not a design doc -
  link to .daedalus docs or docs/ files for background instead.

## What makes a good ticket

- Independently completable: finishing it leaves the repo working and the tests green.
- Right-sized: roughly one focused work session. Bigger than a rename, smaller than "build
  the backend". Split anything with more than ~6 acceptance criteria.
- Ordered by dependency where it matters: name the blocking ticket in the body
  ("Blocked by: managed-database-wiring") rather than inventing new frontmatter.
- Not duplicated: check the existing board before creating.

## Lifecycle

1. todo — created and ready. New tickets ALWAYS start here.
2. doing — you are actively working on it. At most ONE ticket in doing at a time; move the
   previous one back to todo (with a body note on where you stopped) if you must switch.
3. done — acceptance criteria verified (tests actually run and pass), work committed.
   Never mark done on intention.

Reopening: if a done ticket turns out broken, move it back to todo and append a dated note
explaining what failed. Deleting is the user's call - propose it, do not do it unasked.

## Workflows

Session start: read the board together with the other .daedalus docs. If a ticket is in
doing, that is your default focus - confirm or renegotiate it with the user before starting
something else.

Planning work: when a request needs more than one ticket's worth of work, DO NOT write a long
plan into chat. Create the tickets (all status: todo), then reply with a short summary: one
line per ticket title plus the order you propose. The board IS the plan.

Docs to tickets: when asked to derive tickets from the docs (or after filling FEATURES.md),
create one ticket per feature-table row that is actually actionable now - v1/planned rows, not
"later" rows. Copy acceptance criteria from the Notes column and sharpen them. Keep the two in
sync afterwards: when a ticket reaches done, update the matching FEATURES.md row status in the
same commit; PROGRESS.md's "Current focus" should name the doing ticket.

While working: move the ticket to doing FIRST (commit it), then work. Commit ticket updates
together with the code they describe. When acceptance criteria all pass, tick the boxes, set
status: done, bump updated, commit.

Board hygiene (do opportunistically, mention it in one line): fix stale statuses you can
verify, split oversized tickets, flag duplicates to the user. Keep it truthful - a board that
lies is worse than no board.
