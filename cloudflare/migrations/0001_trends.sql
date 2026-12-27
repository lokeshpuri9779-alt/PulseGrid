CREATE TABLE IF NOT EXISTS trend_snapshot (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL,
  generated_at TEXT NOT NULL,
  source_errors TEXT NOT NULL DEFAULT '[]'
);
