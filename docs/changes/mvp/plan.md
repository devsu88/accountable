# Plan: building the Accountable MVP

This plan builds what `docs/spec.md` describes, to meet the success criteria in `docs/changes/mvp/intent.md`. The look follows the chosen mockup, `docs/mockups/mockup-2.html`. Where this plan and the spec disagree, the spec wins. Each phase ends with a check that must pass before the next phase starts.

## Files that change

### Repo root

| File | Change |
|---|---|
| `package.json` | New. npm workspace `frontend/`, `engines.node >= 24`. Scripts: `dev`, `test`, `test:backend`, `test:frontend`, `test:e2e`, `seed`. Dev dependencies: `concurrently`, `@playwright/test`. |
| `package-lock.json` | New, generated. |
| `.npmrc` | New. `engine-strict=true`, so an old Node fails early with a clear message. |
| `.nvmrc` | New. `26`. |
| `pyproject.toml`, `uv.lock` | New. Python `>=3.12,<3.13`. Dependencies: `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`, `email-validator`. Dev dependencies: `pytest`, `httpx`. |
| `.python-version` | New. `3.12`, so `uv run` never picks up the system Python 3.8. |
| `.gitignore` | Add `data/`, `*.db`, `*.db-journal`, `*.db-wal`, `*.db-shm` and `e2e/.data/`. |
| `playwright.config.ts` | New. Uses the installed Chrome (`channel: 'chrome'`), 1440 × 900 viewport, one worker, and a `webServer` that starts its own backend and frontend on test ports with a test database. |
| `docs/STATUS.md` | Updated at the end of each phase. The last phase adds how to run, test and reset the app. |
| `README.md` | Unchanged; it's the course's own guide. |

### Backend, `backend/`

| File | Purpose |
|---|---|
| `backend/__init__.py`, `backend/app/__init__.py` | Package markers. |
| `backend/app/config.py` | Reads settings from environment variables, with defaults: `ACCOUNTABLE_DB` (default `data/accountable.db`), `ACCOUNTABLE_TODAY` (optional fixed date, for tests only) and `ACCOUNTABLE_TEST_MODE`. |
| `backend/app/db.py` | SQLAlchemy Core engine. Switches on SQLite foreign keys and WAL for every connection, and sets a busy timeout. Defines the five tables with the `metadata`, check constraints and `ON DELETE` rules from the spec. Includes `create_schema()` and `reset_schema()`. |
| `backend/app/rules.py` | Stages with their names and usual probabilities, open stages, contact statuses and activity types. Also `today()`, `is_late()`, and the follow-up windows. Every date rule lives here and nowhere else. |
| `backend/app/schemas.py` | Pydantic models for every request and response, with the spec's validation: required fields, email format, value of 0 or more, probability 0 to 100, and no activity dated in the future. |
| `backend/app/services/organizations.py`, `contacts.py`, `activities.py` | Create, read, update and delete for each record type. Lists come with counts and totals from grouped queries, never one query per row. |
| `backend/app/services/deals.py` | Creating and editing deals with the stage-change rules, the board move with renumbering in one transaction, and writing `stage_changes` rows. |
| `backend/app/services/impact.py` | Counts for the delete confirmation, using the same rules the database enforces. |
| `backend/app/services/timeline.py` | Contact and deal timelines, with activities and stage changes merged newest first. A contact's timeline includes the deals where they're the main contact. |
| `backend/app/services/dashboard.py` | The four figures, the 12-month series, the funnel from stage history, open value by stage, follow-ups and recent activity. |
| `backend/app/api/meta.py`, `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` | Thin FastAPI routers over the services, at the paths in the spec's API table. |
| `backend/app/api/testing.py` | `POST /api/test/reset`, which reseeds the database. It's mounted only when `ACCOUNTABLE_TEST_MODE=1`, so the normal app never has it. |
| `backend/app/main.py` | The app. On startup it creates and seeds the database if the file is new. It mounts the routers, and returns 422 errors as `{field, message}` and 404s as `{message}`. |
| `backend/app/seed.py` | The sample data generator: fixed random seed, dates relative to `today()`, stage histories consistent with each deal's current stage. Also the `python -m backend.app.seed` command, which resets the database in place by dropping and recreating the tables, so it's safe while the dev server is running. |
| `backend/tests/conftest.py` | Each test gets a fresh temporary database and a fixed `today` of 2026-11-25, through a FastAPI `TestClient`. |
| `backend/tests/test_*.py` | Listed under *Proof*. |

