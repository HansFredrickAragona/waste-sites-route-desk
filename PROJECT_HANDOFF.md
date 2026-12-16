# PROJECT HANDOFF

## Selective Barangay Sites sync — 2026-12-16

The Barangay Sites header has a **Sync / Import** button for moving part of a review between devices. **Export selected** downloads a normal review JSON with only the chosen barangays and their activity entries; **Import & merge** previews a review JSON's barangays (New / Update / Up to date) and merges ticked ones into the active workspace. A ticked matching barangay replaces its local copy (including pin/line deletions, keeping the local barangay id), new barangays are added, and all other local barangays stay untouched. Barangays with local edits newer than the import are warned about and unchecked by default. Merge writes one `Synced imported barangays` activity entry and persists through the existing `reviewRepository` path. **Add JSON** still opens files as separate workspaces. The selected-barangay **Export CSV** control was removed from the barangay map header at the owner's request. Helpers live in `src/features/json-library/services/barangaySync.js` with the dialog in `src/features/json-library/components/SyncBarangaysDialog.jsx`. Tests and build pass; real browser and two-device interaction remain unverified.

## Dashboard by-day detail sub-tabs — 2026-12-11

The by-day bar panels now carry their schedule type into the detail view. Clicking a bar in **Confirmed dumping by day** opens the **Confirmed schedule** tab with the **Dumping (Drop-off)** sub-tab active for that day; clicking a collection bar opens **Collection (Pick-up)**. **View all days** in each panel selects that panel's sub-tab. The day filter still applies.

The detail tab shows two side sub-tabs with counts for the current day, followed by the All days / Mon–Sun filter. Each sub-tab lists only confirmed barangays that have that schedule type (active pins plus firing lines, removed pins excluded) and shows **Barangay** plus the active side's time text. All days lists `day · time`; a filtered day shows deduplicated times or **No time recorded**. Empty results explain that no confirmed barangay has that schedule type on that day.

Helpers `SCHEDULE_SIDES`, `isScheduleSide`, `filterScheduleSideRows`, and `scheduleSideSummary` live in `src/features/dashboard/confirmedSchedule.js`. Side state defaults to `dumping` and resets when the tab closes. The parser remains read-only; source JSON, the schedule editor, and the Confirmed Report are unchanged. Tests and build pass; live browser interaction remains unverified.

## Dashboard confirmed schedule by day — 2026-12-08

The Barangay Sites dashboard now has two compact **Mon–Sun** panels: **Confirmed dumping by day** (drop-off) and **Confirmed collection by day** (pick-up). They count unique confirmed barangays using active site pins plus firing lines; `sourceStatus === "removed"` pins are excluded. Each barangay counts once per day per column even with multiple sites, and `Everyday`/`Daily` count every day. Both panels scale to one shared maximum. The panels sit between the most-sites/open-barangays row and Recent activity.

Clicking a day bar (or **View all days**) opens one reusable **Confirmed schedule** dashboard tab with an **All days / Mon–Sun** filter and a `Barangay · Dumping (Drop-off) · Collection (Pick-up)` table. All days lists saved entries as `day · time`; a day filter shows that day's deduplicated times. Rows open the barangay map; closing the tab resets the filter. This is a separate dashboard tab, not part of the Confirmed Report. The parser in `src/features/dashboard/confirmedSchedule.js` is deliberately separate from the editor's `scheduleDayCodes()` so expanding `Everyday` for counts never rewrites a saved schedule. Tests and build pass; live browser interaction and the workbook reference counts remain unverified.

## Outreach tracker Phase 2 migration — Vue + PHP — 2026-12-08

**Decision (owner-approved 2026-12-08):** the outreach tracker moves to **Vue 3 + Vite** with a **plain PHP 8 + PDO** API, **SQLite locally**, and a **Postgres-compatible schema** for later. This supersedes the earlier React + Laravel target in `contact_barangays/outreach-tracker/PHASE_2_MIGRATION_PLAN.md`. Laravel was dropped only to hit the owner's 30-minute target; the PHP API is thin enough to move behind Laravel later. The vanilla tracker in `contact_barangays/outreach-tracker/` stays runnable and unchanged as the fallback.

The API lives in `contact_barangays/api/outreach-tracker/` (sibling, not inside the vanilla app). It bootstraps the schema on first request, seeds from the existing CSVs, and chooses `schema.sqlite.sql` or `schema.postgres.sql` from `DB_DRIVER`. The live SQLite file at `storage/outreach.sqlite` is gitignored along with `.env`; only schema, seed, code, and README are committed. Seeded state: 128 barangays, 69 meetings.

The Vue client in `contact_barangays/outreach-tracker-vue/` currently ports only the **Meetings** board (counts, search, status filter, three lanes, create/edit/delete, status change, drag-and-drop). Barangays, Dashboard, imports, exports, templates, and the merge UI remain in the vanilla app. `npm run build` passes with no chunk warning; HTTP endpoints and the Vite `/api` proxy were checked. Real browser interaction and the Postgres runtime are unverified.

## Dashboard bottom-card height stretch — 2026-12-05

On desktop the two bottom Dashboard cards (**Barangay outreach status** and **Meetings per day**) stretch to the bottom of the viewport with a 1px gap. `#dashboard-panel` fills the workspace as a grid with rows `auto auto minmax(min-content, 1fr)`; both cards stretch, the outreach bars stay top-aligned, and the daily-meeting list grows and scrolls. The workspace bottom padding drops to 1px while the dashboard is visible. The layout uses `min-content` as the chart-row floor, so short windows and phones flow/scroll instead of collapsing the daily list.

## Dashboard outreach status bars — 2026-12-05

The Barangay outreach status chart now uses four horizontal stacked bars (Emailed, Texted, Replied by text, Has meeting) instead of concentric rings, so all four share one width scale and match the Meetings per day bars. Each row shows its label, exact Yes/Not-marked counts, and a full-width bar with the Yes share in its status colour over a neutral track; the checkboxes still toggle rows. This supersedes the earlier concentric-ring description.

The status cards beside it also changed after this entry: the four separate pies described below were consolidated into three doughnut cards (two-layer **Email** and **Text**, plus a **Meeting** doughnut), and the outreach card frame was removed so the bars span the column. The KPI cards and **Meetings per day** chart keep their own sections.

## Dashboard four status pies — 2026-12-05

**Superseded 2026-12-05 by the three-doughnut layout described above.** The Dashboard's single meeting-status pie was replaced by four pies under "Barangays by status": **Email** (Emailed / Not emailed), **Text** (Texted / Not texted), **Reply by text** (Replied / Not replied), and **Movement** (Complete / Scheduled / Not set / No meeting). Every pie counts each roster barangay once; the flag pies read `Email sent`, `isTextSent`, and `isreplied`, while the movement pie keeps the Complete > Scheduled > Not set priority. A shared `renderPie()` helper drove all four, with a 2x2 grid on desktop and a single column on phones. The outreach-ring chart and Meeting totals were unchanged at the time; the rings were later replaced by horizontal bars.

## Manual dashboard refresh — 2026-12-05

The outreach tracker Dashboard no longer polls. The former 10-second `setInterval` and the `visibilitychange` auto-refresh were removed. The Dashboard loads `/api/state` when opened and then refreshes only through a new **Refresh** button in the Dashboard header; the button is disabled while a request is in flight and the status pill reads "Updated · Last checked …". The guard that prevents a stale response from overwriting a newer save or interrupting an open editor remains. README and `UI_SPEC.md` were updated to match. No data, CSV, endpoint, or export behavior changed.

## Jira-inspired Kanban UI and drag-and-drop — 2026-12-05

The separate outreach tracker (`contact_barangays/outreach-tracker/`) now uses a Jira-inspired shell and Kanban board while preserving `server.py`, CSV schemas, API endpoints/payloads, calculations, filters, and exports. A unified sticky `.topbar` holds branding, workspace label, `Export as`, and `Import CSV`; a sticky 240px desktop `.sidebar` holds the project summary, `WORKSPACE` ARIA tabs (**Dashboard**, **Meetings**, **Barangays**), a reserved `MANAGEMENT` placeholder, and the local-storage footer (collapsing to the horizontal tab bar at `<=800px`). On desktop (`>=801px`), Meetings lanes scroll independently to prevent vertical deadspace, cards use a compact header + metadata layout, and cards can be dragged between **Scheduled**, **Complete**, and **Not set** (persisting via `POST /api/meeting`, or opening `editMeeting` with `Meeting date` focused when an undated **Not set** card is dragged to **Scheduled** or **Complete**). Dashboard chart panels and the Barangays table (sticky header + horizontal scroll container on desktop) follow the same visual system.

## Jira-style sidebar shell — 2026-12-05

The outreach tracker now uses a Jira-like app shell: a left sidebar holds the brand and the **Dashboard / Meetings / Barangays** navigation (with icons), and the main column holds the workspace (the Meetings swim-lane board, the Barangays roster, or the Dashboard). Desktop uses a sticky 210px sidebar; at ≤800px the sidebar collapses into the existing horizontal tab bar. The nav order was changed to Dashboard, Meetings, Barangays and the `tabs` array in `app.js` was updated to match so keyboard arrow navigation stays consistent. The default view remains Meetings. This is layout/navigation only; CSV data, server endpoints, filters, and exports are unchanged.

## Meetings board layout — 2026-12-05

The separate outreach tracker (`contact_barangays/outreach-tracker/`) now presents **Meetings** as a three-lane board instead of a row table. Lanes are **Scheduled** (yellow cards), **Complete** (green), and **Not set** (grey); cards show barangay, meeting date, day, time, and remark and do not repeat the lane's status. This is presentation only: the CSV schema, server endpoints, filters, merge/delete/edit actions, status changes (now via Edit or the card menu's Mark complete/Mark scheduled), and email/text/CSV selection exports are unchanged. Selecting cards still populates `meetingSelection`, so `Select all shown` and the exports operate the same way as before.

## Barangay map groups and city map bounds - 2026-12-04

Owner directed removing draft proximity clusters from the whole-barangay overview map. The map now uses three overlapping categories: **Bida Barangays** (the existing label for barangays without a draft-cluster assignment), **Confirmed**, and **Unconfirmed**. Bida barangays are also counted under Confirmed or Unconfirmed where applicable. The cluster chips/dropdown, cluster-colored markers/polygons, and cluster summary language are replaced by group equivalents (`BarangayGroupPanel`, `BarangayGroupSummaryCard`, `barangayGroups.js`). The old cluster data and components remain in the repository but are no longer used by the overview; no source records or confirmation state changed.

All Leaflet maps in the Barangay Sites app and the driver/site schedule demo are clamped to an approximate Baguio City viewport (`maxBounds`, `maxBoundsViscosity: 1`, `minZoom: 13`) so users cannot pan or zoom far outside the city. This is a viewport limit, not an official administrative boundary layer. The bounding box contains the mapped site records. The default Leaflet plus/minus zoom controls are removed; scroll/pinch zoom and recenter buttons remain. Builds and targeted tests passed; browser pan/zoom behavior is not yet verified.

