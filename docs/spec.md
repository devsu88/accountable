# Spec: the Accountable MVP

The requirements and the design for the MVP described in `docs/intent.md`. The look follows `docs/BRAND.md`; the technology follows `docs/TECH_STACK.md`.

## Concerns

These were raised when the spec was written. Each was resolved by accepting its recommendation (Nov 25, 2026), and the rest of the spec follows those decisions.

1. **There's no brand skill in this repo.** The Day 2 step that moves `docs/BRAND.md` into a `brand` skill wasn't done, so this spec uses `docs/BRAND.md` directly. The content is the same.

2. **Six stages, five brand colours, and one of them means "alert".** The brand gives five colours in order (Sea Green, Marigold, Coral, Cerulean, Raspberry) and reserves Raspberry for highlights and alerts, which is what a late deal or an overdue follow-up needs. *Recommendation:* the four open stages take the first four colours in brand order: New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean. Won is Midnight, solid and confident. Lost is a neutral grey. Raspberry is used only for late, overdue and destructive actions.

3. **White text on Cerulean and Raspberry is hard to read at small sizes.** The brand pairs both with white text, but the contrast is 3.96:1 for Cerulean and 3.62:1 for Raspberry. That's below the 4.5:1 that WCAG AA asks for normal-size text, though enough for large or bold text. *Recommendation:*
   - Solid Cerulean and Raspberry with white text only on large or bold elements: buttons with 14 px semibold labels, and big figures.
   - Small badges and chips use a pale tint of the colour with a darkened text colour. See *Colours* below.

4. **What the sales funnel counts.** The intent says the funnel shows "how much value reaches each stage". A deal's current stage alone can't say how far a lost deal got. *Recommendation:* the funnel uses each deal's stage history.
   - A deal counts at every stage up to the furthest open stage it ever reached, and at Won if it was won.
   - A deal created straight into a stage counts as having reached it and every stage before it.
   - The funnel covers deals created in the last 12 months, matching the charts.
   - The sample data includes stage history so the funnel looks real from the start.

5. **Won and Lost columns on the board will fill up.** With a few thousand records, two columns holding every deal ever closed would make the board slow and hard to scan. *Recommendation:*
   - The Won and Lost columns show deals closed in the last 90 days.
   - Each of those columns has a "View all" link to the Deals table, filtered to that stage.
   - The board's headline totals count open deals only, as the intent says.

6. **Moving a deal back out of Won or Lost.** The intent says what happens on the way into Won or Lost, but not on the way out. *Recommendation:*
   - The deal takes the new stage's usual probability, and its close date is kept.
   - If that date is now in the past, the deal shows as late, which prompts the salesperson to set a new date.
   - Changing the stage in the deal's edit form follows exactly the same rules as dragging a card, including the timeline entry.

7. **A deal's main contact and its organization.** The intent doesn't say whether the main contact must work at the deal's organization. *Recommendation:*
   - In the deal form, the contact picker lists only the chosen organization's contacts. Changing the organization clears the contact.
   - The server only checks that the contact exists. A contact who later moves to another organization stays on their old deals.

## Scope

In scope: everything in `docs/intent.md` under *Proposed outcome*: the five sections, the four kinds of record, sample data, and the light-mode look for laptop and desktop screens.

Out of scope, as the intent lists:
- Sign-in, user accounts and several users.
- Dark mode and phone layouts.
- AI features.
- Email, calendar and phone integrations.
- Currencies other than US dollars.
- Reports beyond the dashboard.
- Tags and custom fields.
- Changing the pipeline stages.
- Import and export.

Supported browser: the installed Google Chrome, which is also the browser the end-to-end tests use. Supported screen widths: 1280 px and wider. The layout must not break down to 1024 px.

## Data

One SQLite database file, `data/accountable.db`, which git ignores. The backend creates it, and fills it with sample data, when it doesn't exist. Foreign keys are switched on for every connection, and the database itself enforces the delete rules through `ON DELETE CASCADE` and `ON DELETE SET NULL`.

