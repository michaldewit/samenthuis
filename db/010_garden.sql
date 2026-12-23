BEGIN IMMEDIATE;
CREATE TABLE garden_project (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, created INTEGER NOT NULL, creator TEXT NOT NULL REFERENCES member,
 awarded INTEGER
) STRICT;
CREATE TABLE project_occurrence (
 project TEXT NOT NULL REFERENCES garden_project, occurrence TEXT NOT NULL UNIQUE REFERENCES occurrence,
 PRIMARY KEY(project,occurrence)
) STRICT;
CREATE TABLE memory_star (
 actor TEXT NOT NULL REFERENCES member, memory TEXT NOT NULL, PRIMARY KEY(actor,memory)
) STRICT;
PRAGMA user_version=10;
COMMIT;
