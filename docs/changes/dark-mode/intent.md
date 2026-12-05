# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

- The toggle is a round moon/sun icon button on the right of the top bar, just before "Add deal". Its accessible name says what it does ("Switch to dark mode", "Switch to light mode") and it reports its pressed state.
- In dark mode, everything filled with Midnight today (the Won stage's chip, column header and chart bars, the active nav tab and the wordmark dot) uses Sea Mist `#CDD8DB` with Midnight text instead, so Won and the active tab keep the ink colour in both modes.

## Constraints

- Light mode stays the default, and the app remembers the choice in the browser's local storage, with no backend change. It survives reloads, restarts and `npm run seed`.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