Dates and times:
- Dates are stored as ISO `YYYY-MM-DD`.
- Times are stored as ISO date-times in the computer's local time, without a time zone. The backend and browser run on the same computer, so "today" is the computer's local date.

### organizations

| Column | Type | Rules |
|---|---|---|
| id | integer | primary key |
| name | text | required, trimmed, not blank |
| website | text | optional; `https://` is added if no scheme is given |
| industry | text | optional, free text; the form suggests industries already in use |
| notes | text | optional |
| created_at | datetime | set by the server |

### contacts

| Column | Type | Rules |
|---|---|---|
| id | integer | primary key |
| name | text | required, not blank |
| email | text | optional; must look like an email when given |
| phone | text | optional, free text |
| job_title | text | optional |
| organization_id | integer | optional; `ON DELETE SET NULL` |
| status | text | required: `lead`, `qualified` or `customer`; defaults to `lead` |
| created_at | datetime | set by the server |

### deals

| Column | Type | Rules |
|---|---|---|
| id | integer | primary key |
| name | text | required, not blank |
| organization_id | integer | required; `ON DELETE CASCADE` |
| contact_id | integer | optional main contact; `ON DELETE SET NULL` |
| stage | text | required: `new`, `qualified`, `proposal`, `negotiation`, `won` or `lost` |
| value | integer | whole US dollars, 0 or more; defaults to 0 |
| probability | integer | 0 to 100; defaults to the stage's usual probability |
| close_date | date | optional; expected close date while open, actual close date once won or lost |
| position | integer | order within its stage column on the board; 0 is the top |
| created_at | datetime | set by the server |

Usual probability by stage: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. The backend holds this table, and the frontend gets it from the API, so the two can't drift apart.

### activities

| Column | Type | Rules |
|---|---|---|
| id | integer | primary key |
| type | text | required: `note`, `call` or `email` |
| contact_id | integer | `ON DELETE CASCADE` |
| deal_id | integer | `ON DELETE CASCADE` |
| description | text | required, not blank |
| happened_at | datetime | required; defaults to now in the form |
| follow_up_date | date | optional |
| done | boolean | defaults to false; only meaningful with a follow-up date |
| created_at | datetime | set by the server |

A check constraint makes sure exactly one of `contact_id` and `deal_id` is set.

### stage_changes

The system writes these, and nobody edits or deletes them by hand. They are separate from activities so that an activity's type stays note, call or email.

| Column | Type | Rules |
|---|---|---|
| id | integer | primary key |
| deal_id | integer | required; `ON DELETE CASCADE` |
| from_stage | text | null when the deal was created |
| to_stage | text | required |
| changed_at | datetime | set by the server |

Creating a deal writes one row with `from_stage` null. Only real changes of stage write a row; those show in timelines as "Moved from Proposal to Negotiation". The creation row is used for the funnel, and shows in the timeline as "Created in New".

## Business rules

**Late deal.** An open deal (New to Negotiation) whose close date is before today. A deal closing today isn't late. A deal with no close date is never late.

**Stage change.** The same rules apply whether the card is dragged, the stage is edited in the form, or the deal is created:
- The probability becomes the new stage's usual probability. The exception is the deal form: if the probability field was also changed in the same save, the typed value is kept.
- A move into Won or Lost sets the close date to today. The exception is the deal form, when a close date was entered in the same save.
- A move out of Won or Lost keeps the close date (concern 6).
- A `stage_changes` row is written.
- The deal goes to the top of its new column, unless it was dropped at a specific place.
- Editing a deal without changing its stage changes none of the above.

**Probability set by hand.** Kept until the next change of stage.

**Board order.** Each column's deals are numbered 0, 1, 2 … by `position`. A move names the target stage and the index to drop at. The server renumbers the source and target columns in one transaction, so positions stay gap-free and nothing is lost if two moves overlap.

