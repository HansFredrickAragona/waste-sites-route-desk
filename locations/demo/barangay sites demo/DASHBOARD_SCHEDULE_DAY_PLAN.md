# Dashboard — Confirmed Schedule by Day

**Status:** Implemented 2026-12-08. **Extended 2026-12-11:** the detail tab now has separate **Dumping (Drop-off)** and **Collection (Pick-up)** sub-tabs, and each bar/View-all action opens the matching sub-tab (see `NEXT_STEPS.md`). Browser interaction remains unverified.
**Date:** 2026-12-08
**Scope:** Barangay Sites app only (`locations/demo/barangay sites demo/`)

## Goal

Add a compact day-of-week schedule view of **confirmed barangays** to the main dashboard, plus a click-through detail tab that lists the barangays behind each day with a day filter.

## Confirmed decisions

- Count **confirmed barangays only** (`barangay.confirmed === true`).
- **Dumping = Drop-off** and **Collection = Pick-up**, matching the existing Confirmed Report terminology.
- Include **both active site pins and firing lines**. Exclude source-removed pins (`sourceStatus === "removed"`).
- `Everyday` and `Daily` count on all 7 days. Combined values such as `Thursday and Friday` and `MWF` are split into their days.
- Count each barangay **once per day per column**, regardless of how many sites it has.
- A barangay with both dumping and collection on the same day appears in **both** columns.
- Use the **live browser review data**, not a hardcoded xlsx snapshot. Numbers update as barangays are confirmed or schedules edited.
- Do **not** add this to the Confirmed Report tab. Use a separate dashboard detail tab.
- Do **not** change the Confirmed Report, schedule editor, or source JSON.

## Dashboard layout

Current:

```
[ 4 KPI cards ]
[ confirmation progress ][ puroks recorded ]
[ most site pins ][ open barangays ]
[ recent activity ]
```

Proposed:

```
[ 4 KPI cards ]
[ confirmation progress ][ puroks recorded ]
[ most site pins ][ open barangays ]
[ confirmed dumping by day ][ confirmed collection by day ]   <-- NEW
[ recent activity ]
```

- New row is full width with two equal panels on desktop.
- On phone, the two panels stack vertically (dumping first, then collection).
- The row sits after the two-column row and before Recent activity.

## New dashboard panels

Each panel is a 7-row mini bar chart:

```
Confirmed dumping by day            Confirmed collection by day
Mon  ███████████████  28            Mon  ███████████  22
Tue  ████████████     23            Tue  █████████████  26
Wed  ███████████      21            Wed  ███████████  22
Thu  █████████        18            Thu  ██████████  19
Fri  ██████           12            Fri  ███████  14
Sat  ██████           12            Sat  ██████  11
Sun  █████████        17            Sun  █████  9
```

Requirements:

- 7 clickable day rows per panel, Monday through Sunday.
- Each row shows the day label, a horizontal bar, and the exact count.
- Bars scale to the **shared maximum** across both panels so the two charts are visually comparable.
- Panel subtitle notes that counts are unique confirmed barangays from pins and firing lines.
- Empty state when no confirmed barangays: “No confirmed barangays yet.”
- Clicking a day row opens the detail tab with that day selected.
- A “View all days” link in each panel header opens the detail tab with `All days` selected.

Reference numbers from the current 54-confirmed workbook (pins + firing lines):

| Day | Dumping | Collection |
|---|---:|---:|
| Monday | 28 | 22 |
| Tuesday | 23 | 26 |
| Wednesday | 21 | 22 |
| Thursday | 18 | 19 |
| Friday | 12 | 14 |
| Saturday | 12 | 11 |
| Sunday | 17 | 9 |

## Detail tab — Confirmed barangays schedule

Tab id: `confirmed-schedule`
Tab label: `Confirmed schedule`

Layout:

```
Confirmed barangays — schedule
Day filter: [ All days ] [ Mon ] [ Tue ] [ Wed ] [ Thu ] [ Fri ] [ Sat ] [ Sun ]

33 confirmed barangays on Monday · 28 dumping · 22 collection

| Barangay | Dumping (Drop-off) | Collection (Pick-up) |
| ...      | ...                | ...                  |
```

Behavior:

- Single tab reused for every day; opening another day updates the filter instead of creating a second tab.
- Default filter: `All days` when opened from the header link; the clicked day when opened from a bar.
- `All days` shows all confirmed barangays with day lists in each cell, e.g. `Wednesday, Saturday`.
- A specific day filters to barangays with dumping or collection on that day.
- On a filtered day, cells show the time(s) for that day only, deduplicated.
- `Everyday` entries are labeled, e.g. `Everyday · 6:00 AM`.
- Missing time shows `No time recorded`; no schedule for that column shows `—`.
- Counts above the table update with the selected day.
- Rows are sorted alphabetically by barangay.
- Clicking a barangay row opens it on the map, using the existing `openBarangay` flow.
- Closing the tab returns to the dashboard and resets the day filter.
- Empty filter result shows a clear empty state.

Table columns:

1. **Barangay**
2. **Dumping (Drop-off)**
3. **Collection (Pick-up)**

## Data derivation

New helper module, e.g. `src/features/dashboard/confirmedSchedule.js`.

Suggested exports:

- `scheduleDayCodesForSummary(value)` — read-only day parser.
  - Accepts day strings, arrays, `Everyday`, `Daily`, `MWF`, `TTH`, and `X and Y` combinations.
  - Must not modify saved schedules.
- `confirmedScheduleRows(barangays)` — returns per-barangay day data:
  - `barangay`, `dumpingDays`, `collectionDays`
  - per-day time text for dumping and collection
