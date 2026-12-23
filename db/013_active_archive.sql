BEGIN IMMEDIATE;
CREATE TABLE plant_archive_preference (
  actor TEXT NOT NULL REFERENCES member,
  seat INTEGER NOT NULL REFERENCES plant,
  PRIMARY KEY(actor,seat)
) STRICT;

CREATE TABLE plant_archive_warning (
  actor TEXT NOT NULL REFERENCES member,
  seat INTEGER NOT NULL REFERENCES plant,
  critical_since INTEGER NOT NULL,
  acknowledged_at INTEGER NOT NULL,
  consent_revision INTEGER,
  consent_at INTEGER,
  PRIMARY KEY(actor,seat)
) STRICT;

CREATE TABLE active_plant_archive (
  id TEXT PRIMARY KEY,
  seat INTEGER NOT NULL REFERENCES plant,
  archived_at INTEGER NOT NULL,
  critical_since INTEGER NOT NULL,
  score INTEGER NOT NULL,
  restored_at INTEGER,
  restore_reason TEXT CHECK(restore_reason IN ('manual','recovery','opt-out'))
) STRICT;
CREATE UNIQUE INDEX one_active_plant_archive ON active_plant_archive(seat) WHERE restored_at IS NULL;

-- A legacy session which disappears cannot provide evidence about its queue.
CREATE TABLE sync_unknown_session (token TEXT PRIMARY KEY) STRICT;

PRAGMA user_version=13;
COMMIT;
