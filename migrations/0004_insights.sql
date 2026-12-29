-- One aggregate counter dictionary per India calendar day, never visitor rows.
CREATE TABLE IF NOT EXISTS insights_daily (
  day TEXT PRIMARY KEY,
  counters TEXT NOT NULL CHECK (json_valid(counters))
) WITHOUT ROWID;