## Official PSGC barangay names applied — 2026-12-02

Owner directed using the PSGC source at `https://yng-me.github.io/psgc/` to establish final barangay names, extract them to a separate JSON, and update all systems in place. The official Q3 2026 table was read from the package's bundled data and saved as **locations/data/jsons/barangays/baguio_barangays_psgc_q3_2026.json** (129 names). The mapping used is **locations/data/jsons/barangays/barangay_name_mapping.json**.

The system data contains **128** barangays. PSGC's 129th name, **Bagong Lipunan**, has no site record or outreach roster row; it is retained in the official extract but was not invented into the apps. Old `Upper Magsaysay` records were merged into `Magsaysay, Upper` because their coordinates and Site 1–3 sequence identify the same barangay. Review workspaces consequently moved from 129 to 128 barangay entries while preserving all pins and lines. The roster's missing Greenwater Village and misparsed Session Road Area rows were repaired.

Names were applied to source site JSON, review exports, schedules v2–v8 and public copies, site-index/confirmed-pin references, Barangay Sites cluster data, outreach CSVs, derived mapping/summary CSVs, and generator alias values. Original route descriptions that mention an old label were preserved as route text; barangay fields were renamed. Verification found non-name data unchanged, 670 source records preserved, 660/681 review pins and 25 lines preserved, both targeted test suites passing, and both Vite builds passing with the existing chunk advisory. Local only; no commit, push or deployment.

A first browser check exposed one expected but important gap: the Barangay Sites app showed old names because it prefers browser-local saved review state over the renamed bundled source. `reviewRepository.js` now applies the mapping on load and import, and merges entries that collapse to one name, without discarding pins, lines, notes or confirmation. This keeps existing per-device review work while bringing it onto the PSGC names. The rendered result after reload still needs the owner's confirmation.

An audit then found three correctly encoded old names that the mojibake mapping keys did not match: `Slaughter House Area (Santo Niño Slaughter)`, `Palma-Urbano (Cariño-Palma)` and `General Emilio F. Aguinaldo (Quirino‑Magsaysay, Lower)`. They remained in `swmd_map.json`, `driver_schedule.json`, `summaries/barangay_sites.csv` and the generator alias targets. All `barangay` fields now use the PSGC names; original route/area wording in the mapping audit CSVs is preserved. Tests and builds pass.

## Schedule calendar filters by assigned barangay — 2026-11-27

Owner requested finding drivers assigned to a barangay. Weekly calendar now has Barangay beside Driver, with options derived only from recorded schedule `area.barangay` labels. Both filters intersect; matching drivers and only their matching day/area assignments are displayed, with an honest count in the footer and a combined-filter empty state. No site-coordinate aliases, proximity or assumed QRT coverage establish an assignment. Original schedule data/cell-open behavior remain unchanged. Valid filter state survives map navigation in memory; changing schedules resets a now-unavailable barangay. Rendered regression verifies Camp 7's 5 assigned drivers including Eric and tests aliases/assignments without pins. Build and regressions passed with existing chunk advisory; browser interaction is pending. Local only.

## Sector lines displayed; additions choose existing confirmed pins — 2026-11-27

Owner clarified saved Barangay Sites firing lines should appear when they fall within a driver's existing sector, with line editing still in Barangay Sites. Read-only display is restored, superseding blanket line hiding. Since recorded sectors are route labels, not official boundary polygons, the implemented conservative match requires a specific line place name within an original same-barangay route label and exactly one matching driver. Whole-barangay matches, guessed areas/proximity and ambiguous matches are rejected; no geometric containment is claimed. Eric Tuesday receives Petersville's line only and keeps his original 7 stops. Saved geometry/schedules/notes remain intact; display references do not create driver assignments. Line creation/editing and dashboard line metrics remain removed.

Owner also directed removing Add bounded area and restricting Add collection pin to existing confirmed sites. The picker offers active, valid-coordinate pins with individual confirmation from the selected confirmed barangay, excluding duplicates in the cell. Only existing same-cell confirmed-barangay assignments can be selected. The App repeats eligibility checks; explicit user selection adds exactly one existing saved pin to that selected original route, preserving its ID/details. No map-click placement or free location entry is offered. This explicit per-pin action is distinct from prohibited automatic whole-barangay assignments. Existing area data and lines remain exportable; Barangay Sites is unchanged. Tests cover route preservation, actual Petersville line selection, ambiguity, picker exclusions, and rendered picker controls. Build passed with existing chunk advisory. Browser interactions remain pending. No commit/push/deployment.

## Original routes must not expand during pin updates — 2026-11-27

Owner explicitly corrected the whole-barangay-reference approach: do not assign a barangay or its full pin list to a driver. Preserve the original schedule structure and change only existing pins. The preceding “all 34 Camp 7 pins under Dacwag Eric Tuesday” behavior was an implementation error and is superseded. Eric's original Tuesday route has 7 stops (Sites 5–8 and 18–20); only those seven are updated from their matching corrected pin records.

The map model now overlays unique matches per original stop, within its barangay, using stable pin ID, `sourceNames`, current name or exact coordinates. Ambiguous matches leave the old stop unchanged. Newly created corrected pins are never assigned from barangay membership or day alone. Unconfirmed barangay stop lists are retained, superseding their earlier hiding. Earlier v7 areas with `previous_sites` are restored to that original scope in the view; these snapshot views are read-only to prevent writing through mismatched source indexes. Corrected pin schedules remain separate from the unchanged driver/day/area schedule.

Generator follows the same policy and produced separate v8 + audit; v7 remains a superseded historical draft. V8 updates 190 unique existing pin identities, retains the remaining original stops, and leaves 120 new/ambiguous corrected pins unassigned. Replacing updated sites with their `original_schedule_site` exactly reproduces all v6 records. The automatic confirmed reference asset now carries this policy; it is still a local build asset without any publication authorization. Node regression protects every driver/day/area/site count, plus Eric's exact 7 corrected stops. Python/model/render checks and build passed (existing chunk advisory); browser verification remains pending. No commit/push/deployment.

## Corrected confirmed pins are the driver map reference — 2026-11-27

Owner clarified to use existing corrected pins from the latest 50 confirmed barangays only and reported Dacwag Eric / Tuesday / Camp 7 still showing old pins. This supersedes the earlier policy showing only day-matched pins from a manually imported v7. The driver app now automatically loads `public/data/maps/confirmed_barangay_sites_nov26.json`, generated locally from the v7 review attachment without barangay contacts. For every schedule version, area pins resolve to the full corrected pin list for that confirmed barangay; old schedule/unconfirmed-barangay pins are not rendered. Driver/day route labels are preserved; these pin lists are barangay references, not inferred driver/day confirmations. All 34 Camp 7 pin IDs, coordinates and schedules are checked in Dacwag Eric's Tuesday model.

Reference pin locations/schedules are read-only in the driver map and maintained in Barangay Sites, preventing accidental writes through synthetic source indexes. Details show individual pin confirmation separately: the 50 barangays contain 300 confirmed and 10 unconfirmed pin flags; all 310 remain included as requested. Pin color still represents barangay confirmation. The source review, underlying schedule files and saved browser copies are unchanged. The latest reference attachment is carried by export. Loading errors explain missing reference data rather than using old pins silently. The earlier no-public-asset decision is superseded for local builds; nothing is deployed or authorized for publication.

Owner also directed removal of firing-line work from the driver app because Barangay Sites covers it. Add firing line, line editor/list, undefined-route mapping controls, line rendering, dashboard line metrics and review-queue line rows are removed from the active UI. Bounded-area tools and existing line JSON/history compatibility remain; no stored lines were deleted. Barangay Sites is unchanged. Model, server-rendered UI and import/export checks plus build passed (existing chunk advisory). Real browser reload/map/click appearance remains unverified. Local only, no commit/push/deployment.

## Calendar uses only barangay/QRT styles — 2026-11-27

Owner clarified calendar colors should identify only barangay areas (plain gray) and QRT (blue). Calendar entry classes no longer encode mapping status; neutral warning text/tooltips and cell confirmation checks are retained. Clicking any whitespace in a populated driver/day cell opens its existing view, as does the native keyboard-accessible cell button. Individual area names are not separate actions. Empty unassigned days stay inactive. No schedule data or map confirmation colors changed. Build/Node regression passed with existing chunk warning; real-browser appearance/click/keyboard verification remains pending. Local only.

## Driver map colors follow barangay confirmation — 2026-11-27

Owner requested removing the red/yellow/white source-status color coding in the driver schedule. Map pins and legend now use green for **Barangay confirmed** and gray for **Barangay not confirmed**. Confirmation is determined by the pin's assigned/explicit barangay membership in the imported `confirmed_site_update.barangays` snapshot, never by per-pin review, source status or driver-cell confirmation. Irisan is included among the 50 with its separate re-verification reminder. Older schedules without this attachment show not confirmed. Original status fields/editing and the driver/day confirmation toggle remain; selected/previous-route outlines and drawing handles still indicate interactions. Marker labels/tooltips and the details confirmation swatch follow the same meaning. Tests/build passed with the existing large-chunk advisory; browser verification is pending. Local only.

## Confirmed-site driver schedule v7 draft — 2026-11-27

Owner supplied `barangay_sites-review-LATEST-NOV-26.json` and explicitly requested using all 50 confirmed barangays, including Irisan, now. Irisan still needs re-verification; its input confirmation is preserved and the schedule update carries a separate reminder. This supersedes the earlier suggestion to exclude Irisan until verified.

The standard-library `build_driver_schedule_v7.py` produces a separate schedule object and audit, never overwriting an existing output. Local v7 is opened using **Add JSON**, not bundled or automatically selected: this preserves browser-uploaded version IDs and keeps private review data out of public assets. All 310 reviewed pins and 25 lines are preserved in `confirmed_site_update`; barangay contact details are excluded. The schedule app now preserves that attachment across import, edits and export and displays an assignment snapshot. Its source geometry/schedules remain a snapshot, not a live edit tracker.

Existing v6 drivers/day routes remain the assignment authority. Confirmed areas receive reviewed pins matching that barangay/day; split routes need a unique original-coordinate match. Previous pins are retained under `previous_sites`, unconfirmed areas are unchanged, and no driver cells are auto-confirmed. V7 has 159 distinct reviewed pins assigned on 196 site/day occurrences; 203 site/day rows (171 distinct pins, overlapping assigned pins for some days) and all 25 lines await driver assignment. Pending geometry is preserved but not drawn as assigned routes. Original area pickup times and unresolved fragments remain v6 reference data; pin details display reviewed pickup/drop-off schedules, purok, remarks and review notes separately.

Generator and import/export/model regressions, exact v6 restoration from previous sites, unchanged committed v6, production build and whitespace checks passed. Build has the existing >500 kB advisory. Model reports 139 existing unnamed-barangay areas and 163 coordinate occurrences absent from the original SWMD index. Real browser import, reload, map, pending-list and export/reimport flows remain unverified. No commit, push or deployment; review input and generated datasets remain private local working files.

