-- Checkouts that were started but not finished (for gentle reminders).
CREATE TABLE IF NOT EXISTS cart_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  phone_digits TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL DEFAULT '[]',
  total REAL NOT NULL DEFAULT 0,
  lang TEXT NOT NULL DEFAULT 'ar',
  ordered INTEGER NOT NULL DEFAULT 0,
  reminded_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_cart_drafts_phone ON cart_drafts(phone_digits);
CREATE INDEX IF NOT EXISTS idx_cart_drafts_open ON cart_drafts(ordered, updated_at);