### Frontend, `frontend/`

| File | Purpose |
|---|---|
| `frontend/package.json` | Dependencies: React 19, React Router, TanStack Query, TanStack Table, Recharts, dnd-kit (core, sortable, utilities), React Hook Form, Zod, `@hookform/resolvers`, Radix UI (dialog, dropdown menu, popover, toast, tooltip), Lucide React, date-fns, and the three `@fontsource` font packages. Dev dependencies: Vite, TypeScript, Vitest, Testing Library, jsdom. |
| `frontend/vite.config.ts` | Sends `/api` requests to `http://127.0.0.1:${API_PORT ?? 8000}`. Configures Vitest (jsdom). |
| `frontend/tsconfig.json`, `frontend/index.html` | Standard Vite and React setup. The page title is "Accountable". |
| `frontend/src/main.tsx`, `App.tsx` | Fonts, global styles, the query client, the router and the toast provider. |
| `frontend/src/styles/tokens.css`, `global.css` | The brand as CSS variables: colours, the text versions of colours, tints, radii, shadows, spacing and type scale. Components style themselves with CSS Modules (`*.module.css`), using only these variables. |
| `frontend/src/api/client.ts` | A `fetch` wrapper that turns 422 and 404 responses into typed errors. |
| `frontend/src/api/types.ts` | Types matching the backend's schemas. |
| `frontend/src/api/hooks.ts` | TanStack Query hooks for each resource. They handle optimistic board moves, optimistic follow-up ticks, and refreshing related data after a save. |
| `frontend/src/lib/format.ts` | Full money, short money, dates, percentages, relative dates and due wording. |
| `frontend/src/lib/rules.ts` | `isLate`, follow-up state and greeting, all based on the `today` the server sends. |
| `frontend/src/lib/board.ts` | Pure functions: apply a move to the columns, and work out column and board totals. |
| `frontend/src/components/layout/` | `TopBar`, `AppShell`, `PageHeader`. |
| `frontend/src/components/ui/` | `Panel`, `Button`, `Chip` (stage, status, late), `Dialog`, `ConfirmDelete`, `Toast`, `EmptyState`, `Field`, `Combobox`, `NotFound`. |
| `frontend/src/components/DataTable.tsx` | TanStack Table wrapper: search, sort, a row count, row actions, row click, and the empty state. |
| `frontend/src/components/forms/` | `OrganizationForm`, `ContactForm`, `DealForm`, `ActivityForm`, each with a Zod schema. |
| `frontend/src/components/timeline/` | `Timeline`, `TimelineEntry`, `LogActivity`. |
| `frontend/src/pages/` | `DashboardPage`, `OrganizationsPage`, `OrganizationPage`, `ContactsPage`, `ContactPage`, `DealsPage`, `DealPage`, `PipelinePage`. |
| `frontend/src/pages/dashboard/` | `HeroPanel`, `RevenueChart` (Recharts), `WonLostChart` (Recharts), `Funnel` (a small SVG component, see *Risks*), `FollowUps`, `RecentActivity`. |
| `frontend/src/pages/pipeline/` | `Board`, `Column`, `DealCard` (dnd-kit). |
| `frontend/src/**/*.test.ts(x)` | Listed under *Proof*. |

### End-to-end, `e2e/`

