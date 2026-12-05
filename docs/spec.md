# Spec: Accountable

What Accountable is and does today. This is the authority on how the product behaves: when the code and this spec disagree, one of them is wrong. Every change brings this spec up to date with what it adds or alters. The look follows `docs/BRAND.md`; the technology follows `docs/TECH_STACK.md`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It feels sharp, modern and professional, and is a pleasure to use.

It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline (see *Screens*), and four kinds of record: organizations, contacts, deals and activities (see *Data*).

### Users

- One salesperson at a small B2B firm that sells services and software to other companies, using Accountable on their own computer every day. The rest of the sales team may join later.
- Their book of business is tens of organizations and deals, and the app stays quick with a few thousand records.
- No other systems are involved.

### Constraints

- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- US English throughout: dates shown like Nov 25, 2026, and money like $12,500.
- Designed for a laptop or desktop screen. Light mode by default, with a dark mode one click away.

### Not in the product

- Sign-in, user accounts and several users, or a record of who did what.
- Use from anywhere but the computer it runs on.
- Phone layouts.
- Following the computer's own light or dark setting.
- AI features.
- Email, calendar and phone integrations.
- Currencies other than US dollars.
- Reports beyond the dashboard.
- Tags and custom fields.
- Changing the pipeline stages.
- Import and export.

Supported browser: the installed Google Chrome, which is also the browser the end-to-end tests use. Supported screen widths: 1280 px and wider. The layout must not break down to 1024 px.

## Data

Four kinds of record:
- **Organization:** a company we do business with. It has many contacts and many deals.
- **Contact:** a person we deal with, at a status of lead, qualified or customer. A lead is a contact with the lead status, so there's no separate list of leads. A new lead may not have an organization yet.
- **Deal:** a potential sale, with an organization and optionally a main contact.
- **Activity:** something that happened, or needs to happen, with a contact or deal: a note, call or email, optionally with a follow-up date. One logged on a deal also shows in the timeline of the deal's main contact.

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
- A move out of Won or Lost keeps the close date. If that date is now in the past, the deal shows as late, which prompts the salesperson to set a new date.
- A `stage_changes` row is written.
- The deal goes to the top of its new column, unless it was dropped at a specific place.
- Editing a deal without changing its stage changes none of the above.

**Probability set by hand.** Kept until the next change of stage.

**A deal's main contact.** In the deal form, the contact picker lists only the chosen organization's contacts, and changing the organization clears the contact. The server only checks that the contact exists. A contact who later moves to another organization stays on their old deals.

**Sales funnel.** The funnel shows how much value reaches each stage, using each deal's stage history, so a lost deal still counts for how far it got:
- A deal counts at every stage up to the furthest open stage it ever reached, and at Won if it was won.
- A deal created straight into a stage counts as having reached it and every stage before it.
- The funnel covers deals created in the last 12 months, matching the charts.

**Monthly figures.** The month-by-month charts cover the last 12 months, including the current one. A won deal counts in the month of its close date.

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
- **Top bar:** a bar in the panel colour that floats near the top of the page, with rounded corners and a soft shadow, and no line under it. It holds:
  - On the left, the Accountable wordmark: an ink dot with a Sea Green centre.
  - The five sections as pill-shaped tabs, in this order: Dashboard, Organizations, Contacts, Deals, Pipeline. The current one is an ink pill: Midnight with white text in light mode, Sea Mist with Midnight text in dark mode.
  - On the right, the mode toggle, then the "Add deal" button.
- **Page header:** a large title in the accent serif, a short line of context under it in the body font, and the page's own figures or actions on the right.
- **Content:** on the page background, in panels with large rounded corners and a soft shadow, and no outlines.

The colours named on the screens below are light mode's. In dark mode each one takes its dark counterpart (see *Light and dark mode* under *Look*).

