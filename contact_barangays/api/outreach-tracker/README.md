# Outreach Tracker API

Small PHP 8 + PDO API for the Vue outreach tracker.

## Local database

SQLite by default at `storage/outreach.sqlite`. The file is gitignored.
The schema mirrors `schema.postgres.sql`, so switching to Postgres later only
needs the `DB_*` environment variables and a re-run of `seed.php`.

## Setup

```powershell
php seed.php
php -S 127.0.0.1:8080 public/index.php
```

`seed.php` rebuilds the local database from the existing CSVs in
`../outreach-tracker/data/`. It never writes to those CSVs.

## Endpoints

- `GET /api/health`
- `GET /api/state` — `{ barangays, meetings, counts }`
- `GET /api/meetings`
- `POST /api/meetings`
- `PUT /api/meetings/{id}`
- `DELETE /api/meetings/{id}`
- `POST /api/meetings/merge` — `{ source_id, target_id }`

Writes accept `version` for an optimistic-concurrency check and return `409`
when the row changed elsewhere.

## Postgres

```powershell
$env:DB_DRIVER = "pgsql"
$env:DB_HOST = "127.0.0.1"
$env:DB_PORT = "5432"
$env:DB_DATABASE = "outreach_tracker"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "your-password"
php seed.php
php -S 127.0.0.1:8080 public/index.php
```

The API chooses `schema.postgres.sql` automatically. Do not commit `.env` or a
database file.
