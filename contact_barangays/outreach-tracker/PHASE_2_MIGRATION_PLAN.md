# Outreach Tracker — Phase 2 migration plan (React + Vite → Laravel API)

> **Superseded 2026-12-08 — do not implement this React/Laravel shape.** The owner
> approved **Vue 3 + Vite + plain PHP 8/PDO + SQLite now, Postgres-ready schema** to
> meet a 30-minute target. The working implementation is in
> `contact_barangays/api/outreach-tracker/` and `contact_barangays/outreach-tracker-vue/`.
> The preserved-contract and endpoint inventories below are still useful reference.
> Laravel remains a possible later refactor, not the current plan.

**Status:** Planned only. No code, branch, or deployment work has been done.
**Owner direction (2026-12-07):** after the UI work, move the outreach tracker to a
React/Vite frontend and join the Laravel-backed Phase 2 architecture. Plan first.

## 1. Decision summary

| Area | Current | Target |
| --- | --- | --- |
| Frontend | Vanilla HTML/CSS/JS (`app.js`, 51 KB) | React 19 + Vite in a new sibling folder |
| Backend | `server.py` (stdlib HTTP) | Laravel API (PHP), separate app |
| Data store | CSVs on this laptop | Relational DB (MySQL in production, SQLite for tests/local) |
| Exports | Python builds CSVs/JSON | Laravel builds the same file shapes |
| Local prototype | Active | Kept running read-only until cutover is accepted |

### Open decision to settle before Phase 1
The existing Phase 2 note (`locations/demo/barangay sites demo/PHASE_2_SERVER_CLIENT_MIGRATION.md`)
plans **Vue** for the Barangay Sites frontend. The tracker would be **React**. Two viable shapes:

- **A (recommended): one Laravel API, two clients during the transition.** Vue for Barangay
  Sites as already planned; React for the tracker. No rewrite is forced on the Barangay Sites
  app, and both share the Laravel conventions, DB, and auth later.
- **B: unify on React.** React for tracker *and* Barangay Sites; explicitly supersede the Vue
  part of the Phase 2 note. More consistent long-term, but discards the Vue plan and adds a
  second migration to this plan's scope.

Do not silently change that note. If B is chosen, mark the Vue plan as superseded in
`PROJECT_HANDOFF.md` and the Phase 2 note before implementation.

## 2. What must be preserved

Contract-level behavior that the React client and Laravel API must reproduce exactly:

- **Roster identity:** `No.` is the stable key used by `/api/contact` and
  `/api/outreach-toggle`; barangay display name is `Barangay Name`.
- **Roster columns:** `No.`, `Barangay Name`, `Barangay Email Address`,
  `Official Barangay Landline or Barangay CP Number`, `Name of Punong Barangay`,
  `Official Contact Number of Punong Barangay`, `Email sent`, `isTextSent`, `isreplied`,
  `isMeeting`. Keep names and order for CSV exports.
- **Meeting fields:** `Barangay`, `Status` (Scheduled / Complete / Not set), `Meeting date`,
  `Time`, remarks, and any merge/history metadata already in `meetings.csv`.
- **Derived rules:** `Has movement` = barangay has any meeting row; `Has meeting`, `Emailed`,
  `Texted`, `Replied by text` = the corresponding flag (`|| "No"`); dashboard counts and
  `Complete > Scheduled > Not set` priority must not drift.
- **Exports:** the three current outputs (full snapshot of both CSVs, 6-column meeting CSV,
  5-column roster contact CSV) and the text-JSON payload shapes.
- **Files on disk:** `barangay-status.csv`, `meetings.csv`, the raw roster source, and
  `previous.csv` backup behavior. Never overwrite a source CSV in place as a migration step.

## 3. Current surface to port

### Endpoints (from `server.py`)
- `GET /api/state` → `{ meetings, barangays }`
- `GET /api/snapshot` → two-CSV download
- `POST /api/meeting` → create/update (index + meeting)
- `POST /api/meeting/delete` → delete (index + expected row, optimistic-concurrency check)
- `POST /api/meeting/merge` → merge meetings
- `POST /api/contact` → edit one roster contact field (number + field + expected + value)
- `POST /api/outreach-toggle` → flip one outreach flag (number + field)
- `POST /api/outreach` → bulk flag update
- `POST /api/import` → accept one or two CSVs and replace the workspace

### Frontend behaviors
- Dashboard KPIs, three doughnut charts, outreach bars, daily meeting history + day popover.
- Meetings swim-lane board (Scheduled / Complete / Not set), drag-and-drop on desktop,
  card context menu (Edit / Merge / status changes), selection mode.
- Barangays roster table, inline contact editing, badge toggles, mobile disclosure rows,
  existing `#search` + `#filter` presets.
- Email/text/CSV selection and export flows, personalized text templates.
- Column filters (the new feature) — see section 6.

## 4. Target structure

```
contact_barangays/
  outreach-tracker/                 # existing vanilla app, frozen but runnable
  outreach-tracker-react/           # new Vite client
    src/{app,features,shared}       # same boundaries as the Barangay Sites app
  api/outreach-tracker/             # new Laravel app
    app/{Models,Services,Http}
    database/{migrations,seeders}
    routes/api.php
    tests/Feature
```

