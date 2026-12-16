# DEVELOPMENT CONTINUATION

## Selective Barangay Sites sync — 2026-12-16

- **Request:** export specific barangays and import them on another device so interview/review changes can be synced back.
- Added a **Sync / Import** header button in the Barangay Sites app opening `SyncBarangaysDialog` (header actions now wrap so it is not clipped on narrower desktop widths). **Export selected** filters/searches the barangay list, supports Select all shown / Clear, and downloads a schemaVersion 1 review JSON containing only the chosen barangays and their activity log entries (`partialExport: true`, `exportedBarangayNames`, `exportedAt`). Full **Export JSON** is unchanged.
- **Import & merge** accepts a review export JSON (raw site arrays still use Add JSON), previews each barangay as New, Update, or Up to date, and lets the user tick which changes to apply. Ticked matching barangays replace the local copy (preserving the local barangay id) including deletions of pins/lines; new barangays are added; all other local barangays stay untouched. Local edits newer than the import timestamp are flagged and unchecked by default. Merge logs one `Synced imported barangays` activity entry, clears undo history, resets the review view, and saves through the existing `reviewRepository` browser storage.
- New pure helpers in `src/features/json-library/services/barangaySync.js`; new `SyncBarangaysDialog.jsx`; wiring in `createJsonLibraryActions.js`, `useBarangayReviewController.js`, `App.jsx`, `AppHeader.jsx`, and `global.css`.
- Checks: `npm run test:sync` passes 5/5; `npm run test:schedules` passes 10/10; `npm run test:schedule-days` passes 5/5; `npm run build` passes with the existing large-chunk advisory (JS 592 kB plus ExcelJS 929 kB).
- Owner follow-up: removed the selected-barangay **Export CSV ↓** control (and its Sites/Firing lines CSV menu) from the barangay map header; the CSV helpers remain for tests/report use. Header actions now wrap on desktop too.
- Not verified: real browser clicks/rendering of the dialog, export download, file picker, mobile layout, and round-trip across two real browsers. Local only; not committed, pushed, or deployed.

## Dashboard by-day detail sub-tabs — 2026-12-11

- **Request:** each dashboard by-day bar graph now opens its own detailed sub-tab, one for dumping and one for collection.
- Clicking a bar in **Confirmed dumping by day** opens the **Confirmed schedule** tab with the **Dumping (Drop-off)** sub-tab active for that day; clicking a collection bar opens **Collection (Pick-up)**. **View all days** selects the matching sub-tab for its panel. The selected day filter still applies.
- The detail tab now has two side sub-tabs with counts for the current day filter, then the existing All days / Mon–Sun filter. Each sub-tab shows only confirmed barangays with that schedule type and two columns: **Barangay** and the active side's time text. All-days lists `day · time`; a specific day shows deduplicated times or **No time recorded**. Empty sub-tabs say no confirmed barangay has that schedule type on the day.
- New `SCHEDULE_SIDES`, `isScheduleSide`, `filterScheduleSideRows`, and `scheduleSideSummary` in `src/features/dashboard/confirmedSchedule.js`; updated `DayScheduleBars.jsx`, `ConfirmedScheduleTable.jsx`, `Dashboard.jsx`, and `App.jsx` (default side `dumping`, reset on tab close); new side-tab styles in `src/styles/global.css` (stacked on phones). Source data, schedule editor, and Confirmed Report are untouched.
- Checks: `npm run test:schedules` passes 10/10; `npm run test:schedule-days` passes 5/5 (new side-filter test added); `npm run build` passes with the existing large-chunk advisory (JS 578 kB plus a 929 kB ExcelJS chunk).
- Not verified: real browser rendering or clicking the new sub-tabs, phone stacking, and live workbook reference counts. Local only; not committed, pushed, or deployed.

## Outreach tracker launcher assessment + Vue email draft — 2026-12-09

- **Launcher finding:** the Desktop `Outreach Tracker.exe` (internal name `BrowserLauncher.exe`) is hardwired to the vanilla app. Its embedded working directory is `...\contact_barangays\outreach-tracker` and it runs `cmd.exe /d /c ""Start Tracker.bat""`, which starts `python server.py --port 8765` and opens `http://127.0.0.1:8765/`. It cannot launch the Vue/PHP app.
- **Migration state:** the migration is **Vue 3 + Vite + plain PHP 8/PDO + SQLite**, not Laravel. Laravel is deferred; `LARAVEL_GUIDE.md` is future guidance only and the React/Laravel plan is marked superseded. There is no production server that serves `dist/` and proxies `/api`, and the SQLite DB was seeded from the CSVs (data now diverges: e.g. the CSV marks Gibraltar Complete while the seeded DB still has it Scheduled).
- **Owner direction:** finish Vue parity first, then switch the launcher.
- **Ported now:** Meetings **Email draft** in Vue. New `src/lib/messages.js` reproduces the fixed reminder (Google Meet + advisory links, per-row date/day/time table, multi-date wording, general greeting option). New `EmailDraftDialog.vue`; selection mode, BCC, copy buttons, and select-all in `App.vue`; selection UI in `MeetingBoard.vue`/`MeetingCard.vue`; styles in `styles.css`.
- **Checks:** `npm run test:messages` passes; `npm run build` passes (86.16 kB JS, 5.54 kB CSS). PHP `GET /api/state` returned 128 barangays and 69 meetings. Browser interaction, clipboard, and real email use were not verified.
- **Still missing for parity:** Barangays roster/contact editing/flags/column filters, Dashboard charts, Text JSON and CSV exports, CSV import, text templates, merge UI, and a production launcher/server.

## Outreach meeting email fixed message — 2026-12-09

- The Meetings **Email draft** now always opens with the fixed meeting reminder (date line, Google Meet link, advisory link, and the `Barangay | Meeting date | Day | Time` table). Previously the reminder only appeared when every selected row was Scheduled on one date; other selections fell back to a mostly blank greeting, which made it look like the fixed message was missing when emailing scheduled meetings across dates.
- The schedule table uses each selected row's own date, day, and time, so multi-date and multi-status selections are listed accurately. Single-date selections still say `today` (when applicable) or `on <date>`; multi-date selections say `on the scheduled dates below` and list the dates. Rows without a date show `Date pending`.
- The Barangays tab keeps the general outreach greeting (no invented meeting dates).
- Updated `email-draft.test.mjs` for multi-date/status behavior. `node --test email-draft.test.mjs` passes. Browser interaction not verified. Local only; not committed, pushed, or deployed.

## Pin preview label/value overlap — 2026-12-08

- In the Barangay Sites pin preview (`PinManagerCard.jsx`), the **Coordinates** label overlapped its value because `.pin-detail-list > div` reserved only `82px` for labels while the readable-font override renders labels at `12px`. Widened the label column to `104px`, increased the gap to `10px`, and allowed long labels to wrap safely. This also applies to the firing-line detail card, which reuses `.pin-detail-list`.
- Checked: `npm run build` passes with the existing large-chunk advisory. Browser rendering of the fixed preview was not verified. Local only.

## Dashboard confirmed schedule by day — 2026-12-08

- Added two dashboard panels, **Confirmed dumping by day** and **Confirmed collection by day** (Mon–Sun), below the top-sites/open-barangays row and above Recent activity. Dumping = drop-off, Collection = pick-up. Counts are unique **confirmed** barangays across active pins and firing lines; removed pins are excluded. Both panels share one bar maximum. Each row is a button; the header has **View all days**.
- Added a single **Confirmed schedule** dashboard tab (`confirmed-schedule`) with an **All days / Mon–Sun** filter and columns **Barangay · Dumping (Drop-off) · Collection (Pick-up)**. All days lists each saved entry as `day · time`; a specific day shows deduplicated times for that day and **No time recorded** when entered without a time. Missing column data shows `—`. Rows sort alphabetically and open the barangay map. Closing the tab resets the filter to All days. The Confirmed Report and schedule editor are untouched.
- New `src/features/dashboard/confirmedSchedule.js` is a **read-only** parser (no editor mutation): expands `Everyday`, `Daily`, `MWF`, `TTH`, `X and Y`, arrays, and day aliases for summary counts, while leaving saved schedules unchanged. New components `DayScheduleBars.jsx` and `ConfirmedScheduleTable.jsx`; wiring in `Dashboard.jsx` and `App.jsx`; styles in `src/styles/global.css`.
- Added `scripts/confirmed-schedule.test.mjs` (`npm run test:schedule-days`) covering the day parser, confirmed-only rows, pins + firing lines counted once, removed-pin exclusion, Everyday expansion, and day filtering. `npm run test:schedules` passes 10/10; `npm run test:schedule-days` passes 3/3; `npm run build` passes with the existing large-chunk advisory (JS 577 kB plus a 929 kB ExcelJS chunk).
- Not verified: real browser rendering, clicking the bars/tab/filter, phone stacking, and comparison against the 54-confirmed workbook reference counts (28/22, 23/26, 21/22, 18/19, 12/14, 12/11, 17/9) with the live review data. Local only.

## Outreach tracker Vue + PHP migration — 2026-12-08

- Started the Phase 2 migration on the owner's 30-minute target. Chosen stack: **Vue 3 + Vite** client and **plain PHP 8 + PDO** API (Laravel deferred to stay inside the time budget), **SQLite locally** with a Postgres-ready schema and `DB_DRIVER=pgsql` switch. Both new folders are siblings of the vanilla tracker, which stays runnable as the fallback.
- `contact_barangays/api/outreach-tracker/` — `db.php` (PDO connection, schema bootstrap, validation), `public/index.php` (`GET /api/health`, `GET /api/state`, `GET /api/meetings`, `POST /api/meetings`, `PUT`/`DELETE /api/meetings/{id}`, `POST /api/meetings/merge`), `seed.php`, `schema.sqlite.sql`, `schema.postgres.sql`, README. The live DB at `storage/outreach.sqlite` is gitignored; `seed.php` rebuilds it from the untouched CSVs in `../outreach-tracker/data/`.
- Seeded **128 barangays and 69 meetings** (Complete 51, Not set 15, Scheduled 3). Verified `GET /api/state`, create → update → delete, and merge over HTTP. `PUT`/`DELETE` keep the optimistic `version` check and return `409` on a stale row.
- `contact_barangays/outreach-tracker-vue/` — Vue Meetings board only: counts, search, status filter, Scheduled/Complete/Not set lanes, create/edit/delete, status change, desktop drag-and-drop. `npm run build` passes (79.7 kB JS, 4.7 kB CSS, no chunk warning); Vite dev server serves the page and proxies `/api` to the PHP server.
- PHP 8.3.37 was installed portably at `C:\Users\Admin\tools\php-8.3.37\php.exe` (NTS zip; `pdo_sqlite`, `sqlite3`, `mbstring` enabled). It is **not on PATH**.
- Not ported yet: Barangays roster/contact editing/flags/column filters, Dashboard charts + daily meetings, CSV import, CSV/text/email exports, text templates, and the merge action in the Vue UI (API only). The plan that named React + Laravel is marked superseded in `contact_barangays/outreach-tracker/PHASE_2_MIGRATION_PLAN.md`.
- Checks not performed: real browser click/render/drag verification; Postgres runtime (not installed); no push or deployment.

## Barangays column filters — 2026-12-07

- Added Excel/Google-Sheets-style per-column filters across all 11 columns of `table.roster-table` in the **Barangays** view (`contact_barangays/outreach-tracker/`): `No.`, `Barangay`, `Email address`, `Barangay phone`, `Punong Barangay`, `Punong Barangay phone`, `Has meeting`, `Has movement`, `Emailed`, `Texted`, `Replied by text`.
- Module-level `columnFilters` `Map` in `app.js` preserves active filters across `render()` rebuilds (badge toggles, contact edits, and tab switches) and prunes values missing after CSV import/reload. Values within a column are OR'd; active columns AND with each other, `#search`, and `#filter`; `(Blank)` is matched strictly as `""`.
- Header funnel buttons (`.col-filter-btn`) open a `document.body`-level `#column-filter-popover` positioned via `getBoundingClientRect()` so `.table-wrap` scroll/sticky headers never clip it. Includes full-roster value counts, **Select all**, **Uncheck all**, **Clear** (closes & returns focus), search box for >8 values, Escape/outside-click close with focus return, `#roster-count` (`Showing X of Y barangays`), `#clear-all-filters`, and a mobile (`<=800px`) `#mobile-filters` stacked column view. Changing filters clears `meetingSelection` so selection/exports only cover visible rows.
- Added `column-filter.test.mjs` (Node `vm` + stub DOM). Checked: `node --check app.js` passed; `email-draft.test.mjs`, `meeting-merge.test.mjs`, `meeting-board.test.mjs`, and `column-filter.test.mjs` passed 4/4; `server.py` smoke test returned 200 on `/`, `/app.js`, and `/api/state` (68 meetings, 128 barangays). Live browser rendering/pointer checks at 1440px and 390px remain unverified (`chrome_devtools` MCP not connected). Local only; not pushed or deployed.

