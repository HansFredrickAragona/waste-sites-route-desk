CREATE TABLE IF NOT EXISTS barangays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT UNIQUE,
  name TEXT NOT NULL,
  email TEXT DEFAULT '',
  barangay_phone TEXT DEFAULT '',
  punong_name TEXT DEFAULT '',
  punong_phone TEXT DEFAULT '',
  email_sent TEXT DEFAULT '',
  text_sent TEXT DEFAULT '',
  replied TEXT DEFAULT '',
  has_meeting TEXT DEFAULT 'No',
  meeting_override TEXT DEFAULT '',
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS meetings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barangay_id INTEGER NOT NULL REFERENCES barangays(id) ON DELETE CASCADE,
  barangay_name TEXT NOT NULL,
  meeting_date TEXT DEFAULT '',
  meeting_time TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Not set',
  remark TEXT DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS meetings_barangay_idx ON meetings(barangay_id);
CREATE INDEX IF NOT EXISTS meetings_status_idx ON meetings(status);
