# Shintai

Shintai is a personal web application for documenting a lifelong gaming journey: every game you played, your personal score, whether you completed it and which ones are your favorites.

**Try it: [shintai-theta.vercel.app](https://shintai-theta.vercel.app)**. The hosted demo needs no account and keeps your library in your own browser.

Installed locally, Shintai runs **only on your machine** and keeps your library in a local SQLite file. The demo is the same app with a read-only catalogue API; see [Hosted demo](#hosted-demo-vercel).

## Features

- **Complete game catalog**: ~28k video games from English Wikipedia (every article with a video game infobox), with box art, short descriptions and infinite scrolling. Search by title, sort (most notable first by default, by title or by release year) and filter by first release year, platform, genre and publisher in a filter drawer. No API key needed.
- **Shareable views**: Discover's search, sort and filters live in the URL (`#discover?q=zelda&sort=newest&platform=switch`), so a view can be bookmarked, shared or reloaded, and the Back button undoes the last change. The Discover tab returns to your last view after a visit to the library.
- **Game details**: Wikipedia intro plus structured facts from Wikidata (release date, platforms, genres, developers, publishers). Cached in SQLite for 30 days.
- **Your library**: per game, a **1–10 personal score**, a **completed** flag and a **favorite** flag. Any of them adds the game to your library automatically. Removing a game asks first, in the app's own dialog, because its score and flags are lost.
- **Library tools**: stats (games, completion rate, favorites, average score), status filters, sorting, accent-insensitive search.
- **Backups**: export your library as JSON and import it back (merge: newer entries win).
- **Your language and theme**: British English or Spanish (Spain), and a system, light or dark theme. Both are in **Preferences** in the header and remembered on this computer.
- **Accessibility settings**: reduce motion, high contrast (7:1 text in both themes, also turned on by the OS "increase contrast" setting), a dyslexia-friendly font (OpenDyslexic), wider text spacing and three text sizes, in the **Accessibility** menu in the header.
- **Accessible**: targets WCAG 2.1 AA. Fully keyboard operable (`/` focuses search, `Esc` closes the top dialog and clears search, arrow keys in radio groups), screen-reader friendly, contrast-checked, responsive down to 320 px, and respects "reduce motion". See [docs/accessibility.md](docs/accessibility.md).

## Getting started

Requirements: **Node.js ≥ 24** (uses the built-in `node:sqlite`) and **Yarn 4** (via Corepack).

```bash
corepack enable                 # once, provides the pinned Yarn version
yarn install
yarn playwright install chromium   # once, for the test suites

yarn start      # builds and serves the app at http://127.0.0.1:4321
```

For development, with hot reload for both the UI and the API:

```bash
yarn dev        # UI: http://localhost:5173 (proxies /api to the API on :4321)
```

In VS Code, install the recommended extensions when prompted (`.vscode/extensions.json`): Oxc (oxfmt formatting and oxlint fixes on save), Tailwind CSS IntelliSense (also inside `cn(…)`), Vitest, Playwright, EditorConfig and GitHub Actions. `.vscode/settings.json` uses the project's TypeScript and keeps build output out of search. Other editors pick up the whitespace rules from `.editorconfig`.

### Configuration

| Variable          | Default             | Purpose                      |
| ----------------- | ------------------- | ---------------------------- |
| `SHINTAI_PORT`    | `4321`              | API (and production UI) port |
| `SHINTAI_DB_PATH` | `./data/shintai.db` | SQLite database file         |

The server only binds to `127.0.0.1`, so it is never reachable from other machines. It also rejects requests that other websites could send from your browser while it runs: non-loopback `Host` headers (DNS rebinding), cross-site writes (CSRF) and non-JSON request bodies.

Every response carries security headers (`server/http/security-headers.ts`): a strict Content Security Policy (only the app's own files, cover art included, no inline code except the hashed theme script in `index.html`, no framing, Trusted Types), `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` set to `same-origin`, and a `Permissions-Policy` that turns off camera, microphone, location and similar features.

## Scripts

| Script              | What it does                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `yarn dev`          | API (`tsx watch`) + Vite dev server                                                                |
| `yarn start`        | Production build, then serve UI + API from one process                                             |
| `yarn build:vercel` | Builds the hosted demo into `.vercel/output` (see [Hosted demo](#hosted-demo-vercel))              |
| `yarn typecheck`    | `tsc -b` for the app, the server and the tooling configs                                           |
| `yarn format`       | oxfmt: formats every file (`yarn format:check` only checks, as CI does)                            |
| `yarn lint`         | oxlint (incl. kebab-case file names, import cycles) + Steiger (FSD)                                |
| `yarn test`         | Vitest: component specs in real Chromium + server/contract specs in Node                           |
| `yarn test:e2e`     | Playwright end-to-end flows plus axe WCAG 2.1 AA scans, against the built app and in-memory SQLite |
| `yarn openapi`      | Regenerates `docs/api/openapi.json` from the Zod contracts (a test fails if it is out of date)     |
| `yarn check`        | All of the above                                                                                   |

GitHub Actions runs the same five checks on every pull request (`.github/workflows/ci.yml`), and `main` accepts a pull request only when all of them pass.

## Architecture

```
contracts/   API contract shared by both sides (zod schemas + inferred types), split by domain
server/      Node API: Hono + tsyringe (DI) + SQLite (node:sqlite)
src/         React UI, organized with Feature-Sliced Design
```

### Server

- **Composition root** in `server/container.ts`: each app instance gets its own tsyringe child container. Every dependency is injected explicitly with `@inject(token)`, so no decorator metadata emit is needed, and `server/reflect-metadata.ts` provides the three `Reflect` metadata functions tsyringe uses instead of the `reflect-metadata` package.
- `games/`: `WikipediaClient` (Wikipedia Action API + Wikidata SPARQL, one retry on transient failures), a `DetailsCache` (SQLite locally, in memory on the demo), `GameCatalogService`, routes. Search can't sort by date, so the release-year sorts walk Wikipedia's "NNNN video games" categories year by year behind an opaque `cursor`. A game's year is its earliest year category, the year it was first released, which can differ from the year its short description names (a cancelled 1994 game first released in 2026 is a 2026 game).
- `covers/`: `CoverService` (fetches a cover from Wikimedia's image hosts only, then resizes it to WebP with [sharp](https://sharp.pixelplumbing.com)), routes.
- `library/`: `LibraryRepository` (SQLite), `LibraryService` (upserts, backups), routes.
- `database/`: connection setup (WAL) and versioned migrations (`PRAGMA user_version`), one per feature.
- `http/`: the app (`create-app.ts`), the `localOnly()` guard, security headers and RFC 9457 error handling.
- `openapi/`: builds the OpenAPI document from the contracts.
- `demo/`: the hosted demo's container and app (catalogue only) and its Vercel function entry point.
- All request input is validated with the zod schemas from `contracts/`.

| Endpoint                                                                   | Description                                                    |
| -------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `GET /api/health`                                                          | Liveness check                                                 |
| `GET /api/covers?src=&w=`                                                  | A cover from Wikimedia, resized to 240 or 480 px wide, as WebP |
| `GET /api/games/search?q=&year=&sort=&platform=&genre=&publisher=&cursor=` | Search, filter and sort the catalogue                          |
| `GET /api/games/:pageId/details?qid=`                                      | Article intro + Wikidata facts (cached)                        |
| `GET /api/library`                                                         | All library entries                                            |
| `PUT /api/library/:gameId`                                                 | Add a game and/or patch score/flags                            |
| `DELETE /api/library/:gameId`                                              | Remove a game                                                  |
| `GET /api/library/backup`                                                  | Download a JSON backup                                         |
| `POST /api/library/backup`                                                 | Merge a JSON backup                                            |
| `GET /api/openapi.json`                                                    | This API as an OpenAPI 3.1 document                            |

Errors are [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) Problem Details (`application/problem+json`); each `type` links to its section in [docs/api/problems.md](docs/api/problems.md). The API reference is published with [Scalar](https://scalar.com) from `scalar.config.json`, `docs/api/` and the generated `docs/api/openapi.json`.

### UI (Feature-Sliced Design)

| Layer       | Contents                                                                                                                                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/`      | entrypoint, providers, hash routing, global styles                                                                                                                                                                                                                  |
| `pages/`    | `discover` (plus sort, filter drawer and its URL state), `library` (plus library-only filters, stats and backup actions)                                                                                                                                            |
| `widgets/`  | `app-header` (incl. preferences: theme and language; accessibility settings), `game-grid`, `game-details` (incl. score picker, library button)                                                                                                                      |
| `features/` | `search-games`, `toggle-favorite`, `toggle-completed`                                                                                                                                                                                                               |
| `entities/` | `game` (API, card, cover), `library` (API or browser store, ordered optimistic mutations, badges)                                                                                                                                                                   |
| `shared/`   | API client (RFC 9457 errors), deployment config (`IS_DEMO`), `i18n` (typed en-GB/es-ES catalogues, `Intl` formatting), hooks (incl. the URL hash), accessible UI primitives (stacking dialog, confirm dialog, skip link, live announcer, error toast), test helpers |

Translations are plain typed objects: `messages/en-gb.ts` is the source and `es-es.ts` must match its shape, so a missing string is a type error. Numbers and plurals use `Intl`. Server state is handled by TanStack Query with optimistic updates; animations use Motion (`LazyMotion`, with its animation features loaded after the first paint); the library page and the details dialog are split into their own chunks (`React.lazy`) and prefetched when the browser is idle; styling is Tailwind CSS v4 with [shadcn/ui](https://ui.shadcn.com) components in `src/shared/ui/` and a palette of traditional Japanese colours; icons are Lucide.

## Hosted demo (Vercel)

The repository also deploys as a public demo at **[shintai-theta.vercel.app](https://shintai-theta.vercel.app)**, so anyone can try Shintai without installing it. It differs from the local app in three ways:

- **Library:** each visitor's library is saved in their own browser (`localStorage`), not on a server. Backups export and import as usual.
- **API:** a Vercel function serves the read-only catalogue (`/api/games/*`, `/api/health`, `/api/openapi.json`). It has no library routes, so there is nothing to write and no localhost guard. Game details are cached in the function's memory instead of SQLite.
- **Covers:** Vercel's image optimisation resizes them (`/_vercel/image`), instead of `GET /api/covers`.

`yarn build:vercel` builds the app with `VITE_DEMO=true` and writes `.vercel/output` in the [Build Output API](https://vercel.com/docs/build-output-api/v3) format: the static app, the function bundled with esbuild (Vercel's own TypeScript build doesn't resolve path aliases), and the routes, security headers and image settings. `vercel.json` tells Vercel to run it.

To deploy your own copy:

1. In Vercel, **Add New → Project** and import the repository. `vercel.json` sets the framework, install and build commands, so leave those settings empty and their **Override** switches off. The dashboard marks them "Overridden" because of `vercel.json`.
2. Under **Environment Variables**, add `ENABLE_EXPERIMENTAL_COREPACK` = `1` (Production and Preview), so Vercel installs with the Yarn version in `packageManager` instead of Yarn 1.
3. Deploy. Every push to `main` deploys to production, and every pull request gets a preview URL. Vercel Authentication's **Standard Protection** keeps previews behind a Vercel login, while the production domain stays public.

### Protecting the demo

The demo's API is public, anonymous and read-only, so the risk is volume: a script hammering `/api/games/*` costs function time and spends Shintai's share of Wikipedia's API. Vercel Firewall stops that at the edge, before the function runs, with no code or CSP changes. Set it up in the project's **Firewall** tab:

1. **Rate limit** (Rules → New rule): if _Request Path_ starts with `/api/games`, rate-limit by IP, for example 60 requests per 60 seconds, with the action **Too Many Requests (429)**. The UI shows a "wait a minute" message for a 429 (`describeError`), because the API itself never sends one.
2. **Bot Protection** (Rules → Managed rulesets): turn it on in **Log** mode, check the Firewall logs for false positives, then switch it to **Challenge**.
3. **IP blocking** (Rules → IP Blocking): only for a specific abuser seen in the logs.

Vercel BotID isn't used: it targets bots that mimic people on high-value actions (sign-ups, checkouts), it runs inside the function instead of at the edge, its client injects a script that the app's Trusted Types policy (`trusted-types 'none'`) blocks, and it would reject every direct API call, including Scalar's "Try it" on the API reference.

## Conventions

- **File names are always kebab-case** (enforced by `unicorn/filename-case`).
- **Folder boundaries are linted**: the UI never imports the server (and only types from `contracts/`), the server never imports the UI, and `contracts/` imports neither.
- **No barrel files.** Import from the file that defines a thing (`@/entities/game/ui/game-card`). Steiger's `public-api` rules are disabled accordingly; layer rules still apply.
- **Types live with the code that owns them**: there is no global `types.ts`.
- **Tests sit next to the code they cover**: `*.spec.ts(x)` for Vitest, `*.e2e.ts` for Playwright.
- **No browser dialogs**: `alert`, `confirm` and `prompt` fail the lint (`no-alert`); ask with `ConfirmDialog` instead.
- **The README stays current**: every pull request that adds, changes or removes a feature, command or setting updates this file in the same PR.
- **Accessibility is part of done**: native elements first, constant toggle names, `border-input` for interactive boundaries, and an `expectAccessible()` check for every new page or dialog ([guidelines](docs/accessibility.md#conventions-for-new-ui)).

## Data & privacy

The only outgoing requests are made by the local API, to Wikipedia/Wikidata (catalog data) and Wikimedia's image CDNs (cover art, resized and converted to WebP by `GET /api/covers`); the browser itself only talks to the local API. Your library never leaves `data/shintai.db`. Use **Export** on the library page to keep a backup.

In the hosted demo, the catalogue requests go through the Vercel function and covers through Vercel's image optimisation. Your library stays in your browser's `localStorage`: clearing site data deletes it, so export a backup to keep it.
