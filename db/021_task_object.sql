BEGIN IMMEDIATE;
CREATE TABLE household_object (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES household_room(id),
  kind TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  UNIQUE(room_id,kind,label),
  UNIQUE(id,room_id)
) STRICT;
CREATE TABLE task_object_binding (
  task_id TEXT PRIMARY KEY REFERENCES task(id),
  room_id TEXT NOT NULL REFERENCES household_room(id),
  object_id TEXT,
  FOREIGN KEY(object_id,room_id) REFERENCES household_object(id,room_id)
) STRICT;
PRAGMA user_version=21;
COMMIT;
