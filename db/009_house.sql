BEGIN IMMEDIATE;
CREATE TABLE house_state (
 id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL,
 everyday INTEGER NOT NULL CHECK(everyday IN(0,1))
) STRICT;
INSERT INTO house_state VALUES(1,1,0);
CREATE TABLE house_placement (
 item TEXT PRIMARY KEY, slot TEXT NOT NULL UNIQUE
) STRICT;
INSERT INTO house_placement SELECT specimen, 'raam-'||seat FROM collection_display;
CREATE TABLE house_move (
 id TEXT PRIMARY KEY, actor TEXT NOT NULL REFERENCES member, revision INTEGER NOT NULL UNIQUE,
 item TEXT NOT NULL, before_slot TEXT, after_slot TEXT, displaced TEXT, reversed INTEGER NOT NULL DEFAULT 0
) STRICT;
PRAGMA user_version=9;
COMMIT;
