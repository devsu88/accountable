# Status

The MVP and dark mode are built, as `docs/spec.md` describes, and all three test suites pass. The one thing left is the by-eye walkthrough in Chrome (success criterion 8), which a person has to do. See *Still to do*.

## Done

- Plan: `docs/changes/mvp/intent.md` agreed.
- Design: `docs/spec.md` written; mockup 2, "Open canvas", chosen.
- Build: `docs/changes/mvp/plan.md`, phases 0 to 8:
  - **0, toolchain:** npm workspace, uv project, Playwright config, a smoke test in each suite.
  - **1 and 2, backend records and rules:** organizations, contacts, deals and activities; delete rules and impact counts; stage-change rules; board moves with gap-free positions; timelines.
  - **3, dashboard and sample data:** `GET /api/dashboard`, the seed (25 organizations, 60 contacts, 40 deals, 112 activities), seeding on first start, `npm run seed`, and the test-only reset route.
  - **4, frontend foundation:** tokens and bundled fonts, shell, router, API client and hooks, UI primitives, `format.ts`, `rules.ts`, `board.ts`.
  - **5, tables, record pages, forms, timelines.**
  - **6, pipeline board:** drag and drop with the mouse and the keyboard, optimistic moves with rollback.
  - **7, dashboard:** hero panel, revenue line chart, flowing funnel, won and lost bars, follow-ups, recent activity.
  - **8, finish:** full test run, layout checked at 1440 and 1024 px.
- Docs reorganized for future changes: `docs/spec.md` describes the whole product as it stands, and each change keeps its intent and plan in `docs/changes/<branch name>/`. The MVP's are in `docs/changes/mvp/`.
- Coding standards written in `docs/STANDARDS.md`, from the spec, the stack and the MVP's code, and linked from `AGENTS.md`.
- Hooks: a lefthook pre-commit hook (format the staged files, then lint, types and gitleaks), a Claude Code Stop hook that runs `npm run check:quick` and sends failures back once, and a Claude Code hook that blocks edits to `.env` files.
- Checks: `npm run check` (Prettier, ESLint, `tsc`, ruff, ty, a complexity limit of 15, gitleaks, then `npm test` with at least 80% unit-test line coverage on each side), `npm run check:quick` (the same without the end-to-end tests) and `npm run format`. The code was fixed to pass them, and the frontend gained page tests (`frontend/src/pages/pages.test.tsx`) to reach its coverage.
- CI: `.github/workflows/ci.yml`, one job named `check` on every push to any branch. It installs gitleaks (checksum verified) and scans the whole history first, then installs Node (from `.nvmrc`) and uv and runs `npm run check` with the Google Chrome on GitHub's runner. On failure it uploads the Playwright HTML report (`playwright-report/`, now written by every end-to-end run). No secrets.
- Secret checks proven: a fake key in `frontend/src/main.tsx` was stopped by the pre-commit hook, and with `--no-verify` CI failed at its first scan within seconds. The throwaway branch is deleted.
- Harness improvement step: `docs/IMPROVE.md`, followed at Deploy after the review fixes and before the merge (linked from `AGENTS.md`).
- **Dark mode** (`docs/changes/dark-mode/`): intent agreed, `docs/spec.md` updated, and built from `plan.md`, phases 0 to 4:
  - Every colour is a token in `frontend/src/styles/tokens.css`, with the new on-ink, on-bright, hover, track, overlay, toast and shadow tokens. `styles/colours.test.ts` fails on any hex, `rgb()`, `hsl()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()` or `color()` colour, or `white` or `black`, anywhere else under `frontend/src`.
  - `:root[data-theme="dark"]` holds the dark values and `color-scheme: dark`. A script in `frontend/index.html` applies the saved mode before the first paint; `lib/theme.ts` switches and saves it afterwards (key `accountable-theme`).
  - The moon/sun toggle (`components/layout/ThemeToggle.tsx`) sits in the top bar just before "Add deal".
  - Light mode was compared, full page, with screenshots taken before the change (every screen, the deal dialog, a delete confirmation and the "Deal saved" toast): identical apart from the toggle, after phase 1 and again at the end. The temporary baseline spec is deleted.
