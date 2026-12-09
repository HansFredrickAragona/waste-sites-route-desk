# Barangay Outreach Tracker — UI and Functionality Specification

This document describes what the Barangay Outreach Tracker is, how its interface is organized, and what each control does. It is a description of the current system, not a setup guide or a prompt.

## 1. What the system is

The Barangay Outreach Tracker is a small, local-first web application for recording Baguio City barangay outreach. It tracks three things in one place:

1. A roster of barangays with contact details.
2. A meeting log with per-meeting status (Scheduled, Complete, Not set), date, time, and remarks.
3. Outreach flags for whether an email was sent, a text was sent, and a reply was received.

It also prepares email drafts, text-message JSON, and CSV exports for manual follow-up. It never sends email or SMS itself.

The app is used by one operator on a Windows laptop. It runs on localhost, stores everything in two CSV files, and has no login, database, cloud sync, or multi-user support.

## 2. Runtime and architecture

- Start: `Start Tracker.bat`, or `python server.py` (default `http://127.0.0.1:8765`; `--port` changes it).
- Front end: a single `index.html` page, one `app.js`, and one `style.css`. No framework, bundler, or npm dependency.
- Back end: `server.py` using only the Python standard library. It serves the page assets and a small JSON API, and reads/writes the CSVs.
- Persistence: `data/barangay-status.csv` (roster and flags) and `data/meetings.csv` (meeting log). Both are gitignored and private. Timestamped snapshots and import backups go under `output/`.
- Access: the server rejects requests whose `Host` is not localhost, and POSTs must come from the same origin.

## 3. Application shell

The page has a fixed structure:

- **Header** — the title “Barangay Outreach”.
- **Top-right actions** — an **Export as** menu (Export all, Text JSON, CSV for Sheets) and **Import CSV**.
- **Left sidebar** on desktop (≥801px): a brand row, a “Workspace” label, and three navigation items with small inline icons — **Dashboard**, **Meetings**, **Barangays**. The active item has a pale green highlighted background. The sidebar is sticky and about 210px wide.
- **On phones** (≤800px): the sidebar collapses into a horizontal three-tab bar with the same icons.
- **Workspace** — the main panel for the selected view.
- **Bottom action bar** — appears only during email/text/CSV selection mode.

Navigation is implemented as ARIA tabs. Arrow keys, Home, and End move between tabs. The app opens on **Meetings** by default.

## 4. Meetings view

The Meetings view is a status board made of three vertical swim lanes rather than a table.

### 4.1 Lanes

- **Scheduled**, **Complete**, and **Not set**, left to right.
- Each lane header shows the status name and a count of the cards currently visible in that lane.
- Desktop shows three columns; 801–1100px shows two; phones show one column.
- An empty lane reads “No meetings”. When a status filter is active, non-matching lanes read “Hidden by filter”.

### 4.2 Cards

Each meeting is a card showing:

- Barangay name.
- Meeting date and weekday.
- Time (or “Time pending”).
- Remark, when present.
- An **Edit** button.

Cards do not repeat the status word; the lane itself indicates the status. Card color depends on status:

- Scheduled: yellow.
- Complete: green.
- Not set: grey.

### 4.3 Ordering

Within the board, future Scheduled meetings come first (ascending date and time), followed by past Scheduled meetings, dated Not set meetings, undated Not set meetings, and Complete meetings (most recent first). Date and time break ties within each group.

### 4.4 Actions

- **Click a card on desktop** → opens the same barangay in the Barangays view, with the search prefilled and the row highlighted.
- **Click a card on a phone** → opens the meeting action menu.
- **Edit** → opens the meeting dialog.
- **Right-click** (desktop) or the phone action menu offers:
  - Edit meeting.
  - Mark complete / Mark scheduled (only for Scheduled and Complete rows).
  - Delete meeting, with confirmation.
  - Merge meeting, when an eligible target exists.
  - On phones, Open Barangay status.