**Delete rules.** These are what the database enforces, and what the confirm dialog says before deleting:
- **Organization:** deletes its deals, their activities and their stage changes. Its contacts are kept, with no organization. Example message: "Delete Northwind Labs? This also deletes 3 deals and 12 activities. Its 4 contacts are kept, with no organization."
- **Contact:** deletes the activities logged on them. Their deals are kept, with no main contact.
- **Deal:** deletes its activities and its stage changes.
- **Activity:** deletes only itself.

The counts come from a `GET …/delete-impact` endpoint, called when the dialog opens.

**Follow-ups.** An activity with a follow-up date that isn't done is a follow-up:
- **Overdue:** the follow-up date is before today.
- **Upcoming:** due today or in the next 7 days.
- Later follow-ups show in their timeline only.
- Marking a follow-up done keeps the activity in its timeline, with a done tick, and removes it from the dashboard. Marking it not done brings it back.

**Activity date.** "When it happened" can't be in the future. Work still to do goes in the follow-up date. This keeps recent activity honest.

## Screens

All screens share one shell, from the chosen mockup (see *Chosen mockup*):
- **Top bar:** a white bar that floats near the top of the page, with rounded corners and a soft shadow, and no line under it. It holds:
  - On the left, the Accountable wordmark: a Midnight dot with a Sea Green centre.
  - The five sections as pill-shaped tabs, in the intent's order: Dashboard, Organizations, Contacts, Deals, Pipeline. The current one is a Midnight pill with white text.
  - On the right, the "Add deal" button.
- **Page header:** a large title in the accent serif, a short line of context under it in the body font, and the page's own figures or actions on the right.
- **Content:** on the `#F0F4F5` page background, in white panels with large rounded corners and a soft shadow, and no outlines.

URLs:

| Screen | URL |
|---|---|
| Dashboard | `/` |
| Organizations | `/organizations`, `/organizations/:id` |
| Contacts | `/contacts`, `/contacts/:id` |
| Deals | `/deals`, `/deals/:id` |
| Pipeline | `/pipeline` |

A refresh on any URL shows the same screen. An unknown id shows "This deal no longer exists", with a link back to its table.

### Dashboard

**Page header:**
- A greeting in large accent serif: "Good morning", "Good afternoon" or "Good evening", by the computer's clock.
- Under it, the date and the number of overdue follow-ups, such as "Wednesday, Nov 25, 2026 · 3 follow-ups are overdue". When nothing is overdue, the second part is left out.
- On the right, a "Last 12 months" label for the period the charts cover.

**Hero panel:** one wide panel holds, from top to bottom:
- The four figures, side by side, separated by thin dividers. "Won this month" is shown in the Sea Green text colour, with a small chip comparing it with last month, such as "up 11%".
- A bar of the open pipeline split by stage, with a key below giving each stage's value and expected revenue. This replaces the separate "Open pipeline by stage" panel listed further down.
- The revenue-won line chart across the full width, with a dot on every month.

The four figures, each with a short caption:

| Figure | Definition |
|---|---|
| Open pipeline | Total value of open deals, with the number of deals |
| Expected revenue | Sum of value × probability over open deals |
| Won this month | Value of deals won with a close date this month, with the number of deals |
| Win rate | Won ÷ (won + lost), for deals closed in the last 12 months |

Below the hero panel are two rows of two panels: the funnel beside the won-and-lost chart, then follow-ups beside recent activity. The panels:

- **Revenue won (line chart):**
  - Revenue won per month for the last 12 months, including this one, with the area under the line lightly filled in Sea Green.
  - Hovering shows the month, the revenue and the number of deals.
- **Deals won and lost (bar chart):**
  - Two bars per month for the same 12 months: won in Midnight and lost in grey.
