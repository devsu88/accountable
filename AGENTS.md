# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. What Accountable is and does today, and the authority on how it behaves
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how the code is written, for any code change
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Changes

Each change has its own folder, `docs/changes/<branch name>/`, named after the git branch the change is built on. It holds:

- `intent.md`: why the change is wanted and what it should achieve
- `plan.md`: how it gets built

Read only the current change's folder, the one matching `git branch --show-current`. The other folders are past changes: don't read them. A change isn't finished until `docs/spec.md` describes the product with the change in place.

## Tests

`npm test` runs every test (backend pytest, frontend Vitest, then end-to-end Playwright in Chrome) and exits non-zero if any of them fails. It starts its own servers and database, so nothing else needs to be running. Run it before finishing any piece of work, and fix failures until it passes.