## Dashboard bottom-card height stretch — 2026-12-05

- On desktop, **Barangay outreach status** and **Meetings per day** now stretch to the bottom of the viewport with a 1px gap: `#dashboard-panel` is a flex-fill grid with rows `auto auto minmax(min-content, 1fr)`, `.dashboard-charts` and both cards stretch, `#outreach-bars` grows top-aligned, and `#daily-meetings` grows and scrolls. `.workspace` gets `padding-bottom: 1px` while the dashboard is visible, and the mobile footer is hidden on that view.
- Verified with headless Edge/CDP: at 1440x900 and 1280x720 both cards' bottom edge is one pixel above `innerHeight` with no page scroll; at 390x844 the layout flows naturally and the daily list scrolls (page scrolls because content exceeds the phone viewport).
- Removed the card frame (border/background/padding) around **Barangay outreach status** while keeping the 50/50 column split; the bars now use the full column width (576px vs 542px at 1440px) and only 14px top padding remains so its heading aligns with Meetings per day.
- Checked: `node --check app.js` OK; tracker tests 3/3; CSS braces balanced. Local only; not committed or pushed.

> These dashboard entries were committed and pushed after they were written, in `a530a46` (manual refresh), `17dd80b` (status charts + bars), `7be4e60` (height stretch + frame removal), `4ea5f87` (Meetings per day presentation), and `d8e53c3` (docs). The "not committed" lines in the entries below are historical.

## Dashboard outreach status bars — 2026-12-05

- Replaced the concentric rings in the **Barangay outreach status** card with four horizontal stacked bars (Emailed, Texted, Replied by text, Has meeting). Each row shows its label, exact "Yes: X · Not marked: Y" counts, and a full-width bar with the Yes share in its status colour over a warm neutral; the existing `#outreach-chart-filter` checkboxes still toggle rows.
- `app.js` `renderOutreachChart()` now builds `#outreach-bars` rows; `index.html` replaces `#outreach-rings` + `#outreach-chart-legend` with `<ul id="outreach-bars">`; `style.css` drops the ring rules and adds `.outreach-bars` / `.outreach-bar*`.
- Checked: `node --check app.js` OK; tracker tests 3/3; CSS braces balanced; local server smoke on port 8801 shows `#outreach-bars` and no `#outreach-rings`, `/api/state` returns 200. Real browser rendering not verified. Local only; not committed or pushed.

## Dashboard 5 KPIs and 3 doughnut charts — 2026-12-05

- Updated the Dashboard KPI cards in `app.js` and `style.css` to show five distinct-barangay totals: **Has movement**, **No movement**, **Completed barangays**, **Scheduled**, and **Not set** (using `Complete > Scheduled > Not set` priority so Completed + Scheduled + Not set equals Has movement).
- Replaced the 4 single-ring status pies with 3 standalone cards in `.status-pies-grid` (`index.html`, `app.js`, `style.css`, with no outer parent card/heading): two-layer doughnuts (`renderDualPie` / `.pie.dual-pie`) for **Email** (outer: Emailed / Not emailed; inner: Replied / Not replied via `isreplied`) and **Text** (outer: Texted / Not texted; inner: Replied / Not replied via `isreplied`), plus **Meeting** (`Completed`, `Scheduled`, `Not set`, `No movement`).
- Moved `#dashboard-refresh` and `#dashboard-sync` into the sticky `.topbar` (`#dashboard-sync-row`, shown only on the Dashboard view) and removed the `.dashboard-header` (`Outreach overview` + explanation paragraph) so KPIs start at the top and Refresh stays accessible without scrolling.
- Kept **Barangay outreach status** concentric rings and **Meetings per day** (`#daily-meetings` + `#day-card`) side-by-side below with matched card height (`align-items: stretch`, `.daily-chart > .chart-note` zeroed margin, `#daily-meetings` `flex: 1 1 0; min-height: 220px` on desktop / `max-height: 300px` on phones), and updated `README.md`, `UI_SPEC.md`, and `meeting-board.test.mjs`. *(Superseded: the concentric rings were later replaced by four horizontal stacked bars; see the "Dashboard outreach status bars" entry above.)*

## Dashboard order and Meetings per day preservation — 2026-12-05

- Verified the Dashboard's existing date-grouped meeting history is **Meetings per day** (`#daily-meetings` + `#day-card` popover breakdown), fed by `dailyMeetings` in `meetingDashboard()` inside `app.js`. No separate Meeting History list or Upcoming/Attention section existed in `index.html`, `app.js`, or Git history, so no duplicate section or invented calculations were added.
- Reordered `#dashboard-panel` in `index.html` to place `#summary` (4 KPI cards) first, `.status-pies` (4 donut charts: Email, Text, Reply by text, Movement) second as a 4-column desktop row (2-column on medium screens, 1-column on narrow phones), and `.dashboard-charts` third with `.outreach-chart` and `.daily-chart` (`Meetings per day`) side-by-side.
- Visually enhanced `.daily-chart`, `.daily-chart-header`, `#daily-meetings`, `.daily-toggle`, and `#day-card` in `style.css` (header legend alignment, row separators, tabular-numeral dates/counts, popover shadow/spacing) without changing `meetingDashboard()`, chronological sorting, `meetingMinutes` breakdown sorting, `#dashboard-refresh`, or `#day-card` popover behavior.
- Added a `renderDashboard()` test in `meeting-board.test.mjs` verifying KPI counts, donut legends, `#daily-meetings` date grouping/sorting/counts, and `#day-card` popover breakdown content. Checked: `node --check app.js`, `email-draft.test.mjs`, `meeting-merge.test.mjs`, and `meeting-board.test.mjs` pass 3/3; `server.py` smoke check returns 200 on `/`, `/style.css`, `/app.js`, and `/api/state` (67 meetings, 128 barangays). Live browser rendering remains unverified (`chrome_devtools` MCP not connected). Local only; no commit, push, or deployment. *(Superseded: the dashboard now has five KPI cards and three doughnut charts instead of four of each; see the "Dashboard 5 KPIs and 3 doughnut charts" entry above.)*

## Dashboard four status pies — 2026-12-05

*(Superseded: replaced by five KPI cards and three doughnut charts; see the "Dashboard 5 KPIs and 3 doughnut charts" entry above.)*

- Replaced the single "Barangays by meeting status" pie with four pies under "Barangays by status": **Email** (Emailed / Not emailed), **Text** (Texted / Not texted), **Reply by text** (Replied / Not replied), and **Movement** (Complete / Scheduled / Not set / No meeting). Each pie counts every roster barangay once; flag counts read the `Email sent`, `isTextSent`, and `isreplied` fields.
- Added a reusable `renderPie()` helper in `app.js`, a 2x2 `.status-pies-grid` in `index.html`, and `.pie` / `.pie-legend` styles in `style.css`. The old `#status-pie` / `#status-legend` IDs were removed; the reduced-motion animation now targets `.pie`.
- The existing outreach-ring chart and the Meeting totals remain. The README and `UI_SPEC.md` text was updated to describe the four pies.
- Checked: `app.js` syntax OK; tracker tests 3/3; CSS braces balanced; served locally on port 8800 and confirmed all four pie containers and `renderPie` are present, `/api/state` returns 128 roster rows. Real browser rendering of the four pies not verified. Local only; not committed or pushed.

## Manual dashboard refresh — 2026-12-05

- Owner reported the Dashboard appearing to refresh on its own and asked for refresh to be user-driven with a visible button. Removed the `setInterval(refreshDashboard, 10000)` polling and the `visibilitychange` listener from `app.js`; the Dashboard now loads once when opened and otherwise refreshes only when the user acts.
- Added a **Refresh** button (`#dashboard-refresh`) in the Dashboard header next to the status pill. `refreshDashboard()` disables the button while the request runs, then re-enables it; the status text now reads "Updated · Last checked …" and the failure text no longer promises automatic retry.
- Kept the existing guards: no refresh while an editor/dialog is open, and a late response cannot replace a newer save. Updated `README.md` and `UI_SPEC.md` to describe the manual button instead of 10-second polling.
- Checked: `app.js` syntax OK; tracker tests pass 3/3; CSS braces balanced. Served locally on port 8799 and confirmed the page includes `#dashboard-refresh`, `app.js` has no `setInterval`, and `/api/state` returns 200. Real browser click/render not verified. Local only; not committed or pushed.

## Jira-inspired Kanban shell and drag-and-drop — 2026-12-05

- Redesigned the separate outreach tracker (`contact_barangays/outreach-tracker/`) with a Jira-inspired application shell while keeping the warm beige/dark green palette and vanilla HTML/CSS/JS stack.
- Replaced the stacked header and separate CSV row with a sticky `.topbar` (`Barangay Outreach`, `Baguio City · Local CSV Workspace`, `Export as`, `Import CSV`, `#snapshot-message`) and a sticky 240px desktop `.sidebar` (`Outreach Tracker` project header, `WORKSPACE` ARIA tabs, reserved `MANAGEMENT` section, and bottom local-CSV storage note). Mobile (`<=800px`) keeps the horizontal three-tab bar.
- Redesigned `#meeting-board` and `.meeting-card`: equal-height scrollable lanes on desktop (`max-height: calc(100dvh - 208px)`) with status dot indicators, compact card headers (`<h3>` + inline `Edit` button), combined date/weekday/time metadata row, and split toolbar (filters left, `Email draft` + `+ Add meeting` right). Also updated Dashboard (`.dashboard-header` + `.chart-card` cards) and Barangays (`.table-wrap` scroll + sticky header on desktop).
- Added desktop drag-and-drop between **Scheduled**, **Complete**, and **Not set** via `dropMeetingIntoStatus`, saving through existing `POST /api/meeting` (`toggleMeetingStatus`). Dragging an undated **Not set** card to **Scheduled** or **Complete** opens `editMeeting` preselected to the target status and focused on `Meeting date` rather than inventing a date; canceling keeps the card in **Not set**. Selection mode and mobile (`<=800px`) disable dragging; the context/card menu now also supports `Mark not set` / `Mark scheduled` / `Mark complete`.
- Checked: `node --check app.js` passed; `email-draft.test.mjs`, `meeting-merge.test.mjs`, and `meeting-board.test.mjs` passed 3/3 (including simulated 6-transition drag-and-drop, undated `Not set` modal prompt, and click suppression); `server.py` smoke check returned 200 on `/`, `/style.css`, `/app.js`, and `/api/state` (67 meetings, 128 barangays). `check_tracker.py` still fails in this checkout due to missing `locations/data/csvs/raw/Updated_Punong_Barangays_Contact_Info.csv`. Live browser drag-and-drop rendering and mobile layout are not verified (`chrome_devtools` MCP not connected). Local only; no commit, push, or deployment.

## Jira-style sidebar shell — 2026-12-05

- Owner asked the board to look like Jira with a sidebar. Moved the view switcher into a new `<aside class="sidebar">` containing a brand row, a "Workspace" label, and the **Dashboard / Meetings / Barangays** nav in that order, with small inline SVG icons. The swim-lane Meetings board remains the main workspace.
- On desktop (≥801px) the sidebar is a sticky left panel (210px) and the nav items are plain rows with a selected background; the big page title is reduced to 1.7rem. On phones the sidebar collapses to the existing horizontal three-tab bar (icons retained).
- Changed the `tabs` array in `app.js` to match the new DOM order so arrow/Home/End keyboard navigation still works. The default view is still Meetings. No data, CSV, endpoint, or export behavior changed.
- Checked: `app.js` syntax OK; the three tracker tests pass 3/3. Served the app locally and confirmed the sidebar/nav/board markup and CSS are present. Real browser layout at desktop and phone widths is not verified. Local only; no commit, push, or deployment.
- Added `UI_SPEC.md`, a plain description of the app shell, three views, Meetings board, data schema, endpoints, exports, design tokens, constraints, and testing. It is documentation only and changes no runtime behavior.

