# Working on Shintai

Working rules for this repository. `README.md` has the overview, the architecture and the commands; `docs/accessibility.md` has the accessibility guidelines.

## Before you commit

Run `yarn check`. It runs `yarn format:check` (oxfmt), `yarn typecheck`, `yarn lint` (oxlint + Steiger), `yarn test` (Vitest) and `yarn test:e2e` (Playwright with axe).

Never skip a failing check, never commit with `--no-verify`, and never relax a lint rule or delete a test to get a green run. Report what fails instead.

## Package management

- Yarn 4 through Corepack (`packageManager` in `package.json`), with the `node-modules` linker. Never use npm or pnpm, and never create `package-lock.json` or `pnpm-lock.yaml`.
- Yarn skips package versions published less than 24 hours ago (`npmMinimalAgeGate: "1d"` in `.yarnrc.yml`). Don't override it. If `yarn add` reports a version as "quarantined", use the newest version that isn't. The gate only applies when Yarn resolves a version: a version already in `yarn.lock` is not checked again, so don't keep one that was locked too early.
- Packages may not run install scripts (`enableScripts: false`). A package that really needs its script must be allowed one by one in `dependenciesMeta` in `package.json`; `esbuild` is marked `built: false` because its binary comes as an optional dependency.
- Yarn rewrites `.yarnrc.yml` (sorted keys, no comments), so explain its settings here, not in the file. The settings are documented at https://yarnpkg.com/configuration/yarnrc. Check `yarn --version` prints 4.x before running Yarn: a global Yarn 1 rewrites `yarn.lock` in the old v1 format.
- **`resolutions` in `package.json`** force a version that a dependency's own range doesn't allow. Each one needs a reason here, and comes out once it's no longer needed:
  - `tar` `^8.1.2`: tar 7 has 20 known vulnerabilities, fixed only in tar 8. It is reached only through `fsevents` (macOS-only, optional, from tsx and vite) → `node-gyp` (which Yarn adds to it) → `tar ^7.5.7`. node-gyp 13 still uses tar 7's API, which tar 8 removed, so node-gyp would fail with tar 8. It never runs here: install scripts are disabled (`enableScripts: false`) and fsevents ships a prebuilt binary. Remove the resolution once node-gyp depends on tar 8 (`yarn npm info node-gyp --fields dependencies`).
- Prefer platform features over new dependencies (e.g. `node:sqlite`). A new dependency must be widely used, actively maintained and open source.

## Where code goes

- `src/`: the React UI, organised with Feature-Sliced Design: `app` → `pages` → `widgets` → `features` → `entities` → `shared`. A layer imports only from layers below it. Steiger checks this (`yarn lint`).
  - Keep code inside its only consumer until a second one needs it. Example: the game grid lived in `pages/discover` until the library page needed it, then moved to `widgets/`.
- `server/`: the local API (Hono, tsyringe, `node:sqlite`). Every dependency is injected with `@inject(token)`. The composition root is `server/container.ts`, and schema changes are new entries in `server/database/migrations.ts` (never edit a shipped migration).
- `contracts/`: Zod schemas and inferred types shared by the API and the UI, one file per domain. The UI imports types only, so Zod stays out of the bundle.
  - The OpenAPI document (`docs/api/openapi.json`, published by Scalar) is generated from these schemas. After changing a route or a contract, run `yarn openapi`; a test fails while the file is out of date.