Rules:
- New folder + own `package.json`; do not modify the existing tracker's scripts.
- New git branch, e.g. `codex/phase-2-outreach-tracker`; never develop on `main` in place.
- Laravel and Vite run separately (`php artisan serve`, `npm run dev`).
- No new dependency in the vanilla app; React app may add React Query (or plain hooks) and
  Vitest, nothing larger.

## 5. Data model (first draft)

| Table | Purpose |
| --- | --- |
| `barangays` | Roster identity: stable `number` (`No.`), name, emails, phones, punong barangay |
| `meetings` | One row per meeting: barangay FK, status, date, time, remark, timestamps |
| `outreach_flags` | One row per barangay: `email_sent`, `text_sent`, `replied`, `has_meeting` + updated_at |
| `imports` | Each CSV import: filenames, row counts, checksum, actor, timestamp |
| `activity_log` | Append-only edits: field, before/after, actor, timestamp |

Notes:
- Export order is a serializer concern, not a DB column order.
- Keep `previous.csv` semantics as a server-side backup of the pre-import files.
- Add a `version`/`updated_at` column per row for optimistic concurrency (replaces the
  `expected` row check used by `/api/meeting/delete` and `/api/contact`).
- Server-side filtering is optional at 128 rows; keep it client-side initially, but shape
  `GET /api/state` so a filtered/paged endpoint can be added later.

## 6. Column filters (carry the spec forward)

The Google Sheets–style per-column filter spec already written applies to the React roster
table unchanged in behavior:

- One filter per column header; values with counts; OR within a column, AND across columns.
- Filter state in a React store/context, never in the DOM; survives re-render.
- Combine with global search and the legacy status presets.
- Result line "Showing X of Y"; clear-all; mobile "Filters" entry point.
- Selection mode, select-all-shown, and exports must respect visible rows.
- Implement as a pure module (`filterRows(rows, filters)`) + a `ColumnFilter` component so it
  is unit-testable and reusable on the report tables later.

## 7. Phases and gates

**P0 — Contract freeze (no UI work)**
- Write `docs/api-contract.md`: endpoint request/response examples, error shapes, CSV column
  orders, text-JSON shape, derived-rule table.
- Save fixtures from the current CSVs (roster, meetings) and expected exports.
- Gate: every current behavior has a fixture or a documented rule.

**P1 — Laravel skeleton + importer**
- Laravel app, migrations, models, validation, `GET /api/state`, `GET /api/snapshot`.
- Idempotent CSV importer; report invalid rows; verify counts against current files.
- Gate: importing the current CSVs yields identical roster/meeting values and counts;
  re-import is a no-op.

**P2 — React shell + roster + column filters**
- App chrome, tabs, roster table, inline contact edit, badge toggles.
- Column filters per section 6, with Vitest unit tests for the filter module.
- Gate: 128 roster rows, flags toggle through the API, filters pass OR/AND fixtures.

**P3 — Meetings board + dashboard + dialogs**
- Swim lanes, drag-and-drop, status changes, merge, templates, dashboard charts.
- Gate: card counts and lane grouping match the current dashboard (verify actual numbers from
  the live data, not hard-coded expectations).

**P4 — Writes and concurrency**
- `POST/PATCH/DELETE /api/meetings`, `/api/contact`, `/api/outreach-toggle`, bulk update.
- Optimistic UI with rollback on 409; no partial saves.
- Gate: concurrent edit/delete returns a clear conflict error; no data lost.

**P5 — Exports, import UI, parity**
- All three exports produced by Laravel; import UI; text templates.
- Gate: downloaded files parse to the same columns and row counts as today.

**P6 — Cutover**
- Run both apps against copies of the data; compare read-only side by side.
- Freeze the vanilla app; keep it available until the owner accepts.
- Gate: owner sign-off on mobile + desktop flows; backups verified; `main` updated only with
  explicit approval.

## 8. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| CSV is still the source of truth during transition | Import-only until writes are proven; keep `previous.csv`; never delete originals |
| Two frontends diverge | Freeze the vanilla app after P2; no feature work lands only in vanilla |
| Filter logic reimplemented inconsistently | One pure module + shared fixtures used by vanilla tests and Vitest |
| Deployment/corporate data exposure | Decide auth before hosting; tracker holds contact details |
| Laravel/PHP hosting unknown | Confirm host (Cloudflare can't run Laravel; needs a PHP host/VPS) before P1 |
| Vue/React split confuses future sessions | Record the chosen option (A or B) in `PROJECT_HANDOFF.md` |

## 9. Explicitly out of scope

- Barangay Sites app changes (unless option B is chosen).
- Cloud sync/auth for the Barangay Sites app.
- BWMS or schedule-demo integration.
- Changing CSV column names, flags, or historical rows.
- Any commit, push, or deployment (owner approval required).

## 10. Documentation to update when work starts

- `NEXT_STEPS.md` — phase status, checks run, what remains unverified.
- `PROJECT_HANDOFF.md` — stack decision (A or B), folder layout, hosting decision.
- `contact_barangays/outreach-tracker/README.md` and `UI_SPEC.md` — point to the React app and
  the API contract; note the vanilla app is frozen.
