CREATE TABLE household_layout (
  id INTEGER PRIMARY KEY CHECK(id=1),
  dwelling TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0)
) STRICT;
CREATE TABLE household_floor (
  id TEXT PRIMARY KEY,
  layout_id INTEGER NOT NULL REFERENCES household_layout(id),
  level INTEGER,
  UNIQUE(layout_id,level)
) STRICT;
CREATE TABLE household_room (
  id TEXT PRIMARY KEY,
  floor_id TEXT NOT NULL REFERENCES household_floor(id),
  kind TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80),
  position INTEGER NOT NULL CHECK(position>=0),
  archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1)),
  legacy_key TEXT UNIQUE
) STRICT;
