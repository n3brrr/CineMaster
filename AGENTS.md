# CineMaster — Agent Guide

## Stack
- React 19, TypeScript 5.9, Tailwind CSS v4, Vite (rolldown-vite fork)
- Package manager: **pnpm** (not npm)
- Smooth scroll: Lenis (init in `src/main.tsx:8`)
- Routing: react-router-dom with `BrowserRouter`
- Tests: Playwright e2e in `e2e/`; `api/tmdb.ts` unit tests in `tests/api/` (built-in `node:test`, needs Node 22.18+)
- CI: `.github/workflows/ci.yml` (`check` is required, `e2e` is not)
- No global state library

## Commands
```bash
pnpm dev        # dev server (HMR)
pnpm build      # tsc -b && vite build (project references)
pnpm lint       # eslint . (flat config)
pnpm preview    # vite preview
pnpm check      # lint + API tests + build (what CI runs)
pnpm test:api   # API proxy tests (never call TMDB)
pnpm test:e2e   # Playwright suite
```

## TypeScript quirks
- `verbatimModuleSyntax` — use `import type` for type-only imports
- `erasableSyntaxOnly` — no enums, no `namespace`; use `const` objects instead
- `noUnusedLocals` + `noUnusedParameters` — strict linting, watch for unused vars
- Build uses `tsc -b` (project references: `tsconfig.app.json` + `tsconfig.node.json`)

## Tailwind v4
- Use `@import "tailwindcss"` in CSS (not `@tailwind base/components/utilities`)
- No `tailwind.config.js` — v4 uses CSS-first config
- Plugin loaded in `vite.config.ts` via `@tailwindcss/vite`

## Env vars (local `.env`, not committed; see `.env.example`)
```
TMDB_API_KEY=   # TMDB API key, server-side only (no VITE_ prefix: never bundled into the client)
```
In production set `TMDB_API_KEY` in Vercel (Production and Preview) as a regular variable; it is read only by `api/tmdb.ts`.

## Architecture
- `src/main.tsx` → entry, sets up Lenis global smooth scroll
- `src/App.tsx` → router: `/` (Home), `/movie/:id` (MovieDetail), `*` (404)
- `api/tmdb.ts` → Vercel serverless proxy for TMDB: adds the API key server-side, allows only `discover/movie`, `search/movie` and `movie/:id`
- `vite.config.ts` → also serves `/api/tmdb` in `pnpm dev` through a small middleware that loads `api/tmdb.ts`
- `src/hooks/tmdb.ts` → `tmdbUrl()` builds the `/api/tmdb` URLs used by the hooks
- `src/hooks/useMovies.ts` → discover/search with infinite scroll (IntersectionObserver in `Home.tsx`), abort controller
- `src/hooks/useMoviesDetails.ts` → single movie fetch by id
- `src/hooks/movie.ts` → `Movie` interface (shared type)
- Components under `src/components/`, pages under `src/pages/`
- Styles: `src/styles/index.css` (global tailwind import), `src/styles/App.css`

## Conventions
- Components: default exports, functional, `type` props interface inline
- Routes: string paths, no route params beyond `:id`
- API: `fetch` to `/api/tmdb` via `tmdbUrl()` (no client lib); never put the TMDB key in a `VITE_` variable
- Sorting: `popularity.desc`, `vote_average.desc`, `release_date.desc`
- Genre ids: 28 (Action), 35 (Comedy), 27 (Horror), 16 (Animation) — hardcoded in `GenreFilters.tsx`
