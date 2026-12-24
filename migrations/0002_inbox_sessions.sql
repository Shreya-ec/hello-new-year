CREATE TABLE IF NOT EXISTS inbox_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  expires INTEGER NOT NULL
);