- **Sales funnel (the visual of the pipeline):**
  - A funnel that flows from left to right, with one section per stage, New to Won. Each section's height shows the value that reached that stage (concern 4), and the edges curve smoothly from one stage to the next.
  - Each section shows its number of deals. Below it are the stage name, the value, and the conversion from the stage before, such as "76% of New".
  - The sections use the stage colours.
- **Open pipeline by stage:** the split bar in the hero panel. Clicking a stage opens the Pipeline.
- **Follow-ups:**
  - Two groups, both always shown: Overdue first, then Next 7 days. Each group has a heading with its count.
  - Overdue rows sit on a very pale Raspberry tint.
  - Each row shows: a round tick box to mark it done, the description, the contact or deal it's for (linked), and when it's due ("6 days overdue", "Today", "Tomorrow", "In 3 days"). Overdue wording is in Raspberry.
  - When a group is empty, it says so in one line, such as "Nothing overdue".
- **Recent activity:**
  - The 10 latest activities and stage changes, newest first, as a vertical timeline: a thin line linking a small icon for each entry.
  - Each entry shows a one-line summary, the record it belongs to (linked) and a relative date ("2 days ago"). A stage change shows the deal, its organization, and the two stage chips with an arrow between them.

### Tables: Organizations, Contacts, Deals

Every table has the same parts:
- A search box that filters as you type, across the table's text columns and ignoring letter case.
- Column headings that sort when clicked. A second click reverses the order, and an arrow shows the current sort.
- An "Add …" button in the page header.
- On each row, edit and delete buttons that appear on hover and are always reachable by keyboard.
- Clicking anywhere else on a row opens the record's page.
- Above the table, a count such as "24 organizations".
- When nothing matches, an empty state saying so, with a button to clear the search.

The tables load every row at once and search and sort in the browser. That's simple, and quick at a few thousand rows.

| Table | Columns | Default sort |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals, Open value | Name |
| Contacts | Name, Organization, Job title, Email, Phone, Status | Name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date | Close date |

A few columns have extras:
- **Contacts:** a status filter above the table: All, Leads, Qualified, Customers. Each shows its count, and the filter is kept in the URL.
- **Deals:**
  - A stage filter: All, Open, Won, Lost. Opening the table from the board's "View all" sets it.
  - Late deals show their close date in Raspberry, with a "Late" chip.
- **Status and stage:** shown as coloured chips.

### Record pages

Each page has a header showing:
- The record's name, its key facts, and edit and delete buttons.
- For a deal: the stage chip, the value, the probability, the expected revenue and the close date, with "Late" when late.

Below the header, the page shows the linked records and, for contacts and deals, a timeline:

- **Organization:**
  - Details: website (opens in a new tab), industry and notes.
  - A Contacts panel and a Deals panel, each a compact table with an add button. The add button opens the form with this organization already chosen.
- **Contact:**
  - Details: email (a `mailto:` link), phone, job title, status, and the organization (linked).
  - A Deals panel listing the deals where they're the main contact.
  - The timeline.
- **Deal:**
  - Details: the organization and the main contact (both linked).
  - The timeline.

**Timeline:**
- At the top, a "Log activity" box:
  - Note, Call or Email as a three-way switch.
  - The description.
  - When it happened, which defaults to now.
  - An optional follow-up date.
- Below it, the entries, newest first:
  - Each activity shows its type icon, description, date and follow-up chip. The chip is due, overdue or done, with a tick box.
  - Each activity has edit and delete in a small menu.
  - Stage changes show as a quieter line with the two stage chips and an arrow. They can't be edited.
- On a contact's page, entries from their deals carry the deal's name as a link.

### Pipeline

Six columns, one per stage, scroll sideways when the screen is narrow.

**Board header:**
- The title "Pipeline" in large accent serif, with "Drag a card to change its stage or its place in a column" under it.
- On the right, three large figures: open value, expected revenue (in the Sea Green text colour) and the number of open deals.
- The figures update the moment a card moves, before the server replies.

