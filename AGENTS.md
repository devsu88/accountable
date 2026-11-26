# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Tests

`npm test` runs every test (backend pytest, frontend Vitest, then end-to-end Playwright in Chrome) and exits non-zero if any of them fails. It starts its own servers and database, so nothing else needs to be running. Run it before finishing any piece of work, and fix failures until it passes.
