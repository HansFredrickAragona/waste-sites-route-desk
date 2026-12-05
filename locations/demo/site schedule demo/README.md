# Driver schedule demo

The weekly toolbar's **Barangay** filter shows drivers with recorded assignments for that barangay and only their matching day/area entries. It combines with **Driver**; choose **All barangays** to restore all assignments. Its options use actual schedule barangays, including assignments without mapped pins, and exclude coordinate aliases or assumed relief coverage. The footer reports matching drivers. Opening a cell retains the original driver/day view; filtering never changes assignments.

## Sector references and adding an existing confirmed pin

Saved firing lines from Barangay Sites are displayed read-only when their specific place name uniquely matches one driver's original sector label within the same barangay. For example, Eric's Tuesday view includes the Petersville line, without the Lions Head/Ritch Gate lines or any extra collection stops. These are conservative named-sector matches, not geometric containment against official boundaries (none are recorded here). Ambiguous and whole-barangay matches are not shown. Select a reference line to read its saved schedules/notes; maintain it in Barangay Sites. Line creation/editing and dashboard line metrics remain removed.

**Add collection pin** chooses one existing saved pin from the selected confirmed barangay's route assignment. Choices require individual pin confirmation, active status and valid coordinates; sites already in the driver/day cell are excluded. Confirming adds only that chosen pin to that chosen existing route, using its saved coordinates and schedule. No click-to-place/free-coordinate workflow is offered. **Add bounded area** is removed; existing saved areas remain preserved. These instructions supersede historical creation/editing descriptions below.

Additional targeted check: `node scripts/sector-firing-lines.test.mjs`. Picker eligibility and route-scope checks are in `node scripts/review-update.test.mjs`. Real-browser picker/line interaction remains to be verified.

## Original route scope is authoritative (supersedes whole-barangay display below)

The driver map keeps every original driver, day, area and stop slot. It updates only a uniquely matching existing pin from the latest confirmed-barangay data. Matching uses the pin ID, original source name, current name or exact coordinates within the same barangay. It does not assign new sites or whole barangays to drivers. Unmatched original stops and unconfirmed-barangay routes remain unchanged. Pin pickup/drop-off details can differ from the preserved driver/day schedule and are displayed separately.

**Dacwag Eric / Tuesday / Camp 7 has 7 original stops**, not all 34 Camp 7 pins. Those 7 now use their corrected source-matched details. This is protected by a direct regression along with every driver/day/area's original stop count. The previous whole-barangay-reference descriptions below are historical and superseded.

`locations/data/jsons/schedules/driver_schedule_v8.json` is the corrected portable dataset (190 unique matched pins; 120 new/ambiguous corrected pins left unassigned). V7 is a superseded historical draft. The live model also recovers original `previous_sites` when viewing that earlier draft. The generator refuses existing outputs; choose a new versioned filename for future runs. All latest review pins and firing lines remain preserved in metadata without creating route assignments.

## Current confirmed-pin display (supersedes older map/edit descriptions below)

The app automatically loads `public/data/maps/confirmed_barangay_sites_nov26.json` with the latest 50 confirmed barangays. All schedule versions show only the corrected reference pins for their confirmed barangays, regardless of differences between the saved pin pickup days and the old driver/day label. Unconfirmed barangays and old schedule pins are not drawn. Dacwag Eric / Tuesday / Camp 7 resolves to all 34 corrected Camp 7 pins. The map does not auto-confirm a driver/day assignment.

Reference pin details retain pickup/drop-off schedules, purok, remarks, review notes and individual pin confirmation. These references are read-only here; maintain them in Barangay Sites. Existing source schedules and browser drafts are preserved. **Add JSON** is still available for schedule versions, but is not required to see the latest confirmed pins. If latest reference data cannot load, the app explains the error instead of silently showing old pins.

Firing-line creation, editing, lists, rendering and dashboard metrics have been removed from the driver UI. Maintain firing lines in Barangay Sites. Existing line data remains importable/exportable and is not deleted. Bounded-area tools remain. The old assignment-review queue is no longer displayed because all corrected pins are now shown as barangay references; its historical metadata remains preserved in JSON.

The confirmed reference asset is part of local production builds. No publication/deployment is implied. Run `node scripts/driver-ui.test.mjs` and `node scripts/review-update.test.mjs` for rendering and the actual Dacwag/Camp 7 regression; browser appearance and clicking still require a check.

