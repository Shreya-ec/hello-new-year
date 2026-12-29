-- A random receipt deduplicates retries. No visitor, device or exact timestamp.
CREATE TABLE IF NOT EXISTS honest_feedback (
  receipt TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  reason TEXT NOT NULL,
  comment TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS honest_by_day ON honest_feedback(day, reason);
