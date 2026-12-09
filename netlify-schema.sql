CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  event TEXT NOT NULL,
  event_date TEXT,
  location TEXT,
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL,
  original_key TEXT NOT NULL,
  preview_key TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at BIGINT NOT NULL
);
