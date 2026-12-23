BEGIN IMMEDIATE;
CREATE TABLE growth_preference (
 seat INTEGER PRIMARY KEY REFERENCES member(seat),
 personal_since INTEGER NOT NULL DEFAULT 0,
 shared_since INTEGER NOT NULL DEFAULT 0,
 sarcasm INTEGER NOT NULL DEFAULT 0 CHECK(sarcasm BETWEEN 0 AND 2)
) STRICT;
-- Missing rows retain the opt-out defaults, including after a restore.
PRAGMA user_version=11;
COMMIT;
