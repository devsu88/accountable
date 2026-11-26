# Status

The MVP described in `docs/spec.md` is built, and all three test suites pass. The one thing left is the by-eye walkthrough in Chrome (success criterion 8), which a person has to do. See *Still to do*.

## Done

- Plan: `docs/intent.md` agreed.
- Design: `docs/spec.md` written; mockup 2, "Open canvas", chosen.
- Build: `docs/plan.md`, phases 0 to 8:
  - **0, toolchain:** npm workspace, uv project, Playwright config, a smoke test in each suite.
  - **1 and 2, backend records and rules:** organizations, contacts, deals and activities; delete rules and impact counts; stage-change rules; board moves with gap-free positions; timelines.
  - **3, dashboard and sample data:** `GET /api/dashboard`, the seed (25 organizations, 60 contacts, 40 deals, 112 activities), seeding on first start, `npm run seed`, and the test-only reset route.
  - **4, frontend foundation:** tokens and bundled fonts, shell, router, API client and hooks, UI primitives, `format.ts`, `rules.ts`, `board.ts`.
  - **5, tables, record pages, forms, timelines.**
  - **6, pipeline board:** drag and drop with the mouse and the keyboard, optimistic moves with rollback.
  - **7, dashboard:** hero panel, revenue line chart, flowing funnel, won and lost bars, follow-ups, recent activity.
  - **8, finish:** full test run, layout checked at 1440 and 1024 px.

## Tests

| Suite | Command | Count |
|---|---|---|
| Backend (pytest) | `npm run test:backend` | 67 |
| Frontend (Vitest) | `npm run test:frontend` | 47 |
| End to end (Playwright, installed Chrome) | `npm run test:e2e` | 38 |

`npm test` runs all three.

## How to run

You need Node 24 or later (`.nvmrc` says 26; run `nvm use`), [uv](https://docs.astral.sh/uv/), and Google Chrome (the end-to-end tests use it).

```
npm install      # frontend and test tools
uv sync          # backend
npm run dev      # backend on :8000, frontend on :5173, open http://localhost:5173
npm test         # all tests; they start their own servers and database
npm run seed     # wipe the data and bring back the sample data (safe while the app runs)
```

- The data lives in `data/accountable.db` (git ignores it). It's created and filled with sample data the first time the app starts.
- To start over, run `npm run seed`, or delete the file while the app is stopped.
- The end-to-end tests use `e2e/.data/test.db` and ports 18100 and 15180, so they can run while `npm run dev` is up. To use other ports: `E2E_API_PORT=8110 E2E_WEB_PORT=5190 npm run test:e2e`.
- Every Python command goes through `uv run`; the system Python isn't used.

## Decisions made while building

- The app is started with `uvicorn backend.app.main:create_app --factory`, not `main:app`, so importing the module never creates or seeds a database.
- The server's "today" comes from `ACCOUNTABLE_TODAY` when set (tests fix it at 2026-11-25). The log-activity form defaults to the server's date with the browser's time of day, so tests keep working on any real day.
- On the pipeline, drag-and-drop with the mouse makes room for the card as you move. With the keyboard the columns hold still, and arrow keys move a card between columns (left and right) or within one (up and down). dnd-kit's own keyboard helper picked cards in the same column, so the board has its own small one.
- Editing a deal sends only the fields that changed, so a stage change gets the server's close-date rule unless a date was typed in the same save.
- The tables use TanStack Table v8 (the newest release, v9, has a different API).

## Still to do

- **Success criterion 8:** a person uses the app end to end in Chrome, every section and every action, with the console open, and records the result here. Not done yet.
- Compare `mockup-2-dashboard.png` and `mockup-2-pipeline.png` side by side with screenshots from the running app. The dashboard and pipeline were checked by eye at 1440 and 1024 px and follow the mockup, but not pixel by pixel.

## After the MVP

- **Dashboard date range:** specified in `docs/spec.md`, *After the MVP*. Not started; it waits until the MVP is done.

## If `npm test` fails with "Failed to start forks worker" or `ERR_REQUIRE_ESM`

The terminal is using an old Node (the default here is 22.11). Run `nvm use` in the project folder first. `npm test` and `npm run dev` now stop with that advice when Node is older than 24.