## Meetings board (swim lanes) — 2026-12-05

- Owner asked to replace the Meetings row table with a swim-lane board grouped by status (**Scheduled**, **Complete**, **Not set**). Added `#meeting-board` in `contact_barangays/outreach-tracker/index.html`; `app.js` now renders one lane per status with cards showing barangay, meeting date, day, time, and remark. Card color follows status (purple Scheduled, green Complete, olive Not set), matching the Dashboard pie palette.
- Preserved existing behavior: search/status/day/date filters, status changes via Edit or **Mark complete**/**Mark scheduled** in the card menu, right-click menu (Delete/Merge), desktop click → Barangay status, compact-width click → action menu, and the email/text/CSV selection mode (cards render the same recipient checkboxes; `Select all shown` and exports still read `meetingSelection`). Cards no longer repeat the lane's status label; the lane is the status indicator.
- Card colors follow the owner's correction: Scheduled yellow, Complete green, Not set grey. Toggling a card now re-renders and focuses the card (the old status pill is gone).
- Empty lanes show "No meetings"; when a status filter is active, the other lanes show "Hidden by filter". Removed the now-unused row-based selection helper and dead `.meeting-row`/`.meeting-email-mode`/`.mobile-meeting-status` CSS.
- Checked: `node --check app.js` passed; `email-draft.test.mjs` and `meeting-merge.test.mjs` passed 2/2. Added `meeting-board.test.mjs` (VM + stub DOM) which passes 1/1 and verifies three lanes, status grouping, card contents, the status filter, and the empty state. Existing `check_tracker.py` cannot run in this checkout because `locations/data/csvs/raw/Updated_Punong_Barangays_Contact_Info.csv` is absent (pre-existing, unrelated). Started `server.py` locally and confirmed `/`, `/api/state` (67 meetings: 50 Complete, 13 Not set, 4 Scheduled; 128 roster rows), `/app.js`, and `/style.css` serve with the board markup. Real browser rendering, drag/click/keyboard interaction, and phone layout are not verified. Local only; no commit, push, or deployment.

## Barangay overview groups and Baguio map bounds - 2026-12-04

- Removed draft proximity clusters from the whole-barangay overview map and replaced them with three overlapping groups: Bida Barangays (the existing unassigned label), Confirmed, and Unconfirmed. The group chips, dropdown, summary card, marker/polygon colors, dimming, and tooltips now use these categories. Bida barangays also count under Confirmed or Unconfirmed; this is stated in the panel and map note.
- Added `barangayGroups.js`, `BarangayGroupPanel.jsx`, and `BarangayGroupSummaryCard.jsx`. The old cluster data/components remain on disk but are no longer imported by the overview. No barangay records, coordinates, confirmation state, or review history were changed.
- Added an approximate Baguio City viewport limit to all Leaflet maps in the Barangay Sites app (overview and selected-barangay map) and the driver/site schedule demo: `maxBounds` over roughly 16.34-16.47 N, 120.52-120.67 E, `maxBoundsViscosity: 1`, and `minZoom: 13`. This is a pan/zoom limit, not an official Baguio boundary polygon; mapped sites fall inside it.
- Removed the plus/minus zoom controls (`zoomControl={false}`) from the overview map, selected-barangay map, and schedule map. Scroll/pinch and the existing recenter buttons remain.
- Grouped the overview map's recenter/find-pin buttons in a positioned `.barangays-overview-map-controls` overlay inside the map frame, matching the selected-barangay map's placement. Fixed the remaining overlap by giving the overview map frame its own stacking context (`isolation: isolate`) and keeping the controls below the sticky header, so scrolling the map under the header no longer leaves the buttons floating outside the card.
- Checked: Barangay Sites build passed with the existing >500 kB advisory; schedule demo build passed with its existing >500 kB advisory; confirmed-report and schedule tests passed 14/14. Browser map pan/zoom and group interaction were not verified. Local only; no commit, push, or deployment.

## Confirmed Report search and firing-line filter - 2026-12-04

- Added a toolbar to the Confirmed Report summary tab in the Barangay Sites app. The "Confirmed barangays" dashboard metric already opens this tab; the toolbar now places a barangay name search and a Firing Lines filter (All / Yes / No) on the left, with "Export as" on the right. The search uses a placeholder only, and the filter label is inline with its dropdown.
- Search matches barangay names case-insensitively. The firing-line filter uses the barangay's saved `firingLines` array: Yes keeps barangays with at least one saved line, No keeps barangays with none. Filters apply only to the summary list and do not reduce the header total or the exported workbook/GeoJSON, which still cover every confirmed barangay.
- Empty filtered results show a distinct "No confirmed barangays match your search or filter" message. Detail rows, edit menus, and the Back to Summary selection continue to work against the filtered list.
- Added `ConfirmedReportFilters.jsx` and toolbar/filter styles in `confirmedReport.css`. Checked: `npm run build` passed with the existing >500 kB chunk advisory, and `npm run test:schedules` passed 10/10. Browser search/filter interaction was not verified. Local only; no commit, push, or deployment.

## Unconfirmed barangays dashboard card - 2026-12-04

- Replaced the dashboard's "Review changes" metric card with "Unconfirmed barangays". It counts barangays whose confirmation status is false and, like "Confirmed barangays", opens its own dashboard tab with the matching list.
- The Unconfirmed barangays tab lists each unconfirmed barangay with its collection-site count, purok count, and "Needs review" label; selecting a row opens that barangay. When none remain it shows "All barangays are confirmed." Review history remains available through the existing activity-log control in the header.
- Updated the Unconfirmed barangays tab to mirror the Confirmed Report: selecting a barangay now shows its own breakdown table (pick-up points and firing lines) with Back to Unconfirmed and Open Map actions, instead of jumping straight to the map. Shared the row-building logic through `barangayBreakdown` in `confirmedReport.js` and added `UnconfirmedReport.jsx`.
- Checked with the Confirmed Report toolbar build: `npm run build` passed with the existing >500 kB chunk advisory. Browser interaction was not verified. Local only; no commit, push, or deployment.

## Barangay map action height - 2026-12-04

- Matched the "Update barangay details" button in the barangay map header to the height of the "Not yet confirmed" confirmation toggle. Scoped the change to `.barangay-review-actions > .secondary-action` with a 47px minimum height, matching the confirmation control, without changing other secondary buttons.
- Checked: `npm run build` passed with the existing >500 kB chunk advisory. Browser rendering was not verified. Local only; no commit, push, or deployment.

## Review UI typography scale — 2026-12-03

- Owner reported the Barangay Sites review UI was still too small: Barangay details and confirmation needed 150% browser zoom, firing-line text stayed tiny, pin entry needed a slight bump, and pin vs firing-line sizes did not match. Assessment found the base `.field-label`/input styles were 8–9px, and the previous uncommitted "readability floor" block missed the actual inputs (Barangay details 9–10px, firing-line editor inputs 9px, firing-line node/draw panels 8–10px) while higher-specificity pin/detail rules overrode parts of it.
- Replaced that block in `locations/demo/barangay sites demo/src/styles/global.css` with one scoped scale: input text 14px desktop, field labels 13px, body/values 13px, meta/eyebrow/helper 12px, section headings 15px. Covers Barangay details dialog, confirmation contact dialog, pin editor and pin details, firing-line editor/list/node/draw panels, the confirmed-report editors (which reuse the pin/line editors), map tooltips (13px) and pin numbers (11px), and the barangay overview card.
- Owner asked to preserve the barangay-level "Not yet confirmed" toggle at its original compact size. Left that control at 9px/8px, 47px and nowrap; only the site (`site-review-confirmation`) and firing-line (`line-review-confirmation`) toggles use the larger 14px/12px, 56px scale.
- Phones keep 16px inputs at ≤720px; added the missing 16px floor for the Barangay details and confirmation dialogs so iOS does not auto-zoom. Map labels still do not grow with Leaflet map zoom (only browser zoom) — that remains separate behavior, not a CSS size bug.
- Checked: `npm run build` passed with the existing >500 kB chunk advisory. Browser rendering and interaction were not verified. Local only; no commit, push or deployment.

## Official PSGC barangay names applied — 2026-12-02

- Extracted the official Baguio names from PSGC Q3 2026 through the `yng-me/psgc` package data and saved `locations/data/jsons/barangays/baguio_barangays_psgc_q3_2026.json`. PSGC lists **129** barangays; the site records and outreach roster contain **128**, and `Bagong Lipunan` has no site or roster row. The extract records that difference explicitly.
- Created `locations/data/jsons/barangays/barangay_name_mapping.json` with 24 old-to-final name changes, then applied them in place to the source site JSON, review exports, schedule JSON v2–v8 and public copies, confirmed-pin/site-index data, Barangay Sites cluster data, outreach CSVs, derived mapping/summary CSVs, and generator alias values.
- `Upper Magsaysay` was merged into `Magsaysay, Upper`: their site coordinates overlap and the records form the same Site 1–3 set. Review workspaces therefore went from 129 to 128 barangay entries; all 660 Oct 27 pins, 681 latest-review pins and 25 firing lines were preserved. The two malformed roster rows were repaired as Greenwater Village and Session Road Area.
- Route/area descriptions that merely mention an old label (for example the driver route “Market 2 Hangar, Upper Magsaysay, …”) were left as original source labels. Barangay fields and barangay-name lists use the final PSGC names.
- Checked: 670 source site records preserved with non-name data identical; review pin/line data identical; schedule structure/site data identical apart from barangay labels; outreach non-name columns identical. Barangay schedule tests 10/10, driver schedule tests 3/3, and both Vite builds passed with the existing >500 kB chunk advisory. Local only; no commit, push or deployment.
- Browser check found the Barangay Sites UI still showing old names on a device with pre-rename saved review data. The source JSON and dev server were confirmed renamed; `useBarangayReviewController` prefers browser localStorage review state over the bundled baseline. Fixed in `reviewRepository.js`: `normalizeReviewData` now applies `barangay_name_mapping.json` on load/import and merges entries that collapse to the same name (used for `Upper Magsaysay`), preserving pins, firing lines, notes, puroks and confirmation state. Verified with a synthetic old-name review (renamed, merged, pins retained); tests 10/10 and build passed. Reload required; browser re-check pending.
- Audit of the rename found an encoding mismatch: three correctly encoded old names did not match the mojibake keys in the mapping. Fixed `Slaughter House Area (Santo Niño Slaughter)`, `Palma-Urbano (Cariño-Palma)` and `General Emilio F. Aguinaldo (Quirino‑Magsaysay, Lower)` in `swmd_map.json`, `driver_schedule.json`, `summaries/barangay_sites.csv` and the four generator alias tables. No old name remains in any `barangay` field; route/area description text in mapping audit CSVs was left as source wording. Barangay tests 10/10, driver tests 3/3, both builds pass.

## Weekly calendar barangay filter — 2026-11-27

- Added Barangay dropdown beside Driver in the weekly schedule toolbar. Options come from actual nonblank `area.barangay` assignments in the selected schedule, not the city reference list or map-coordinate aliases. All barangays restores the calendar. It intersects the existing driver filter and displays only matching drivers and matching day/area assignments; clicking retains the original driver/day view and never changes routes.
- Footer reports the matching driver count and selected barangay. Empty combined results explain both filters. Assignments without site pins still count. An unavailable barangay resets to All after switching datasets; navigation preserves a valid in-memory filter.
- Added focused filter helper/component and rendered regression: Camp 7 matches 5 original drivers including Dacwag Eric, unrelated drivers are absent, coordinate aliases are excluded, and empty-site assignments remain valid. Existing update/model regression, server-rendered UI checks, build and whitespace checks passed; existing chunk advisory remains. Browser dropdown/click appearance remains unverified. Local only, no commit/push/deployment.

## Sector firing-line references and confirmed-pin choices — 2026-11-27

- Owner clarified to display saved Barangay Sites firing lines when they match the driver's original sector, while keeping editing in Barangay Sites. This supersedes the blanket removal of line rendering, not the removal of line creation/editing. Added `sectorFiringLines.js`: a specific saved place name must match an original same-barangay route-sector label and resolve to one driver. No whole-barangay match, proximity, guessed polygon, or stop hull is used. Sector data has names, not authoritative geographic boundaries; unclear/ambiguous lines remain hidden. Read-only overlays retain saved node order, pickup/drop-off schedules and notes. Sector reference list provides selection/details only; dashboard line metrics and line editors stay removed.
- Actual check: Dacwag Eric Tuesday retains exactly 7 original stops and receives only Petersville's saved line, excluding Lions Head and Ritch Gate. Duplicate-driver sector test rejects ambiguous matches. Saved line geometry is unchanged; derived references do not write schedule assignments or map_features.
- Owner also requested Add collection pin choices come from confirmed sites and removal of Add bounded area. Removed the bounded-area creation control, retaining existing saved area data. Add collection pin now opens `ConfirmedPinPicker.jsx`, limited to active, valid-coordinate, individually confirmed existing pins from the chosen confirmed barangay. Assignment dropdown is restricted to confirmed barangays already in the cell. Already-added pins are excluded across the entire cell; App revalidates the same eligibility before saving. One explicit choice appends one site to one original route, preserving saved ID/coordinates/schedules; no click-to-place or free coordinate entry. Location/schedule maintenance remains in Barangay Sites.
- For old v7 drafts, adding a selected pin materializes the original `previous_sites` list and retains the earlier derived list as `superseded_site_update_sites`, avoiding lost history/index errors. Existing routes are not expanded automatically. Node model, picker eligibility, sector matching, server-rendered picker/UI and production build passed; existing >500 kB advisory remains. Browser picker/selection/reference line interaction is still unverified. Local only, no commit/push/deployment.

## Corrected route-scope preservation — 2026-11-27 (supersedes whole-barangay references)

- Owner rejected showing every Camp 7 pin under Dacwag Eric: preserve original drivers, days, route areas and stop lists; alter only existing pins. The earlier whole-barangay-reference implementation was wrong and is superseded. Eric's Tuesday Camp 7 route has exactly 7 original stops (Sites 5, 6, 7, 8, 18, 19, 20), all now matched to their corrected November pins by source identity, not expanded to the 34-pin barangay list.
- `reviewPinMatching.js` performs unique identity matching within the existing stop's barangay: saved pin ID, unique `sourceNames`, unique current name, then exact coordinates. Ambiguous/new pins never enter a route. Unmatched original stops and unconfirmed-barangay routes remain unchanged. The model recovers `previous_sites` from the earlier v7 artifact so it does not inherit that draft's expanded/replaced site lists. Original driver/day/area labels and times remain intact; corrected pin schedule details are separate.
- Updated the Python generator to use the same per-original-stop policy. Created separate `driver_schedule_v8.json` / `.audit.json`; older v7 is historical and superseded, not overwritten. V8 updates 190 unique corrected pin identities in existing stop slots; 120 corrected pins lack a unique original stop match and remain unassigned in metadata. Restoring each `original_schedule_site` exactly reproduces the entire v6 dataset. Latest reference asset now carries the corrected policy/metadata.
- Node regression asserts Eric Tuesday has 7 stops with corrected coordinates/details and compares route structure/site counts for every driver/day/area against baseline. Python tests cover changed coordinates/days, unmatched original stops, extra corrected pins, ambiguity and input preservation. Node model/rendering checks, Python tests, production build and whitespace checks passed; existing chunk advisory remains. Browser appearance/reload remains unverified. Local only, no commit/push/deployment.

## Latest corrected pins and removal of driver firing-line UI — 2026-11-27

- Owner clarified to use only the corrected existing pins from the 50 confirmed barangays, identifying Dacwag Eric / Tuesday / Camp 7 as showing old/unconfirmed pins. This supersedes the earlier day-matched v7 map policy: driver maps now resolve every area's pins against the latest confirmed-barangay snapshot, independent of the selected schedule version and pickup-day differences. Old v6 pins and unconfirmed-barangay pins are hidden, not deleted. All corrected pins for an area's confirmed barangay are visible as references; driver/day assignments remain unconfirmed until reviewed.
- Added local public `data/maps/confirmed_barangay_sites_nov26.json` from the existing v7 attachment (50 barangays, 310 pins, source line data retained without contact details). App loads it automatically for v3–v6 and uploaded schedules. No manual v7 import is needed for latest corrected pins. Loading waits for confirmed data; failure is explained instead of silently falling back to old pins. Imported update metadata remains a fallback if present. This supersedes the earlier decision to keep all confirmed-pin data outside public assets; it is included in local builds now, with no publication/deployment authorized.
- Corrected pins are read-only references maintained in Barangay Sites, avoiding writes through fabricated schedule source indexes. Details show saved pickup/drop-off rows, purok, remarks, notes and individual pin confirmation, separate from barangay confirmation/color. Data has 300 individually confirmed pins and 10 not individually confirmed within the 50 confirmed barangays; all are included under the owner's clarified barangay scope. Original schedule lists and browser edits remain stored.
- Removed Add firing line, firing-line/undefined-route editor/list/rendering, firing-line dashboard metrics and assignment-review line rows. Bounded-area controls and imported/exported map feature data remain. Driver app no longer asks to maintain firing lines; Barangay Sites is unchanged. Dormant line compatibility handlers remain for JSON/history preservation.
- Node model regression directly verifies Dacwag Eric Tuesday's Camp 7 area contains all 34 latest pin IDs, coordinates and schedules, marked barangay confirmed. Synthetic regression verifies cross-day reference visibility and exclusion of old/unconfirmed pins. Server-rendered UI checks verify no firing-line section/queue rows and retained bounded areas. Import/export preservation and production build passed with the existing >500 kB advisory. Browser reload/click/visual checks remain pending. No commit/push/deployment.

## Calendar area styles and whole-cell selection — 2026-11-27

- Owner clarified the weekly calendar should distinguish only QRT and barangay areas. Regular areas now use one plain gray style; QRT keeps blue. Removed mapped/mixed/unmapped color classes from calendar entries and replaced the key label with Barangay areas. Mapping warnings remain available as neutral asterisks/tooltips and in the detail view; confirmation checks remain.
- The entire populated driver/day table cell, including surrounding whitespace, opens that cell's existing map/QRT flow. One native button retains keyboard Enter/Space support; the table whitespace handler ignores clicks already handled by that button, avoiding duplicate activation. Area names remain text within the same cell button, not separate selections. Empty unassigned cells remain inactive. No data/filter/assignment changes.
- Production build and existing Node update/model regression passed; chunk-size advisory remains. Browser pointer/keyboard/scroll appearance remains unverified. Local only, no commit/push/deployment.

## Driver map confirmation colors — 2026-11-27

- Replaced driver map's source-status pin palette (red/yellow/white/blue/green) with green **Barangay confirmed** and gray **Barangay not confirmed**, using membership in the imported schedule's confirmed-barangay attachment. This is barangay-level confirmation, independent of per-pin review and driver/day cell confirmation. Irisan remains green under the owner's all-50 instruction, with its existing re-verification reminder.
- Updated map legend, marker titles/alt text/tooltips and details swatch. Source pin status text/editing and driver/day confirmation toggle remain. Selection/previous-route outlines and editing geometry controls remain distinct interaction indicators. Older schedules without a confirmed-barangay attachment show gray; source status is never treated as confirmation.
- Node regression verifies confirmed membership, explicit cross-barangay pins, legacy fallback and independence from per-pin confirmation. Regression, production build and whitespace checks passed; existing >500 kB advisory remains. Browser appearance/interactions remain unverified. Local only; no data, commit, push or deployment changes.

## Confirmed-site driver schedule update — 2026-11-27

- Owner supplied `barangay_sites-review-LATEST-NOV-26.json` (export timestamp November 27) and directed using all 50 confirmed barangays now, including Irisan. Irisan remains explicitly flagged for another verification; no source confirmation was changed.
- Created separate local `locations/data/jsons/schedules/driver_schedule_v7.json` and `.audit.json`. Open through the schedule app's **Add JSON**; not bundled or automatically selected, to avoid exposing private working data or colliding with browser-saved v7 IDs. All 310 reviewed pins and 25 firing lines are preserved in an attachment without barangay contact details. Existing 29 drivers, day assignments, unconfirmed barangay sites and unresolved route fragments remain intact; updated areas retain original pins in `previous_sites`.
- 159 distinct reviewed sites / 196 site-day occurrences match an existing barangay/day assignment; split routes require a unique original-coordinate match. Pending: 203 site/day rows involving 171 distinct sites, plus 25 firing lines. Some sites have both assigned and pending days. No new driver/day assignment or driver-cell confirmation is inferred. Resolve these against driver knowledge next; General Luna, Upper has no exact v6 barangay assignment. Original area times remain v6 context; pin details use reviewed pickup/drop-off times.
- Added focused Python generator + 2 synthetic regressions, schedule import/export attachment preservation, reviewed schedule display and searchable assignment snapshot. Python regressions, Node import/export/model checks, full data-preservation comparison, production build and diff whitespace checks passed. Restoring `previous_sites` exactly reproduces v6, and committed v6 is unchanged. Existing model warnings remain for 139 unnamed barangay areas; 163 coordinate occurrences lack a raw SWMD index match and can still map. Build retains the >500 kB advisory.
- Browser Add JSON → pending review → pin schedules → reload → export/reimport remains unverified. Do this next without clearing existing browser data; export current browser work before moving datasets. This session did not touch the Barangay app, commit, push or deploy. Input/output review datasets remain local working files outside commits.

## Confirmed Report GeoJSON preview — 2026-11-26

- Interpreted owner's “GH JSON” as GeoJSON in Barangay Sites Confirmed Report, stated this assumption after an ambiguous yes response. Export as → Export GeoJSON now prepares a snapshot and opens a compact scrollable preview instead of downloading immediately. Shows the exact formatted JSON, filename, mapped-point count and coordinate order. Cancel/close/Escape dismiss; Confirm and download downloads that exact snapshot. Empty FeatureCollections are explained. Workbook export is unchanged.
- Updated ConfirmedReport.jsx, added focused GeoJsonExportPreview.jsx using existing DialogShell, and added scoped styles. All 13 targeted report/schedule tests and production build passed with existing >500 kB chunk warning; diff whitespace checked. Browser/mobile preview/download interactions remain unverified. Local only, no commit/push/deployment.

## No movement dashboard correction — 2026-11-26

- Owner clarified that no action means the existing Has movement: No definition. Supersedes the broader outreach-flag rule below: renamed the card Barangays with no movement and count exactly the roster rows with no saved meeting row, including Not set. Email/text flags and manual meeting overrides are irrelevant. Current saved CSVs have 128 roster rows, 55 with meeting movement, and 73 without; the owner's estimate of around 66 is not supported by these saved rows. No data changed.
- Node regression and JS syntax checks passed. Regression verifies outreach-only records count as no movement and Not set meeting records do not. Browser verification for this correction remains pending. Local only, no deployment.

## Outreach dashboard metrics and freshness — 2026-11-26

- Confirmed that 44 completed meetings and 43 completed barangays are both correct: Atok Trail has two completed meeting rows. Preserved source rows and the distinct-barangay pie.
- Per the owner's correction, top cards now show Scheduled meetings, Completed meetings, Completed barangays and Barangays with no action, replacing Emailed/Texted/Replied by text cards. No action excludes every meeting row (including Not set) and any Yes outreach/meeting flag or Yes meeting override. Existing outreach chart stays. Four-column desktop/two-column phone grid; explanatory labels distinguish rows and barangays.
- Shared dashboard calculation drives meeting cards, barangay pie and daily groups. Visible Dashboard refreshes CSV state on entry/every 10 seconds/visibility return, shows Last checked or refresh failure, skips open editors and protects newer state from stale responses.
- Node regressions and JS syntax passed, covering repeat completed meetings, priority rules, no-action cases, refresh success/failure, navigation, hidden pages and stale-response protection. Desktop browser verified cards at 4/44/43/43 against saved CSV counts and advancing refresh timestamp; no CSV edits made for verification. Mobile appearance and external-edit refresh were not tested. Local only; no commit/push/deployment.

## Confirmed Report export menu — 2026-11-26

- Grouped the Barangay Sites Confirmed Report's Export all (.xlsx) and Export GeoJSON under one Export as dropdown. Existing report scope, workbook/GeoJSON handlers, empty-report disabled actions and workbook loading state remain. Selecting an export closes the menu. Breakdown navigation is unchanged.
- All 13 targeted report/schedule tests passed; production build passed with the existing >500 kB chunk advisory. Browser/mobile dropdown interaction remains unverified. Local only, no commit, push or deployment.

## Unified outreach exports — 2026-11-26

- Replaced the top Export CSV control with Export as: Export all preserves the complete two-file snapshot; Text JSON and CSV for Sheets select rows from the active Meetings/Barangay status tab. Removed the standalone text-export button; Email draft remains separate. Dashboard exposes only Export all. CSV accepts missing contacts and exports six meeting columns or five roster contact columns; filters/tab changes clear selection.
- Node regression, JS syntax and whitespace checks passed. Real localhost browser verified both selected CSV downloads, filtered selection, selection clearing after changing search, Text JSON opening the roster template editor, Dashboard option visibility, and the Export all filename dialog (without saving a new snapshot). Downloaded files were parsed to verify one selected row and the expected six/five columns. Menu appearance checked at desktop width; phone layout, Sheets import and iPhone import remain pending. Git reports only the existing LF-to-CRLF normalization advisory for the test file. Local only, no commit/push/deployment. The visible tracker tab was left with Export as open.

## Personalized barangay text templates — 2026-11-26

- Review barangay texts now includes a shared template with `<Barangay>` substitution and an explicit Apply template to all button in Personalized messages mode. Default wording asks for online meeting availability to confirm collection sites/staging areas. Individual edits remain possible and are replaced only on Apply. Shared mobiles combine selected barangay names into one message. Blank templates leave existing messages intact. Template edits are dialog-local; common-message mode and Meetings exports are preserved.
- Node regression and syntax checks passed, covering repeated placeholders, shared mobiles, deduplicated names, Apply behavior, individual edit retention, blank-template rejection and exported personalized text. Browser/mobile layout and download/iPhone checks remain pending. Local only; refresh the tracker page. No commit, push or deployment.

## Outreach roster messaging — 2026-11-26

- Added Email draft and Export text JSON to Barangay status in the separate outreach tracker. Both tabs reuse recipient selection, Select all shown and the existing editors. Roster exports use general outreach wording; Meetings retains schedule reminders. Existing roster filters apply, and filter/tab changes clear selection. CSVs and outreach flags are unchanged by drafting/exporting.
- Node email-draft regression and JavaScript syntax checks passed, including synthetic roster email confirmation, BCC deduplication, text payload and general wording. Diff whitespace check passed; Git reports the test file's LF-to-CRLF normalization advisory. Real browser/mobile selection, clipboard/download and iPhone import remain unverified. Refresh the tracker page to load changes. Local only; no commit, push or deployment.
- Design choice approved: shared selection/dialogs. Future alternatives: a shared messaging panel with a recipient preview, or a separate Messaging tab if a centralized workflow becomes useful. No new panel/tab added.

## Barangay Sites cleanup — 2026-11-24

- Baseline at `7b5ef9b` plus the local GPS simplification: production build passes with the existing large-chunk advisory. The full test suite passes 15 of 16, with a CSV assertion that expects `5 PM` where the exporter emits `5:00 PM`.
- Removed the unused 411,250-byte public map index from the Barangay build, 56 schedule-only CSS rule lines, and two unused helpers. Shared map editing cleanup across the three navigation actions and preserved each map's zoom and restoration defaults in the shared Leaflet focus implementation.
- JSON, CSV, XLSX, and GeoJSON downloads now use the existing CSV approach of attaching a temporary link and delaying URL cleanup by 30 seconds. Filenames and serialization remain format-specific.
- Updated the CSV assertion for existing whole-hour output. All 16 tests and the production build passed with the existing large-chunk advisory. Verified the obsolete index is absent from the new build. Changes are local.
- Storage failure handling is a separate follow-up. A partial multi-file import can leave an unloadable library entry, and legacy migration must verify the replacement before overwriting the original. Phone checks for downloads, map navigation, and GPS remain pending.

## GPS action simplification — 2026-11-24

- Pin capture and map recentering share GPS request tracking, location updates, and accuracy formatting. A mocked check covered capture, retry, recentering, cached fallback, and stale responses. All 10 schedule tests and the production build passed with the existing chunk-size advisory. The full suite remains at 15 of 16 due to the whole-hour CSV expectation. Phone GPS verification is pending. Local only.

## Map editor scroll and spacing — 2026-11-23

- The inline pin and firing-line forms no longer autofocus their name fields on opening. Confirmed Report dialogs retain autofocus. On desktop, the map grows and shrinks with the details column as its content reflows, with the previous map height as the minimum. The details column can grow with its contents during editing. Narrow layouts still stack the cards.
- Local only. All 10 schedule regression tests pass, and the Vite build passes with the existing large-chunk advisory. The in-app browser timed out connecting to the local dev server in the previous check. Browser verification of the desktop divider drag and pin and firing-line editing remains pending.

## Confirmed Report row editing — 2026-11-19

- Local implementation opens a floating editor from a Details row click or right-click **Edit**. Save and Cancel close the card over the same breakdown. Pick-up points use the site form, and firing lines use the shared form with node editing available from the map.
- The two report-editing regressions and ten schedule regressions pass. The build passes with Vite's existing large-chunk advisory. The broader suite has a CSV expectation mismatch for whole-hour formatting and a separately added GeoJSON test awaiting its implementation at the time of verification. Browser verification remains pending after the local preview connection timed out. The implementation is local.

## 1. Current Project Status

As of 2026-11-03 (Asia/Manila), this repository is on **main** at **df82058** (“Add draggable map column resizing”), aligned with **origin/main**. Firing-line purok assignment (section 22), the phone input auto-zoom fix (section 23), and selected-barangay CSV export (section 24) are local changes. None has been pushed or deployed.

The active product remains the Barangay Sites personal field-review app at **locations/demo/barangay sites demo/**. It is a responsive React/Vite/Leaflet app with browser-local review and session persistence, JSON import/export, GPS capture, site/firing-line editing, and a Cloudflare Pages short-Maps-link resolver. It has no login, database, or cross-device sync.

## 2. Most Recent Development Activity

- **2026-11-19:** Added **Export GeoJSON** beside the Excel export in **Dashboard → Confirmed barangays**. It downloads mapped, non-removed collection points in confirmed barangays from the active workspace. Each point has `purok` and `barangay` properties and longitude/latitude geometry. Report and schedule tests passed, and the build passed with the existing chunk-size warning. The separate site CSV test still expects the older whole-hour format. Browser download and layout checks are pending. The change is local.

- Commit **2aa4b6a** fixed the Barangay details editor by passing the missing **setBarangayDetailsDraft** setter to **ReviewDialogs.jsx**.
- The previous change set removed PWA installation/offline features and added the Cloudflare Pages Function for short Maps links.
- The owner confirmed that four older review JSON files deleted from **locations/data/jsons/barangays/output/** were intentionally deleted. The newer **oct-27-2026-bk_Cent-Irs-Dom_Mir.json** review export is tracked and must be preserved.

## 3. Last Known Working State

Checks run on 2026-10-28:

- Barangay schedule regression: 6 tests passed.
- Barangay Sites Vite build: passed, with a large-chunk advisory.
- Driver Schedule Vite build: passed, with a large-chunk advisory.
- BWMS Nuxt build: passed, with a Vue package-resolution deprecation warning.

These checks establish that the sources compile and schedule normalization tests pass. They do not verify phone interaction or the latest live Cloudflare deployment. The production URL previously used is [waste-sites-route-desk.pages.dev](https://waste-sites-route-desk.pages.dev/); the latest production SHA is unknown here.

## 4. Completed Features

- Barangay directory, dataset dashboard, editable map pins and firing lines.
- GPS pin capture and manual location placement.
- Site status, name, purok, pickup/drop-off day/time, remarks, notes, and confirmation fields.
- Barangay details and notes editing.
- Per-JSON browser workspaces, activity history, automatic field-session restore, JSON import/export.
- Local Vite and Cloudflare Pages short Google Maps share-link resolution in source.
- Separate driver schedule/map demo with v3–v6 data and v6 default.
- Separate BWMS mock screens using local records.

“Completed” here means implemented in source; it does not mean every path was manually validated in production.

## 5. Work Currently in Progress

The Barangay Sites changes requested on 2026-10-29 are implemented locally and await a real browser/phone UI check and owner review. The overview map and zoom-aware nearby-marker grouping from sections 26–27 are also local and unverified in a browser. The earlier handoff added **AGENTS.md**, **PROJECT_HANDOFF.md**, and this document; they remain uncommitted. The separate CSV exports are complete locally (see section 18).

## 6. Unfinished Tasks

### Confirmed unfinished behavior

- The driver-schedule dashboard’s area coverage and daily summary values are still hard-coded in **locations/demo/site schedule demo/src/data/dashboardSummary.js**. The owner previously requested dashboard values that update with the selected JSON. If schedule-dashboard work resumes, derive these numbers from the active schedule or clearly label fixed reference data.

### Known implementation gaps

- Barangay map filter selectors now filter assigned purok and site status in source; the real UI flow remains unverified because the in-app browser could not reach the local preview and Chrome computer access was denied.
- Embedded Street View needs a restricted **VITE_GOOGLE_MAPS_API_KEY**; manual coordinates and Maps links remain available.

### Documentation drift

- Root/locations/schedule READMEs describe v3–v5 and a v5 default. Current schedule-app source bundles v3–v6 and selects v6 for a new session. Correct those docs during a documentation task; use source as current behavior.

### Owner review not confirmed

- Earlier notes expected the owner to review the field workflow manually on a phone. Accessible history does not confirm whether this review was completed after the latest push.

## 7. Known Bugs

The owner reported mobile auto-zoom in the pin coordinate-entry field and throughout the firing-line editor on 2026-10-30. A local CSS fix sets pin and firing-line editor controls to 16px on phone-width layouts; verify on a physical phone before marking the behavior confirmed. Other limits are listed above; do not treat a successful build as proof of phone behavior.

## 8. Immediate Next Actions

For a new coding session:

1. Read AGENTS.md, PROJECT_HANDOFF.md, this file, and the relevant demo README.
2. Check Git status, branch, and latest commit.
3. If the owner asks to continue the app, first establish which demo and workflow they mean.
4. If the latest form fix or short Maps link matters, verify the exact production commit in Cloudflare and manually check the path on the owner’s phone/browser.
5. Prioritize the previously requested data-driven schedule-dashboard summary only if the owner wants schedule-demo work now.

Do not push or deploy without explicit owner authorization.

## 9. Short-Term Priorities

1. Owner review of phone field capture, session restore, site edits, and JSON export/import.
2. Replace or clearly label the static driver-schedule area totals if that dashboard is resumed.
3. Resolve schedule README version/default mismatch in a docs-only update.
4. Check the new assigned-purok and site-status map filters and firing-line schedule/confirmation save flow in a real browser, then verify the phone layout.

Items 1–4 are follow-up checks or separate workstreams. The owner requested the map filters and firing-line fields in this session; the local implementation is recorded in section 19.

## 10. Long-Term Roadmap

Follow ROADMAP.md: improve record organization and duplicate/incomplete data review, strengthen cleanup and portability, then consider stable IDs or sharing only when needed. The proposed Vue/Laravel database migration in **PHASE_2_SERVER_CLIENT_MIGRATION.md** is planned only and requires an owner decision about data model, database, authorization, and deployment.

## 11. Outstanding Decisions

- Has the owner completed manual phone review of the latest deployed build?
- Does Cloudflare production currently serve **2aa4b6a** with the Pages Function?
- What is the source of truth for schedule-demo area totals, and should all summary metrics be computed from the selected JSON?
- Should any further map filter be added beyond the owner's requested assigned-purok and site-status filters? The prior Review placeholder was removed.
- Is multi-device sync or multi-user access desired, or is per-device personal use sufficient?
- Should Phase 2 proceed? If yes, which database, authentication, server host, and import conflict policy?

## 12. Testing Instructions

From **locations/demo/barangay sites demo/**:

~~~powershell
npm run test:schedules
npm run build
~~~

From the driver schedule demo folder, run **npm run build**. From **bwms-clone/**, run **npm run build**. The demos share the install in **locations/demo**; the clone uses its own install.

The schedule tests cover day-row editing and JSON round trips for all 670 source sites. They do not cover GPS permissions, browser storage, visual layout, Cloudflare deployment, or the live API function.

## 13. Local Development Instructions

Requires Node.js 20.19+ or 22.12+ and npm.

~~~powershell
cd "locations/demo"
npm install
cd "barangay sites demo"
npm run dev
~~~

For the driver schedule demo, from locations/demo enter **site schedule demo** and run **npm run dev**. For the separate mock BWMS app:

~~~powershell
cd bwms-clone
npm ci
npm run dev
~~~

Open the URL printed by the dev server. Map tiles need internet. Phone GPS requires HTTPS or localhost; use the deployed HTTPS host for ordinary phone review.

## 14. Deployment Instructions

The Barangay Sites Cloudflare Pages settings documented in **locations/demo/barangay sites demo/DEPLOYMENT.md** are:

- Project root: **locations/demo**
- Build command: **npm run build:barangay-sites**
- Output directory: **barangay sites demo/dist**
- Deploy the Pages Function in **locations/demo/functions/** through Git integration or Wrangler.

Cloudflare deployment settings are not checked into this repository. A static upload alone omits the short-link resolver. Verify Pages reports the intended branch/commit and Function before saying the newest fix is live.

## 15. Important Warnings

- Export review data before clearing browser storage, switching domains/browsers/devices, or removing a JSON workspace.
- **locations/data/jsons/barangays/output/oct-27-2026-bk_Cent-Irs-Dom_Mir.json** is user review data and should remain intact. It is imported via Add JSON, not automatically loaded from the folder.
- Keep raw/canonical JSON and CSV sources. Some generator scripts overwrite generated canonical targets.
- Source schedule times and low-confidence mapping candidates may be unresolved; do not “correct” them without evidence.
- No PWA or offline behavior remains by design. **cleanupLegacyPwa.js** only removes registrations/caches left by earlier releases.
- A successful build is not proof of browser behavior or production deployment.
- Restrict any real Maps API key and never commit credentials.

## 16. Suggested First Task for the Next Agent

Read the three handoff files, then inspect the local Barangay Sites changes in section 19. If the owner resumes this work, verify the selected-pin details, both map filters, firing-line schedule/confirmation save and reimport, and phone layout in a browser without clearing existing review data. Verify the Cloudflare commit only if deployment review is requested.

## 17. Last Updated Date

2026-11-03 (Asia/Manila).

## 18. Completed Data Export — 2026-10-29

- Created `irisan_summary.csv` (60 sites), `dominican_summary.csv` (7), `bakakeng_central_summary.csv` (29), `guisad_central_summary.csv` (4), `gibraltar_summary.csv` (13), and `happy_hollow_summary.csv` (8) under **locations/data/csvs/output/bida/** from the owner-supplied **updated_Oct 29.json** in Downloads.
- Matched the requested Dominican to **Dominican Hill-Mirador**, and Happy Hallow to **Happy Hollow**, using the names in that JSON. Kept exactly the seven requested columns, including the requested **Longitiude** header spelling.
- Exported one row per saved site pin, with current schedules, original names/coordinates/Maps links, multiple schedule entries separated by semicolons, and missing values blank. No firing-line paths were converted to site rows. All 121 pins are included, including four marked removed; status/confirmation are outside the requested columns, so this is not an active-only or confirmed-only inventory.
- Verification: parsed all six saved CSVs, checked seven columns per row and every exported value against the JSON, confirmed 121 site rows and 25 blank cells, and verified the source SHA-256 stayed unchanged. Visually reviewed previews for all six extracts. These are data checks; no app build or browser flow was tested for this export.
- Updated the CSV inventory with counts, scope, formatting, and source details. App code, bundled/source datasets, review history, and pre-existing review exports were preserved. Files are local only; no commit, push, publish, or deployment was performed. No export blocker remains. Await owner review or a new task.
- Follow-up correction: added **locations/data/csvs/output/bida/firing_lines_summary.csv** with all seven saved firing lines (six Bakakeng Central, one Gibraltar) and 143 points. The four other selected barangays have no saved firing lines. It follows the owner's matrix layout: original firing-line names across columns, `Points` at the start of the first coordinate row, `longitude,latitude` in each point cell, and blank padding after shorter lines end. This supplements the earlier pin-only exports; no firing-line paths were converted into site rows.
- Verified every longitude/latitude pair, point count, path order, repeated point, header, and padding cell against the JSON using a CSV parser; reviewed the rendered preview. Confirmed the source JSON and all six site-summary CSVs were unchanged by hash comparison. This follow-up remains local only and changes no app code.
- Maps-link follow-up: created **locations/data/csvs/output/bida/firing_lines_summary_with_maps.csv** with a Google Maps URL column immediately beside each firing-line coordinate column (15 columns total, 49 rows including the header). Verified all 143 URLs against their adjacent coordinate strings and confirmed that dropping the new URL columns reproduces the previous firing-line CSV exactly. Reviewed previews covering all seven coordinate/link column pairs. The earlier firing-line CSV, six site CSVs, source JSON, and app code remain unchanged; this new version is local only.

## 19. Local Barangay Sites UI Work — 2026-10-29

- Selected-pin details now show only the requested data fields: name, assigned purok, coordinates, Pick-up and Drop-off schedule, Barangay confirmed status, remarks, and review note. Existing edit/map/delete actions remain. Source record count, raw purok text, source aliases/status heading, and status date were removed from the selected card; the source JSON data was retained.
- Map filters now narrow both map markers and the site list by assigned purok and site status type. The Review placeholder was removed. The filtered count is displayed, and filter selections persist in the browser field session.
- Firing-line add/edit now has one Pick-up and one Drop-off section with multiple day rows, optional typed times, and a separate Barangay confirmed toggle. Save and JSON reimport preserve the fields; old lines without them remain editable with blank schedule and unconfirmed status. Splitting a line retains the schedule and clears both segment confirmations.
- Verification: `npm run test:schedules` passed 7/7, including a new firing-line save/export/reimport case. `npm run build` passed with the existing over-500-kB Vite chunk warning. `git diff --check` found no whitespace errors. A real UI interaction test is still needed: the in-app browser could not reach the local preview, and the Chrome computer-use request was automatically denied.
- Next tasks: check filter results and selected pin/line forms at desktop and phone widths in a browser; confirm firing-line edits survive a real save and page reload; check JSON export/import without clearing existing user review data. Phone GPS and Cloudflare deployment were not tested. All current changes are local; no commit, push, or deployment was done.

## 20. Expandable Pins and Firing Lines Panels — 2026-10-29

- Superseded by section 21: the owner replaced the Expand/Restore buttons with a draggable column divider.
- Added an **Expand/Restore** control to each panel. Expanding Pins or Firing lines widens that side of the map page, keeps the map visible, and folds the other panel to its header. Starting an edit or drawing a line opens the relevant panel wide; the controls cannot close an active edit. The selected panel is part of the browser field session and is restored after a reload.
- Checked the regular and expanded layouts in a local browser at desktop and 390 px mobile widths. Switched between panels, restored the default layout, reloaded with Firing lines expanded, and opened then canceled a pin edit without saving review data. The mobile check used an emulated viewport, not a physical phone.
- Follow-up: perform a real phone review, including GPS, and complete the separate map-filter and firing-line save/export/import interaction checks noted in section 19. This panel feature has not been checked on Cloudflare or deployed by this task.

## 21. Draggable Map Column Divider — 2026-10-29

- Replaced both Expand/Restore buttons with a draggable divider between the map and the shared Pins/Firing lines column. Both sections remain in that column; the pre-existing Pins Minimize control remains. The divider also supports keyboard arrows and double-click to reset. A manually chosen width persists in the browser field session across barangays and reloads; the default edit view opens wider until a manual width is set.
- Verified in a local browser: dragged wider and narrower, checked the 300 px minimum panel width, reloaded to confirm width persistence, resized with an open pin edit, canceled the edit without saving, reset the width by double-click, and used an arrow key. At an emulated 390 px mobile width, the divider is hidden and the map and side column stack at equal width. No physical phone was tested.
- `npm run build` and `npm run test:schedules` passed; Vite still reports its existing JavaScript chunk over 500 kB. `git diff --check` found no whitespace errors. The change is local only: no push, Cloudflare check, or deployment was performed. Separate filter, firing-line save/import, and phone GPS checks remain from sections 19–20.

## 22. Firing-Line Purok Assignment — 2026-10-30

- Firing-line add/edit now accepts multiple assigned puroks. The editor suggests recorded barangay puroks and also accepts typed names. The assignment is optional; no puroks are inferred from the line geometry or nearby sites. Selected puroks appear in the line detail card and list.
- The line JSON stores `puroks` as an array. Import normalizes that array and accepts a legacy singular `purok` if present; older lines without either stay unassigned. The add/edit save and disconnect workflows preserve assignments; draft input text is removed from saved line data.
- Verified in a separate local browser origin: created a line with two puroks, saved and reloaded, then removed one and typed a custom purok during edit. Checked the editor at an emulated 390 px phone width. The existing schedule regression suite passes 9/9, including assignment, old-line import, and line-disconnect preservation checks; the build passes with the existing Vite chunk warning.
- Next: field-test on a physical phone and verify production only after an authorized push/deployment. The existing map purok filter still applies to site pins; firing-line filtering by assigned purok was not requested or changed here. No commit, push, or deployment was done for this change.

## 23. Phone Input Auto-Zoom — 2026-10-30

- Set all pin-editor and firing-line editor text inputs, selects, and textareas to 16px with a 44px minimum height on phone-width layouts. This includes the pin latitude/longitude fields, Maps-link/coordinate paste box, Site remarks, Review note, firing-line purok entry, schedule fields, and line-node location paste box. The 16px text size is intended to prevent mobile Safari from zooming the page when a field receives focus.
- Source review confirms the pin form already had a phone rule for its labeled fields; the Maps-link/coordinate textarea sat outside that selector. The firing-line form had no equivalent phone rule, leaving its fields at 9px. The new selectors cover both cases.
- Not verified in a browser or on a physical phone in this task. No tests or build were run. Change is local only; no commit, push, or deployment.
- Next: check the pin latitude/longitude, Maps-link/coordinate, Site remarks, and Review note fields plus every firing-line field on the owner's phone; confirm focus no longer changes page zoom and the 44px controls still fit the panel.

## 24. Selected Barangay CSV Export and Site Health — 2026-11-03

- Added **Export CSV** beside the selected barangay contact control. For a barangay without firing lines, one click downloads its saved site summary. When lines exist, a small menu offers separate **Sites CSV** and **Firing lines CSV** downloads. Map filters do not reduce the export. An unsaved pin/line edit disables export until saved or canceled.
- The site file follows the previous seven-column `output/bida/` format, including the requested `Longitiude` header. The line file follows the coordinate/Google Maps link matrix. The CSVs are summaries; JSON export remains the complete portable backup. Filenames include the barangay and local export date.
- Three focused CSV tests and the app build passed after the final menu change; Vite retains the over-500-kB chunk warning. Nine schedule regressions passed before that menu change; a final rerun hit a sandbox Node permission error, and the elevated retry was rejected. A local browser check verified the button, menu, and one site CSV download. The browser's automatic approval review denied a later firing-line download from the temporary localhost preview, so that download remains unverified in the browser. The CSV builder itself passed a focused test.
- Health check: the Cloudflare site returned HTTP 200 and loaded 129 barangays/670 source records, map tiles, and no browser console errors. The published Maps-link function returned its expected 405 response to GET. The local preview at port 4185 was unreachable despite an older page remaining visible in the user's tab; a fresh browser recheck still received connection refused. The user's tab was not reloaded or altered. The published site does not yet show the local CSV feature. No commit, push, or deployment was performed.

## 25. Real-Browser QA Pass and Two Confirmed Fixes — 2026-11-03

- Ran automated checks against the current working tree: `npm run test:schedules` 9/9, `node --test scripts/selected-barangay-csv.test.mjs` 3/3, and `npm run build` passed with the existing over-500-kB chunk advisory.
- Ran five temporary Playwright/Chrome suites (kept outside the repository) against the local Vite dev server with a fresh browser profile: core review flow 14/14, firing-line/import flow 11/11, 390×844 phone layout 8/8, dialogs/dashboard/import-delete 7/7, and draw-mode guard 4/4. They covered directory search/filter, pin and firing-line edit/save/reload, undo, CSV and JSON exports, the Oct 27 review export import, barangay details and confirmation contact dialog, activity log, dashboard KPIs, invalid-JSON rejection, Delete JSON fallback, and no console/page errors.
- Fixed a real phone cascade bug in **global.css**: the `@media (max-width: 720px)` 16px/44px rule was losing to more specific 12px editor selectors, so only text inputs reached 16px. Added higher-specificity selectors for labeled fields, schedule-day selects, and time-period selects in both the pin and line editors. Verified 18 pin-editor and 14 line-editor controls at 16px/44px.
- Fixed a real map bug in **MapView.jsx**: clicking an existing pin or firing line while drawing a new line called `selectPin`/`selectLine`, which silently switched back to browse mode and discarded the in-progress line. Marker and polyline clicks now only select when `mode === "browse"`. Verified that pin/line clicks during draw mode leave the line intact and keep placing nodes, and that normal pin selection still works.
- Not verified: physical-phone behavior, Safari/iOS specifics, and production. All changes are local only; nothing was committed, pushed, or deployed. The working tree was also being edited concurrently during this QA pass, so the final suite run reflects the snapshot with the CSV export menu already in place.

## 26. Barangays Overview Map — 2026-11-03

- Added a **Barangays** tab with a Leaflet overview map and renamed the existing directory tab **Sites**. Selecting a marker zooms to and highlights it, opens a floating card with record and mapped counts, puroks, firing lines, barangay notes, and confirmation state, and shows **Where I am** and **Find selected pin** map controls. **Open site pins** returns to that barangay's existing review map.
- Marker positions are arithmetic centers of the barangay's mapped site-record coordinates and are labeled approximate, not official offices or boundaries. Barangays with no mapped site coordinates stay visible in an unplaced list; no coordinate is fabricated. The card's open action is disabled if switching would discard an unfinished edit.
- Marker pins are unnumbered to avoid confusing repeated site-record counts with pin IDs; the tooltip and detail card retain those counts.
- Current bundled source has 670 site records across 129 barangays, 663 records with coordinates; 128 barangays can be placed, and SLU-SVP Housing Village remains unplaced because its only source site has no coordinates. No source data or review exports were changed.
- Automated tests, build, and browser interaction were not run for this feature. It is local and uncommitted; no push or deployment was performed.
- Next: review the overview map at desktop and phone widths, especially marker overlap, map zoom, device-location permission, and floating cards. The zoom-aware proximity grouping in section 27 is the implemented response to crowded markers.

## 27. Barangay Proximity Groups — 2026-11-03

- Added deterministic, zoom-aware geographic grouping to the **Barangays** overview. Centers within 56 screen pixels are grouped while each member remains within that radius of every other member, preventing long chain-shaped groups. Group membership depends on center proximity; markers use the existing teardrop pin and white center dot without count labels. Counts remain available in the tooltip and group card.
- Clicking a group fits the map to its member centers and opens a floating member list. Choosing a barangay opens the existing details card; **Find selected pin** fits the selected group again. Individual markers remain unnumbered and retain their status colors and tooltips.
- This is a local UI-only change. No source/review data was modified. Tests, build, browser behavior, physical-phone layout, and production were not checked; `git diff --check` was run. No commit, push, or deployment was performed.
- Next: inspect the grouping density and floating cards at desktop and phone widths, including several centers at the same coordinates. Adjust the 56-pixel threshold only after reviewing the rendered map.

## Barangays search and filter — 2026-11-03
Added name search and existing review categories (Confirmed, Needs confirmation, No site pins) to the overview; markers, groups, unplaced list and totals use matching barangays. Local only. Build blocked by Node EPERM accessing nvm; browser verification remains outstanding.

## 28. Barangay Map Info Cards — 2026-11-03

- Selected barangay and group cards now open as Leaflet popups anchored beside their map locations. Clicking the map background closes the popup and clears the selection, matching the expected map-app interaction. The existing Where I am and Find selected pin controls stay outside the map click handler.
- Search/status filters and the unplaced-barangay detail card remain available. Data is unchanged. No build or browser interaction was run for this adjustment; `git diff --check` passed. Local only; no commit, push, or deployment.
- Next: verify popup placement near map edges and on phone width, background dismissal, group selection, and the Open site pins action in a browser.

## Draft cluster filter — 2026-11-03
Added the 128 CSV barangay assignments across 26 draft proximity clusters as a separate UI lookup; source CSV and review records unchanged. Barangays overview cluster filter combines with name search and review filters; unmatched names remain Unassigned. Details show draft cluster. Build passed using bundled Node, with existing >500 kB warning. Browser interaction not checked. Barangay boundaries remain pending: CSV contains no geometry and repository has no boundary dataset; asked owner about GeoJSON or public-data lookup. Local only, no deployment.

## Cluster colors — 2026-11-03
Overview pins now use stable draft-cluster colors, with gray for Unassigned and a collapsible cluster legend. Geographic proximity groups only combine barangays with the same CSV cluster assignment, preserving meaningful colors. Confirmation remains available in details and its filter. No polygons added for this simplified request. Build passed with existing >500 kB advisory; browser appearance not verified. Local only, no deployment.

## Barangay site-coverage polygons — 2026-11-03
Added translucent convex-hull polygons around each filtered barangay’s mapped site points, colored by draft cluster. Polygon click opens barangay details; pins remain visible. Shapes are approximate recorded-site coverage, not official boundaries; may overlap. Fewer than three distinct non-collinear points yields no polygon; no coordinates invented. Cluster/search/review filters apply to polygons. Build passed with existing >500 kB warning; geometry checks cover interior/duplicate points, collinear points and sparse data. Browser appearance not checked. Local only; no deployment.

## One marker per barangay — 2026-11-03
Supersedes zoom-aware geographic pin grouping: owner requires one pin per mapped barangay at every zoom. Removed proximity grouping from marker rendering; retained calculated centers, cluster colors, tooltips, selection and coverage polygons. Pins may overlap at wide zoom or identical centers; no positions fabricated. Unmapped barangays remain in the unplaced list. Build verification recorded below; browser interaction pending. Local only, not deployed.
Verification: Vite build passed after removing pin grouping, with existing >500 kB chunk advisory.

## Coincident barangay markers — 2026-11-03
Cluster 2 has four CSV assignments. Bundled Rock Quarry Middle and Upper share exactly [16.40877088,120.5861243], causing marker occlusion. Exact coincident centers now fan marker symbols horizontally in deterministic 36px steps; geographic positions and source data remain unchanged. Tooltip explains shared recorded center and visual offset. Build checked below; browser visual check pending. Local only. Inspection also found a source Asin Road latitude 160.407109; left untouched as uncertain source data, requiring review.

## Bida Barangays label — 2026-11-03
Renamed the Unassigned display category to Bida Barangays in cluster filter, legend, marker/polygon tooltips and barangay details. Internal unassigned filter value and CSV assignments remain unchanged; no confirmation status changed. Local only.

## Upper Magsaysay cluster alias — 2026-11-03
Fixed display/filter lookup: CSV explicitly includes Upper Magsaysay as alias of Magsaysay, Upper in Cluster 16. Shared assignedCluster helper now resolves both names for filter, details, marker/polygon colors and tooltips. Source names/records unchanged. Other unknown names retain Bida Barangays fallback label from previous owner request. Local only; browser check pending.

## Barangays navigation hierarchy — 2026-11-03
Combined former Sites and Barangays top-level tabs into Barangays, with Sites and Map subtabs. Sites covers directory and selected-barangay review; Map opens cluster/polygon overview. Retained Dashboard, review controls and selected-barangay resume/all-barangays navigation. Desktop/mobile share navigation component. No persistence schema or review data changes. Local only; browser layout/interaction check pending.
Vite build passed with existing >500 kB advisory. Updated mobile visibility selector for the navigation wrapper; physical/browser verification pending.

## Selected barangay shortcut close — 2026-11-03
Added browser-tab-style close button beside selected barangay shortcut, shown on hover/keyboard focus and always on touch. Closing clears selected barangay and returns to directory if reviewing its sites; overview stays open otherwise. Unsaved pin/line edits block closing with a save/cancel notice. Saved data unchanged. Browser interaction pending; local only.

## Cluster selection card — 2026-11-04
Added cluster selection to the Barangays overview map, replacing the static "Draft cluster colors" legend. A new **Clusters** panel at the **bottom-left corner of the map** lists every draft cluster that appears in the active JSON in a **two-column grid** with its color dot, name, and barangay count, so the usual 17–18 clusters fit without scrolling instead of a tall single-column list. Its header has a browser-style **minimize button** (−) that collapses the panel to a small title-and-count chip and swaps to (+) to restore it; unlike the old `<details>` summary, the control is an explicit button so it reads as a window control. Selecting a chip:
- sets the existing cluster dropdown to the same value, so the panel chips and the dropdown are one shared state in both directions — choosing a cluster in either control highlights the chip and opens the card;
- narrows the map to that cluster (the existing filter behavior) and refits the view to the cluster's approximate centers;
- opens a translucent glassmorphism card on the **right side of the map**, opposite the list, listing every barangay in the cluster with its site-record total, plus headline totals for total site records, barangays, mapped sites, and confirmed barangays. The card has **minimize/maximize** (collapses to its heading and total site count, restores the full list) and **close** controls.

Both map overlays use a real glass treatment — a low-opacity white/green gradient over `backdrop-filter: blur(...) saturate(...)`, translucent inner rows, and soft white borders — so the map stays visible through them. Where `backdrop-filter` is unsupported, a near-opaque white background is used instead so text stays readable.

The card sits below the two round recenter buttons so it never covers them, and becomes a full-width sheet at the bottom on phone widths; on those widths the cluster panel moves back to the top-left so the two overlays never stack. Clicking a barangay row keeps the card open and opens that barangay's details from its pin. The card's × or re-clicking the active chip returns the dropdown to "All clusters (draft)". Clicking the map background only deselects the pin; the selected cluster, the filter, and the current zoom/pan stay as they are. Before this fix the background click also cleared the cluster filter, so the map refit to all barangays and zoomed out. Barangay pins and coverage polygons outside a selected cluster still support the dimmed state used when the filters hide them. Counts describe the active JSON only; draft proximity cluster assignments, calculated centers, and site totals are unchanged source data. New files: `features/barangays/components/ClusterPanel.jsx`, `features/barangays/components/ClusterSummaryCard.jsx`, `features/barangays/data/clusterSummary.js`; `BarangaysOverview.jsx`, `BarangayOverviewMarkers.jsx`, `BarangayCoverage.jsx`, `data/clusterColors.js`, and `styles/global.css` were updated. Local only, not committed or deployed.

Verification: `npm run build` passed with the existing >500 kB chunk advisory. The glass blur and transparency, right-side card position, panel/card overlap, mobile sheet layout, the minimize/maximize toggle, and the two-way dropdown/chip sync were not checked in a real browser or on a phone.

## Selected barangay chip label — 2026-11-04
The header shortcut no longer changes its wording by tab. It previously read `Resume <barangay>` on the Sites view and `All barangays` on the barangay map view, which made the same control look like two different actions. It is now just the selected barangay's name, with no prefix word, and clicking it always opens that barangay's site review; the **Sites** subtab remains the way back to the directory, so the removed "All barangays" label loses no function. When the barangay review is the active view (`page === "map"`), the chip gets a light green tint, a darker border, and a deeper text colour so the selection is visible at a glance, and it carries `aria-current="page"`. The close (×) control and its hover/touch behaviour are unchanged. Edited `layouts/AppChrome.jsx` and `styles/global.css`. Build passed with the existing >500 kB advisory; the tint and label layout were not checked in a real browser or on a phone. Local only.

## Map state survives navigation — 2026-11-04
The overview map used to reset whenever you left the Map tab — for example select a cluster, select a barangay, press **Open site pins**, then return to Map, and the cluster, filters, selection, and zoom were all gone. The selected cluster, search text, barangay type filter, selected pin, selected nearby group, and the map center/zoom are now held in `app/App.jsx` (`overviewState`) instead of inside `BarangaysOverview`, so unmounting the map view no longer discards them. The state is in memory only and is not saved to the browser, so a page reload still starts fresh. A `previousFiltersRef` guard compares the filters with their previous values, so a remount does not clear a selection the user already made; the pin is cleared only when the filters actually change. `FitBarangayCenters` and `FocusOverviewMap` skip their first run when a saved view is restored, so returning to the map keeps the exact zoom/pan instead of refitting and flying to the last focus target. A new `PersistMapView` component records `moveend` into `overviewState.view`. State changes only from deliberate map actions: filter controls, cluster chips, pins, the cluster card ×, and the Clear filters button. Edited `app/App.jsx` and `features/barangays/components/BarangaysOverview.jsx`. `npm run build` passed with the existing >500 kB advisory and `npm run test:schedules` passed 9/9. The navigation round-trip was not clicked through in a real browser. Local only.

## Barangay outreach tracker (2026-11-06)

A separate localhost tracker in contact_barangays/outreach-tracker records meeting status, email sent, and text replies in two private working CSVs. The initial import uses the updated contact roster and the existing outreach checklist. Five complete meetings, seven scheduled meetings, and four sent emails were seeded. Python persistence and JavaScript syntax checks passed. The browser flow remains to be checked on the laptop because the verification environment blocked loopback HTTP requests.

## Everyday drop-off (2026-11-09)

The Drop-off day picker now offers **Everyday** for pins and firing lines. It saves as one schedule row with optional times. The rendered form and JSON round trip passed a targeted check, all nine schedule tests passed, and the build passed with the existing 500 kB chunk advisory. Browser interaction is pending. Local only.

## Confirmed barangay reporting — 2026-11-10

The Dashboard's **Confirmed barangays** metric now opens a summary sorted by last saved update, newest first. A barangay row opens its breakdown with a link to the existing map. Export All downloads an Excel workbook with the same summary and one breakdown sheet per confirmed barangay. The report excludes source-removed pins, counts recorded barangay puroks, and reads dumping schedules from Drop-off. Older records use available activity dates and sort last if no date is recorded.

Local checks covered the report, existing schedule and CSV regressions, workbook contents, and production build. The build reports chunks over 500 kB, including the separately loaded Excel export library. Browser interaction and Google Sheets import still need a check. Local only.

The Confirmed Report now opens as a temporary full-page tab after Dashboard. Switching tabs keeps the selected breakdown, and closing the report returns to Dashboard and resets the selection. Build and 13 tests passed locally. Browser navigation remains unverified.

Dashboard KPI details now share the same sliding, closable subtab navigation. The three detail lists keep their existing content and map links. Multiple tabs can remain open in the session. The local build and regression tests passed. Browser navigation remains unverified.

## Outreach meeting row navigation - 2026-11-11
Meeting rows now open Barangay status with the associated name searched and matching row highlighted/focused. Edit/status buttons retain their actions; Enter/Space also opens a focused row. Added a subtle 3px hover/focus slide and highlight, respecting reduced motion. Updated tracker app.js, style.css and README.md. JavaScript syntax and diff whitespace checks passed; browser interaction/appearance still needs verification. Local only; no commit, push or deployment.

## Outreach meeting email drafts (2026-11-20)

On 2026-11-25, restored **Merge meeting** for same-barangay rows with matching statuses and retained the Not set to Scheduled flow. The tracker keeps the selected row's date, time, and status and joins both remarks. Node regressions and synthetic CSV persistence checks passed. The browser flow still needs verification because loopback was blocked. Local only. Restart the tracker server and refresh to pick up both changes.

Meetings has an Email draft mode for same-date scheduled rows. Confirm opens the selected barangays’ BCC addresses and an editable schedule reminder. The template uses the saved date and times and retains the supplied Google Meet and advisory links. The initial release added a module route, which an already-running server could not serve. After a report of blank tabs, the page returned to a single deferred script using the existing asset route. JavaScript checks verified startup requests tracker state and the draft regression passed. Browser verification was blocked by loopback access. The existing Python persistence check could not seed without the source roster CSV. Local only.

On 2026-11-23, Email draft gained status and date filtering across Scheduled, Complete and Not set rows, plus Select all shown. Same-date Scheduled selections retain the reminder. Other groups get an editable greeting and signature. The draft regression and a headless Edge test with synthetic tracker data passed. Live CSV integration was outside that check. Local only.

On 2026-11-25, Meetings gained Export text JSON using the same row filters and selection controls. The review dialog lets the user edit one message per normalized official Punong Barangay mobile before downloading the existing iPhone Shortcuts JSON format. The Node regression covers phone normalization, grouping and email drafts. The headless browser attempt produced no verifiable result. Browser download and iPhone import still need verification. Local only.

The review dialog now defaults to personalized messages and also accepts one common message for everyone selected. Switching modes keeps edits in both modes until the dialog closes. The Node regression verifies the exported payload for both modes and rejects a blank common message. Browser interaction and iPhone import remain unverified. Local only.

Barangay status now offers **No action recorded**. It excludes barangays with any meeting row, including Not set, or a recorded outreach flag or manual meeting override. JavaScript syntax and existing regression checks passed. Browser interaction remains unverified. Local only.

The read-only **Has movement** column and its Yes/No filters supersede **No action recorded**. Movement is based solely on saved Meetings rows, including Not set. Browser interaction remains unverified. Local only.

Removed the Barangay status Edit button and Action column. Outreach flags are still edited through the row toggles. The Meetings tab retains its Edit button. JavaScript syntax and tracker regression checks passed. Browser interaction remains unverified. Local only.

Added per-cell contact editing in Barangay status through a right-click menu or Shift+F10. The server writes the selected field to the working roster CSV. Synthetic CSV checks verified all four fields and rejection of stale or unsupported edits. JavaScript regressions passed. Restart the local server to enable saves. Browser interaction remains unverified. Local only.

Editable contact cells now have an individual hover highlight, a context-menu cursor, and a keyboard focus highlight. JavaScript checks passed. The visual effect remains unverified in a browser. Local only.

## Barangay cluster confirmation groups (2026-11-16)
ClusterSummaryCard.jsx and global.css group the selected cluster by barangay confirmation, with counts for the visible rows. The existing Barangay type dropdown filters the map and cluster list together. Schedule regression tests passed 9/9. Browser layout and interactions remain to be checked. Local only.

The overview now offers All confirmed barangays when a cluster or search is active, and explains when confirmation or mapped coordinates are missing. The bundled raw dataset starts with zero confirmed barangays. Browser interaction remains unverified.

## Barangay overview site previews (2026-11-16)
Selecting a barangay from the map or cluster list shows its mapped collection sites and saved firing lines, and frames their coordinates. BarangaySiteOverlay.jsx renders the preview and BarangaysOverview.jsx connects it to the current selection. Browser and mobile layout remain unverified. Local only.

The selected barangay details now sit below the overview map so the site markers and firing lines are visible. The card retains its counts, notes, close button, and Open site pins action. Browser layout remains unverified.

The details card now sits to the left of the overview map on wide screens and above it on narrow screens, superseding the below-map layout. Leaflet recalculates its size when the map column changes. Browser layout remains unverified.

The overview details card now matches the map height on the right at desktop widths, with single-column counts. At narrow widths it remains stacked above the map. Browser layout remains unverified.

The Barangay Details panel shares the site review divider for drag and keyboard resizing. Its width is remembered during the current app session. Both the panel and selected barangay tab already have an upper-right close button.

## Whole-hour schedule formatting (2026-11-16)
The shared schedule serializer adds :00 to whole-hour start and end inputs when saving. Explicit minutes and AM/PM are preserved. The regression suite passed 10/10 and the local build passed with the existing chunk-size warning. Browser save flow remains unverified.

## GeoJSON site names and barangay ordering — 2026-11-26

Owner approved one GeoJSON file with collection-site names and sites together alphabetically by barangay. Export now includes `site_name` from the saved point name, alongside `barangay` and `purok`. Each site remains a separate Point in one FeatureCollection; site order within a barangay, report order, coordinates, eligibility, preview/download flow and stored data are preserved.

Report tests passed 4/4, schedule tests passed 10/10 and production build passed with the existing >500 kB chunk advisory. Browser preview/download interaction remains unverified; check that flow next. Local only; no commit, push or deployment.

## Named firing lines in GeoJSON — 2026-11-26

GeoJSON now includes saved firing lines as LineString features alongside collection Points in each alphabetically ordered barangay. Both geometries expose the saved `name`; Points retain `site_name` and `purok`, while lines include `type: firing_line` and `puroks`. Ordered line nodes are converted from internal latitude/longitude to GeoJSON longitude/latitude, preserving connections. Lines require at least two valid nodes; invalid lines are skipped as a whole to avoid inventing connections. No site-to-line membership is inferred. Preview counts now describe mapped features rather than only points. This supersedes the point-only export description above.

Report tests passed 4/4 and schedule tests passed 10/10; build passed with the existing chunk-size advisory before the final Point name alias, and report tests passed again after that alias. Browser/download interactions remain unverified. Local only; no commit, push or deployment.

## GeoJSON name field correction — 2026-11-26

Owner removed the redundant `site_name` export alias. Both collection Points and firing LineStrings now use only `name` for their saved names. This supersedes the alias descriptions above; source/review JSON fields are unchanged. Report regression tests passed 4/4 and diff whitespace check passed. Browser/download not rerun. Local only, not deployed.

## Barangay map purok filter includes firing lines — 2026-11-27

The purok dropdown now includes saved pin and firing-line assignments, including line-only puroks and Not assigned. Lines match any assigned purok and are filtered on the collection map and firing-line list; site status remains pin-only. Separate shown/total site and line counts are displayed. Existing line drafts remain visible during editing; changing purok clears the selected saved line when no line draft is open. Source/review records and persistence are unchanged.

Checks: targeted execution of the controller filter block covered all, multiple assignments, line-only puroks, unassigned and legacy single-purok lines; schedule regressions passed 10/10; production build passed with existing >500 kB chunk advisory. Real browser/mobile interaction remains unverified and is the next check. Local only; no commit, push or deployment.

## Removed Barangay map Site status filter — 2026-11-27

Removed the Site status dropdown and its controller/session filtering state. Previously saved status filters are ignored, so they cannot hide pins. The purok dropdown still filters pins and firing lines. Recorded site/source statuses, review data, and all confirmation controls remain unchanged. This supersedes earlier map-status-filter descriptions. Updated the demo README. Schedule regressions passed 10/10 and production build passed; output still includes JavaScript chunks over 500 kB. Diff whitespace check passed. Browser interaction remains unverified. Local only; no commit, push or deployment.

## Compact Barangay review and map headers — 2026-11-27

Moved site-record, firing-line and purok KPIs beside the barangay name, with the existing Update barangay details, information-confirmed toggle, contact and CSV controls sharing the heading row where space permits. Removed the Collection records from JSON label; dataset selection remains available in app navigation. The row wraps on smaller screens. Moved the purok map filter and shown/total counts into the map card header, replacing Collection map and removing the separate filter strip. Retained the mapped count, pin/line filtering and draft handling. Updated BarangayReviewPage.jsx, CollectionMapCard.jsx, global.css and the demo README.

Production build and schedule regressions passed (10/10), with the existing >500 kB chunk advisory. Diff whitespace check passed. Browser visual verification was attempted but local URL connection timed out, so desktop/mobile layout remains unverified. Next: check heading alignment and wrapping, map-filter selection and retained action controls in the browser. Local only; no commit, push or deployment.

## Removed map-header counts — 2026-11-27

Removed the sites/firing-lines shown-versus-total text and mapped/shown badge from CollectionMapCard.jsx, keeping the Map filters label and purok dropdown. Barangay KPIs, filtering and map footer remain unchanged. Removed the unused inline count CSS and updated the demo README. Production build passed with the existing >500 kB chunk advisory. Browser appearance not rechecked; no new interaction logic. Local only; no commit, push or deployment. This supersedes the map-header count retention described above.

## Removed empty pin-selection prompt — 2026-11-27

Removed the Select a pin to review placeholder from PinManagerCard.jsx. With no selected pin or draft, the Pins panel proceeds directly from its heading to search and the site list. Selected-pin details, draft editors, Add pin/GPS controls and list empty messages are retained. Production build passed with the existing >500 kB chunk advisory; browser appearance not rechecked. Local only; no commit, push or deployment.

## Firing lines Minimize/Show — 2026-11-27

Added a Minimize/Show button to FiringLinesCard.jsx using the existing AnimatedSize component. Collapsing keeps the heading/count and Show control, hides Add line and card content, and removes the panel’s flex growth. Drawing or editing a line forces content open; minimizing is disabled during an active pin/line edit, matching Pins. Controller/App wiring and workspace-session normalization remember the collapsed state in the existing browser session path and reset it on barangay opening. Updated demo README. Schedule regressions passed 10/10, production build passed with the existing >500 kB chunk advisory, and diff whitespace check passed. Browser click/animation/session-restore checks remain pending. Local only; no commit, push or deployment.

## Firing-line toggle color — 2026-11-27
Applied the existing small-action--line class to the Firing lines Minimize/Show button so it shares Add line’s purple normal/hover styling. Build passed with the existing chunk advisory. Browser appearance not rechecked. Local only, not deployed.
