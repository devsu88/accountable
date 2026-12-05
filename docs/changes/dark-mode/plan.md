# Plan: dark mode

How the dark mode in `intent.md`, as `docs/spec.md` now describes it, gets built. Frontend only: no backend change, no new dependency.

## How it works

- `frontend/src/styles/tokens.css` keeps every colour. `:root` holds the light values, exactly as today. `:root[data-theme="dark"]` overrides the colour tokens and shadows with the dark values. Each mode sets `color-scheme`, so date pickers and scroll bars follow.
- The attribute sits on `<html>`, so dialogs, menus, popovers and toasts pick up the dark tokens too, even though Radix renders them in portals outside the app's root.
- Charts already read `var(--…)` strings, and CSS resolves those, so they switch with the tokens and need no re-render.
- A short inline script in `frontend/index.html` reads local storage and sets `data-theme="dark"` before the first paint. `frontend/src/lib/theme.ts` owns reading, switching and saving afterwards. Both use the key `accountable-theme`, with a comment in each pointing to the other. The end-to-end reload test proves they agree.
- The toggle is the existing `IconButton` (`components/ui/Button.tsx`) with Lucide's `Moon` and `Sun`, labelled "Dark mode", with `aria-pressed`.

### Tokens

`var(--ink)` does two jobs today: it is the text colour, and it is the Midnight text on bright fills such as the Sea Green button. In dark mode, ink becomes Sea Mist, which would put Sea Mist text on Sea Green. So each use is sorted into one of these:

| Token | Light (today's value) | Dark | Replaces |
|---|---|---|---|
| ink | `#073b4c` | `#cdd8db` | text, headings, Won fills, the current tab, the wordmark dot |
| ink-muted | `#4f6f7a` | `#93a9b0` | secondary text |
| page | `#f0f4f5` | `#04232e` | page background, inputs, quiet chips |
| panel | `#ffffff` | `#000000` | every `#fff` surface: panels, cards, top bar, dialogs, menus, popovers, focused inputs, timeline pins and ticks, the chosen segment, the revenue chart's dots |
| primary-text … alert-text | today's | `#51e2bc`, `#ffd47d`, `#f9ae97`, `#58adc9`, `#f47e9a` | coloured text |
| primary-tint, secondary-tint, tertiary-tint, info-tint, alert-tint | today's | `#012b20`, `#33270e`, `#311c15`, `#031c24`, `#300e16` (20% on black) | chip and column tints |
| ink-tint, neutral-tint | today's | `#292b2c`, `#1c1f20` | Won and Lost tints |
| alert-wash | `#fff7f9` | `#18070b` | overdue rows |
| divider | `#e3eaec` | `#1f2021` | row dividers, chart grid lines |
| row-hover | `#f6f9fa` | `#141616` | table row hover |
| **new** on-ink | `#fff` | `#073b4c` | text on an ink fill: current tab, Won header, funnel Won label, chart tooltip, toast |
| **new** on-ink-muted | `#edf0f1` | `#2f5562` (5.6:1 on Sea Mist) | the Won header's secondary line, which uses `--neutral-tint` today |
| **new** on-bright | `#073b4c` | `#073b4c` | text on Sea Green, Marigold, Coral and grey fills: primary button, done tick, funnel labels |
| **new** on-strong | `#fff` | `#fff` | text on Raspberry and Cerulean fills: the danger button |
| **new** primary-hover, alert-hover | `#05c394`, `#e03a62` | the same | button hovers |
| **new** control-hover | `#e8eef0` | `#14313c` | input and picker hover |
| **new** track | `#edf1f2` | `#1f2021` | timeline lines and the rings round their pins |
| **new** overlay | `rgba(4, 35, 46, 0.4)` | `rgba(0, 0, 0, 0.6)` | behind dialogs |
| **new** toast-error, on-toast-error, toast-error-icon | `#7f1d3a`, `#fff`, `#ffd1dc` | `#fde3e9`, `#7f1d3a`, `#b8264b` | error toasts |
| **new** column-add | `rgba(255, 255, 255, 0.75)` | `rgba(0, 0, 0, 0.6)` | the round "+" in column headers (its hover becomes `--panel`) |
| **new** drop-slot | `rgba(17, 138, 178, 0.35)` | `rgba(88, 173, 201, 0.5)` | the empty slot where a dragged card will land |
| shadow-panel … shadow-dialog, **new** shadow-card-hover, shadow-segment | today's values | the same shapes in `rgba(0, 0, 0, …)`, stronger | shadows |

## Files that change

| File | Change |
|---|---|
| `frontend/src/styles/tokens.css` | new tokens with today's values, the dark block, `color-scheme` |
| `frontend/src/styles/colours.test.ts` | **new:** fails if any `.css`, `.ts` or `.tsx` file under `frontend/src`, other than `tokens.css` and the test files, contains a hex colour, `rgb(`, `rgba(` or `hsl(` |
| `frontend/index.html` | inline script that applies the saved mode before the first paint |
| `frontend/src/lib/theme.ts` | **new:** `currentTheme()`, `setTheme(theme)`; reads and writes local storage, and copes with storage that throws |
| `frontend/src/lib/theme.test.ts` | **new** |
| `frontend/src/components/layout/ThemeToggle.tsx` | **new:** the toggle |
| `frontend/src/components/layout/ThemeToggle.test.tsx` | **new** |
| `frontend/src/components/layout/TopBar.tsx`, `TopBar.module.css` | add the toggle just before "Add deal", grouped on the right; current tab text from `--on-ink` |
| `frontend/src/components/ui/Button.module.css` | `--on-bright`, `--on-strong`, the hover tokens |
| `frontend/src/components/ui/Toast.module.css` | `--on-ink` and the toast-error tokens |
| `frontend/src/components/ui/Dialog.module.css` | `--overlay` |
| `frontend/src/components/ui/Field.module.css`, `Combobox.module.css`, `Segmented.module.css` | `--control-hover`, `--panel`, `--shadow-segment` |
| `frontend/src/components/timeline/Timeline.module.css` | `--track`, `--panel`, `--on-bright` on the done tick |
| `frontend/src/pages/dashboard/Dashboard.module.css` | `--track`, `--panel`, `--on-ink` for the chart tooltip |
| `frontend/src/pages/dashboard/Funnel.tsx` | labels in `--on-ink` (Won) and `--on-bright` (the rest) |
| `frontend/src/pages/dashboard/RevenueChart.tsx` | dots filled with `--panel` |
| `frontend/src/pages/pipeline/Board.module.css` | `--on-ink`, `--on-ink-muted`, `--column-add`, `--panel`, `--shadow-card-hover`, `--drop-slot` |
| `e2e/theme.spec.ts` | **new:** the toggle end to end |
| `docs/changes/dark-mode/dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` | **new:** the screenshots in the intent's success criteria, taken at Test |
| `docs/STATUS.md` | what was done |
| `docs/spec.md` | already describes the change; touch it only if the build shows it wrong |

## Order of work

### Phase 0: light-mode baseline

1. Add a temporary `e2e/light-baseline.spec.ts` that takes a full-page `toHaveScreenshot` of every screen in light mode: dashboard, the three tables, one record page of each kind, the pipeline, the deal dialog, a delete confirmation and the "Deal saved" toast. Use a fixed browser clock, so the greeting doesn't change, and mask the right-hand end of the top bar, where the toggle will go.
2. Run it with `--update-snapshots` on today's code to record the baseline.

### Phase 1: every colour in the tokens, light unchanged

1. Add the new tokens to `:root` in `tokens.css` with today's values.
2. Replace every colour literal in the files above with its token, and sort each `var(--ink)` into ink, on-ink or on-bright.
3. Add `colours.test.ts` and make it pass.
4. Run the baseline spec: every screenshot must match. Run `npm run check:quick`.

### Phase 2: dark values

1. Add the `:root[data-theme="dark"]` block with every dark value in the table, and `color-scheme` for each mode.
2. Set `data-theme="dark"` by hand in the browser and look at every screen, dialog, menu, toast and chart. Fix anything that reads wrong by changing a token, never by a local override.

### Phase 3: the toggle

1. `lib/theme.ts` and its tests.
2. The inline script in `index.html`.
3. `ThemeToggle.tsx` in the top bar, and its tests.
4. `npm run check:quick`.

### Phase 4: end to end and finish

1. `e2e/theme.spec.ts`.
2. Run the baseline spec one last time: light mode must still match apart from the masked toggle. Then delete `e2e/light-baseline.spec.ts` and its snapshot folder, so neither gets committed.
3. `npm run check` until it passes.
4. Update `docs/STATUS.md`.

## Risks

- **Light mode drifts while the literals move into tokens.** The new tokens take today's exact values, and the phase 0 baseline is compared after phase 1 and again at the end.
- **`--ink` means two things.** A use left on `--ink` that sits on a bright fill turns into Sea Mist on Sea Green in dark mode. Phase 1 sorts every use, and phase 2's look at every screen catches any that slip through.
- **The storage key in two places.** `index.html` can't import `theme.ts`. A comment in each names the other, and the reload test fails if they disagree.
- **Local storage can throw,** for example when the browser blocks it. `theme.ts` catches that, so the app stays in light mode and the toggle still works until the next reload.
- **The pipeline columns are faint in dark mode** (see the spec's dark tints). If the Test screenshots show them too faint, strengthen the dark tints in `tokens.css` only.
- **Temporary baseline files get committed** by the next `git add .`. Phase 4 deletes them, and the review would flag them.
- **Charts in SVG.** Recharts writes colours as attributes, which Chrome resolves through CSS today. If a chart doesn't switch without a reload, set its colour through a CSS class instead of an attribute.

## Proof

**Unit tests (Vitest):**
- `lib/theme.test.ts`: light when nothing is saved; `setTheme("dark")` sets `data-theme="dark"` on `<html>` and saves it; `setTheme("light")` removes the attribute and saves it; when storage throws, switching still works and nothing crashes.
- `components/layout/ThemeToggle.test.tsx`: a button named "Dark mode", not pressed in light mode; a click makes it pressed, switches to the sun icon and sets dark mode; a second click goes back; it starts pressed when `<html>` is already dark.
- `styles/colours.test.ts`: no colour literal outside `tokens.css`.

**End to end (Playwright, `e2e/theme.spec.ts`):**
- A first visit is in light mode: the toggle isn't pressed and the page background is `rgb(240, 244, 245)`.
- Clicking the toggle makes it pressed, puts `data-theme="dark"` on `<html>`, and makes the page background `rgb(4, 35, 46)` and the panels black.
- Dark mode holds on the way to the Pipeline, and in the "Add deal" dialog, whose background is black.
- After a reload it is still dark, with the toggle pressed.
- Clicking again goes back to light, and light survives a reload.
- The existing 38 tests keep passing in light mode, and each still checks for console errors and outside requests.

**Light mode unchanged:** the phase 0 baseline matches at the end of phase 1 and of phase 4, apart from the toggle.

**Screenshots:** at Test, Playwright saves `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` to `docs/changes/dark-mode/`, full page at 1440 × 900 with the sample data.

**Checks:** `npm run check` passes.