| File | Purpose |
|---|---|
| `e2e/fixtures.ts` | Shared setup. Before each test it resets the test database through `/api/test/reset`. It fails the test on any browser console error or any request to a host other than localhost. Also helpers to drag a card by mouse and by keyboard. |
| `e2e/*.spec.ts` | Listed under *Proof*. |

## Order of work

Each phase ends with its check passing and `docs/STATUS.md` updated. Run `nvm use` once per terminal first, so Node 26 is used.

### Phase 0: Toolchain and skeleton

1. Add the root files: `package.json`, `.npmrc`, `.nvmrc`, `pyproject.toml`, `.python-version` and the `.gitignore` additions. Run `uv sync` and `npm install`.
2. Create a minimal FastAPI app serving `GET /api/meta`, and a Vite + React app showing "Accountable" that loads `/api/meta` through the proxy.
3. Write the scripts:
   - `dev`: `concurrently` runs `uv run uvicorn backend.app.main:app --reload --port 8000` and `npm run dev -w frontend`, on port 5173.
   - `test`: `npm run test:backend && npm run test:frontend && npm run test:e2e`.
   - `seed`: `uv run python -m backend.app.seed`.

   No bash-only syntax, so the scripts run on Mac, Linux and Windows.
4. Set up `playwright.config.ts`:
   - Test ports 8100 and 5180, so tests can run while `npm run dev` is up.
   - `ACCOUNTABLE_DB=e2e/.data/test.db`, `ACCOUNTABLE_TEST_MODE=1`, `ACCOUNTABLE_TODAY=2026-11-25`.
   - `reuseExistingServer: false`.
5. Add one smoke test in each suite.

**Done when:** `npm run dev` shows the page with data from `/api/meta`, and `npm test` runs all three suites and passes.

### Phase 1: Backend records and delete rules

1. `db.py` tables and constraints, `rules.py`, `schemas.py`.
2. The organization, contact and activity services and routers: list, get, create, patch, delete.
3. Deals: create and patch, but without stage logic yet (that comes in phase 2).
4. The `delete-impact` endpoints.
5. Consistent 422 and 404 error bodies.

**Done when:** the record, validation and delete tests listed under *Proof* pass.

### Phase 2: Backend stage logic, board moves and timelines

1. In `services/deals.py`:
   - Creating a deal: usual probability, close date set to today when created at Won or Lost, a creation `stage_changes` row, and the card at the top of its column.
   - Patching a deal: the stage-change rules from the spec, including keeping a typed probability or close date sent in the same save.
2. `POST /api/deals/{id}/move`: clamp the index, renumber the source and target columns in one transaction, and apply the stage-change rules only when the stage really changes.
3. `services/timeline.py` and both timeline endpoints.

**Done when:** the deal, move and timeline tests pass.

### Phase 3: Dashboard figures and sample data

1. `services/dashboard.py` and `GET /api/dashboard`, using the definitions in the spec. Months with no data appear as zero. A won deal counts in the month of its close date. The funnel comes from stage history over deals created in the last 12 months. Follow-up windows use `rules.py`. `today` is included in the response.
2. `seed.py`, with the mix in the spec:
   - About 25 organizations, 60 contacts and 40 deals.
   - 4 or 5 late deals, and won and lost deals across 12 months.
   - 100 or more activities, with about 6 overdue and 6 upcoming follow-ups.
   - Fictional names, and emails and websites on `.example` domains.
3. Seed automatically on first start, and add `npm run seed`. Add the test-mode reset endpoint.

**Done when:** the dashboard and seed tests pass. `npm run seed`, then `GET /api/dashboard`, returns non-zero figures in every section.

### Phase 4: Frontend foundation

1. Tokens, fonts (`@fontsource`, no network) and global styles, matching mockup 2.
2. `TopBar`, `AppShell`, `PageHeader`, and the router with all eight URLs plus the not-found state.
3. The API client and hooks.
4. The UI primitives, including the dialog, confirm-delete dialog, toast and combobox.
5. `format.ts`, `rules.ts` and `board.ts`, with their unit tests.