- Test, dark mode: checked by hand in Chrome on Dec 6, 2026, and everything works. The screenshots of success criterion 3 are saved in `docs/changes/dark-mode/`: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`, full page at 1440 × 900 with the sample data. The Negotiation column's dark tint is close to the dark page, and was judged fine as it is.
- Deploy, dark mode review fixes (Dec 6, 2026), each with an end-to-end test that failed first:
  - The revenue chart's highlighted month had Recharts' built-in white ring in dark mode; its ring is now `--panel`.
  - In dark mode the page was white until the app's CSS loaded, because the Vite dev server loads `tokens.css` with the app's code. A `<style>` in `index.html` now repeats `color-scheme: dark` for `:root[data-theme="dark"]`, so the browser's own background is dark from the first paint.
  - `docs/spec.md` corrected: the Won chip is a tint in both modes, not a Midnight fill, and the lowest dark contrast for secondary text and chips is 6.6:1.
- Harness, after the dark mode review (`docs/IMPROVE.md`): `AGENTS.md` now says to check what `intent.md` and `docs/spec.md` say about today's product in the code and to work out the figures they give, that the person makes the commits and is told when a stage is ready to commit, and how to get the Node version in `.nvmrc` in a new shell. `docs/IMPROVE.md` now says where to look and keeps a list of mistakes seen once. A change to `docs/STANDARDS.md` was suggested, for the person to make.

## Tests

| Suite | Command | Count |
|---|---|---|
| Backend (pytest) | `npm run test:backend` | 67, 97% line coverage |
| Frontend (Vitest) | `npm run test:frontend` | 87, 84% line coverage |
| End to end (Playwright, installed Chrome) | `npm run test:e2e` | 43 |

`npm test` runs all three. `npm run check` runs every check and then `npm test`.

## How to run

You need Node 24 or later (`.nvmrc` says 26; run `nvm use`), [uv](https://docs.astral.sh/uv/), Google Chrome (the end-to-end tests use it), and [gitleaks](https://github.com/gitleaks/gitleaks) on the PATH for `npm run check`.

```
npm install      # frontend and test tools, and the git pre-commit hook
uv sync          # backend
npm run dev      # backend on :8000, frontend on :5173, open http://localhost:5173
npm test         # all tests; they start their own servers and database
npm run check    # every check, then all tests; check:quick skips the end-to-end tests
npm run format   # fix the formatting
npm run seed     # wipe the data and bring back the sample data (safe while the app runs)
```

- The data lives in `data/accountable.db` (git ignores it). It's created and filled with sample data the first time the app starts.
- To start over, run `npm run seed`, or delete the file while the app is stopped.
- The end-to-end tests use `e2e/.data/test.db` and ports 18100 and 15180, so they can run while `npm run dev` is up. To use other ports: `E2E_API_PORT=8110 E2E_WEB_PORT=5190 npm run test:e2e`.
- Every Python command goes through `uv run`; the system Python isn't used.
- The pre-commit hook takes a few seconds. To skip it once, in an emergency: `LEFTHOOK=0 git commit ...`.

## Decisions made while building

- The app is started with `uvicorn backend.app.main:create_app --factory`, not `main:app`, so importing the module never creates or seeds a database.
- The server's "today" comes from `ACCOUNTABLE_TODAY` when set (tests fix it at 2026-11-25). The log-activity form defaults to the server's date with the browser's time of day, so tests keep working on any real day.
- On the pipeline, drag-and-drop with the mouse makes room for the card as you move. With the keyboard the columns hold still, and arrow keys move a card between columns (left and right) or within one (up and down). dnd-kit's own keyboard helper picked cards in the same column, so the board has its own small one.
- Editing a deal sends only the fields that changed, so a stage change gets the server's close-date rule unless a date was typed in the same save.
- The tables use TanStack Table v8 (the newest release, v9, has a different API).
- ESLint is on version 9, because `eslint-plugin-jsx-a11y` doesn't support ESLint 10 yet.
- The Combobox options carry the one inline lint exception, agreed on Nov 26, 2026: `jsx-a11y/click-events-have-key-events`. The keyboard picks options from the search box through `aria-activedescendant`, so the options never take focus.
- Frontend coverage counts lines and statements, not functions and branches (agreed on Nov 26, 2026). Dragging cards on the board needs real layout, so it's covered by the end-to-end tests rather than the unit tests.
- Backend coverage uses Python's `sys.monitoring` (`core = "sysmon"`); the older tracer made the 3,000-deal timing test fail.
- gitleaks scans the working tree and the git history. It allows the git-ignored `.env` and skips third-party and generated folders (`.gitleaks.toml`).
- Dark mode: `currentTheme()` reads the attribute on `<html>` rather than local storage. `index.html` has already applied the saved mode, so the toggle shows what's on screen even when storage is blocked.
- Dark mode: the toast's tick has its own token, `--toast-icon`. Sea Green on the Sea Mist toast is 1.3:1, so dark mode uses `#047857` (3.8:1); light mode keeps Sea Green.
- ESLint's `react-hooks/incompatible-library` warns about TanStack Table's `useReactTable`. It's a warning about React Compiler, which the app doesn't use, so the check doesn't fail on it.

