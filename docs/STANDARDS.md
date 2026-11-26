# Coding standards

How code is written in this repo. `docs/spec.md` says what the product does; `docs/TECH_STACK.md` says what it's built with; this file says how the code should look and where it goes. When this file and the code disagree, follow this file and fix the code in the same change. When this file and `docs/spec.md` disagree, the spec wins and this file is updated.

## Principles

- **The spec is the authority.** Build what `docs/spec.md` and the current change's `plan.md` describe: nothing missing, nothing extra. Code the spec doesn't describe is a finding in review (`docs/REVIEW.md`).
- **The simplest complete solution.** No speculative features, extension points, settings for fixed values, or interfaces with one implementation. Simple never means skipping validation, error handling, accessibility or tests.
- **Reuse before writing.** Before adding code, look for the module that already owns the job and extend it. Then a library already installed. Then a popular, well-supported library. Hand-written code comes last (see the library table in `docs/spec.md`, *Architecture*).
- **One home for each rule.** A business rule, a fixed list or a message lives in one place. When it has to exist on both sides (see *Shared between backend and frontend*), the two copies change together.
- **Fix the cause, not the symptom.** No duplicated guards, no special cases to work around a bug somewhere else.
- **Small, readable code over clever code.** Clear names, short functions, early returns.

## Layout

```
backend/app/
  main.py        app factory, error handlers, routers
  config.py      settings from environment variables
  db.py          SQLAlchemy Core tables, engine, schema
  rules.py       every business rule, date rule and fixed list
  schemas.py     Pydantic request models and their validation
  errors.py      ApiError, not_found(), invalid()
  api/           one router per resource: HTTP only
  services/      one module per resource: queries and writes
  seed.py        sample data
backend/tests/   pytest, one file per resource or concern
frontend/src/
  api/           client.ts (fetch), hooks.ts (TanStack Query), types.ts, meta.tsx
  lib/           pure functions: format, rules, board, forms; each with a .test.ts
  components/ui/ small reusable primitives (Button, Chip, Dialog, Field...)
  components/    shared composites (DataTable, forms, timeline, layout)
  pages/         one component per screen; a folder when a screen has parts
  styles/        tokens.css and global.css
e2e/             Playwright specs, one per area, and fixtures.ts
```

New code goes in the folder that owns its job. Don't add a new top-level folder or layer without a reason the plan records.

## Backend (Python 3.12, FastAPI)

### Layers

Requests flow `api/` → `services/` → `db.py`, and each layer does only its own job:

- **`api/`:** routing only. Declare the path, status code and Pydantic body, get the connection with `Depends(get_conn)`, call one service function, return its result. No queries and no business logic.
- **`services/`:** the queries and writes, with SQLAlchemy Core. Each function takes a `Connection` as its first argument and returns plain dicts or lists of dicts. It raises `not_found(...)` or `invalid(field, message)` from `errors.py` for problems the user should see.
- **`rules.py`:** every business rule, date rule and fixed list (stages, statuses, activity types, windows). Pure functions, no database. "Today" and "now" come only from `rules.today()` and `rules.now()`, never from `date.today()` or `datetime.now()` elsewhere.
- **`schemas.py`:** request models and their validation. Messages are written for the person filling in the form.
- **`db.py`:** the table definitions. Constraints the spec gives (required columns, `CHECK`s, `ON DELETE` rules, indexes) are enforced by the database, not only in Python.

### Database

- SQLAlchemy Core only: `select`, `insert`, `update`, `delete`. No raw SQL strings and no ORM.
- Foreign keys are on for every connection; delete rules are the database's job (`ON DELETE CASCADE` / `SET NULL`), not loops in Python.
- Each request runs in one transaction (`get_conn` in `api/deps.py`): committed on success, rolled back on any error. Services don't commit or open their own transactions.
- Avoid queries in loops when one query with a join or `IN` will do. The app must stay quick with a few thousand records.
- Adding or changing a column means updating `db.py`, the schema in `docs/spec.md`, the seed, and the tests together.

### Style

- Follow PEP 8, with lines up to about 120 characters, as the code does today.
- Type hints on every function signature. Use `X | None`, not `Optional[X]`.
- Names: `snake_case` for functions and variables, `PascalCase` for classes and Pydantic models, `UPPER_CASE` for module constants. Helpers private to a module start with `_`.
- Imports inside the app are relative (`from ..db import deals`).
- Each module starts with a one-line docstring saying what it's for. Functions get a docstring only when the name doesn't say enough; say *why*, not what each line does.
- Settings are read through `config.py` functions when needed, never at import time. Importing a module must never create or seed a database.
- Every Python command runs through `uv run`. Add dependencies with `uv add`, so `pyproject.toml` and `uv.lock` stay in step.

## Frontend (TypeScript, React, Vite)

### Types and structure

