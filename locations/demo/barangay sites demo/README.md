# Barangay sites demo

A React, Vite, and Leaflet app for collecting and reviewing Baguio City collection-site data by barangay. It loads its source records from `locations/data/jsons/barangays/barangay_sites_v2.json` and keeps edits in the browser until they are exported.

## Phase 2 plan

The proposed second phase moves saved data and review rules to a Laravel API and database, and migrates the frontend from React to Vue. See the [Phase 2 server-client and migration plan](PHASE_2_SERVER_CLIENT_MIGRATION.md). This is a plan; the current prototype remains React/Vite with browser-local persistence. Phase 2 implementation will use a separate Git branch and separate folders so this demo keeps its current `npm run dev` workflow and dependencies.

## Start locally

Requires Node.js 20.19+ or 22.12+.

From this folder, install the shared dependencies once (repeat only if dependencies change):

```bash
npm install --prefix ..
```

Then start this demo from this folder:

```bash
npm run dev
```

Open the local URL printed by Vite (normally <http://127.0.0.1:5173>).

## Source organization

- `src/app` composes the application and connects feature data to the page components.
- `src/layouts` contains the shared header and navigation.
- `src/features/barangays`, `src/features/barangay-review`, `src/features/activity-log`, and `src/features/dashboard` hold their own UI and workflows. Barangay-review actions and controller state live alongside that feature.
- `src/features/json-library` owns JSON import/export actions and browser persistence.
- `src/shared/ui` contains reusable primitives such as dialogs and metric cards; `src/shared/utils` contains shared formatting helpers.
- `src/styles/global.css` contains the app-wide styles; `src/main.jsx` is the Vite entry point.

## Review workflow

- **Sites** opens the existing barangay directory and site-review workflow. **Barangays** opens an overview map with unnumbered markers at the approximate centers of each barangay's mapped site records. Each mapped barangay retains its own cluster-colored pin at every zoom; pins no longer merge into proximity groups. Selecting a pin opens its barangay details. The **Clusters** panel at the bottom-left of the map lists the draft proximity clusters in the active JSON in a two-column grid with their barangay counts, so the full list fits without scrolling; its header has a minimize button that collapses the panel to just its title and count. Choosing a cluster there or in the cluster dropdown sets the same filter (the two stay in sync), narrows the map to that cluster, and opens a translucent glassmorphism card on the right listing that cluster's barangays and total site records; that card can be minimized to its heading and total, maximized back to the full list, or closed. Translucent polygons show approximate recorded-site coverage, not official boundaries.  **Where I am** centers on device location, and **Find selected pin** returns to the selected marker or group; choose **Open site pins** to review a barangay. These calculated centers are not official barangay locations or boundaries; areas with no mapped site coordinates appear in a separate list without a marker.
- The barangay directory shows the number of mapped site records and each barangay's confirmation status. Open a row to review its map.
- Select a site to inspect its name, assigned purok, coordinates, Pick-up and Drop-off schedule, barangay confirmation, remarks, and review note. The selected-pin card hides the source record count and raw purok text; the underlying JSON still retains them. Each site has one Pick-up section and one Drop-off section. Add day rows independently, type start/end times, and choose AM or PM; times are optional. Older schedules with multiple groups are combined into these two sections. Records with no coordinates remain in the list and can be mapped by editing the site and entering coordinates or a Google Maps link. Choose **Add GPS pin** to create a pin from your device's GPS, or choose **Add pin** and click the map to place it manually. GPS pins save latitude, longitude, capture accuracy, and a Google Maps link. The floating target button recenters on your current GPS position; a second map button returns to the selected pin or, when none is selected, shows mapped pins matching the map filters. Existing mapped pins can be edited by form or by dragging the highlighted pin. Puroks can be selected from saved suggestions or entered directly.
- Add a firing line, click its path nodes, and finish the line with a double-click or **Finish line**. Assign one or more puroks from the barangay suggestions or type another name; leave this blank when the assignment is unknown. Each line has one Pick-up and one Drop-off section with multiple day rows, optional typed times, and its own Barangay confirmed toggle. While editing a line, select a blue node to open its Google Street View link, move it by dragging or pasting coordinates, add nodes after it, or delete it when at least two nodes will remain. Save the line to record purok, node, schedule, confirmation, and note changes. Disconnecting a line keeps its assigned puroks and schedule on both segments and clears confirmation so each segment can be reviewed separately.
- Drag the divider between the map and the shared Pins/Firing lines column to resize their widths. Double-click the divider to return to the default width; it also supports the left/right arrow keys when focused. The chosen width resumes with the browser field session. An edit opens the column wider by default until you set a width yourself. On narrow screens, the map and both sections stack at full width.
- Use the barangay-level confirmation switch after the local review. The pin editor has its own **Barangay confirmed** toggle without a separate Site confirmation heading. Site remarks and review note appear side by side on wide screens and stack on phones. Purok and barangay review notes are saved under **Update barangay details**.
- The activity log records barangay, pin, firing-line, import, and confirmation changes.
- **JSON in use** selects the active dataset. **Add JSON** accepts one or more raw site-record arrays (such as `barangay_sites.json` or `barangay_sites_v2.json`) or review exports. Each added file becomes its own selectable workspace, with edits saved separately in this browser.
- **Sync / Import** opens a two-tab dialog for moving part of a review between devices. **Export selected** downloads a normal review JSON containing only the chosen barangays (with a search, Select all shown, and Clear). **Import &amp; merge** reads a review JSON and previews its barangays as New, Update, or Up to date. Ticking a barangay replaces its local copy in the active workspace (including pin and firing-line deletions made on the other device), adds new barangays, and leaves unticked and other local barangays untouched. Barangays whose local copy was edited after the import's timestamp are unchecked by default and warned about. Merge records one activity-log entry, clears undo history, and returns to the barangay list; selective exports also open normally through **Add JSON**.
- The active field session saves automatically in this browser, including the current barangay, map position, unfinished pin or firing-line edits, and pasted Maps location text. Returning from Google Maps or reopening the app resumes that work. **Reset session** clears the current place and unfinished edits while keeping saved review changes.
- **Delete JSON** removes the selected workspace and its browser-saved edits from the selector. This only removes the copy from this browser; the original file on disk remains. The bundled dataset can also be removed from the selector. If the last JSON is deleted, the dashboard and barangay list remain available with empty data; add a JSON to start again.
- **Export JSON** downloads the active review copy, including barangays, pins, firing lines, confirmations, and activity history. Pin and firing-line deletion remains scoped to the active workspace.
- The dashboard summarizes barangays, distinct mapped locations, confirmations, purok coverage, map distribution, and recent activity.
- The dashboard also shows **Confirmed dumping by day** and **Confirmed collection by day** for Mon–Sun. Dumping means drop-off and collection means pick-up; each count is unique confirmed barangays from active pins and firing lines. `Everyday`/`Daily` count on all seven days. Clicking a day bar opens a single **Confirmed schedule** dashboard tab with **Dumping (Drop-off)** and **Collection (Pick-up)** detail sub-tabs, each with its own count and an All days / Mon–Sun filter. The bar you click selects the matching sub-tab, and **View all days** in each panel does the same. Each sub-tab lists only the barangays with that schedule type and their time entries. The tab is separate from the Confirmed Report.
- In **Dashboard → Confirmed barangays → Confirmed Report**, **Export as** groups **Export all (.xlsx)** and **Export GeoJSON**. The workbook retains the summary and barangay breakdown sheets; GeoJSON retains mapped non-removed collection points in confirmed barangays. These exports cover the report, and do not replace the reimportable review JSON.
- **Export GeoJSON** opens a compact preview with the exact JSON, filename and mapped collection-point count. Review the scrollable content, then choose **Confirm and download**, or **Cancel**. The downloaded file matches the displayed snapshot; coordinates use longitude, latitude order.

Map filters narrow the pins on both the map and site list by assigned purok. The purok filter also narrows firing lines on the map and in their list: a line matches any of its assigned puroks, and Not assigned includes lines without assignments. Dropdown choices include puroks assigned only to lines. An active line draft remains visible while editing. Unassigned puroks have an explicit choice. The Site status filter has been removed; previously saved status filters are ignored, while recorded site statuses and confirmation controls are retained. The barangay summary keeps total record counts; the map header shows only the purok filter, without shown/total or mapped badges. Filters save in the browser's field session. Map tiles require an internet connection; visible attribution is included. To use another compatible tile service, set `VITE_MAP_TILE_URL` in an `.env` file to a `{z}/{x}/{y}` URL template.

Current-location capture requires browser location permission and a secure page (HTTPS or localhost). On a phone, opening the app from a laptop's local network IP over HTTP is not secure, even when browser permission is allowed. The app tries precise GPS first and then a faster, less precise location method if GPS is unavailable; it shows the reported accuracy so you can check the pin before saving. The app builds a Google Maps link from the saved coordinates and does not need a Google Maps API key for this flow. When editing a pin or firing-line node, the Google Maps link opens that location in Street View and the coordinate field accepts a full Maps URL, a phone share link such as `maps.app.goo.gl`, or latitude and longitude. Applying coordinates moves the draft location on the map; save the pin or firing line to record the change. Short Maps links are expanded by the local Vite endpoint or Cloudflare Pages Function. To navigate an embedded Street View panorama in the editor, copy `.env.example` to `.env.local`, set `VITE_GOOGLE_MAPS_API_KEY`, enable the Maps JavaScript API with billing for that key, and restart Vite. Restrict the key to the Maps JavaScript API and this demo's website referrers. The link and coordinate paste work without an API key.

## Bundled sample data

The app reads the raw barangay site records directly from `../../data/jsons/barangays/barangay_sites_v2.json`. It groups records by barangay, retains each source schedule, status, remarks, and raw purok value, and starts each barangay unconfirmed. Per-site review data stores only the confirmation flag; legacy change-status and review-date fields in imported files are ignored. Seven source records currently have no coordinates; they stay available in the site list and can be mapped during review. Purok choices are prefilled only when the source has an explicit `Purok N` label.

Review edits are saved to the browser's local storage. Export a JSON copy before switching browsers or clearing site data.

GeoJSON exports include the saved collection-site name in name, alongside barangay and purok. Points are arranged alphabetically by barangay in one FeatureCollection, retaining individual sites and longitude/latitude coordinates.

GeoJSON also includes named firing lines as LineString features with ordered connected nodes, type firing_line and assigned puroks. Both Points and LineStrings expose only name for the saved name. Preview counts cover both geometry types. Lines with fewer than two valid nodes or any invalid coordinate are excluded as a whole.

The site-review heading places the barangay name, three summary counts, and existing actions in one row when space allows, wrapping on smaller screens. The JSON source label is removed from this heading. Map filters now sit inside the map card header in place of Collection map. Shown/total counts and the mapped badge were subsequently removed at the owner’s request.

The Firing lines card has a Minimize/Show button like Pins. Its collapsed state resumes with the browser field session. Drawing or editing a line keeps its content open; minimizing is disabled during an active pin/line edit.