**Done when:** every URL renders inside the shell with no console errors, and the Vitest tests for these modules pass.

### Phase 5: Tables, record pages, forms and timelines

1. `DataTable`, then the three tables with the spec's columns and default sorts:
   - Contacts: the status filter, kept in the URL.
   - Deals: the stage filter, and late close dates in Raspberry with a "Late" chip.
2. The four forms:
   - Required-field errors under the field, first field focused, Enter saves and Escape cancels.
   - Deal form: changing the stage fills in the probability. The contact picker lists only the chosen organization's contacts, and changing the organization clears it.
3. Delete with the impact message on each row and record page.
4. The three record pages:
   - Linked panels with add buttons that pre-fill the link.
   - The timeline, with Log activity, edit and delete on entries, and follow-up ticks.

**Done when:** the Vitest tests for tables and forms pass, and the e2e tests for organizations, contacts, deals and activities pass.

### Phase 6: Pipeline board

1. Board header totals, and tinted columns with headers and "+" buttons.
2. Cards with the late chip and the probability bar.
3. Won and Lost columns limited to the last 90 days, with "View all" opening the Deals table already filtered.
4. Drag and drop with dnd-kit:
   - A pointer sensor with a small activation distance, so a click still opens the deal, and a keyboard sensor.
   - A lifted card over a placeholder slot while dragging.
   - An optimistic update through `board.ts`, `POST /move`, rollback with a toast if the move fails, and a refetch once it settles.

**Done when:** the pipeline e2e tests pass, including after a refresh.

### Phase 7: Dashboard

1. The greeting header: time-of-day greeting, date, overdue count, and the "Last 12 months" label.
2. The hero panel:
   - The four figures with captions, and "up N%" compared with last month.
   - The split bar of the open pipeline, whose stages link to the Pipeline.
   - The full-width Recharts line chart with an area fill and a dot on every month.
3. The flowing SVG funnel with labels, and the won-and-lost bar chart.
4. Follow-ups in two groups, with optimistic ticks.
5. Recent activity as a timeline.
6. Text summaries of the charts for screen readers.

**Done when:** the dashboard e2e tests pass.

### Phase 8: Finish and check

1. Complete any end-to-end test still missing from *Proof*, and run the full `npm test`.
2. Compare the app with mockup 2. Take Playwright screenshots of the dashboard and pipeline at 1440 × 900, set them beside `mockup-2-dashboard.png` and `mockup-2-pipeline.png`, and fix differences in layout, spacing, colour and type. Check that nothing breaks at 1024 px wide.
3. Check every table and record page by eye against the shared shell and style.
4. Write "How to run" in `docs/STATUS.md`: install, `npm run dev`, `npm test`, `npm run seed`, and the Node and uv requirements.
5. Walk through success criterion 8 in Chrome: every section and every action, the way a salesperson would, with the console open. Record the result in `docs/STATUS.md`.

**Done when:** `npm test` passes from a clean checkout, and the walkthrough found nothing broken.

## Risks