## Confirmed Report GeoJSON preview — 2026-11-26

Following the owner's request to see JSON before confirming download, Export GeoJSON now opens a DialogShell-based preview showing the exact formatted snapshot, filename, mapped-point count and longitude/latitude order. Confirm and download uses the same stored JSON text; Cancel/close/Escape dismisses it. No export schema, feature eligibility, stored data or workbook changes. “GH JSON” was interpreted as Confirmed Report GeoJSON and that assumption was stated; the owner's yes did not explicitly distinguish GeoJSON from outreach Text JSON. Report/schedule tests passed 13/13 and build passed with the existing large-chunk advisory. Browser/mobile preview verification is pending. Local only.

## No action means no movement — 2026-11-26 (supersedes prior card definition)

Owner corrected the dashboard definition: no action means Has movement: No. The card is now Barangays with no movement and exactly follows the roster filter: no saved meeting row at any status, including Not set. Outreach flags/manual overrides do not count as movement. This supersedes the previous broader exclusion of contacted barangays. Read-only inspection of current CSVs confirms 73 without meeting movement (128 roster rows minus 55 with movement), rather than the owner's approximate 66. No records changed. Node regression and syntax passed; browser verification pending. Local only.

## Outreach dashboard card definitions — 2026-11-26

The owner confirmed the 44-versus-43 difference was valid (completed meeting rows versus completed barangays) and requested clearer cards. Top metrics now show Scheduled meetings, Completed meetings, Completed barangays and Barangays with no action. This supersedes the Emailed/Texted/Replied by text top cards; their outreach chart remains. No action requires no saved meeting row at any status and no Yes meeting/outreach flag or manual meeting override. A completed barangay has at least one completed meeting. The pie retains Complete > Scheduled > Not set precedence, counting each roster name once.

Dashboard state refreshes from local CSVs on opening and every 10 seconds while visible, plus visibility return. A Last checked/error status distinguishes freshness; polling skips open editors and discards responses after navigation/newer saves. No shared database/sync added. Regression/syntax checks passed and desktop browser verified 4 scheduled meetings, 44 completed meetings, 43 completed barangays and 43 with no action, matching saved CSVs; refresh timestamp advanced. No live data was edited. Mobile and external-edit integration remain unverified. Local only.

## Confirmed Report export menu — 2026-11-26

The Barangay Sites Confirmed Report now groups Export all (.xlsx) and Export GeoJSON under Export as, following the owner's request to consolidate its export controls. This is independent of the outreach tracker. Export scope and serialization remain unchanged; the summary retains both choices and the breakdown retains Back to Summary/Open Map. Targeted report/schedule tests passed 13/13 and build passed with existing chunk warnings. Browser/mobile menu checks remain pending. Local only.

## Unified outreach exports — 2026-11-26

Owner approved consolidating exports under Export as in the separate outreach tracker. Export all retains the full CSV-pair snapshot API and filename dialog. Text JSON and CSV for Sheets apply only to selected rows in the active Meetings/Barangay status tab and are hidden on Dashboard. Email draft stays separate; standalone Text JSON was removed. CSV selection reuses existing filters/check boxes/Select all shown and permits missing contacts. Meeting CSV contains Barangay, Meeting date, Day, Time, Status, Remark; roster CSV contains only Barangay and four contact columns. BOM, quoted fields and CRLF support spreadsheet import without changing stored values. Reporting CSVs are not tracker-import backups.

Node regressions and syntax/whitespace checks passed. Browser verified selected CSV downloads in both tabs (parsed for correct row/column counts), filter reset, roster text editor access, Dashboard visibility and Export all dialog. No snapshot was saved during verification. Desktop menu checked; mobile, Sheets and iPhone import remain pending. Local only; nothing committed, pushed or deployed.

## Personalized roster text templates — 2026-11-26

The owner requested editing one script for all personalized barangay texts using `<Barangay>`. Review barangay texts now supplies that template and Apply template to all in personalized mode. The initial script asks for availability for an online meeting to confirm collection sites/staging areas; it does not assert a scheduled meeting. Applying replaces each individual message; subsequent individual edits are exported as shown. A shared mobile receives one message with all selected barangay names. Template edits are not persisted beyond the dialog. Common-message mode remains literal, and Meetings templates are unchanged. Node regressions and syntax checks passed; real browser/mobile/download and iPhone verification remain pending. Local only.

## Outreach roster messaging — 2026-11-26

The owner approved sharing the existing messaging workflow between Meetings and Barangay status in `contact_barangays/outreach-tracker`. Both tabs now offer Email draft and Export text JSON. Shared checkbox/recipient helpers and editors preserve normalization, BCC/mobile deduplication, personalized/common text modes and the iPhone payload. Barangay status uses its search/status filters and general editable outreach wording without inferred meeting details. Normal contact editing and outreach toggles remain available outside selection mode; all roster columns remain visible during selection. Drafting/exporting does not write CSVs or set flags. Meetings retains its date filters and reminders.

Node draft/export regression, syntax and whitespace checks passed. Browser/mobile interactions, clipboard/download and iPhone import are pending. Refresh the tracker page after updating. Changes are local, without commit, push or deployment.

**Evidence labels:** VERIFIED means supported by current repository files, Git history, accessible Codex history, or checks run for this handoff. INFERRED means a reasonable reading, not a direct owner statement. UNKNOWN means the available evidence cannot settle it.

## Barangay Sites maintenance checkpoint — 2026-11-24

- The cleanup starts from `main` at `7b5ef9b` with a local GPS action simplification. This checkpoint supersedes older branch, status, and test counts below. See `NEXT_STEPS.md` for execution and verification status.
- Keep the separate driver schedule app and its SWMD site index. The byte-identical Barangay public copy has no runtime references. Keep the workbook export and its lazy ExcelJS dependency, the old service-worker cleanup, and the Maps resolver entry points for the documented hosting roots.
- Preserve imported and saved reviews, source data, schedule fields, and all current export formats. The untracked November review export is working data and stays outside commits.

## 1. Executive Summary

