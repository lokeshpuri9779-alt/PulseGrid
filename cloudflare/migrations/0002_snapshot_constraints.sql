CREATE TABLE trend_snapshot_constrained (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL CHECK (json_valid(payload) AND json_type(payload) = 'object'),
  generated_at TEXT NOT NULL CHECK (length(generated_at) > 0),
  source_errors TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(source_errors) AND json_type(source_errors) = 'array')
);

INSERT INTO trend_snapshot_constrained (id, payload, generated_at, source_errors)
SELECT id, payload, generated_at, source_errors
FROM trend_snapshot;

DROP TABLE trend_snapshot;
ALTER TABLE trend_snapshot_constrained RENAME TO trend_snapshot;
