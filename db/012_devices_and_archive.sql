BEGIN IMMEDIATE;

CREATE TABLE sync_device (
  actor TEXT NOT NULL REFERENCES member,
  device TEXT NOT NULL,
  seen_at INTEGER NOT NULL,
  epoch TEXT NOT NULL,
  revision INTEGER NOT NULL,
  queue_state TEXT NOT NULL CHECK(queue_state IN ('empty','pending','conflict','unknown')),
  PRIMARY KEY(actor,device)
) STRICT;

CREATE TABLE sync_session (
  token TEXT PRIMARY KEY REFERENCES session(token) ON DELETE CASCADE,
  actor TEXT NOT NULL,
  device TEXT NOT NULL,
  FOREIGN KEY(actor,device) REFERENCES sync_device(actor,device)
) STRICT;

ALTER TABLE specimen ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));

PRAGMA user_version=12;
COMMIT;