| # | Risk | What we do about it |
|---|---|---|
| 1 | **Node version.** The shell's default Node here is 22, but the stack needs 24 or later. Node 26 is installed through nvm. | `.nvmrc` set to 26, `engines` plus `engine-strict` so an old Node fails loudly, and `nvm use` at the start of each build session. |
| 2 | **Python version.** The system `python3` is 3.8. | `.python-version` set to 3.12, and every Python command goes through `uv run`. Never call `python` directly. |
| 3 | **"Today" and midnight.** Late deals, follow-up windows, "this month" and the sample data all depend on the date. Tests could fail around midnight or at a month's end, and the browser and server could disagree. | One `today()` in `rules.py`, which tests fix with `ACCOUNTABLE_TODAY`. The API sends `today` to the frontend, which never reads the clock for business rules. The greeting is the one exception. |
| 4 | **Drag and drop in tests.** dnd-kit listens to pointer events, and Playwright's built-in `dragTo` can be unreliable with it. | An e2e helper drags in small mouse steps (`mouse.down`, several `mouse.move` calls, `mouse.up`), and a second test drives the keyboard sensor. Cards get stable `data-testid` values. |
| 5 | **Board order going wrong.** Fast moves, an optimistic update and the server's renumbering could leave gaps or duplicate positions. | The server renumbers both columns in one transaction and clamps the index. The client refetches after every move settles. Backend tests check that positions are 0 to n−1 after every kind of move. |
| 6 | **Delete counts and actual deletes drifting apart.** | The database enforces the cascades. The impact counts are tested by comparing them with the rows actually removed, for each record type. |
| 7 | **Funnel definition.** The funnel depends on stage history, so the sample data must have consistent history. | The seed generates each deal's history first and derives its current stage from it. A seed test checks that each deal's last `to_stage` is its stage. A dashboard test covers a lost deal that got as far as Proposal. |
| 8 | **No suitable funnel in Recharts.** Recharts has no left-to-right flowing funnel. | A small, tested SVG component of about 60 lines, `Funnel.tsx`. The line and bar charts use Recharts, as the stack prefers. |
| 9 | **Library compatibility with React 19,** for example Recharts and dnd-kit peer dependencies. | Install the current major versions in phase 0 and fix any peer-dependency warnings there. If a library won't work with React 19, drop to React 18 rather than replace the library. |
| 10 | **SQLite and concurrent requests.** FastAPI runs sync endpoints in a thread pool, so two writes at once could fail with "database is locked". | WAL mode, a busy timeout, one engine, and short transactions. |
| 11 | **Tests touching real data, or test-only routes leaking.** | Tests use their own database file and ports. The reset route exists only when `ACCOUNTABLE_TEST_MODE=1`, which only the Playwright config sets. A backend test checks the route is missing without that flag. |
| 12 | **Resetting while the app is running.** Deleting the database file under a running server breaks its connections. | `npm run seed` drops and recreates the tables in place, so the running app sees fresh sample data on its next request. |
| 13 | **Offline use.** A font or library fetched from a CDN would break offline. | Fonts come from `@fontsource`. The e2e fixture fails any test that requests a host other than localhost. |
| 14 | **Windows.** Shell-specific scripts, path separators or a missing Chrome could break on Windows. | Only `concurrently` and `&&` in npm scripts, `uv run` for Python, and paths built with `path.join` in the Playwright config. Chrome is a documented requirement in *How to run*. |
| 15 | **Speed with a few thousand records.** | List endpoints use grouped counts, never one query per row. The board limits Won and Lost to 90 days. A backend test seeds 3,000 deals and checks the list and dashboard endpoints each answer within a second. |
| 16 | **Drifting from the mockup,** since the tables and record pages weren't mocked up. | Every screen uses only the shared primitives and tokens. Phase 8 includes a visual pass on every screen. |
| 17 | **The riskiest step: phase 6, the pipeline board.** It combines drag and drop, optimistic updates, ordering, stage rules and figures that update live. | The move logic is in pure functions (`board.ts`) with unit tests before any interface work. The backend move rules are finished and tested in phase 2. |

## Proof

`npm test` runs everything below and fails if any test fails. The backend and frontend unit tests run in a few seconds. The end-to-end tests start their own servers and database.

### Backend unit tests (pytest), `backend/tests/`

- **`test_rules.py`**
  - `is_late`: a close date yesterday is late; today, or no date, is not; Won or Lost is never late.
  - Follow-up windows: yesterday is overdue; today and today + 7 are upcoming; today + 8 is neither; a done follow-up is neither.
- **`test_organizations.py`**
  - Creating needs a name, and a blank name gives a 422 naming the field.
  - `https://` is added to a website with no scheme.
  - The list includes contact count, open deal count and open value.
  - Patching works, and an unknown id gives a 404.
  - Delete removes the organization's deals, their activities and their stage changes. Its contacts are kept, with no organization.
  - `delete-impact` counts equal the rows actually removed or unlinked.