## Still to do

- **Success criterion 8:** a person uses the app end to end in Chrome, every section and every action, with the console open, and records the result here. Not done yet.
- Compare `mockup-2-dashboard.png` and `mockup-2-pipeline.png` side by side with screenshots from the running app. The dashboard and pipeline were checked by eye at 1440 and 1024 px and follow the mockup, but not pixel by pixel.

## Ideas for later

Not built, and not in `docs/spec.md`. Each becomes a change, with its own `docs/changes/<branch name>/` folder, once the MVP is done.

### Dashboard date range

Asked for on Nov 26, 2026, after using the app: choose a start and end date that the dashboard's charts cover, in place of the fixed last 12 months.

**What the range applies to.** Only the panels that describe a period:

| Follows the range | Stays as it is |
|---|---|
| Revenue won (line chart) | Open pipeline and expected revenue (they describe today) |
| Deals won and lost (bar chart) | Won this month, with its comparison with last month |
| Sales funnel (deals created in the range) | Open pipeline by stage (the split bar) |
| Win rate (deals closed in the range) | Follow-ups (overdue and next 7 days are relative to today) |
| | Recent activity |

The win rate's caption names the range instead of "last 12 months".

**The control:**
- It replaces the "Last 12 months" label on the right of the dashboard's page header. It's a button showing the current range, either "Last 12 months" or dates such as "Mar 1, 2026 – Nov 25, 2026".
- Clicking it opens a popover holding a start date, an end date, an Apply button and a "Last 12 months" button that goes back to the default. It uses native date inputs in a Radix popover, so no new library is needed.
- The default, and what the dashboard shows with nothing chosen, is the last 12 months, exactly as now.
- The range is kept in the URL as `/?from=YYYY-MM-DD&to=YYYY-MM-DD`, so a refresh or a shared link shows the same range. A URL without both parameters shows the default.

**Rules:**
- Both dates are included. The start can't be after the end, and the end can't be after today.
- The range can be at most 5 years long.
- Charts stay month by month. The first and last months count only the days inside the range, and their labels say so in the hover text, such as "Mar 1 – 25, 2026".
- A won deal counts in the month of its close date, as now. A deal counts if that date falls inside the range.

**API:**
- `GET /api/dashboard` takes optional `from` and `to` query parameters. Without them it returns the last 12 months, as now.
- The response adds `period: {from, to, is_default}`.
- A bad range gets a 422 naming `from` or `to`, such as "The start can't be after the end".
- The rule for the default window stays in `rules.py`, so the backend remains the only place the figures are worked out.

**Tests:**
- **Backend:** with no parameters, the response is unchanged. A range limits the monthly series, the funnel and the win rate, and leaves the other figures alone. Partial first and last months count only the days in the range. Each bad range gets its 422.
- **Frontend:** the popover refuses a start after the end, an end after today and a range over 5 years, with the message under the field.
- **End to end:** choosing a range changes the charts and the win rate but not the open pipeline or the follow-ups. A refresh keeps the range. "Last 12 months" goes back to the default.

## If `npm test` fails with "Failed to start forks worker" or `ERR_REQUIRE_ESM`

The terminal is using an old Node (the default here is 22.11). Run `nvm use` in the project folder first. `npm test` and `npm run dev` now stop with that advice when Node is older than 24.