- Keyboard: the card is focusable and Enter/Space activates it.
- Status changes re-save through the server and move the card to its new lane.

### 4.5 Toolbar and filters

- **Search** by barangay name.
- **Status** select: All meetings, Scheduled, Complete, Not set.
- **Day** select: All days, Today, Monday–Sunday.
- **Date** input for an exact date.
- **+ Add meeting** button.

All filters intersect and apply across the lanes. In the Barangays view the same toolbar shows roster-specific filters instead.

### 4.6 Selection mode

Email draft, Text JSON, and CSV for Sheets use a selection mode:

- Cards show a checkbox instead of the Edit button.
- **Select all shown**, **Cancel**, and **Confirm** appear in a bottom bar.
- Changing any filter clears the current selection.
- A card with no usable email or mobile is marked as such.

### 4.7 Add/Edit meeting dialog

Fields:

- Barangay — select from the roster (blank names and numeric-only names are excluded).
- Meeting date — date input.
- Time — free text, e.g. “3:00 PM” or “Approx. 4:35 PM”.
- Status — Scheduled, Complete, or Not set.
- Remark — free text.

Validation: the barangay must be on the roster; status must be one of the three values; a date is required unless the status is Not set. Saving round-trips through the server and re-renders the board.

## 5. Barangays view

This is the roster, shown as a table with the columns:

`No.`, `Barangay`, `Email address`, `Barangay phone`, `Punong Barangay`, `Punong Barangay phone`, `Has meeting`, `Has movement`, `Emailed`, `Texted`, `Replied by text`.

Functionality:

- **Has meeting**, **Emailed**, **Texted**, and **Replied by text** are clickable badges. Clicking toggles Yes/No and saves immediately.
- **Has meeting** follows the meeting log unless a manual override has been set.
- **Has movement** is read-only: Yes when the barangay has any saved meeting row (including Not set), otherwise No.
- **Contact editing**: right-click (or Shift+F10) an email, barangay phone, Punong Barangay, or Punong Barangay phone cell to open an inline editor. The server checks that the stored value has not changed before saving.
- **Filters**: toolbar dropdown presets (`All barangays`, `Scheduled`, `Complete`, `Has meeting`, `Has movement: Yes`, `Has movement: No`, `Emailed`, `Texted`, `Replied by text`) PLUS Excel/Sheets-style **column filters** on every table header (`No.`, `Barangay`, `Email address`, `Barangay phone`, `Punong Barangay`, `Punong Barangay phone`, `Has meeting`, `Has movement`, `Emailed`, `Texted`, `Replied by text`).
  - Clicking a header funnel opens a checklist popover at `document.body` level built from the full roster with per-value counts, **Select all** / **Uncheck all** / **Clear**, a value search box for lists over 8 values, and `(Blank)` as a distinct non-wildcard value.
  - Values checked within one column are OR'd; active columns are AND'd with each other, with **Search**, and with the toolbar filter preset. Active funnel buttons show a tinted state and selected-value count badge.
  - A filter bar above the table displays `Showing X of Y barangays` and **Clear all filters**. Filter state is held in memory so badge toggles, contact edits, and tab switches preserve active filters; stale values are pruned after CSV import/reload. Any filter change clears `meetingSelection`.
  - On phones (`≤800px`), a toolbar **Filters** button opens a stacked collapsible column list with active counts.
- **Search** matches barangay name, email, and Punong Barangay.
- On phones, roster rows collapse to name and email and expand on tap.
- Selecting a meeting elsewhere in the app lands here with the matching barangay searched and highlighted.

Two legacy rows have a missing or numeric barangay name: they display as “(review source)” and are excluded from the meeting picker.

## 6. Dashboard view

The Dashboard summarizes the saved CSVs.

Metric cards (each counting distinct roster barangays, with priority Complete > Scheduled > Not set):

