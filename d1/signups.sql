-- Email list for the printable cut list and new calculators.
-- The Pages Function also creates this table on the first signup.
CREATE TABLE IF NOT EXISTS signups (
  email TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  page TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