**Column:**
- Each column sits on a pale tint of its stage colour, at about half the chip tint's strength, with rounded corners.
- The column header is a tinted block in the stage's chip tint. The Won header is solid Midnight with white text. The header shows:
  - The stage name in the stage's text colour, and the number of deals.
  - The column's total value, and its expected revenue (or "last 90 days" for Won and Lost).
  - A round "+" button that opens the deal form with that stage set. The new card goes to the top of the column.

**Card:**
- White, with rounded corners and a soft shadow. Shows:
  - The deal name and the organization.
  - The value, in larger JetBrains Mono.
  - A thin probability bar in the stage colour.
  - The close date, with the probability as a percentage on the right.
- A late card shows a Raspberry "Late" chip in its top right corner, and its close date in Raspberry. The brand rules out colouring only one edge of a panel, so there's no coloured side stripe.
- While a card is dragged, it lifts with a stronger shadow and a slight tilt, and an outlined empty slot shows where it will land.

**Drag and drop:**
- Cards drag between columns and within a column, and drop at any position.
- A placeholder shows where the card will land.
- Dragging also works from the keyboard: Space to pick up, the arrow keys to move, Space to drop.
- If the server refuses a move, the card goes back and a short message explains why.
- Clicking a card without dragging opens the deal.

### Forms and dialogs

Adding and editing happen in a dialog, so the table or board behind it stays in place.

**Fields:**
- Required fields are marked.
- Errors show under the field when it's left or when the form is submitted, such as "Enter a name" or "Choose an organization".
- The first field has focus when the dialog opens.
- Enter saves and Escape cancels.

**Pickers:**
- The organization and contact pickers can be searched.
- The deal form's contact picker follows concern 7.
- In the deal form, changing the stage fills the probability field with the stage's usual probability. The probability can then be overwritten.

**After saving:**
- A short confirmation such as "Deal saved" shows briefly in the corner, and the screen behind updates.

**Delete:**
- A confirm dialog with the message from *Delete rules*.
- The Delete button is in Raspberry, and Cancel has focus.

## Chosen mockup

Mockup 2, "Open canvas", was chosen on Nov 25, 2026 (`docs/mockups/mockup-2.html`, with screenshots `mockup-2-dashboard.png` and `mockup-2-pipeline.png`). The build follows its layout and look. Where this spec's text and the mockup disagree, the spec wins. The mockup's figures are sample values only.

What it brings, compared with the other two mockups:
- **More room for content:** a floating top bar instead of a sidebar leaves the full width for the dashboard's charts and the pipeline's six columns.
- **Calm and editorial:** large serif headings and a greeting, generous spacing, and large rounded panels.
- **Dashboard:** one hero panel brings the headline figures, the pipeline by stage and the revenue trend together. The flowing funnel makes the drop between stages easy to see.
- **Follow-ups:** overdue and upcoming are both visible at once, with no tabs to click.
- **Pipeline:** columns tinted in their stage colours, so each stage is easy to tell apart. Cards are wide enough to show a probability bar.

The tables and record pages weren't mocked up. They use the same shell, panels, chips and type as the mockup.

## Look

The look follows `docs/BRAND.md` and the chosen mockup. Where the brand and general design habits disagree, the brand wins.

### Fonts

Bundled with the app through `@fontsource`, so they work offline:

| Use | Font |
|---|---|
| Headings, body and labels | Instrument Sans |
| Page titles, the dashboard greeting, and empty states | Instrument Serif |
| Money, percentages, counts, figures in tables and charts | JetBrains Mono, with equal-width digits |

Type scale:
- Page title and greeting: 48 to 52 px Instrument Serif, regular weight.
- Panel title: 16 px semibold.
- Body: 14 px.
- Small and captions: 12 px.
- Dashboard figures: 32 px JetBrains Mono.

### Colours