- **UI components** come from [shadcn/ui](https://ui.shadcn.com/docs) where one fits: `yarn dlx shadcn@latest add <name>` copies it into `src/shared/ui/` (`components.json` maps shadcn's aliases onto FSD's `shared` layer). The copied files are ours. After adding one, replace `ring-ring/50` with `ring-ring` and `text-white` with `text-on-status`, use plain lookup objects instead of `class-variance-authority`, and keep native elements (shadcn's `NativeSelect`, not `Select`). Class names are joined with `cn` from the `cn` package.
- **Dialogs** are the app's own: `Dialog` (`src/shared/ui/dialog.tsx`), and `ConfirmDialog` to ask before a destructive action. Never use the browser's `alert`, `confirm` or `prompt`, which ignore the app's theme, language and accessibility settings; oxlint's `no-alert` fails on them. A dialog may open from another one: they stack, and only the top one is interactive.
- **Design tokens** use shadcn's names (`background`, `foreground`, `card`, `muted`, `muted-foreground`, `primary`, `input`, `ring`, `destructive`) plus Shintai's `favorite`, `completed`, `score` and `on-status`. The values are in `src/app/styles/index.css`, with their contrast ratios.
- **UI copy** lives in `src/shared/i18n/messages/`: `en-gb.ts` is the source (British spelling), `es-es.ts` implements the same `Messages` type. Never hard-code a string the user can see or hear; read it from `useI18n()` (or `getMessages()` outside React).
- **Folder boundaries** (oxlint `no-restricted-imports`, overrides in `.oxlintrc.json`):
  - `src/` never imports `server/`, `zod` or `node:*`, and imports `@contracts/*` with `import type` only. Playwright files (`*.e2e.ts`, `src/shared/lib/testing/`) are exempt, because they run in Node.
  - `server/` never imports `src/`, and imports contracts through `@contracts/*`.
  - `contracts/` imports neither `src/` nor `server/`, nor `node:*`; between contracts, it uses relative imports.

### Formatting

oxfmt formats every file (`.oxfmtrc.json`: 140 columns, single quotes, no semicolons). Run `yarn format` before committing, or let VS Code format on save (the Oxc extension). `yarn format:check` fails CI on an unformatted file. Don't hand-align code against it; files that must keep their own format go in `ignorePatterns` (the generated `docs/api/openapi.json`, and `.yarnrc.yml`, which Yarn rewrites). A commit that only reformats goes in `.git-blame-ignore-revs` (its squash-merge SHA), so `git blame` skips it; run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once for local blame.

### File names and imports

- **Every file name is kebab-case** (`game-card.tsx`, `use-in-view.ts`). Never camelCase or PascalCase. oxlint enforces this (`unicorn/filename-case`).
- **One component per component file.** A `.tsx` file holds its component and nothing else. Hooks, helpers, constants shared with other files and lazy-loading definitions go in their own kebab-case files (`use-when-idle.ts`, `focus-heading.ts`, `query-client.ts`) and are imported; each gets its own colocated spec. Props interfaces and small private constants that only configure the component (`PRIORITY_COVERS`, a style lookup) stay with it. Keep functions small and single-purpose (SOLID, KISS). The exception is the shadcn/ui files in `src/shared/ui/`, which keep shadcn's compound components together (`Card`, `CardHeader`…), so they stay comparable with `shadcn add`.
- **No barrel files.** Never create an `index.ts` (or any file) that re-exports other modules. Import from the file that defines the value (`@/entities/game/ui/game-card`).
- **Types live with the code that owns them.** There is no global `types.ts`.

## Hosted demo

`yarn build:vercel` builds the public demo on Vercel (README, "Hosted demo"). It reuses the catalogue code through `server/demo/`, with no database: libraries live in the visitor's browser (`browserLibraryStore`, chosen by `IS_DEMO`) and covers use Vercel's image optimisation. Keep both deployments working: a change to the library API needs the same behaviour in `browser-library-store.ts`, and a change to `libraryBackupSchema` needs `is-library-backup.ts` updated.

## Testing

- **Tests sit next to the code they test.**
  - `*.spec.ts(x)` run in Vitest: under `src/` in Browser Mode (Playwright Chromium, with the real stylesheet), and under `server/` and `contracts/` in Node.
  - `*.e2e.ts` run in Playwright against the production build, the real API and an in-memory SQLite database.
- **Test behaviour, not implementation.** Query by role and accessible name (`getByRole('button', { name: 'Favourite: Celeste' })`).
- In Vitest browser mode, `toHaveTextContent` compares the whole text (a regular expression is not treated as one) and `getByText` is exact. To check part of an element, find the part and assert on that.
- Every new page or dialog gets an `expectAccessible(page)` axe check in its `*.e2e.ts`.
- Bug fixes come with a regression test that fails without the fix.

## Accessibility

The app targets **WCAG 2.1 AA**. Follow the conventions in `docs/accessibility.md`:

- native controls first
- toggles with constant names and `aria-pressed`
- `border-input` for interactive boundaries
- `announce()` and `showError()` for status messages
- focus recovery when an interaction removes the focused element

## Security

- The API binds to `127.0.0.1` and its `localOnly()` guard rejects:
  - non-loopback `Host` headers (DNS rebinding)
  - cross-site writes (CSRF)
  - non-JSON request bodies

  Don't weaken it.

- Every response gets the security headers from `server/http/security-headers.ts` (strict CSP with Trusted Types, COOP/CORP `same-origin`, `Permissions-Policy`). Never add `'unsafe-inline'`, `'unsafe-eval'` or a wildcard source. Inline scripts in `index.html` are allowed by a hash the server computes at startup, so editing them needs no policy change. A new external origin (images, API calls) needs its directive updated; `security-headers.e2e.ts` fails on any CSP or Trusted Types violation.
- Validate every request with the Zod schemas from `contracts/`.
- Every error response is RFC 9457 Problem Details (`application/problem+json`). Throw `ProblemError` with a type from `PROBLEM_TYPES` in `contracts/problem.ts`; see the `error-messages` skill.

## Git and pull requests

- Branch from `main`. Use Conventional Commits: `feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore` (Dependabot uses `build(deps):` and `ci(deps):`).
- **`main` is protected** by the "Protect main" ruleset:
  - Every change goes through a pull request and is **squash-merged** (linear history, signed commits).
  - A PR can merge only after CodeQL has scanned it (`.github/workflows/codeql.yml`) and the five CI checks have passed: `Format`, `Typecheck`, `Lint`, `Test` and `E2E` (`.github/workflows/ci.yml`, the same commands as `yarn check`). The branch must also be up to date with `main`.
  - If you add a script to `yarn check`, add a matching job to `ci.yml` and to the ruleset's required checks.
  - Force pushes and deleting `main` are blocked.
- **One PR per feature or concern.** Dependent work goes in a stacked series, each PR based on the previous branch and passing `yarn check` on its own. After squash-merging the bottom PR, rebase the rest of the stack onto `main`:

  ```bash
  git rebase --update-refs --onto origin/main <merged-branch> <top-branch>
  ```

  Then force-push with `--force-with-lease`.

- Fill in `.github/PULL_REQUEST_TEMPLATE.md`.
- **Update `README.md` in every pull request that changes what the app does or how it is built.** Read it before opening the PR and again before merging: new, changed or removed features, commands, settings, endpoints or architecture pieces go in the same PR. Other Claude Code agents learn the app from the README, so it must never lag behind `main`. If nothing needs changing, say so in the PR's Notes.

### Labels

**Every pull request gets labels, with no exceptions.** Add them when you create it (`gh pr create --label enhancement …`), or straight afterwards with `gh pr edit <number> --add-label <name>`.

Add one label for each kind of change in the PR (its Conventional Commit types):

| Change in the PR                                      | Label            |
| ----------------------------------------------------- | ---------------- |
| `feat`: new feature or behaviour                      | `enhancement`    |
| `fix`: bug fix                                        | `bug`            |
| `refactor` or `perf`: no change in behaviour          | `refactor`       |
| `test`: tests or test tooling                         | `tests`          |
| `docs`: documentation, README, Claude Code files      | `documentation`  |
| `build`: project structure, tooling, new dependencies | `project`        |
| `build(deps)`: dependency updates                     | `dependencies`   |
| GitHub Actions updates (with `dependencies`)          | `github_actions` |
| `ci`: workflows                                       | `ci/cd`          |
| `chore`: other maintenance                            | `chore`          |

Also add these when they apply, whatever the type:

| The PR…                                                    | Label           |
| ---------------------------------------------------------- | --------------- |
| Hardens security or fixes a vulnerability                  | `security`      |
| Improves accessibility (contrast, keyboard, screen reader) | `accessibility` |

- See the current labels with `gh label list`. Don't use `duplicate`, `invalid`, `question`, `wontfix`, `good first issue` or `help wanted` on pull requests you open; they're for triage.
- If no label fits, create one rather than leaving the PR unlabelled: `gh label create <name> --color <hex> --description "<one sentence>"`, lowercase and in the style of the existing ones. Add it to the tables above in the same PR.
- Dependabot labels its own PRs (`labels` in `.github/dependabot.yml`).

## Claude Code skills and agents

`CLAUDE.md` imports this file, so every Claude Code session loads these rules.

| Skill (`.claude/skills/`) | Use it…                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `fix`                     | for lint, type or FSD errors, and before committing                  |
| `error-messages`          | when adding or changing an error the user can see                    |
| `frontend-design`         | when building or reshaping UI (its "In Shintai" section comes first) |
| `review-pr`               | before opening or merging a PR; runs the agents below                |

The review agents in `.claude/agents/` (`code-reviewer`, `pr-test-analyzer`, `silent-failure-hunter`, `type-design-analyzer`, `comment-analyzer`, `code-simplifier`) come from Anthropic's pr-review-toolkit and are adapted to this project. For a bug-focused review, use the built-in `/code-review`.

Third-party skills and agents are Apache-2.0 (Anthropic). Keep the comment at the top of each that says what was changed for Shintai. Name new skill folders in kebab-case; `SKILL.md` keeps the name Claude Code requires.

## Known pitfalls

- Node 25+ no longer bundles Corepack's shims in every setup. If `yarn` is missing or the wrong version, run `corepack enable`.
- Playwright's Chromium needs system libraries on Linux/WSL. Install them once with `yarn playwright install --with-deps chromium` (it asks for `sudo`).
