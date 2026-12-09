# Outreach Tracker — Vue client

Vue 3 + Vite migration of the Meetings board. The PHP API lives in
`../api/outreach-tracker/`.

## Run locally

From this folder:

```powershell
npm install
npm run dev
```

In a second terminal, start the API:

```powershell
cd ../api/outreach-tracker
php seed.php
php -S 127.0.0.1:8080 public/index.php
```

Open <http://127.0.0.1:5173>. Vite proxies `/api` to the PHP server.

On this machine PHP is installed at
`C:\Users\Admin\tools\php-8.3.37\php.exe`; use that path if `php` is not on
`PATH`.

## Current scope

Ported:

- Meetings board with Scheduled / Complete / Not set lanes
- Meeting counts, search, status filter
- Create, edit, delete
- Drag between lanes or change status from a card
- Merge endpoint in the API (UI action not wired yet)
- Meetings **Email draft**: select rows, BCC dedupe, fixed reminder with a
  multi-date schedule table, editable message, copy buttons. Uses
  `src/lib/messages.js`, shared wording with the vanilla tracker.

Not ported yet:

- Barangays roster, inline contact editing, flags, column filters
- Dashboard doughnuts/outreach bars
- Text JSON and CSV for Sheets exports, CSV import
- Text templates
- Merge action in the UI

The vanilla tracker in `../outreach-tracker/` remains the fallback.

## Tests

```powershell
npm run test:messages
```

## Build

```powershell
npm run build
```

Production files go to `dist/`.