| Token | Value | Use |
|---|---|---|
| ink | `#073B4C` Midnight | body text, headings, the Won stage |
| ink-muted | `#4F6F7A` | secondary text (5.4:1 on white) |
| page | `#F0F4F5` | page background |
| panel | `#FFFFFF` | panels, cards, dialogs |
| primary | `#06D6A0` Sea Green, Midnight text | main buttons, the active nav item, the New stage |
| secondary | `#FFC145` Marigold, Midnight text | the Qualified stage |
| tertiary | `#F78C6B` Coral, Midnight text | the Proposal stage |
| info | `#118AB2` Cerulean | the Negotiation stage, links, focus rings |
| alert | `#EF476F` Raspberry | late, overdue, delete |
| neutral | `#8A9BA1` | the Lost stage, lost bars |

Darker text versions of the brand colours, each at least 4.5:1 on white:

| Colour | Text version | Contrast on white |
|---|---|---|
| Sea Green | `#047857` | 5.5:1 |
| Marigold | `#8A5A00` | 5.9:1 |
| Coral | `#A8431F` | 6.0:1 |
| Cerulean | `#0E7490` | 5.4:1 |
| Raspberry | `#B8264B` | 6.2:1 |

Chips use a pale tint of the colour (about 15% on white) with the text version of the colour. Solid fills with Midnight text are fine at any size. Solid Cerulean and Raspberry take white text only at 14 px semibold or larger (concern 3).

Charts follow the brand's order when several series sit side by side: Sea Green, Marigold, Coral, then Cerulean and Raspberry. Gradients are kept to the line chart's area fill.

### Shapes and spacing

- Spacing on a 4 px grid. Panel padding 24 px; the gap between panels 24 px.
- Corner radius: panels 20 px; the top bar and dialogs 16 px; cards 12 px; inputs and buttons 10 px; chips, nav tabs and tick boxes fully rounded.
- No outlines on panels and cards. A soft shadow lifts them off the page, and a stronger one shows a card being dragged.
- No single-edge borders on panels, and no rule across the top of the page.
- Tables use light row dividers and a row highlight on hover, inside a white panel.

### Words

Plain business English:
- **Labels:** short, such as "Add deal", "Log activity" and "Mark done".
- **Punctuation:** no exclamation marks.
- **Money:** always shown with its currency, `$12,500`. On dashboard figures and column totals, money is shortened as `$1.2M` and `$48.5K`, with the full amount on hover.
- **Dates:** written as `Nov 25, 2026`.
- **Percentages:** written as `75%`.

### Accessibility

- Text and controls meet WCAG AA contrast.
- Every action works from the keyboard, focus is always visible (a Cerulean ring), and dialogs trap focus and give it back when they close.
- Charts have a text summary for screen readers.
- Status and stage are never shown by colour alone, so chips always carry their word.

## Architecture

The stack is the one in `docs/TECH_STACK.md`. Each job uses a popular library rather than custom code:

| Job | Library |
|---|---|
| API | FastAPI with Pydantic models, served by Uvicorn |
| Database | SQLAlchemy Core (no raw SQL) on SQLite |
| Routing | React Router |
| Server data and caching | TanStack Query, with optimistic updates for board moves and marking follow-ups done |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (core and sortable) |
| Forms | React Hook Form with Zod |
| Dialogs, menus, tabs, tooltips | Radix UI primitives |
| Icons | Lucide |
| Dates | date-fns |

**Data loading:**
- Dashboard figures are worked out by the backend in one `GET /api/dashboard` call, so the definitions live in one place and can be tested.
- Timelines come merged and sorted from the backend.

**API**, all JSON under `/api`:

| Method and path | Purpose |
|---|---|
| `GET /api/meta` | stages with their names and usual probabilities, contact statuses, activity types |
| `GET POST /api/organizations` and `GET PATCH DELETE /api/organizations/{id}` | organizations; the single GET includes its contacts and deals |
| `GET POST /api/contacts` and `GET PATCH DELETE /api/contacts/{id}` | contacts; the single GET includes the organization and deals |
| `GET POST /api/deals` and `GET PATCH DELETE /api/deals/{id}` | deals |
| `POST /api/deals/{id}/move` | `{stage, index}`: change stage and/or place on the board |
| `GET /api/{organizations,contacts,deals}/{id}/delete-impact` | counts for the confirm dialog |
| `GET /api/contacts/{id}/timeline`, `GET /api/deals/{id}/timeline` | merged activities and stage changes, newest first |
| `POST /api/activities`, `PATCH DELETE /api/activities/{id}` | log, edit (including done) and delete activities |
| `GET /api/dashboard` | the four figures, the monthly series, the funnel, open value by stage, follow-ups and recent activity |

**Errors:**
- Bad input gets a 422 naming the field and saying what's wrong, which the form shows under that field.
- A record that doesn't exist gets a 404.
- The frontend shows a short message for any other error and never fails silently.

**Running it:**
- `npm run dev` starts the backend on port 8000 and the frontend on port 5173. The frontend sends `/api` requests on to the backend.
- `npm run seed` wipes the database (it drops and recreates its tables, so a running app keeps working) and refills it with sample data. It asks nothing, and says what it did.
- The tests point the backend at their own database file through an environment variable, so they never touch `data/accountable.db`.

## Sample data

The sample data is generated by a seed module in the backend, from a fixed random seed, with dates counted back and forward from the day it runs. Every reset looks current, with the same companies and people each time.

**What it contains:**
- **Organizations:** about 25 businesses that buy services and software, across about 8 industries, such as manufacturing, logistics, healthcare, retail, finance, education, hospitality and construction. Each has a plausible name, a website on a `.example` domain and short notes.
- **Contacts:** about 60, at every status: roughly 25 leads, 15 qualified and 20 customers. Most have an organization; a few leads don't yet.
- **Deals:** about 40, with values from $5,000 to $250,000:
  - Open deals at every stage, some closing in the next three months and 4 or 5 already late.
  - Won and lost deals spread over the past 12 months, with more won than lost, so both charts have shape.
  - Each deal has a stage history consistent with its current stage.
- **Activities:**
  - 100 or more across contacts and deals, in plain sales language, such as "Sent revised proposal with 3-year pricing".
  - About 6 follow-ups overdue, about 6 due in the next 7 days, a few further out, and some done.

The data is invented. Company names are fictional, and emails and websites use the `.example` domain.

## Testing

Tests sit at three levels. `npm test` runs all three and fails if any fails.

**Backend (pytest):**
- The delete rules: the impact counts match what is actually deleted.
- The stage-change rules: probability, close date, the history row and positions.
- Board moves within and between columns.
- Validation of required fields.
- Every dashboard figure, worked out against a small known dataset with a fixed "today".
- The funnel and follow-up windows.
- Timelines merged in the right order.
- The seed producing the promised mix.

**Frontend (Vitest):**
- Money, date and percentage formatting.
- The board's optimistic totals and reordering.
- Form validation.
- The late-deal and follow-up checks.

**End-to-end (Playwright with the installed Chrome):** each success criterion in the intent walked through in the browser, such as:
- Add, search, sort, edit and delete on each table, then refresh and check.
- Filter contacts by status.
- Drag a card to another column and within its own column, refresh, and check the stage, the probability and the deals list.
- Add a deal in a column.
- Log an activity with a follow-up and see it on the dashboard; mark it done.
- Move a deal to Won and see the dashboard change.
- Reset with the seed command.
- Check that the browser console has no errors on every screen.

Passing tests isn't the finish line. Success criterion 8, a person using the app end to end in Chrome, is still required before the MVP is called done.

## Success criteria

The eight success criteria in `docs/intent.md` are the acceptance test for this spec, unchanged.

## After the MVP

Not part of the MVP, and not covered by the success criteria above. Build only once the MVP is done, success criterion 8 included.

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
