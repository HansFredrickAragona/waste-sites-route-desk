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

Not ported yet:

- Barangays roster, inline contact editing, flags, column filters
- Dashboard doughnuts/outreach bars
- CSV/text/email exports, CSV import
- Text templates and email drafts

The vanilla tracker in `../outreach-tracker/` remains the fallback.

## Build

```powershell
npm run build
```

Production files go to `dist/`.
