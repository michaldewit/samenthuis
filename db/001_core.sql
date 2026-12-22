-- Ontwerp voor precies één huishouden. Pas deze migratie één keer toe.
-- Unix-tijden in milliseconden, lokale dagen volgens ISO 8601.
PRAGMA foreign_keys = ON;
BEGIN IMMEDIATE;
CREATE TABLE home (
  id INTEGER PRIMARY KEY CHECK(id=1), timezone TEXT NOT NULL, epoch TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0
) STRICT;
INSERT INTO home(id,timezone,epoch) VALUES(1,'Europe/Amsterdam',lower(hex(randomblob(16))));
CREATE TABLE member (
  id TEXT PRIMARY KEY, seat INTEGER NOT NULL UNIQUE CHECK(seat IN (1,2)),
  name TEXT NOT NULL, login TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, disabled INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE task (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, checklist TEXT NOT NULL CHECK(json_valid(checklist)),
  owner TEXT REFERENCES member, minutes INTEGER NOT NULL CHECK(minutes BETWEEN 0 AND 1440),
  load TEXT NOT NULL CHECK(load IN ('laag','gemiddeld','hoog')), enabled INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE TABLE schedule (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES task, starts TEXT NOT NULL, ends_exclusive TEXT,
  rule TEXT NOT NULL CHECK(json_valid(rule)), rotation TEXT NOT NULL CHECK(rotation IN ('fixed','anyone','alternate')),
  missed TEXT NOT NULL CHECK(missed IN ('carry_one','review')), next_person TEXT REFERENCES member,
  CHECK(ends_exclusive IS NULL OR ends_exclusive>starts), UNIQUE(task_id,starts)
) STRICT;
CREATE UNIQUE INDEX one_current ON schedule(task_id) WHERE ends_exclusive IS NULL;
CREATE TABLE occurrence (
  id TEXT PRIMARY KEY, schedule_id TEXT NOT NULL REFERENCES schedule, original_day TEXT NOT NULL,
  slot TEXT NOT NULL, due_at INTEGER NOT NULL, owner_at_plan TEXT REFERENCES member,
  planned TEXT REFERENCES member, assigned TEXT REFERENCES member,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','done','skipped','review','cancelled')),
  version INTEGER NOT NULL DEFAULT 1, chain TEXT, parent_id TEXT REFERENCES occurrence,
  snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), UNIQUE(schedule_id,original_day,slot)
) STRICT;
CREATE INDEX due ON occurrence(status,due_at);
CREATE UNIQUE INDEX child_step ON occurrence(parent_id,schedule_id) WHERE parent_id IS NOT NULL AND status!='cancelled';
CREATE TABLE completion (
  id TEXT PRIMARY KEY, occurrence_id TEXT NOT NULL REFERENCES occurrence,
  recorded_by TEXT NOT NULL REFERENCES member, performer TEXT NOT NULL REFERENCES member,
  done_at INTEGER NOT NULL, received_at INTEGER NOT NULL, undone_at INTEGER, previous_rotation TEXT REFERENCES member
) STRICT;
CREATE UNIQUE INDEX one_active ON completion(occurrence_id) WHERE undone_at IS NULL;
CREATE TABLE effort (
  completion_id TEXT NOT NULL REFERENCES completion, person TEXT NOT NULL REFERENCES member,
  minutes INTEGER NOT NULL CHECK(minutes BETWEEN 0 AND 1440), estimated INTEGER NOT NULL CHECK(estimated IN(0,1)),
  PRIMARY KEY(completion_id,person)
) STRICT;
CREATE TABLE receipt (
  actor TEXT NOT NULL REFERENCES member, action_id TEXT NOT NULL, payload_hash TEXT NOT NULL,
  result TEXT NOT NULL CHECK(json_valid(result)), http_code INTEGER NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY(actor,action_id)
) STRICT;
CREATE TABLE activity (
  rev INTEGER PRIMARY KEY, actor TEXT REFERENCES member, target TEXT NOT NULL, kind TEXT NOT NULL,
  at_ms INTEGER NOT NULL, detail TEXT NOT NULL CHECK(json_valid(detail))
) STRICT;
CREATE TABLE grocery (
  id TEXT PRIMARY KEY, label TEXT NOT NULL, normalized TEXT NOT NULL, quantity TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('open','bought','removed')), version INTEGER NOT NULL DEFAULT 1,
  changed_by TEXT NOT NULL REFERENCES member, changed_at INTEGER NOT NULL
) STRICT;
CREATE UNIQUE INDEX open_product ON grocery(normalized) WHERE state='open';
CREATE TABLE absence (
  id TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES member, from_day TEXT NOT NULL, through_day TEXT NOT NULL,
  CHECK(through_day>=from_day)
) STRICT;
CREATE TABLE reminder (
  device TEXT NOT NULL, member_id TEXT NOT NULL REFERENCES member, local_day TEXT NOT NULL, kind TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('ready','sending','sent','failed','expired')), expires_at INTEGER NOT NULL,
  PRIMARY KEY(device,local_day,kind)
) STRICT;
PRAGMA user_version=1;
COMMIT;
