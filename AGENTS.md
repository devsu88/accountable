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

When `intent.md` or `docs/spec.md` says how something looks or works today, check it in the code before writing it down. Work out any figure it gives, such as a contrast ratio, instead of estimating it.

The person makes the commits. At the end of each stage, tell them the work is ready to commit, with the stage as the prefix (`Build: …`). Then the review covers committed work, and its fixes get a commit of their own.

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md` to improve the harness.

## Checks and tests

`npm run check` runs every check and exits non-zero if any of them fails. Run it before finishing any piece of work, and fix what it finds until it passes. Don't weaken a rule, disable it inline or lower a threshold to make it pass; if a rule doesn't suit the project, ask first. It runs:

- Prettier and ESLint (recommended TypeScript, React Hooks and jsx-a11y rules) on the TypeScript, and `tsc` on the frontend
- `ruff format`, `ruff check` and `ty` on the backend
- a cyclomatic complexity limit of 15 per function (ESLint `complexity`, ruff `C901`)
- gitleaks over the working tree and the git history
- `npm test`: backend pytest, frontend Vitest, then end-to-end Playwright in Chrome. The unit tests must cover at least 80% of lines on each side. It starts its own servers and database, so nothing else needs to be running.

`npm run check:quick` runs the same checks without the end-to-end tests, for quick feedback while working. `npm run format` fixes the formatting.

The scripts need the Node version in `.nvmrc`. A new shell can start on an older one, and then `scripts/check-node.mjs` stops them. With nvm, start each command with `. ~/.nvm/nvm.sh && nvm use >/dev/null &&`.

CI (`.github/workflows/ci.yml`, GitHub Actions) runs on every push to any branch: gitleaks over the whole history first, then `npm run check` on Linux with the runner's Google Chrome. It uses no secrets. When it fails, the Playwright report is uploaded as an artifact of the run.

## Hooks

- **Git pre-commit (lefthook, `lefthook.yml`):** formats the staged files, then runs ESLint, ruff, `tsc`, ty and gitleaks on them. No tests, so it stays quick. `npm install` installs it.
- **Claude Code (`.claude/settings.json`, scripts in `.claude/hooks/`):** when a turn ends, `npm run check:quick` runs and any failure comes back to be fixed; it blocks once, then lets the turn end. Any edit to a `.env` file is blocked, whether through the file tools or a shell command.