- `confirmedScheduleTotals(rows)` — per-day unique barangay counts.
- `filterScheduleRows(rows, day)` — rows matching the selected day.

Algorithm:

1. Filter `barangays` to confirmed.
2. For each barangay, collect active pins plus firing lines.
3. For each schedule group, read `drop-off` and `pick-up` timing rows.
4. For each timing row:
   - Parse `timing.day` into day codes.
   - Format the time text for that row.
   - Add to the barangay’s dumping or collection day set and day-to-time map.
5. Deduplicate day codes and time strings.
6. Build totals across barangays.

Implementation notes:

- Keep this parser separate from `pinFormHelpers.scheduleDayCodes()`. Expanding `Everyday` inside the editor would rewrite saved schedules into 7 rows.
- Reuse existing display helpers where safe (`scheduleText` / `formatScheduleTime`) or extract a small shared time formatter.
- No new dependencies.

## Navigation and state

Current dashboard detail tabs are managed in `App.jsx` through `dashboardTabs`, `activeDashboardTab`, `openDashboardTab`, and `closeDashboardTab`.

Plan:

- Add a single tab entry with id `confirmed-schedule`.
- Lift the selected day into App state, e.g. `scheduleDayFilter`, defaulting to `all`.
- Add an `openScheduleTab(day)` action:
  - Sets `scheduleDayFilter`.
  - Opens/activates the `confirmed-schedule` tab.
- Pass `scheduleDayFilter` and `onScheduleDayChange` into the detail view.
- Reset `scheduleDayFilter` to `all` when the tab is closed.
- The dashboard day bars call `onOpenSchedule(day)`; the panel header “View all days” calls `onOpenSchedule("all")`.

## Expected file changes

- **New:** `src/features/dashboard/confirmedSchedule.js` — day parsing, row building, totals, filtering.
- **New:** `src/features/dashboard/components/ConfirmedScheduleTable.jsx` — detail tab table + day filter.
- **New:** `src/features/dashboard/components/DayScheduleBars.jsx` — the two dashboard panels.
- **Modify:** `src/features/dashboard/components/Dashboard.jsx` — insert the new row and render the new detail view.
- **Modify:** `src/app/App.jsx` — tab id, day filter state, open/close wiring.
- **Modify:** `src/styles/global.css` — panel, bar, filter, and table styles, plus responsive rules.
- **Test:** extend `scripts/schedule-regression.test.mjs` or add a focused dashboard schedule test.
- **Docs:** update `NEXT_STEPS.md` and `README.md` after implementation.

## Styling and responsive behavior

- Reuse existing dashboard card, bar-track, and section-heading patterns.
- Desktop: two equal panels side by side.
- Phone: stack panels; keep row heights compact.
- Detail tab table:
  - Sticky header.
  - First column stays readable; long time strings wrap.
  - Horizontal scroll only if needed.
- Day filter uses a segmented button row on desktop and wraps on phone.
- Respect existing compact phone workflow.

## Edge cases

- Zero confirmed barangays: panels show an empty state; tab shows no rows.
- Barangay with no recorded days: appears in `All days` but not in any day filter.
- Day-only entries with no time: show `No time recorded`.
- Multiple times on the same day: join unique values.
- Duplicate schedule rows across sites: deduplicated.
- Removed pins: excluded.
- `Everyday` schedules: included on all 7 days and labeled.
- Data changes while the tab is open: table recomputes from current review state.

## Accessibility

- Day rows are real `<button>` elements with accessible labels such as “Monday, 28 confirmed barangays with dumping”.
- Day filter uses buttons with `aria-pressed`.
- Table uses proper table semantics with column headers.
- Keyboard focus returns sensibly after opening/closing the tab.
- Empty states remain readable by screen readers.

## Testing and verification

1. Unit-test the day parser:
   - `Everyday`, `Daily`, `MWF`, `TTH`, `Thursday and Friday`, arrays, unknown values, blanks.
2. Unit-test row building:
   - Pins + firing lines both count.
   - Removed pins excluded.
   - A barangay counts once per day.
   - Dumping and collection remain separate.
3. Unit-test totals and filtering against a small fixture.
4. Compare against the 54-confirmed workbook reference counts (28/22, 23/26, 21/22, 18/19, 12/14, 12/11, 17/9).
5. Run `npm run test:schedules` from the app folder.
6. Run `npm run build` from the app folder and report the known chunk-size warning.
7. Manually check:
   - Dashboard panels on desktop and phone widths.
   - Clicking each day bar opens the correct filter.
   - Filter changes update counts and rows.
   - All-days view shows day lists.
   - Barangay row opens the map.
   - Closing the tab returns to the dashboard.

Do not claim browser verification from a successful build alone.

## Out of scope

- No changes to the Confirmed Report tab.
- No schedule editing changes.
- No chart library or new dependency.
- No data migration, cloud sync, or PWA changes.
- No deployment, commit, or push without explicit approval.

## Acceptance criteria

- Dashboard shows two compact Mon–Sun bar panels for confirmed dumping and collection.
- Panels count confirmed barangays only, including pins and firing lines.
- Clicking a day bar opens a `Confirmed schedule` tab filtered to that day.
- The tab has an All days / Mon–Sun filter and a three-column table.
- All-days cells show day lists; day-filtered cells show that day’s times.
- Counts match the workbook when the same 54 confirmed barangays are loaded.
- Existing dashboard sections and the Confirmed Report remain unchanged.
- Tests and build pass, with verification limits reported honestly.