- **Has movement** — roster barangays with at least one saved meeting row (including Not set).
- **No movement** — roster barangays with no saved meeting row at all.
- **Completed barangays** — actual distinct roster barangays with at least one Complete meeting.
- **Scheduled** — distinct roster barangays whose highest meeting status is Scheduled.
- **Not set** — distinct roster barangays whose highest meeting status is Not set.

Charts:

- **Barangays by status** — three doughnut charts, each counting every roster barangay once:
  - **Email** (two-layer doughnut) — outer ring: Emailed / Not emailed; inner ring: Replied / Not replied (from `isreplied`).
  - **Text** (two-layer doughnut) — outer ring: Texted / Not texted; inner ring: Replied / Not replied (from `isreplied`).
  - **Meeting** — Completed, Scheduled, Not set, and No movement (priority Complete > Scheduled > Not set).
- **Barangay outreach status** — four horizontal stacked bars for Emailed, Texted, Replied by text, and Has meeting, without a card frame, so the bars use the full column width. Each bar is full width, with the Yes share in its status colour and the remainder in a warm neutral, and the exact counts sit beside the label. Checkboxes enable or hide each bar.
- **Meetings per day** — bars for dated Scheduled and Complete rows, split by Complete vs Scheduled. Clicking a bar opens a breakdown popover.
- On desktop, both bottom cards stretch to the bottom of the viewport with a 1px gap; the outreach bars stay top-aligned and the daily list grows and scrolls. In short windows and on phones the dashboard flows naturally and the page scrolls.

The dashboard loads `/api/state` when you open the Dashboard tab. It does not poll on a timer; a **Refresh** button reloads the saved data on demand and updates a **Last checked** time. A refresh is skipped while an editor or dialog is open, and if it fails the last loaded data stays on screen.

## 7. Export, messaging, and import flows

All of these operate on data already saved in the CSVs; none of them sends messages or changes outreach flags.

- **Export as → Export all** — asks for two filenames, then writes both CSVs to a new timestamped folder under `output/` using Asia/Manila time.
- **Export as → Text JSON** — works on the selected rows in the Meetings or Barangays view. The user picks **Personalized messages** (edit each message) or **One common message for all**, then downloads iPhone Shortcuts–style JSON:
  ```json
  { "messages": [ { "mobile": "+639171234567", "message": "..." } ] }
  ```
  Mobile numbers are normalized to `+63…` and deduplicated. In the Barangays view, a template supports the `<Barangay>` placeholder and an **Apply template to all** button.
- **Export as → CSV for Sheets** — downloads the selected rows of the active view.
  - Meetings: Barangay, Meeting date, Day, Time, Status, Remark.
  - Barangays: Barangay, Email address, Barangay phone, Punong Barangay, Punong Barangay phone.
  - Files use UTF-8 BOM, quoted fields, and CRLF so they import cleanly into spreadsheets.