- TypeScript stays `strict`. No `any`, no `@ts-ignore`, no non-null `!` to silence the compiler; fix the type instead. `npm run typecheck -w frontend` passes.
- Function components and hooks only. One component per file, named like the file (`DealForm.tsx` exports `DealForm`).
- Names: `PascalCase` for components and types, `camelCase` for functions and variables, `useX` for hooks, `UPPER_CASE` for module constants. API fields keep the backend's `snake_case`, exactly as `api/types.ts` declares them.
- Props are typed with an `interface Props` next to the component.
- Logic that doesn't need React (formatting, date rules, board ordering, form helpers) goes in `lib/` as pure functions, with tests beside it.

### Data

- All server calls go through `api/client.ts` and the hooks in `api/hooks.ts`. Components never call `fetch` themselves.
- Server data lives in TanStack Query, not in `useState` copies. Keep query keys consistent (`["deals"]`, `["deal", id]`) and invalidate every key a write affects.
- Optimistic updates are used only where the spec asks (board moves, marking follow-ups done), and always roll back and show a message on error.
- The browser's clock is never used for business rules: "today" comes from the server through `useToday()`. The dashboard greeting is the one exception.

### UI

- Build from `components/ui/` primitives and Radix UI. Don't hand-roll dialogs, menus, popovers, tooltips or focus traps.
- Styles are CSS Modules (`Thing.module.css` next to `Thing.tsx`). Colours, fonts, spacing and radii come from the variables in `styles/tokens.css`; no hard-coded colour values in components or modules. The look follows `docs/BRAND.md`.
- Dates and money are shown only through `lib/format.ts` (`Nov 25, 2026`, `$12,500`, `$1.2M`). Dates use date-fns.
- Icons come from Lucide.
- Accessibility is part of done: every action works from the keyboard, focus is visible, controls have labels, chips carry their word as well as their colour, charts have a text summary, and contrast meets WCAG AA.

### Forms

- React Hook Form with a Zod schema per form. The Zod rules mirror `schemas.py`, with the same messages.
- Server errors (a 422 with `field` and `message`) are shown under that field through `lib/forms.ts`. Any other error shows a toast. Nothing fails silently.
- Edits send only the fields that changed.

## Shared between backend and frontend

Some things exist on both sides. They must say the same thing, and a change to one is a change to both, in the same commit:

- the stages, contact statuses and activity types (`rules.py`, `/api/meta`, `lib/rules.ts`, `api/types.ts`);
- the date rules, such as late deals and follow-up states (`rules.py`, `lib/rules.ts`);
- the validation rules and their messages (`schemas.py` and `main.py`'s `FIELD_MESSAGES`, the Zod schemas);
- the shape of each API response (`services/`, `api/types.ts`).

Figures the dashboard shows are worked out only by the backend.

## API

- JSON under `/api`, REST-style paths as listed in `docs/spec.md`. A new endpoint is added to the spec's API table.
- Status codes: `201` for a create, `204` with no body for a delete, `404` `{message}` for a missing record, `422` `{field, message}` for bad input.
- Raise `ApiError` (through `not_found` / `invalid`); never return error dicts by hand.
- Test-only routes are mounted only when `ACCOUNTABLE_TEST_MODE=1`.

## Words

Every message a person can see follows *Words* in `docs/spec.md`: plain US business English, short labels ("Add deal", "Mark done"), no exclamation marks, and error messages that say what to do ("Choose an organization", not "organization_id is required").

## Tests

Every change comes with tests, and `npm test` passes before the work is finished.

- **Backend (pytest):** test through the HTTP API with the `client` and `make` fixtures in `conftest.py`, and test `rules.py` directly. Each test gets its own database file; "today" is fixed at `2026-11-25`.
- **Frontend (Vitest + Testing Library):** pure functions in `lib/` and components with real behaviour (forms, tables, dialogs). Test what a person sees and does: query by role and label, interact with `user-event`.
- **End to end (Playwright, installed Chrome):** one spec per area in `e2e/`, using `test` and the helpers from `e2e/fixtures.ts`. Each test starts from the sample data, and fails on a console error or a request that leaves localhost. Prefer `getByRole` and `getByLabel`; use test ids only when there is no accessible name.
- Test names say the behaviour in plain words: `test_new_deal_takes_usual_probability...`, `"saving with no organization says 'Choose an organization'"`.
- A bug fix starts with a test that fails because of the bug.
- Tests never touch `data/accountable.db`, never depend on the real date, and never depend on the order other tests run in.

## Dependencies

- Prefer the library already chosen for a job (see the table in `docs/spec.md`) over adding another.
- A new dependency must be popular, maintained and needed. Say why in the plan.
- Add with `npm install -w frontend <pkg>` or `uv add <pkg>`, and commit the lock file.

## Comments and docs

- Comments explain why, or a rule that isn't obvious from the code. Don't narrate the code, and don't leave commented-out code or TODOs without a matching entry in `docs/STATUS.md`.
- A change isn't finished until `docs/spec.md` describes the product with it in place, and `docs/STATUS.md` says what was done.

## Git

- Work on a branch named after the change, with its `intent.md` and `plan.md` in `docs/changes/<branch name>/`.
- Commit messages start with the kind of work, as the history does (`Build:`, `Test:`, `Deploy:`, `Maintain:`, `Harness:`), followed by a short summary.
- Never commit secrets, `.env` files, or databases.