- **`test_contacts.py`**
  - Name and status are required; status defaults to lead; a bad email gives a 422.
  - A contact can have no organization.
  - Delete removes the activities logged on them. Their deals keep existing with no main contact, and those deals' activities stay.
  - `delete-impact` is accurate.
- **`test_deals.py`**
  - The organization is required; value of 0 or more; probability 0 to 100; an unknown contact gives a 422.
  - A new deal takes its stage's usual probability and writes a creation stage change.
  - A deal created at Won with no close date gets today.
  - Patching the stage:
    - sets the usual probability, unless a probability is sent in the same save;
    - into Won or Lost, sets the close date to today, unless a close date is sent;
    - out of Won keeps the close date;
    - writes exactly one stage-change row.
  - A patch without a stage change writes no history and keeps a probability set by hand.
  - Delete removes the deal's activities and stage changes.
- **`test_moves.py`**
  - Moving within a column reorders it.
  - Moving between columns changes the stage and probability, and writes history.
  - Positions in both columns are 0 to n−1 after every move.
  - An index past the end is clamped.
  - Moving a card to its own place changes nothing.
  - A new deal goes to the top of its column.
  - Moving to Won sets the close date to today.
- **`test_activities.py`**
  - Exactly one of contact and deal is required: neither, or both, gives a 422.
  - Type, description and date are required.
  - A date in the future gives a 422.
  - Editing works, including marking done and not done. Deleting works.
- **`test_timeline.py`**
  - A deal's timeline merges activities and stage changes, newest first.
  - A contact's timeline includes their own activities, plus the activities and stage changes of deals where they're the main contact, each carrying the deal's name.
  - It excludes other contacts' deals.
- **`test_dashboard.py`**, on a small known dataset with today fixed at 2026-11-25:
  - Open pipeline value and count, expected revenue, won this month, and the win rate over 12 months.
  - The 12-month series runs Dec 2025 to Nov 2026, with zero months included and won deals counted by close-date month.
  - Funnel values and counts come from history, including a lost deal that reached Proposal.
  - Open value by stage.
  - Follow-ups split into overdue and upcoming.
  - Recent activity holds at most 10 entries, newest first, mixing activities and stage changes.
- **`test_seed.py`**
  - Counts are within the spec's ranges.
  - Every stage and every status appears.
  - There are 4 or 5 late deals, and both overdue and upcoming follow-ups.
  - Every deal's history ends at its current stage.
  - The same `today` gives the same data.
  - Emails and websites use `.example`.
  - A reset after changes brings the sample data back.
- **`test_persistence.py`**
  - Data written through one app instance is read back by a new instance on the same database file, the equivalent of a restart.
  - A new database file is seeded on first start, and an existing one is never reseeded.
- **`test_api_misc.py`**
  - `/api/meta` returns stages with their usual probabilities.
  - The test reset route is missing unless test mode is on.
  - The speed check: with 3,000 deals, each list and the dashboard answer within a second.

### Frontend unit tests (Vitest), `frontend/src/`

- **`lib/format.test.ts`**
  - Full money: `$12,500`.
  - Short money: `$1.24M`, `$556.4K`, `$950`.
  - Dates: `Nov 25, 2026`.
  - Percentages: `75%`.
  - Relative dates: "2 hours ago", "Yesterday", "3 days ago".
  - Due wording: "6 days overdue", "Today", "Tomorrow", "In 3 days".
- **`lib/rules.test.ts`**
  - `isLate` at the boundaries, against the server's `today`.
  - Follow-up state.
  - Greeting: before noon, afternoon and evening.
- **`lib/board.test.ts`**
  - Moving within a column, between columns, and to the end of a column.
  - Column totals and expected revenue after a move.
  - Board totals count open stages only.
  - Moving to Won removes the deal from the open totals.
