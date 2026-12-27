CREATE TRIGGER IF NOT EXISTS trend_snapshot_validate_insert
BEFORE INSERT ON trend_snapshot
WHEN NOT json_valid(NEW.payload)
  OR json_type(NEW.payload) <> 'object'
  OR length(trim(NEW.generated_at)) = 0
  OR NOT json_valid(NEW.source_errors)
  OR json_type(NEW.source_errors) <> 'array'
BEGIN
  SELECT RAISE(ABORT, 'invalid trend_snapshot row');
END;

CREATE TRIGGER IF NOT EXISTS trend_snapshot_validate_update
BEFORE UPDATE ON trend_snapshot
WHEN NOT json_valid(NEW.payload)
  OR json_type(NEW.payload) <> 'object'
  OR length(trim(NEW.generated_at)) = 0
  OR NOT json_valid(NEW.source_errors)
  OR json_type(NEW.source_errors) <> 'array'
BEGIN
  SELECT RAISE(ABORT, 'invalid trend_snapshot row');
END;