BAGUIO, whose Git repository is named **waste-sites-route-desk**, contains data-preparation work and small web prototypes for Baguio City waste-collection sites, schedules, and operational records. The current product focus is the Barangay Sites field-review app in **locations/demo/barangay sites demo/**. It lets the owner inspect and update collection sites on a map while gathering information in the field. It is a React/Vite/Leaflet prototype with browser-local persistence and JSON import/export; it has no account system, shared database, or automatic sync.

The repository also contains a driver-schedule/map prototype, data-generation scripts and mapping audits, a separate Nuxt/Vue recreation of BWMS screens, interview/research artifacts, and presentations. These are separate parts of the repository, not one integrated application.

The most recent commit remains **2aa4b6a**, “Fix barangay details editing.” On 2026-10-29, the selected-pin details, assigned-purok/site-status map filters, and firing-line schedules/confirmation were changed locally without a push or deployment. The current Barangay schedule regression suite passes 7/7 cases and its Vite build passes with the existing large-chunk advisory. A browser interaction check of these latest changes remains outstanding.

## 2. Project Identity

- Repository: **waste-sites-route-desk**
- Git remote: https://github.com/HansFredrickAragona/waste-sites-route-desk.git
- Checked-out branch at handoff: **main**, aligned with **origin/main**
- Latest code commit: **2aa4b6ad0d65780d303a1973138cfcf0111f8e2d**
- Deployment URL previously used for the Barangay Sites app: [waste-sites-route-desk.pages.dev](https://waste-sites-route-desk.pages.dev/)
- **VERIFIED:** README.md describes a Baguio City waste-collection project with a site/schedule map editor, a separate BWMS recreation, data, analysis, and presentations.
- **UNKNOWN:** The project’s conceptual start predates the Git history in this checkout. The first repository commit is an import on 2026-10-21, not proof that the work began that day.

## 3. Project Background

The data work starts from driver schedule spreadsheets and SWMD map exports. The repository contains the raw driver schedule, a 670-row SWMD map export, cleaned and annotated CSVs, coordinate lookups, area-mapping research, audits, and versioned schedule/site JSON. Preparation scripts make intermediate summaries and demo-ready datasets.

The two map prototypes make uncertain or incomplete assignments visible for review. Their maps and status fields are review aids; they are not evidence that an assignment has been approved by the City or GSO.

Supporting artifacts include:

- A draft GSO questionnaire for clarifying schedule-to-site assignments.
- A waste-collection optimization case analysis, a calculations file, and presentation versions.
- A standalone City Waste Reports dumping-records HTML prototype.

The case-analysis document contains planning assumptions and a recommendation to test a limited two-shift pilot before scaling. It is a research/report artifact, not an implemented software feature or confirmed City decision.

## 4. Original Vision

**VERIFIED from accessible project conversations:** The first schedule prototype was intended to help officers visualize an existing driver schedule, choose a driver/day, inspect the corresponding sites on a map, filter by driver and barangay, verify positions with street-level imagery, and edit map data directly. The owner explicitly distinguished this from building a questionnaire. Pin editing, adding/removing sites, and representing routes or “firing lines” were part of that vision.

The separate Barangay Sites demo was requested as a new folder alongside the schedule demo. The owner expected to operate it while interviewing barangay officials, including sharing the screen and updating site information together. The requested first view was a barangay list with site counts; selecting a barangay opened its map and editable pins/firing lines. The later field workflow shifted toward the owner using the same responsive tool on a phone while visiting sites.

The broader data-gathering objectives recorded in accessible conversations are:

1. Verify the collection sites monitored by each barangay.
2. Determine collection schedules, including usual time windows.
3. Record collection practices relevant to the project.

The third objective is currently captured as free text in barangay notes, site remarks, or review notes. The app does not produce a structured comparison of practices.

## 5. Current Product Vision

**VERIFIED:** The current focus is a personal field data-collection and review tool. The owner can capture a location from device GPS or place it manually, add the site’s name, purok, pickup/drop-off schedule, status, remarks, and review notes, then export a portable review JSON.

The intended working model is one responsive web app on desktop and phone, hosted over HTTPS. Work is kept in each browser’s local storage; JSON export/import is the method for moving it between browsers or devices. A shared service or multi-user editing system is not implemented.

The repository roadmap proposes later improvements to site search, duplicate/incomplete-record review, data cleanup, stable identifiers, and optional sharing or operational connections. These are roadmap ideas, not all owner-approved commitments. The documented Vue/Laravel Phase 2 is also only a plan. Do not start that migration without a current request.

## 6. Target Users

- **Primary user — VERIFIED:** the project owner, who personally reviews and collects site data.
- **Interview participants — VERIFIED:** barangay officials may review information with the owner during interviews or screen sharing.
- **Schedule prototype users — VERIFIED:** officers reviewing driver/day assignments and collection locations.
- **UNKNOWN:** No confirmed multi-user roles, City-wide rollout, access-control policy, or authentication requirements exist.

## 7. Project Objectives

Confirmed objectives for the active Barangay Sites workflow:

- Keep the barangay and site list navigable while doing field work.
- Review site positions and record corrections without silently changing the source dataset.
- Record pickup and drop-off days and usual time windows.
- Record barangay-level practices separately from site-specific remarks and interview/review notes.
- Preserve completed edits and unfinished field-session context across browser reloads in the same browser.
- Make review data portable using JSON export and import.

Confirmed objectives for the separate driver-schedule prototype:

- Inspect driver assignments by weekday and see their mapped sites on a map.
- Make unresolved, incomplete, or uncertain schedule/site mappings visible for follow-up.
- Save map and review changes as a separate exported JSON rather than overwriting bundled source schedules.

## 8. Functional Requirements

### Current Barangay Sites app

- Show a barangay directory and site counts; open a barangay-specific map/review view.
- View and create, edit, or delete site pins and firing lines.
- Capture GPS with browser permission; retain reported accuracy and capture metadata; support manual placement and coordinate/link entry.
- Edit site name, purok, coordinates, source status type, pickup/drop-off schedule, remarks, review note, and confirmation.
- Filter the barangay map markers and site list by assigned purok and site status type. Site status is separate from barangay confirmation.
- Edit a firing line's Pick-up and Drop-off day rows, optional times, review note, and Barangay confirmed flag; splitting a line clears confirmation on both new segments.
- Edit barangay name, purok list, notes, confirmation details, and review state.
- Keep an activity log, import/select/export JSON workspaces, save review copies in browser storage, and restore an active field session.
- Provide a dashboard for the selected review dataset.
- The dashboard's **Confirmed barangays** summary offers Excel and GeoJSON exports. GeoJSON includes mapped collection points in confirmed barangays with purok and barangay properties and longitude/latitude coordinates.

### Driver Schedule demo

- Show weekly schedules, driver/barangay filters, a selected-cell map, editable pins, firing lines, bounded areas, review confirmations, activity history, and versioned JSON export.
- Bundle schedule data v3 through v6; current source selects v6 for a new session.

### BWMS clone

- Recreate dashboard and record-management screens using local demonstration records. It is not connected to a live BWMS service.

## 9. Nonfunctional Requirements

- **Responsive/mobile use — VERIFIED:** the active field tool is intended to work on a phone and desktop from the same app.
- **Secure location context — VERIFIED:** browser GPS requires user permission and HTTPS or localhost. A phone using an ordinary HTTP laptop LAN address will not satisfy the secure-context requirement.
- **Internet — VERIFIED:** map tiles use OpenStreetMap and require a connection. Short-link resolution also requires an online endpoint. Embedded Google Street View requires the optional Maps JavaScript API key.
- **Data portability — VERIFIED:** use Export JSON and Add JSON to transfer review data. Browser storage is scoped to the browser, device, and hostname.
- **Offline operation — REJECTED as a product requirement:** PWA/service-worker support was removed at the owner’s request. The app does not promise offline startup or offline maps.
- **Data quality — VERIFIED:** preserve uncertain labels and missing values for review. Never turn a candidate or unknown assignment into a confirmed fact without evidence.
- **Maintainability — VERIFIED:** the owner rejected one-file “AI slop” implementations and asked for focused components and data utilities.

## 10. Business Rules

- Preserve source schedule and location data when normalizing or editing; do not mutate the imported source in place.
- Each site editor presents one Pick-up section and one Drop-off section. Each section allows multiple day rows; times are optional and entered as typed start/end times with AM/PM controls.
- Preserve all filled schedule entries when adding/removing days or saving. Empty legacy placeholders may be discarded; filled values must not be lost.
- Do not invent missing pickup/drop-off data, coordinates, barangay assignments, or route boundaries.
- Keep original area/barangay labels available. Normalize only for grouping/search where the UI needs it; do not replace source values with guessed names.
- A source site status and reviewer confirmation/change status are different concepts. In particular, a source status of “Removed” is not the same thing as a reviewer deleting a record.
- Mark a barangay/site confirmed only after the human reviewer confirms it. Low-confidence or unmapped data remains a review candidate.
- Site remarks describe a collection site; Update Barangay Details notes describe barangay-level practices; Review Notes record interview/review context.
- Delete JSON removes that workspace and its browser-saved copy from the current browser. It does not delete a source file from disk. The bundled JSON may be hidden from the selector.
- JSON files in **locations/data/jsons/barangays/output/** are project data artifacts and can be imported through Add JSON. They are not auto-loaded merely because they are in that folder; do not classify the folder as disposable build output.

## 11. UI/UX Requirements

Confirmed preferences and corrections:

- Reuse the schedule demo’s visual structure for the barangay demo, but keep features separated into readable modules.
- Use full weekday names. The owner corrected abbreviated day labels and requested the selected day text be centered horizontally and vertically.
- Schedule times are text inputs; AM/PM and day are dropdown controls. Provide Add day in each of the two schedule sections. Do not add an “Add another schedule” control or multiple pickup/drop-off section groups.
- Avoid nested/parent cards where the owner called out card overuse. Keep the site editor’s sections easy to scan, and remove helper headings/prompts when specifically requested.
- Preserve the “Barangay confirmed” toggle when removing its redundant “Site confirmation” heading. Current source includes the toggle without that separate heading.
- The checked-in Barangay README says Site remarks and Review note appear side by side on wide screens and stack on phones. This matches the current intended compact desktop/mobile layout; use current screenshots and source if the owner gives a later correction.
- Keep floating map controls within the map panel; previous stacking/scroll behavior caused problems.
- Show useful issue context and distinguish source counts from derived/selected-schedule counts. Do not present stale totals as dynamic.

The owner has repeatedly corrected implementations that did not match the screenshot or described layout. Treat exact labels, alignment, grouping, and retained controls as requirements rather than visual suggestions.

## 12. Owner Preferences

These are owner preferences supported by accessible conversations or current project instructions:

- Build a practical data-collection tool, not a questionnaire-only substitute.
- Extend existing apps and preserve working features; keep the two demos separate.
- Use small, focused components and data utilities rather than one giant source file.
- Preserve existing source files and create new versioned JSON outputs when transforming schedule data.
- Compare route/site labels carefully; keep exact names and document uncertain matches.
- Make the dashboard reflect the selected dataset and explain count scope. The current schedule dashboard still violates this in one area; see Known Bugs and Limitations.
- Keep the phone workflow simple. A responsive browser app is enough; the owner explicitly said they no longer plan to make this app a PWA.
- Give concise progress updates, inspect relevant code before changing it, and do not say a fix works based only on a file existing.
- The owner has used a confirm-before-push workflow. Do not push or deploy just because a change is buildable; get explicit authorization unless the current request already provides it.
- Ask about unresolved facts rather than fabricate. Where an answer is uncertain, explain what evidence is missing.

The swimlane reference remembered in an accessible Baguio assessment conversation is specific to swimlane/report illustrations: navy background, four horizontal lanes, vertical colored lane labels, matching process boxes, diamond decisions with YES/NO markers, and clear white arrows. Do not apply that report palette to the web apps without a separate request.

## 13. Explicit Restrictions

- Do not reintroduce PWA installation, service-worker caching, offline behavior, or PWA icons/manifest unless the owner explicitly changes direction.
- Do not overwrite original/canonical source CSVs or existing schedule/site JSON as a shortcut. Inspect generator destinations first; prefer versioned outputs.
- Do not delete files under **locations/data/jsons/barangays/output/** as cleanup without reviewing the file and owner intent. The owner previously confirmed four old review exports were intentionally removed and retained the newer Oct 27 review JSON; do not restore those deleted exports automatically.
- Do not treat the Google Maps browser API key as a secret-safe server credential. A VITE-prefixed value is available to the client; restrict it to permitted APIs/referrers.
- Do not change unresolved schedule times or low-confidence mappings into official facts.
- Do not replace the current React prototype with Vue/Laravel or add shared storage/auth without a current owner request.
- Do not assume a successful local build proves Cloudflare deployed the same commit.

## 14. Rejected Features and Approaches

| Rejected or corrected approach | Owner’s stated reason/correction | Current rule |
| --- | --- | --- |
| Questionnaire instead of an interactive schedule/map tool | The owner wanted officers to visualize schedules and update pins/routes themselves. | Keep the map review tool central; the GSO questionnaire remains a supporting draft. |
| Put the whole application in one TypeScript/JavaScript file | Owner explicitly asked to avoid “AI slop” and keep components separated. | Follow the existing feature modules and small-file structure. |
| Overwrite v3 or other source JSON when producing updated mappings | Owner requested separately versioned outputs. | Keep inputs immutable; inspect scripts before regeneration. |
| Multiple schedule groups per site or “Add another schedule” | Owner clarified there should be exactly one Pickup and one Drop-off group; users add days within a group. | Maintain two sections with multi-day rows and optional typed times. |
| Remove the confirmation switch when removing its heading | Owner corrected the agent: keep the toggle, remove only the “Site confirmation” text. | Preserve the current toggle and behavior; check the source before adjusting layout. |
| Overuse of parent/outer cards and extra helper copy | Owner explicitly asked to remove parent cards and named prompts/headings that crowded the form. | Prefer a compact editor; remove only the specifically requested copy. |
| PWA as a prerequisite for phone use or session retention | The owner asked why PWA was needed when the app already worked on a phone, then explicitly said they no longer planned to make it a PWA. | Use the deployed HTTPS browser app. Save the field workspace locally; do not re-add PWA features. |
| Cookies, heartbeat requests, or a laptop server to preserve the field session | The problem was page/tab reload and lost unfinished screen state, not an app login timeout. | Persist the workspace in local storage. Cloud sync is a separate unapproved future option. |
| Treat the JSON output folder as unrelated disposable output | The owner clarified those JSONs factor into the app; Add JSON imports review exports. | Preserve remaining review data files and distinguish manual import from auto-bundling. |
| Hard-code dashboard counts while presenting the dashboard as schedule-driven | The owner called the data static and requested it update with the selected JSON. | Derive metrics from active data or label fixed reference values clearly. Current schedule summary still needs follow-up. |
| Vague-area dashboard card/filter in the schedule demo | The owner later asked to remove that feature. | It is removed in current source; do not reintroduce without request. |

Earlier turns included both “beside each other” and “not beside each other” wording for the remarks/note layout. The later checked-in README/source describes side-by-side on wide screens and stacking on phones. If the owner revisits this detail, use the newest direct instruction or screenshot.

## 15. Technology Stack

| Area | Current stack |
| --- | --- |
| Barangay Sites app | React 19, Vite 8, Leaflet 1.9, React Leaflet 5; JavaScript/JSX and CSS |
| Driver Schedule app | React 19, Vite 8, Leaflet/React Leaflet from the shared locations/demo install |
| BWMS clone | Nuxt 3 and Vue 3; TypeScript data/config modules and Vue SFCs |
| Data preparation | Python 3.12 scripts using pandas and numpy where required; several JSON generators use Python standard libraries |
| Data storage for active apps | JSON files plus browser localStorage; no database/ORM |
| Map services | OpenStreetMap tiles; optional Google Maps JavaScript API for embedded Street View; Google Maps links and coordinate parsing |
| Deployment | Barangay app documented for Cloudflare Pages with a Pages Function; no checked-in Pages configuration file |
| Tests | Node built-in test runner for barangay schedule normalization/edit preservation |

The shared map demos are installed from **locations/demo/package.json** and its lockfile. The BWMS clone has its own package and lockfile. The repository root has no package.json.

## 16. Repository Structure

| Path | Purpose |
| --- | --- |
| README.md | Repository overview, run instructions, links to primary demo docs |
| AGENTS.md | Persistent operating instructions for future agents; added by this handoff |
| PROJECT_HANDOFF.md | Comprehensive project facts, history, constraints, and evidence |
| NEXT_STEPS.md | Operational continuation state and suggested next work |
| HANDOFF.md | Older root handoff notes; current app details are superseded by this file |
| ROADMAP.md | Personal field-collection product direction and stages |
| locations/data/csvs/raw/ | Source schedule, driver metadata, and SWMD map exports |
| locations/data/csvs/cleaned/, summaries/, mapping/ | Prepared tables, summary outputs, mapping research, and audits |
| locations/data/jsons/schedules/ | Canonical legacy and versioned driver schedule JSON, including v6 |
| locations/data/jsons/barangays/ | Raw/generated barangay site JSON and review exports |
| locations/scripts/data_preparation/ | CSV cleaning and summary generation |
| locations/scripts/json_generation/ | Schedule/site JSON and mapping audit generators |
| locations/demo/site schedule demo/ | Separate driver schedule/map prototype; has its own public data copies |
| locations/demo/barangay sites demo/ | Active personal field-review app |
| locations/demo/functions/ | Cloudflare Pages function wrapper used with locations/demo as the Pages root |
| functions/ | Root-level Pages Function wrapper for alternative project-root deployment layouts |
| bwms-clone/ | Separate Nuxt/Vue BWMS screen recreation with local demo data |
| locations/questionnaire/ | Draft GSO schedule/site mapping questionnaire |
| output/ | Presentation output and standalone dumping-records prototype |
| Waste_Collection_Optimization_Case_Analysis.docx, presentations, calculation artifact | Supporting analysis and communications, separate from app runtime |

Important current Barangay app files:

- Composition: [App.jsx](<locations/demo/barangay sites demo/src/app/App.jsx>)
- Review controller/state: [useBarangayReviewController.js](<locations/demo/barangay sites demo/src/features/barangay-review/hooks/useBarangayReviewController.js>)
- Pin and firing-line actions: [createMapEditingActions.js](<locations/demo/barangay sites demo/src/features/barangay-review/actions/createMapEditingActions.js>)
- Barangay-level actions: [createBarangayDetailsActions.js](<locations/demo/barangay sites demo/src/features/barangay-review/actions/createBarangayDetailsActions.js>)
- JSON import/export and persistence: [reviewRepository.js](<locations/demo/barangay sites demo/src/features/json-library/services/reviewRepository.js>) and [createJsonLibraryActions.js](<locations/demo/barangay sites demo/src/features/json-library/actions/createJsonLibraryActions.js>)
- Map/editor UI: [features/barangay-review/components](<locations/demo/barangay sites demo/src/features/barangay-review/components/>)
- Main style sheet: [global.css](<locations/demo/barangay sites demo/src/styles/global.css>)

## 17. System Architecture

### Barangay Sites app

Vite starts the React entry at **src/main.jsx**, which invokes a one-time cleanup for old PWA service workers/caches left by earlier versions. **src/app/App.jsx** composes the page and connects the review controller to feature components. The barangay-review feature owns map state, pin and line drafts, editing actions, and GPS handling. The json-library feature loads the bundled JSON, accepts uploaded arrays/review exports, stores each active workspace separately in localStorage, and downloads exports. Leaflet renders map tiles, pins, and firing-line geometry.

The input dataset is bundled from **locations/data/jsons/barangays/barangay_sites_v2.json**. Editing does not write to that input path. Saved review copies and the active workspace are in browser storage; export is the portable artifact.

### Driver Schedule demo

This is another React/Vite/Leaflet app. Its public folder has separate copies of schedules v3–v6 and map/site-index data. The app selects v6 for a new session, supports imported JSON schedules, local working copies, map editing, and versioned export. The data:refresh script rebuilds its SWMD-derived site index and v3 comparison reports; it is not the schedule generator.

### BWMS clone

Nuxt pages and shared Vue components render local demonstration screens. Page configurations and sample records are under **bwms-clone/data/**; composables handle local filtering and record interactions. It has no BWMS service API, auth backend, persistent database, or connection to the locations datasets.

### Data pipeline

Python scripts under **locations/scripts/** transform source CSVs into cleaned data, summaries, JSON versions, and mapping audits. Inspect each script’s input/output paths before running it: some scripts rewrite canonical generated data files.

## 18. Database and Data Models

There is no database in the current apps.

### Source barangay site JSON

The generator writes a list of site records. Each record includes:

- site_name
- barangay.name and barangay.purok
- schedule, with pickup/drop-off day/time values
- location.latitude, location.longitude, and location.google_maps_url
- status.type and status.last_updated
- remarks
- review.is_brgy_confirmed, change_status, last_reviewed, and change_history

See [barangay_sites_format.json](<locations/data/jsons/examples/barangay_sites_format.json>) and [generate_barangay_sites_json.py](<locations/scripts/json_generation/generate_barangay_sites_json.py>).

### Runtime review workspace

**reviewRepository.js** converts site records into schemaVersion 1 review state containing barangays, pins, firing lines, review flags, JSON source metadata, and activity log. It preserves source fields while holding editable/review fields separately. This runtime object is not the same as the original source array.

Persistent localStorage items include per-JSON review data, the JSON library/selector, the selected JSON, bundled visibility, and per-JSON workspace-session state. Storage is origin-specific and device/browser-specific; there is no cross-device merge.

### Driver schedule data

Canonical schedules are under **locations/data/jsons/schedules/**; the schedule demo also bundles copies under its **public/data/schedules/**. v3/v4/v5/v6 have different shapes. v6 adds driver metadata and annotated site information. Do not assume all versions share one schema; consult each builder and schedule-app normalization code.

### Reviewed output data

The tracked review export **locations/data/jsons/barangays/output/oct-27-2026-bk_Cent-Irs-Dom_Mir.json** is a review workspace, not a compiled asset. It records a 670-row source count, 129 barangays, and 660 runtime pins. The app can import it via Add JSON. Keep it intact unless the owner asks otherwise.

## 19. APIs and Integrations

- Barangay app local endpoint: POST **/api/resolve-google-maps-link** accepts JSON containing a shortened Maps URL and returns parsed latitude/longitude.
- Local development uses Vite middleware in the Barangay demo’s **vite.config.js**.
- Cloudflare Pages uses **locations/demo/functions/api/resolve-google-maps-link.js**, which delegates to the shared resolver. Wrappers also exist at **locations/demo/functions/** and the repository root for alternate Pages roots.
- The resolver only starts with HTTPS links from maps.app.goo.gl or goo.gl, checks each redirect remains on Google-owned HTTPS hosts, limits body size and redirect depth, and times out requests. It is needed because a static client cannot expand a short URL. The stable deployed path must receive the Pages Function; a static-only upload does not provide it.
- OpenStreetMap provides map tiles. Tile availability/requests need internet; attribution is shown.
- Embedded Google Street View uses optional VITE_GOOGLE_MAPS_API_KEY. If configured, restrict the browser key to intended website referrers and Maps JavaScript API.
- No authentication, app API for site CRUD, cloud sync, analytics, or remote data service exists.
- Cloudflare Pages is the documented Barangay app host. The stable URL used in conversation is https://waste-sites-route-desk.pages.dev/. Latest production deployment SHA was not independently checked during this handoff.

## 20. Core Business Logic

- The site generator reads the annotated SWMD CSV and emits barangay_sites_v2.json; it keeps schedule phrases visible, stores missing coordinates as missing, and seeds review confirmation false.
- buildInitialReview groups records by barangay, converts valid coordinates to numbers, retains raw source information, and creates runtime pin IDs.
- normalizeSiteSchedule merges old schedule group shapes into one pickup and one drop-off list; scheduleWithoutDates serializes day/time rows. Regression tests assert source schedules survive editing and JSON round trips.
- Pin and line changes are drafts until saved. Map edits produce review/activity history.
- Device GPS is accessed from the browser, first using precise mode and falling back to a faster, less precise location option. Accuracy is shown for human review.
- The field workspace is serialized as it changes, so a reload can restore the page, selection, map view, editor drafts, and pasted Maps link text. Reset session clears that active workspace but keeps saved review data.
- Schedule dashboard metrics are partly computed from the active schedule and map edits, but area coverage and weekday summary counts are still imported as fixed constants from **src/data/dashboardSummary.js**.

## 21. Development History

Git history begins with the import commit on 2026-10-21. It preserves the following sequence:

| Date | Milestone | Evidence |
| --- | --- | --- |
| 2026-10-21 | Repository imported; the two location demos separated and v6 schedule data added. | 099fed9, 9f0110b |
| 2026-10-21 to 2026-10-22 | Driver schedule dashboard details and the Barangay review prototype/GPS/mobile UI were added. | ce71be0, ec25622, 5dbdf40, e471b61 |
| 2026-10-23 | Schedule dashboard/export dialogs and site editing/confirmation improved; Barangay app refactored from a large App.jsx into feature modules. | af962c0, 7a03916, e818977 |
| 2026-10-23 | Pin editor, map placement, schedule fields, and day display refined. | 7269830, a69e595, 5935ea0 |
| 2026-10-26 | Review tracking metadata and persistent field sessions added. A PWA and Phase 2 migration plan were also committed. | 55e0edd, 734a0cf, 2c1e7be |
| 2026-10-26 | Schedule editing and GPS fallback expanded; regression checks added to protect schedule entries. | 62a3f43, 6eb0507 |
| 2026-10-27 | Owner rejected PWA direction; PWA runtime/manifest/install assets were removed. Cloudflare Pages short Maps-link resolver support was added. | f1a383f and accessible “Fix barangay and firing line editing” history |
| 2026-10-27 | Barangay-details inputs fixed by passing the missing draft setter into the dialog. | 2aa4b6a |

Do not use this chronological summary as a substitute for checking current source. Git history starts after much of the analysis work and does not contain all earlier sessions.

## 22. Major Technical Decisions

| Decision | Context and reason supported by evidence | Status |
| --- | --- | --- |
| Keep separate schedule and barangay demos | The owner requested a dedicated Barangay Sites project without replacing the schedule demo. | Current and applicable |
| Keep canonical JSON read-only from the UI; export review copies | Owner repeatedly asked to preserve original files and create versioned outputs. The apps use browser working copies and export. | Current and applicable |
| Use browser storage for single-user persistence | The owner wanted to resume field work on the same phone; a server heartbeat/cookie was not the solution to tab reloads. | Current; separate devices do not sync |
| Remove PWA support | Owner explicitly said they do not plan to make the app a PWA. | Current prohibition |
| Add server-side short-link resolver for production | A phone Maps link worked through a local resolver but production static hosting returned HTTP 405. A Pages Function was added. | Current code; production deployment must include function |
| Keep Barangay app modular | Large prototype file was refactored into feature folders and owner explicitly rejected monolithic code. | Current and applicable |
| Plan, but do not implement, Vue/Laravel/data-server Phase 2 | A separate migration plan exists to add DB-backed multi-client behavior while leaving the React app intact. No database choice or auth decision is made. | Planned only |

## 23. Mistakes and Corrections

| Problem | Correction and resolution | Status/lesson |
| --- | --- | --- |
| Barangay and firing-line form controls accepted clicks but not typed edits because setter callbacks were not passed/destructured through component props. | Setters were wired in the app; the later barangay-details bug was a missing setBarangayDetailsDraft destructure in ReviewDialogs.jsx, fixed in 2aa4b6a. The latest build succeeded. | Resolved in code; no visual production verification was performed in this handoff. Check callback wiring through every component boundary. |
| Schedule editor created confusing multiple schedule groups and risked dropping existing days when editing. | Owner specified exactly one pickup/drop-off section and multiple day rows. Normalization/serialization was corrected and six regression tests now cover merging and round-trip preservation. | Resolved and covered by current tests. |
| Early site editor layout added nested cards, helper text, or wrong grouping. | Owner asked to remove parent cards/extra prompts, correct spacing, keep only useful controls, and retain the confirmation toggle while removing its heading. | Current source/README reflect the latest compact form; follow the newest screenshot/instruction if revisited. |
| Assistant initially implied a PWA or server heartbeat was needed to preserve phone sessions. | Owner clarified that the app worked on phone and explicitly rejected PWA. Session persistence was implemented in browser localStorage; PWA features were later removed. | Resolved; do not reintroduce PWA or confuse this with auth. |
| Old review JSON exports were first called unrelated/unneeded. | Owner clarified output JSON files are used by the app; Add JSON imports review exports. The user separately confirmed deletion of four old exports was intentional. | Keep the current Oct 27 review JSON; do not restore intentionally deleted exports or indiscriminately clear this folder. |
| Dashboard once used values that looked dynamic but were fixed. | Owner requested that the dashboard reflect the selected JSON. Most schedule counts are derived, but areaCoverageSummary and dailyAreaSummary remain hard-coded today. | Partially unresolved; fix only when schedule-demo work is requested. |
| A hash-based Pages URL was initially interpreted as preview-only. | The owner shared a Cloudflare dashboard screenshot confirming production branch main at f1a383f; later commit 2aa4b6a was pushed. | Do not infer production status from hostname shape alone; check the dashboard or deployment record. |

## 24. Lessons Learned

- A local build proves bundling, not that every field works in the browser or that Cloudflare deployed a Pages Function.
- Controlled text inputs can look editable while failing if a state setter is missing from an intermediate component’s action props.
- Preserve the schedule’s full day/time entries through normalization, add/remove, save, export, and import; the regression suite is designed around this.
- Scope claims in dashboards. City reference count, schedule count, area labels, unique coordinates, and row counts are not interchangeable.
- Keep source statuses, review statuses, and human confirmation separate.
- Phone field work must be saved continuously because mobile browsers can suspend/reload tabs. The same-origin browser store does not sync to another device or hostname.
- The owner gives specific corrections when visual output diverges. Re-check the screenshot and actual source before making another interpretive pass.

## 25. Feature Inventory

| Feature | Status | Purpose/current behavior | Files and remaining limitations |
| --- | --- | --- | --- |
| Barangay directory and summary dashboard | COMPLETED | Browse barangays and review summary/confirmation/activity data from selected JSON. | features/barangays/ and features/dashboard/; no structured report comparing practices. |
| Site map and pin CRUD | COMPLETED | Inspect/edit/create/delete site pins and details. | features/barangay-review/; confirm UI behavior manually for high-impact changes. |
| Firing-line editing | COMPLETED | Draw/edit route nodes, change names/notes, use coordinate or Maps links, and delete with confirmation. | FiringLinesCard.jsx, MapView.jsx, controller/actions; map UI needs normal browser QA. |
| GPS field capture | COMPLETED | Create pin at browser location, preserve accuracy/capture data, and recenter map. | Requires permission and HTTPS/localhost; reported precision is not a guarantee of exact placement. |
| Pickup/drop-off form | COMPLETED | One section per type, multiple days, optional typed time range, AM/PM controls. | ScheduleDayField.jsx, ScheduleTimeRangeField.jsx, pinFormHelpers.js; 6 regression tests pass. |
| Barangay name/purok/notes editing | COMPLETED | Update barangay-level details. | Last setter wiring fix is 2aa4b6a; manually verify the hosted app if this exact path matters. |
| Browser JSON workspaces, import/export | COMPLETED | Import raw arrays/review exports, separate each browser-local workspace, export changes. | No automatic device/cloud sync. The barangay output folder is an import source, not an auto-loader. |
| Activity/review history and field-session restore | COMPLETED | Keep review edits/history and resume page/map/drafts after reload on the same origin. | Browser-local only; export before clearing site data or changing browser/origin. |
| Barangay map filters | PARTIALLY IMPLEMENTED | UI has Purok, Site status, and Review selectors. | Currently disabled visual placeholders; do not claim filtering works. |
| Embedded Street View | PARTIALLY IMPLEMENTED | In-app panorama editor can help refine locations. | Needs a restricted Google Maps JavaScript API key and coverage varies; links/manual coordinates work without it. |
| Short Google Maps link resolver | COMPLETED in source | Expands Maps phone share links through local Vite/Cloudflare Pages endpoint. | Latest production deployment including the function is UNKNOWN in this handoff. |
| Driver schedule/map demo | COMPLETED as prototype | Weekly schedule, v6 default, map editing, status/driver metadata, JSON import/export. | Separate from Barangay app; no database. |
| Schedule dashboard area coverage totals | PARTIALLY IMPLEMENTED | Coverage panel shows counts/daily values from fixed summary constants. | Conflicts with owner’s request for selected-JSON-driven values; values can be stale. |
| BWMS screen recreation | COMPLETED as demo | Nuxt/Vue mock screens with local in-memory records and CRUD/filter/export interactions. | No live BWMS integration or durable database; login route is not app authentication. |
| Schedule/site mapping pipeline | PARTIALLY IMPLEMENTED | Generates versioned datasets, map indices, and audits; unresolved areas remain for human review. | Continue from audit/research files; do not guess route assignments. |
| PWA/offline installation | REJECTED | PWA support was added historically and then removed. | Only legacy-service-worker cleanup remains; never treat this as an active requirement. |
| Vue/Laravel backend migration | PLANNED | Separate Phase 2 document proposes a DB-backed client/server version. | Not implemented; DB/auth choices and user authorization are absent. |

## 26. Current Implementation Status

- **Completed and verified in this checkout:** schedule editing logic is covered by six passing tests; the three web apps produce production builds; current source has the latest barangay details setter fix.
- **Completed in code but not browser/production verified here:** latest Barangay form behavior, the Pages Function on the deployed hostname, GPS capture on the owner’s phone, Maps share links on production, and session restoration in a live phone browser.
- **Partially implemented:** disabled map filters; optional Street View; schedule dashboard area counts that are static.
- **No active coding task is recorded after the latest bug fix.** The current request is account-migration handoff documentation.
- **Current Git state before handoff edits:** main at 2aa4b6a, in sync with origin/main, clean.
- **Deployment status:** prior conversations indicate Cloudflare Pages production was configured for main and the owner pushed the latest code. The exact current production SHA was not checked as part of this handoff; verify it before promising that a given fix is live.

## 27. Known Bugs and Limitations

No unresolved user-reported bug after the final barangay-details setter fix is visible in accessible history. That is not proof the application has no bugs.

Known limitations:

- The Barangay map filter controls are disabled placeholders.
- locations/demo/site schedule demo/src/data/dashboardSummary.js hard-codes area and daily summary counts. The owner previously asked for the dashboard to follow the active JSON.
- Local storage is subject to per-origin/browser/device scope and browser storage limits; no sync exists.
- The Pages Function is required for short Maps share links in production.
- Vite builds warn that the minified JavaScript chunk is over 500 kB.
- Embedded Street View depends on a valid, restricted API key and available coverage.
- Some source sites have no coordinates. The current bundled source has 670 rows across 129 barangays and 7 records without coordinates.
- Schedule/mapping records remain uncertain in places. The old data handoff and audit files retain unresolved mapping details.
- The schedule demo README and root README still say v5 is default and describe only v3–v5, while current source bundles v3–v6 and selects v6. Treat current code as authoritative; this documentation drift is a known follow-up.

## 28. Technical Debt

- Derive remaining schedule dashboard area/daily summary counts from the selected schedule and map features or label them clearly as fixed reference values.
- Update stale schedule-version instructions in README.md, locations/README.md, and locations/demo/site schedule demo/README.md during a future documentation task.
- Add browser-level coverage for editable text fields, local session restoration, import/export, GPS fallback, and the production Maps resolver if/when test work is requested.
- Investigate Vite bundle splitting only if load performance becomes a problem; do not refactor only to suppress an advisory.
- No database, durable server-side backup, access control, or conflict resolution exists. The Phase 2 plan describes a possible architecture but leaves important choices open.
- Confirm whether the duplicate root/demo Pages Function wrappers are still needed after the Cloudflare Pages root is stable; do not remove them without verifying deployment settings.

## 29. Pending Features

### Owner-confirmed or documented next work

- The owner expected to review the prototype manually on a phone after deployment. The accessible history does not confirm whether that review has been completed.
- Schedule dashboard data-driven area totals are a previously requested behavior that remains incomplete in current source.

### Roadmap proposals, not confirmed commitments

- Improve search and detection of incomplete/duplicate site records.
- Add useful filters for purok, schedule, status, and follow-up.
- Improve review cleanup and portability.
- Consider stable IDs or shared storage/connections only when the dataset and workflow are ready.
- Phase 2 Vue/Laravel/database migration.

For any new implementation, acceptance should be written against the actual workflow and sample data. Do not infer City or barangay approval from a build or local editing behavior.

## 30. Deployment and Infrastructure

### Barangay Sites app

The deployment guide specifies Cloudflare Pages with:

- Root directory: locations/demo
- Build command: npm run build:barangay-sites
- Output directory: barangay sites demo/dist
- Pages Function: locations/demo/functions/api/resolve-google-maps-link.js

Deploy through the connected Git repository or Wrangler so the Pages Function accompanies the static app. A static folder upload alone does not create the API endpoint. The stable URL used in conversation is https://waste-sites-route-desk.pages.dev/.

The app needs HTTPS for GPS. It uses no login or server-side data store; each browser keeps its own review copy. The last live deployment SHA is UNKNOWN as of this handoff.

### Local development

Requires Node.js 20.19+ or 22.12+ and npm. From repository root:

~~~powershell
cd "locations/demo"
npm install
cd "barangay sites demo"
npm run dev
~~~

The schedule demo uses the same shared install. See [locations/demo/README.md](<locations/demo/README.md>).

For the BWMS clone, run from its directory:

~~~powershell
cd bwms-clone
npm ci
npm run dev
~~~

Open the URL printed by Vite/Nuxt. Vite binds to loopback by default; for phone GPS testing, prefer the hosted HTTPS URL. .env.example documents the optional Google API key. Never commit a real .env file or credential.

## 31. Testing and Validation

Current test infrastructure:

- From locations/demo/barangay sites demo/, run npm run test:schedules.
- The test file is scripts/schedule-regression.test.mjs; it tests normalization, preservation of multiple days and typed time input, and all 670 source rows surviving save/export/reimport.
- Each web app has npm run build; the shared locations package offers npm run build:site-schedule and npm run build:barangay-sites.
- The root has no unified test runner. BWMS has a build but no dedicated automated test script.

Checks completed for this handoff on 2026-10-28:

- Barangay schedule regression suite: 6 passed, 0 failed.
- Barangay Sites production build: passed; Vite large-chunk advisory.
- Driver Schedule production build: passed; Vite large-chunk advisory.
- BWMS Nuxt production build: passed; emitted a Vue package-resolution deprecation warning.
- Source dataset count check: 670 rows, 129 barangays, 7 missing coordinate pairs.
- Review export check: Oct 27 file parses and contains 129 barangays and 660 runtime pins, with sourceRowCount 670.
- Git status and source file references inspected.

No phone browser/manual interaction test, Cloudflare dashboard check, or live production SHA check was performed for this handoff.

## 32. Development Workflow

1. Read AGENTS.md, this file, and NEXT_STEPS.md.
2. Check git status --short, branch, and current commit before touching anything.
3. Read relevant local docs and current source. Inspect current UI if the owner provides a screenshot.
4. State assumptions and preserve unrelated edits/data. Keep code modular and follow existing patterns.
5. Make the smallest change that solves the requested behavior. Do not introduce a migration or dependency without need.
6. Run targeted existing tests/builds when the user asks for implementation verification; report warnings and limits.
7. Update continuation/handoff docs after substantial work.
8. Before a commit/push/deploy, check exactly what will be published and obtain explicit owner authorization unless that authorization is already clear in the current request.
9. Report actual changed files, validation results, unresolved risks, and whether the change is only local or deployed.

## 33. Unresolved Questions

- Has the owner completed the requested phone review of the latest deployed Barangay app?
- Does Cloudflare production currently serve commit 2aa4b6a and the Pages Function?
- Should schedule dashboard area totals be fixed now, and what data source is the authority for intended reference totals?
- The owner specified assigned-purok and site-status filters on 2026-10-29; these are implemented locally. Any additional filter semantics remain unspecified.
- Is remote shared storage or multi-user collaboration desired? Current owner preference is personal field use; no backend authorization has been specified.
- If Phase 2 proceeds, which database, deployment target, authentication/authorization model, and import conflict rules should it use?
- Is the remembered swimlane visual specification intended only for the report, or for future diagrams too? It should not be applied to the app theme without direction.

## 34. Future Roadmap

ROADMAP.md orders product work as:

1. Fast phone field capture — implemented in the prototype; manual phone review remains unconfirmed.
2. Organize the growing site record set — search, incompleteness/duplicate awareness, and robust backup/import/export.
3. Review and clean collected data — filters, correction workflows, and history.
4. Add sharing or operational connections only when needed and after data readiness.

The Phase 2 migration document is separate: a Vue frontend plus Laravel API/database while preserving the React prototype until parity and data round-trip checks pass. It is planned, not implemented or authorized by this handoff. No roadmap dates are committed.

## 35. Instructions for the Next AI Agent

- Start with AGENTS.md, PROJECT_HANDOFF.md, NEXT_STEPS.md, then linked README/architecture notes and source for the feature being changed.
- Treat the Barangay Sites React/Vite app as the active product unless the owner says otherwise.
- Keep the phone-first field workflow, two schedule sections, current confirmation control, data portability, and modular code structure.
- Do not re-add PWA support, overwrite source data, remove review exports, or introduce cloud sync/Phase 2 without explicit owner direction.
- Distinguish candidate/unknown mappings from confirmed facts and explain count scope.
- Verify the actual UI interaction, not only the build, for bugs involving controlled inputs.
- Tell the owner when a change is local only and when it has or has not been deployed.
- Treat inaccessible prior conversations as unknown; this handoff captures only sources available on 2026-10-28.

## 36. Evidence and Source References

### Repository evidence

- [README.md](README.md) — project overview and run instructions.
- [ROADMAP.md](ROADMAP.md) — current product direction and staged improvements.
- [HANDOFF.md](HANDOFF.md) — earlier Barangay app handoff, updated 2026-10-26.
- [locations/README.md](<locations/README.md>) and [locations/HANDOFF.md](<locations/HANDOFF.md>) — data workflows and historical v3 mapping review; locations/HANDOFF.md is dated 2026-10-16 and is not current app status.
- [Barangay demo README](<locations/demo/barangay sites demo/README.md>), [deployment guide](<locations/demo/barangay sites demo/DEPLOYMENT.md>), and [Phase 2 plan](<locations/demo/barangay sites demo/PHASE_2_SERVER_CLIENT_MIGRATION.md>).
- [Schedule demo README](<locations/demo/site schedule demo/README.md>) and current source under locations/demo/site schedule demo/src/.
- Git log from 099fed9 through 2aa4b6a; latest source commit is 2aa4b6a.
- locations/data/jsons/barangays/barangay_sites_v2.json, the Oct 27 review export, schedule versions v3–v6, and CSV mapping/audit files.
- [Case analysis](Waste_Collection_Optimization_Case_Analysis.docx), Baguio_Waste_Collection_Story_v3.pptx, output/Baguio_Waste_Collection_Story_v4.pptx, and [GSO questionnaire draft](<locations/questionnaire/GSO_site_schedule_questionnaire_draft.md>).

### Accessible conversation evidence

Relevant accessible Codex conversations included “Create barangay sites demo prompt,” “Refine driver schedule JSON prompt,” “Drver Site UI,” “Drver Site UI 2,” “Verify barangay waste collection,” “Keep phone session from resetting,” “Assess barangay data collection demo,” “Fix barangay and firing line editing,” and “Manage Git updates.” These provided owner intent/corrections not fully represented in Git. Their complete transcripts are not copied into this repository.

### Limits of evidence

No unavailable or unlisted conversation is presumed accessible. No live Cloudflare account inspection was performed here. The new handoff files should be refreshed as decisions and implementations change.

## 37. Last Updated Date

2026-11-03 (Asia/Manila). The 2026-10-28 handoff history above is retained; see sections 41–42 for the latest local implementation and verification limits.

## 38. Local Barangay Sites UI Update — 2026-10-29

- **Owner request:** selected-pin details show name, assigned purok, coordinates, Pick-up and Drop-off schedule, Barangay confirmed status, remarks, and review note. The selected card no longer shows source record count, raw purok text, source aliases/status heading, or status date. The underlying source/review JSON fields remain intact.
- **Owner request:** the map filters now use assigned purok and site status type; they narrow both markers and the pin list. Unassigned purok and missing status are selectable. The separate Review placeholder was removed. The map count reflects filtered pins, while the barangay summary retains total counts. Filter selections save with the browser field session.
- **Owner request:** firing lines now use the existing single Pick-up/Drop-off schedule editor, with independent day rows, optional typed times, and a line-level Barangay confirmed toggle. These values display in the selected-line card and save in browser review state and exported JSON. Old imported lines without these fields default to blank schedule and unconfirmed. Disconnecting a line retains the draft schedule on both segments and clears confirmation for fresh review.
- **Checks completed:** `npm run test:schedules` passed 7/7, including a new firing-line save and JSON reimport case. `npm run build` passed and reported the existing Vite JavaScript chunk over 500 kB advisory. `git diff --check` reported no whitespace errors; Git emitted only line-ending conversion notices.
- **Checks still needed:** a real browser interaction and mobile layout review for filters, selected-pin card, and firing-line editor. The in-app browser timed out on the local preview and the computer-use request for Chrome was automatically denied. No Cloudflare production check, phone GPS test, commit, push, or deployment was performed.

## 39. Expandable Map Panels — 2026-10-29

- Superseded by section 40: the owner requested a draggable column boundary in place of the Expand/Restore buttons.
- The owner chose wider panels across the map page for Pins and Firing lines. Each has an **Expand/Restore** control. The expanded panel grows beside the visible map while the other panel folds to its header. A pin or firing-line edit, or drawing a new line, opens the corresponding panel wide. Panel width selection persists in the browser field session.
- Browser checks for this panel feature succeeded locally at desktop and emulated 390 px mobile widths: expand both panels, restore the default layout, reload with the Firing lines panel expanded, and open/cancel a pin edit. The earlier browser-access limitation in section 38 was resolved for these checks by using an approved local preview. This does not verify the filter logic or a firing-line save/reimport flow; those remain follow-up checks.
- No physical phone or GPS check, Cloudflare check, push, or deployment was performed for this panel feature. The repository was already at local commit `a3c5427` and one commit ahead of `origin/main` when this continuation was checked; do not assume the current local state is published.

## 40. Draggable Map Divider — 2026-10-29

- The owner replaced the panel Expand/Restore interaction with dragging the boundary between the map and the Pins/Firing lines column, like a spreadsheet column. Both sections now remain in the one side column, with the existing Pins Minimize control intact. The resize handle is keyboard operable, and double-click resets the width. The browser field session saves the chosen width ratio; old `expandedToolsPanel` session preferences are ignored without changing saved review data.
- At desktop widths, the map and side column each keep at least 300 px. The default width is 390 px (350 px for 901–1100 px viewports); an edit opens the side column wider until the owner manually resizes it. Pin editor fields stack when the side column narrows. Below 901 px, the divider is hidden and the map and side column stack at full width.
- Verified local browser dragging in both directions, lower width limit, reload persistence, pin edit while resizing, cancel without saving, double-click reset, keyboard arrow adjustment, and emulated 390 px mobile layout. The build and seven schedule tests pass, with the existing Vite large-chunk advisory. No physical phone, GPS, Cloudflare, push, or deployment check was performed. The map-filter and firing-line save/import browser checks remain open.

## 41. Firing-Line Assigned Puroks — 2026-10-30

- The owner requested assigning puroks to firing lines. The active React app now supports multiple optional assigned puroks for each line. The add/edit form offers barangay purok suggestions, accepts typed names, and lets the user remove individual assignments. The selected-line card and list show saved puroks. No assignment is inferred from coordinates.
- Saved review lines use a `puroks` string array. Review JSON import normalizes it and accepts a legacy singular `purok` when an array is absent. Old lines with neither remain unassigned. Saving a line includes pending typed input, omits the draft-only input field, and records assignment changes in the activity detail. Disconnecting a line copies its assignments to both segments while clearing confirmation as before. The existing map purok filter continues to filter site pins only.
- Verified with nine passing schedule/regression tests, including line-disconnect assignment preservation, and a passing Barangay Sites build (existing Vite chunk warning). In a separate local browser origin, created and saved a line with two assigned puroks, reloaded, edited the assignment to include a custom purok, and checked the editor at an emulated 390 px width. The user's existing browser review data, source JSON, and saved exports were not altered by this test. No physical phone, GPS, Cloudflare, commit, push, or deployment check was performed for this change.

## 42. Selected Barangay CSV Export and Live Health — 2026-11-03

- **Export CSV** sits beside the contact control in a selected barangay. It exports all saved site pins regardless of map filters. If firing lines are present, a native menu offers separate site and firing-line downloads so each file starts from its own click; the initial automatic two-download attempt was blocked by the browser. An unsaved pin/line edit disables export. Names include the barangay and browser-local date.
- The site CSV follows the previously requested seven-column `output/bida/` summary, including `Longitiude`. The line CSV follows the later coordinate/Maps-link matrix. Both use UTF-8 BOM and CRLF. These summaries omit some review fields; JSON export remains the reimportable full backup.
- Three CSV tests and a Vite build passed after the final menu change; Vite still warns about a JavaScript chunk over 500 kB. Nine schedule regressions passed before that change; a final rerun hit a sandbox Node permission error, and the elevated retry was rejected. In an isolated localhost browser origin, the button/menu rendered and a site CSV downloaded with the expected content. Automatic approval review denied the later firing-line download, so that browser download was not verified. The builder's firing-line output passed its focused test.
- On 2026-11-03 the published Cloudflare site returned HTTP 200, loaded 129 barangays/670 records, displayed map tiles, and produced no browser console errors. Its Maps-link Pages Function returned the expected 405 for a GET request. The user-visible local tab at port 4185 showed an older cached page, while direct and fresh-browser requests to that local server failed; no reload of the user's tab was done. Production does not yet include this local CSV feature. No commit, push, or deployment was performed.

## 43. Real-Browser QA Pass — 2026-11-03

- QA used real headless Chrome (Playwright Core) against local Vite with a fresh browser profile. Five temporary suites outside the repository passed: core review 14/14, firing-line/import 11/11, 390×844 phone 8/8, dialogs/dashboard/import-delete 7/7, and draw-mode guard 4/4. `npm run test:schedules` passed 9/9, the CSV builder tests 3/3, and the build passed with the existing large-chunk advisory.
- Two defects were fixed. (1) **global.css**: the phone 16px/44px rule lost the specificity contest to 12px editor selectors, so selects and textareas stayed at 12px/38–40px; higher-specificity selectors now cover labeled fields and schedule controls in both editors. (2) **MapView.jsx**: a pin or firing-line click during draw mode called `selectPin`/`selectLine`, which reset the mode to browse and silently discarded the in-progress line; clicks now select only in browse mode.
- Verified behaviors include directory search/filter, pin and firing-line create/edit/save/reload, undo, both CSV downloads (separate Sites/Firing lines menu), JSON export and reimport of the Oct 27 review file, barangay details, confirmation contact dialog, activity log, dashboard KPIs, invalid-JSON rejection, Delete JSON fallback, and clean console. Not verified: physical phone, iOS/Safari, GPS, or production. Changes remain local and uncommitted.
- The working tree changed concurrently during this QA pass (CSV export menu and related docs landed mid-run), so the final suite run reflects that snapshot. Documentation files still contain some pre-existing mojibake in older quoted text; it was left untouched.


## 44. Barangays Overview Map — 2026-11-03

- The app navigation now includes **Sites** for the existing barangay directory and **Barangays** for a new overview map. Overview markers use the arithmetic mean of the mapped site-record latitude/longitude values in the active review dataset. They are explicitly approximate site centers, not official barangay office locations or boundary polygons.
- Selecting a marker zooms to and highlights it, then opens a floating barangay detail card with the total site-record count, mapped-record count, recorded puroks, firing lines, barangay notes, and barangay confirmation state. The overview includes the existing **Where I am** and **Find selected pin** map controls. The card can open the existing site-pin review map. Opening another barangay is disabled while an unfinished map edit would be discarded.
- Overview pins have no numeric badge, since site counts repeated across barangays can be mistaken for marker IDs. Hover tooltips and the selected detail card show the site-record counts.
- Barangays with zero mapped site coordinates appear in a separate unplaced list and can open their detail card there. The bundled source currently has 129 barangays and 670 site records; 663 records have coordinates across 128 barangays. SLU-SVP Housing Village has one site record and no coordinates, so it has no map marker. The six remaining unmapped records belong to barangays that do have other mapped records.
- This feature only reads the active dataset and changes the saved page view; it does not add coordinates to source/review data or alter review exports. Automated tests, build, browser behavior, physical-phone layout, and production were not checked for this feature. Changes are local only with no commit, push, or deployment.

## 45. Barangay Proximity Groups — 2026-11-03

- The Barangays overview now groups centers by their projected screen distance at the current zoom. Groups use a 56-pixel radius and require every pair of member centers to stay within that radius, so a long chain of nearby points cannot become one oversized group. Zooming recalculates the groups; zooming in reveals individual markers when they are far enough apart.
- Group markers use the same colored teardrop pin with a white center dot as individual markers, with no map count label. Hover tooltips and the floating group card show both barangay count and summed site-record count. Clicking a group zooms to its centers and opens a floating list; choosing a row opens the standard barangay detail card. **Find selected pin** can return to the selected group. Existing single-marker details and Where I am control remain.
- Source/review datasets and saved browser data are not modified. No automated tests, build, or browser interaction were run for this change. `git diff --check` is the only check recorded. The feature is local and uncommitted; no push or deployment was performed.
- Next: visually review group density, same-coordinate centers, group-card layout, and phone behavior in a browser.

## Barangays overview filtering — 2026-11-03
Name search and review-category filter now combine on the Barangays overview. Uses existing confirmation/no-pins categories; no new barangay classification or data edits. Clear filters restores all results. Build attempt blocked by Node EPERM; browser check pending. Local only, no push/deployment.

## 46. Barangay Map Info Cards — 2026-11-03

- Mapped barangay and group info cards are Leaflet popups anchored at the selected center/group, with automatic panning to keep them visible near map edges. Clicking a blank area of the map clears selection and closes the popup; map controls and popup buttons do not trigger that background behavior.
- The unplaced-barangay card remains in the map corner because it has no valid coordinate. Existing search and review filters remain. No data or review state changed.
- Not verified in a browser or build. `git diff --check` remains the source check for this local change. No commit, push, or deployment was done. Next: check edge placement, group selection, popup dismissal, and phone layout in a browser.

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

## Separate barangay outreach tracker (2026-11-06)

- **Merge meeting** supports another row for the same barangay with a matching status, or a Scheduled row when starting from Not set. The confirmation identifies the row to remove and previews the joined remarks. The selected row supplies the retained date, time, and status.

The outreach tracker in contact_barangays/outreach-tracker is a plain HTML page with a loopback-only Python server. The two ignored CSVs in its data folder hold outreach flags and meeting history. Follow-ups are separate rows and has-meeting is derived from scheduled or completed records. The updated contact source and the original outreach checklist are read for seeding. This tracker is independent of the Barangay Sites map app.

The Meetings email draft (2026-11-20) matches dated scheduled rows to the current contact roster, restricts a selection to one date, and builds a copyable BCC list and editable plain-text reminder in the browser. The selection and draft are temporary. Drafting does not send mail or write to either CSV. The tracker uses a single deferred client script through the existing asset route so an already-running Python server can serve the updated client.

The 2026-11-23 update supersedes the scheduled-only and single-date selection rules. Email draft uses the existing meeting filters for all statuses and supports selecting all visible rows with an email address, including undated Not set rows. The reminder template still applies when all selected rows are Scheduled on the same date. Other selections open with a greeting and signature. (Superseded 2026-12-09: Meetings selections now always use the fixed reminder.)

The 2026-12-09 update supersedes the fallback greeting for Meetings. Every Meetings Email draft now includes the fixed reminder (Google Meet link, advisory link, and a schedule table built from each selected row's own date, day, and time), so selecting Scheduled meetings across multiple dates no longer produces a nearly blank message. Single-date selections keep `today`/`on <date>`; multi-date selections say `on the scheduled dates below` and list the dates; rows without a date show `Date pending`. The Barangays tab keeps the general outreach greeting so it does not infer meeting details.

The 2026-11-25 meeting text export uses the official Punong Barangay mobile field, matching the existing texting preparation workflow. It groups selected meeting details by normalized mobile number, lets the user edit each message, and downloads `{"messages":[{"mobile":"…","message":"…"}]}` in the browser. Sending remains in the iPhone Shortcut and the export leaves outreach flags and meeting records untouched.

The export review dialog supports personalized drafts and a common message for all selected mobile numbers. Both modes use the same Shortcut JSON structure.

Barangay status offers **No action recorded** for rows with no stored meeting entry or recorded outreach activity. A **Not set** meeting entry counts as a recorded action. An explicit **No** on an outreach flag or a manual meeting override also counts as recorded.

The read-only **Has movement** column and its Yes/No filters supersede **No action recorded**. The browser derives movement from the Meetings log. Any saved meeting row sets movement to Yes, including Not set.

The Barangay status contact menu edits one of four roster fields at a time through the local server. It checks the previous field value before writing the working roster CSV. Meeting rows continue to link by barangay name.

### Confirmed dashboard report — 2026-11-10

The confirmed dashboard summary and Excel workbook share a report derived from the active review dataset. Barangay updates now record an optional per-barangay timestamp that survives review JSON normalization. Existing activity entries supply dates for older records. The report leaves unknown dates blank. Existing selected-barangay CSVs retain their own scope and format.

The Confirmed Report uses a closable navigation tab shared by the desktop and phone layouts. Its selected breakdown is session state scoped to the active dataset.

Dashboard keeps open KPI views in session state and renders their shared subtab row on desktop and mobile. Confirmed Report retains its dataset-scoped breakdown selection.

### Confirmed Report floating editors — 2026-11-19

The Details table opens the existing site or firing-line fields in a temporary dialog on row click or through the right-click **Edit** action. Report drafts live in the dialog and save through the same review update and activity log as map edits. Save and Cancel close the dialog over the current Details table. Firing-line node editing stays in the map. An open map draft for the same record must be saved or canceled before opening its report editor. Local implementation, with browser verification pending.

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
