BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS growth_pending_effect (
  kind TEXT PRIMARY KEY CHECK(kind IN ('project','archive'))
) STRICT;
PRAGMA user_version=19;
COMMIT;