- **Email draft** — filter and select rows, then **Confirm** to open a dialog with a deduplicated BCC list and an editable message. Meeting selections always open with the fixed reminder (Google Meet and advisory links plus a schedule table using each row's own date, day, and time); same-date selections keep the `today`/`on <date>` wording, and multi-date selections list the dates. Barangay status selections open with a general greeting. Copy buttons place the BCC list and message on the clipboard.
- **Import CSV** — accepts one or both current-format tracker exports. The server validates the exact columns, unique roster numbers, flag values, meeting status/date, and barangay references, saves a backup under `output/`, then replaces the selected tables.

## 8. Data model

### `barangay-status.csv`

`No., Barangay Name, Barangay Email Address, Name of Punong Barangay, isMeeting, isreplied, Email sent, Meeting override, isTextSent, Official Barangay Landline or Barangay CP Number, Official Contact Number of Punong Barangay`

- `No.` is the unique roster identifier used by contact edits and flag toggles.
- Flag fields accept blank, Yes, or No.
- `Meeting override` is optional and takes precedence over the meeting-derived Has meeting value.

### `meetings.csv`

`Barangay, Meeting date, Time, Status, Remark`

- Barangay must exactly match a roster name.
- Meeting date is ISO `YYYY-MM-DD` and may be blank only for Not set.
- Time and Remark are free text and are preserved as typed.
- Status is exactly Scheduled, Complete, or Not set.
- Follow-ups are separate rows; duplicate barangay/date rows are valid.
- Merging is allowed only when the two rows share a barangay and either share the same status or move a Not set row into a Scheduled one. The kept row keeps its date/time/status and gains the removed row's remark, joined with a newline.

At the time of this description the saved data had 128 roster rows and 67 meeting rows: 50 Complete, 13 Not set, and 4 Scheduled.

## 9. Server API

The page uses a small JSON API:

- `GET /api/state` — returns `{ barangays, meetings }` with derived Has meeting values applied.
- `POST /api/meeting` — add or edit a meeting (`index` absent for add).
- `POST /api/meeting/delete` — delete a meeting, with an expected-value guard and optional merge target.
- `POST /api/meeting/merge` — merge two eligible meeting rows.
- `POST /api/outreach-toggle` — toggle a roster outreach flag.
- `POST /api/outreach` — set email-sent and reply flags together.
- `POST /api/contact` — edit one contact field with an expected previous value.
- `POST /api/snapshot` — save both CSVs to a timestamped output folder.
- `POST /api/import` — import one or both CSVs after validation and backup.

All saves return the refreshed full state, so the UI re-renders from server data rather than local guesses. Errors return a JSON message that the UI displays.

## 10. Visual design system

- Warm cream/beige theme: page `#eee5d2`, surfaces `#faf5e9` and translucent cream, text `#203728`, muted text `#4f604e`.
- Borders `#a5ad94` and `#c8c6ad`; primary action `#244c33`.
- Status colors: Scheduled yellow (`#c99a06` accent, `#fbf1c4` background), Complete green (`#315d43`, `#dcebd8`), Not set grey (`#7c847e`, `#e9e9e6`).
- Rounded corners, soft shadows, glass-style panels with backdrop blur, subtle hover lift on desktop, and reduced-motion support.
- Main responsive boundary is 800/801px; 640px adjusts page padding and the metric grid.
- Controls are native HTML elements styled by the stylesheet. Icons are inline SVGs, not an icon library.

## 11. Feedback and state handling

- Validation and save errors appear in the active dialog or in the page status line.
- An old server that lacks a newer endpoint produces a “Restart the tracker server and refresh this page” message.
- Flag and status changes save immediately and re-render.
- Deletion and merge require an explicit confirmation dialog.
- The dashboard shows a manual **Refresh** button, a "Last checked …" time, and a failure notice if a refresh fails.

## 12. Constraints and known limitations

- Local, single-user, single-machine. No accounts, permissions, shared database, or sync.
- No automatic email or SMS. Exports are for manual use.
- Data lives in gitignored CSVs with private contact information; both files must be backed up together.
- The app depends on the local Python server; opening `index.html` directly does not work.
- Browser/phone rendering and interaction are not automatically tested. The test suite covers logic through a stubbed DOM, not visual behavior.
- `check_tracker.py` needs `locations/data/csvs/raw/Updated_Punong_Barangays_Contact_Info.csv`, which is absent in some checkouts, so that test can fail for data-availability reasons rather than app behavior.
- There is no build step or deployment pipeline for this app; it is run locally.

## 13. Verification

- `node --check app.js` for syntax.
- `node --test email-draft.test.mjs meeting-merge.test.mjs meeting-board.test.mjs` for draft content, merge eligibility, and the Meetings board lanes/cards/filters.
- `python check_tracker.py` for CSV persistence, import validation, and backup behavior (subject to the missing raw roster CSV noted above).
- Starting `python server.py --port <port>` and requesting the page, API state, JS, and CSS is a smoke check only; it does not prove visual behavior.