The weekly calendar uses only plain gray **Barangay areas** and blue **QRT relief team** styles. Mapping issues retain neutral warning text instead of separate colors. Click anywhere inside a populated driver/day cell to open that day's view; keyboard users can focus its button and press Enter/Space. Individual area labels are not separate selections. Empty unassigned days remain inactive.

## November 26 confirmed-site update (local v7 draft)

Driver-map pin fills now show **green: Barangay confirmed** and **gray: Barangay not confirmed**, based on the imported confirmed-barangay snapshot. The legend and pin details use those same labels. Older files without that snapshot show gray. Source status remains available as text and in editing, separate from confirmation. The driver/day confirmation switch and selected/previous-route outlines are retained.

Use **Add JSON** to open `locations/data/jsons/schedules/driver_schedule_v7.json` from the repository root. It uses all 50 confirmed barangays in `barangay_sites-review-LATEST-NOV-26.json`, including Irisan with an explicit re-verification reminder. This file is a separate local working dataset, not a bundled public asset; existing browser copies and v3–v6 remain intact. The bundled selector currently includes v3–v6 and defaults to v6 for a new browser session, superseding the older v5 descriptions below.

V7 retains all 310 reviewed site records and 25 firing lines in `confirmed_site_update`, without barangay contact details. It assigns 159 distinct site records (196 site/day occurrences) using an existing v6 barangay/day match. Split routes require a unique original-coordinate match. The remaining 203 site/day rows and 25 firing lines appear under **Assignment review**. A site can have an assigned day and another pending day, so these are not mutually exclusive site counts. No driver assignments or driver-cell confirmations are invented. Unconfirmed barangays retain their v6 sites.

Updated areas retain old pins in `previous_sites`; original area pickup times and unresolved route fragments remain v6 references. Reviewed pickup/drop-off schedules, purok, site remarks and review notes appear in pin details. The review attachment is a preserved source snapshot, not a live completion tracker; it survives import, browser edits and JSON export. Pending geometry is retained in the attachment and is not rendered as an assigned driver route.

Generate a new versioned copy without overwriting existing files:

```powershell
python locations/scripts/json_generation/build_driver_schedule_v7.py --review barangay_sites-review-LATEST-NOV-26.json --output locations/data/jsons/schedules/driver_schedule_v7.json
```

Run this from the repository root. Both the output and adjacent `.audit.json` must be absent; choose a new filename for later runs. The generator does not modify the review input, source v6 or public copies. The v7/v8 datasets, this generator, and its test are tracked as local working data. Keep the review input and generated JSON out of any public deployment without owner review.

Checks: `python -m unittest discover -s locations/scripts/json_generation -p test_driver_schedule_v7.py` from the root, `node scripts/review-update.test.mjs` and `npm run build` from this app. Browser import/reload/download interaction has not been verified.

A small React + Vite prototype that reads its own copies of `driver_schedule_v3.json`, `driver_schedule_v4.json`, and `driver_schedule_v5.json` from `public/data/schedules/`. The source JSON files in `../../data/jsons/schedules/` are left untouched. Its barangay list and site index in `public/data/maps/` are derived from the raw SWMD map CSV.

Requires Node.js 20.19+ or 22.12+.

## Start locally

The two demos share dependencies. From this folder, install them once in the parent `locations/demo` folder:

```bash
npm install --prefix ..
```

Then start this demo from this folder:

```bash
npm run dev
```

