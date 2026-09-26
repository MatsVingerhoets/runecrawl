# RuneCrawl

A pixel-art dungeon-crawl bingo for Old School RuneScape. See `.daedalus/PROJECT.md` for the vision.

## Layout
- `client/` — React + Vite (PixiJS board coming)
- `server/` — Fastify API; in dev it also mounts Vite, in production it serves `client/dist`
- `shared/` — types and pure game logic shared by both

## Scripts
- `npm run dev` — one process on `0.0.0.0:${PORT:-5173}` (API + client with HMR)
- `npm run build` / `npm start` — production build and run (`NODE_ENV=production`)
- `npm run lint` — ESLint + TypeScript typecheck
- `npm test` — Vitest
