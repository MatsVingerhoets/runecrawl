---
name: browser
description: See the running web app with headless Chrome (screenshots, console errors, page interaction) via the daedalus-browse CLI. Use after UI changes to verify rendering, when debugging blank pages or layout issues, when the user reports something looks wrong, or before declaring front-end work done.
---

# Browser — look at the app you are building

Every workspace with a registered dev command gets a headless-Chrome sidecar. The
daedalus-browse CLI drives it against the dev server, so you can verify UI work with your own
eyes instead of assuming it renders.

## Commands

    daedalus-browse shot [route] [--width N] [--height N] [--full]

Screenshots the page into a PNG and prints the file path - READ THAT FILE with the Read tool to
actually see it (this is the whole point). No route: captures the current page state (use after
click/eval). With a route (like / or /settings): navigates first, waits for load + network idle.
--full captures the entire page height. Default viewport 1280x800; use --width 390 for a
mobile-ish check.

    daedalus-browse console [route]

Reloads the page and prints console messages, uncaught exceptions, and failed network requests
(including HTTP 4xx/5xx). The fastest "is it actually broken?" signal - often more decisive
than pixels.

    daedalus-browse eval <js-expression>
    daedalus-browse click <css-selector>

Light interaction with the CURRENT page: evaluate an expression (promises are awaited, result
printed as JSON), or click an element. The tab is persistent across invocations, so a workflow
composes: shot / -> click "#add-item" -> shot (no route) to see the result.

## When to use it

- After any UI change: take a shot of the affected route and Read it. Judge it like a reviewer:
  does it match what was asked, is the layout intact, is anything overlapping or missing?
- Blank page or "it does not work": run console first - a failed bundle, uncaught exception or
  404 on an asset explains it immediately.
- Before telling the user a front-end task is done: shot + console must both look right. If the
  console shows problems, fix them first; a clean-looking screenshot with a dirty console is
  NOT done.

## Ground rules

- Screenshots land in /tmp (ephemeral, never in the repo) - do not commit them or move them
  into the worktree.
- The browser reaches the app on the internal dev port; the dev server must be running. If shot
  says the server is not answering, fix the crash and re-register the dev command first.
- If daedalus-browse reports there is no browser sidecar, the workspace predates the feature -
  ask the user to restart the workspace.