Open the local URL printed by Vite (normally <http://127.0.0.1:5173>).

The selector lists bundled v3, v4, and v5 schedules separately. Selecting a file loads only that schedule. The shared SWMD site index is used for site and barangay map/filter references. Use **Add JSON** to add one or more schedules; each appears by its filename and is loaded independently. Uploaded schedules are saved in this browser's local storage, so you can switch between them and the bundled files without changing the source JSON files. The app does not upload the JSON; map viewing still requests tiles from the configured tile provider. Invalid files are skipped with an explanation.

In v4, each schedule day uses the original `area` array. Each record keeps its `area_name`, `barangay`, `sites`, and `pick up time`. Unmapped routes retain their original `firingline` or blank site entries with null coordinates. The weekly table reads the exact day area name from `src/data/schedules/cleanedDriverAreaLabels.json`, generated from `cleaned_drivers_dataset.csv`, and shows a compact site and mapping summary. The prototype also accepts the later nested `area: { name, details }` shape in browser-saved copies. The map filters by barangay and plots only sites with coordinates.

In v5, each day uses `area: { name, details }`. `name` is the day collection label from the cleaned driver dataset. `details` groups confirmed sites by barangay, keeps original source fragments in `source_areas`, and records unmapped fragments in `unmapped_segments`. Confirmed sites carry their SWMD `source_csv_row`. Celestial Village row 27 is mapped to the Celestial-to-Belshang assignment; the remainder of that route is still marked unresolved. QRT days use `name: "QRT"` and `type: "relief"`; the original cleaned label and source details are retained for reference. Selecting a QRT cell opens a searchable list of unique mapped pins from other scheduled assignments, with the prior driver, day, and area shown for each pin.

The demo opens on v5 by default for a new browser session. Use the **Driver** filter to narrow the weekly table. Click a populated day cell to open its assigned sites. The map filter lists the barangays assigned to that day, including **All barangays**, and uses each site's assigned barangay rather than all coordinate aliases. The cleaned day area name is shown above the map filter as context. The Data Notes card sits above the schedule; the table is outside that card. The map bar groups the pin count with the map actions and selected-cell Data Notes, including area assignments, site-coordinate issues, and whether firing lines or bounded areas are defined. At the bottom of the map, use the cell review switch to mark the selected driver/day confirmed or not confirmed. Confirmed cells show a check in the weekly table.

Click a pin to view its details; choose **Edit pin** to change its name, map label, barangay, or coordinates. A pin can move only while it is in edit mode. Save pin opens a review card; choose **Confirm and save pin** to apply the changes, or go back and edit. Cancel discards them. The **Add collection pin**, **Add firing line**, and **Add bounded area** actions sit beside the assigned details at the top of the map. Choose a **Pin assignment**, click **Add collection pin**, then click the map to place a draft. Fill in its details and confirm it in the side panel to save. Firing lines and bounded areas are separate map features. Deleting a pin or firing-line feature requires confirmation.

Changes are saved as a browser-local working copy for the selected schedule and remain after reload. **Export new JSON** downloads a new numbered file such as `driver_schedule_v6.json`; it never writes to a bundled schedule file. Exported files use an object with a `schedule` array, a separate `map_features` array, and `cell_statuses` for confirmation states. Re-upload an exported file with **Add JSON** to continue editing it. Firing lines and bounded areas are stored in `map_features` as `firing_line` and `bounded_area` feature types, separate from site records.

Select a pin, choose **Edit pin**, and open the in-app Street View viewer to navigate to a verified location. The latitude and longitude fields follow the panorama; choose **Save pin** to review the update, then confirm it in the side panel. Export a new JSON file to carry it elsewhere. Google Maps requires a Maps JavaScript API key for the embedded viewer: copy `.env.example` to `.env.local`, set `VITE_GOOGLE_MAPS_API_KEY`, enable the Maps JavaScript API with billing on its Google Cloud project, and restart the demo. Restrict the key to the Maps JavaScript API and the demo's allowed website referrers. Without a key, the Google Maps link and manual coordinate/link paste workflow remain available. Street View coverage varies by location.

To remove the selected schedule from this browser's selector, choose **Delete JSON** and confirm in the card. Uploaded schedules are removed from browser storage; bundled schedules are hidden from the selector. No source JSON files are deleted from disk. Choose **Restore bundled** to show them again.

To create a production build, run `npm run build`.

If the raw SWMD map changes, regenerate the demo's barangay/site index and v3 comparison reports from this folder with `npm run data:refresh`. The index includes all source coordinates and excludes points marked `Removed collection point` from active maps. The reports compare every distinct v3 `area.barangay` label with canonical names in the SWMD CSV and map labels to barangays by coordinate. They are shown only when v3 is selected.

The map uses OpenStreetMap tiles and needs an internet connection. Tile requests are limited to the map currently in view, and visible map attribution is included. To use another compatible tile service, set `VITE_MAP_TILE_URL` in a `.env` file, using a `{z}/{x}/{y}` URL template.