- **`components/DataTable.test.tsx`**
  - Search ignores case and covers every text column.
  - Clicking a heading sorts, and a second click reverses.
  - The empty state, and clearing the search.
  - The row count.
- **`components/forms/*.test.tsx`**
  - Required-field messages for each form.
  - Deal form:
    - Changing the stage fills in the probability, which can then be overwritten.
    - The contact picker lists only the chosen organization's contacts, and changing the organization clears the contact.
  - Activity form: rejects a date in the future.
- **`components/ui/ConfirmDelete.test.tsx`**: the message for each record type comes from the impact counts, such as "This also deletes 3 deals and 12 activities. Its 4 contacts are kept, with no organization."
- **`pages/dashboard/Funnel.test.tsx`**: one section per stage, heights proportional to value, and conversion labels.

### End-to-end tests (Playwright, installed Chrome), `e2e/`

Every test runs with the fixture that resets the data first, and fails on console errors or requests to other hosts.

- **`smoke.spec.ts`** (success criterion 1)
  - `/` opens on the dashboard with sample data.
  - Each of the five tabs opens its section, with data.
  - A refresh on every URL shows the same screen.
  - An unknown id shows the not-found message.
- **`organizations.spec.ts`** (criteria 2 and 3)
  - Add an organization, find it by searching, sort by a column, and edit it.
  - Refresh, and it's still there.
  - Its page shows its contacts and deals.
  - Delete it: the dialog states the counts. Afterwards its deals are gone from Deals, and its contacts are in Contacts with no organization.
- **`contacts.spec.ts`** (criteria 2, 3 and 5)
  - Add a lead without an organization.
  - The status filter shows only that status, and survives a refresh.
  - Edit a contact to customer.
  - The contact's page shows their organization, their deals, and timeline entries from their deals.
  - Delete a contact, and their deals now show no main contact.
- **`deals.spec.ts`** (criteria 2, 4 and 5)
  - Saving with no organization shows "Choose an organization".
  - Add a deal; search; sort by value and by close date.
  - Change the stage in the edit form: the probability changes and the timeline shows "Moved from … to …".
  - Late deals show the Late chip.
  - Delete a deal with its activities.
- **`pipeline.spec.ts`** (criterion 4)
  - Drag a card from Proposal to Negotiation:
    - the column and board totals change at once;
    - after a refresh the card is still there;
    - the Deals table shows Negotiation and 75%.
  - Drag a card lower in its own column, refresh, and it keeps its new place.
  - Move a card with the keyboard.
  - Drag a card to Won: its close date becomes today, and the open totals drop.
  - Add a deal with a column's "+": it starts at that stage, at the top.
  - Late cards show the Late chip.
  - "View all" on Won opens Deals filtered to Won.
- **`activities.spec.ts`** (criterion 5)
  - Log a call with a follow-up in 3 days on a deal: it appears at the top of the deal's timeline, in the main contact's timeline, and under Next 7 days on the dashboard.
  - Mark it done on the dashboard: it leaves the dashboard and shows a tick in the timeline.
  - Edit and delete an activity.
  - An overdue follow-up in the sample data shows under Overdue.
- **`dashboard.spec.ts`** (criteria 6 and 7)
  - The four figures match values worked out in the test from `/api/deals`.
  - Moving a deal to Won increases "Won this month" and this month's point on the revenue chart.
  - A new follow-up increases the count.
  - The line chart, the bar chart, the funnel and the open-pipeline bar are all visible.
- **`reset.spec.ts`** (criterion 2)
  - Change some data, run the seed command against the test database (Node `child_process`, with the same environment variables), reload, and the sample data is back.

### Checks by a person (criteria 7 and 8)

These come after `npm test` passes:
- Screenshots of the dashboard and pipeline compared with mockup 2 at 1440 × 900, and checked at 1024 px.
- Every screen checked by eye against the brand.
- A full walkthrough in Chrome, the way a salesperson would use it: every section and every action in the intent, with the console open and showing no errors. The result is recorded in `docs/STATUS.md`.