**Mode toggle:**
- A round icon button in the top bar, so it's on every screen: a moon in light mode, a sun in dark mode.
- A click, or Enter or Space when it has focus, switches the whole app at once without a reload: every section, chart, dialog and message.
- Its accessible name stays "Dark mode", and it reports whether dark mode is on as its pressed state.
- Light mode is the default. The app doesn't follow the computer's own light or dark setting.
- The choice is kept in the browser's local storage, so it survives a refresh, a restart and `npm run seed`. Another browser starts in light mode.
- The saved mode applies before the page first appears, so a dark screen never flashes light while it loads.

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
- A bar of the open pipeline split by stage, with a key below giving each stage's value and expected revenue. This is the "Open pipeline by stage" panel listed further down.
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
  - A funnel that flows from left to right, with one section per stage, New to Won. Each section's height shows the value that reached that stage (see *Sales funnel* under *Business rules*), and the edges curve smoothly from one stage to the next.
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
- The Won and Lost columns show only deals closed in the last 90 days, so the board stays quick and easy to scan as closed deals pile up. Each has a "View all" link to the Deals table, filtered to that stage.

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
- Dragging also works from the keyboard: Space to pick up, the arrow keys to move (left and right between columns, up and down within one), Space to drop. With the mouse, the column makes room for the card as it moves; with the keyboard, the columns hold still.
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
- The deal form's contact picker lists only the chosen organization's contacts (see *A deal's main contact*).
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

The tables and record pages weren't mocked up. They use the same shell, panels, chips and type as the mockup. The mockup is light mode only; dark mode follows the brand's dark surfaces and *Light and dark mode* under *Look*.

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

| Token | Light mode | Dark mode | Use |
|---|---|---|---|
| ink | `#073B4C` Midnight | `#CDD8DB` Sea Mist | body text, headings, the Won stage, the current tab, the wordmark dot |
| ink-muted | `#4F6F7A` (5.4:1 on white) | `#93A9B0` (8.5:1 on black, 6.7:1 on the page) | secondary text |
| page | `#F0F4F5` | `#04232E` | page background |
| panel | `#FFFFFF` | `#000000` | panels, cards, the top bar, dialogs |
| primary | `#06D6A0` Sea Green, Midnight text | the same | main buttons, the New stage |
| secondary | `#FFC145` Marigold, Midnight text | the same | the Qualified stage |
| tertiary | `#F78C6B` Coral, Midnight text | the same | the Proposal stage |
| info | `#118AB2` Cerulean | the same | the Negotiation stage, links, focus rings |
| alert | `#EF476F` Raspberry | the same | late, overdue, delete |
| neutral | `#8A9BA1` | the same | the Lost stage, lost bars |

Text versions of the brand colours. In light mode they are darker, each at least 4.5:1 on white. In dark mode they are the brand colours lightened 30% towards white, as the brand asks, each at least 4.5:1 on both black and the dark page:

| Colour | Light mode | Contrast on white | Dark mode | Contrast on black, on the page |
|---|---|---|---|---|
| Sea Green | `#047857` | 5.5:1 | `#51E2BC` | 13.0:1, 10.1:1 |
| Marigold | `#8A5A00` | 5.9:1 | `#FFD47D` | 15.0:1, 11.7:1 |
| Coral | `#A8431F` | 6.0:1 | `#F9AE97` | 11.5:1, 9.0:1 |
| Cerulean | `#0E7490` | 5.4:1 | `#58ADC9` | 8.2:1, 6.4:1 |
| Raspberry | `#B8264B` | 6.2:1 | `#F47E9A` | 8.3:1, 6.5:1 |

Chips use a tint of the colour with the text version of the colour: a pale tint in light mode (about 15% on white), a deep one in dark mode (about 20% on black, where every chip's text is at least 6.8:1). Solid fills with Midnight text are fine at any size. Solid Cerulean and Raspberry take white text only at 14 px semibold or larger: the brand pairs both with white text, but that contrast (3.96:1 and 3.62:1) is below WCAG AA for small text.

Stage colours: the four open stages take the first four brand colours in order: New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean. Won is the ink colour, solid and confident: Midnight in light mode, Sea Mist in dark mode. Lost is the neutral grey. Raspberry is kept for late, overdue and destructive actions, never a stage.

Charts follow the brand's order when several series sit side by side: Sea Green, Marigold, Coral, then Cerulean and Raspberry. Gradients are kept to the line chart's area fill. Charts take every colour from the tokens, so they switch with the mode like everything else.

### Light and dark mode

Light mode is as described above. Dark mode keeps the same layout, type and shapes, on the brand's dark surfaces:
- **Surfaces:** the page is `#04232E`. Panels, cards, the top bar and dialogs are black. Text is Sea Mist, and secondary text the dark ink-muted.
- **Brand fills:** solid Sea Green, Marigold, Coral, Cerulean, Raspberry and the Lost grey stay as they are, and so does the text on them: Midnight, or white on Cerulean and Raspberry as above.
- **Midnight fills:** everything filled with Midnight in light mode is filled with Sea Mist, with Midnight text (8.3:1): the Won chip, column header, funnel section and chart bars, the current tab and the wordmark dot.
- **Tints:** chip tints, the pipeline's column tints and the overdue rows' Raspberry tint become deep tints of their colour on black, in place of pale tints on white.
- **Messages:** the confirmation in the corner stays the opposite of the page: Midnight with white text in light mode, Sea Mist with Midnight text in dark mode. An error message is deep Raspberry `#7F1D3A` with white text (9.8:1) in light mode, and pale Raspberry `#FDE3E9` with `#7F1D3A` text (8.1:1) in dark mode.
- **Shadows:** a shadow barely shows on a dark page, so black panels stand apart from the page by their colour. A dragged card still tilts and takes a stronger shadow.
- **Dialogs:** the page behind an open dialog is dimmed more deeply, so the black dialog stands out.
- **The browser's own controls,** such as date pickers and scroll bars, follow the mode.
- **Focus:** the same Cerulean ring, at 4.1:1 on the page and 5.3:1 on black, above the 3:1 WCAG AA asks of it.

### Shapes and spacing

- Spacing on a 4 px grid. Panel padding 24 px; the gap between panels 24 px.
- Corner radius: panels 20 px; the top bar and dialogs 16 px; cards 12 px; inputs and buttons 10 px; chips, nav tabs and tick boxes fully rounded.
- No outlines on panels and cards. A soft shadow lifts them off the page, and a stronger one shows a card being dragged.
- No single-edge borders on panels, and no rule across the top of the page.
- Tables use light row dividers and a row highlight on hover, inside a panel.

### Words

Plain business English:
- **Labels:** short, such as "Add deal", "Log activity" and "Mark done".
- **Punctuation:** no exclamation marks.
- **Money:** always shown with its currency, `$12,500`. On dashboard figures and column totals, money is shortened as `$1.2M` and `$48.5K`, with the full amount on hover.
- **Dates:** written as `Nov 25, 2026`.
- **Percentages:** written as `75%`.

### Accessibility

- Text and controls meet WCAG AA contrast, in both light and dark mode.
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

**Light and dark mode:** no library. A `data-theme` attribute on the page's root element picks the dark set of colour tokens in `frontend/src/styles/tokens.css`. Every colour in the app, charts included, comes from those tokens, so no component sets a colour of its own. A short script in `index.html` sets the attribute from local storage before the page first draws.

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
- `npm run dev` starts the backend on port 8000 and the frontend on port 5173. The frontend sends `/api` requests on to the backend. The backend starts through an app factory (`backend.app.main:create_app`), so importing the module never creates or seeds a database.
- `npm run seed` wipes the database (it drops and recreates its tables, so a running app keeps working) and refills it with sample data. It asks nothing, and says what it did.
- `npm run dev` and `npm test` first check the Node version, and stop with advice when it's older than 24.

**Settings**, from environment variables, all optional:

| Variable | Use |
|---|---|
| `ACCOUNTABLE_DB` | the database file; defaults to `data/accountable.db`. The tests use their own file, so they never touch the real data. |
| `ACCOUNTABLE_TODAY` | a fixed "today" for the server, for tests only. The API sends `today` to the frontend, which never reads the clock for business rules; the dashboard greeting is the one exception. |
| `ACCOUNTABLE_TEST_MODE` | when `1`, mounts `POST /api/test/reset`, which reseeds the database. The end-to-end tests use it; the normal app never has the route. |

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
- The mode toggle: light by default, and a click switches the mode and saves it.

**End-to-end (Playwright with the installed Chrome):** each way a salesperson uses the product walked through in the browser, on its own database and ports, such as:
- Add, search, sort, edit and delete on each table, then refresh and check.
- Filter contacts by status.
- Drag a card to another column and within its own column, refresh, and check the stage, the probability and the deals list.
- Add a deal in a column.
- Log an activity with a follow-up and see it on the dashboard; mark it done.
- Move a deal to Won and see the dashboard change.
- Switch to dark mode, move between sections and see it hold, reload and see it's still dark, then switch back to light.
- Reset with the seed command.
- Check that the browser console has no errors on every screen, and that nothing is requested from a host other than localhost.
