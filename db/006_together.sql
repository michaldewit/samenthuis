BEGIN IMMEDIATE;
CREATE TABLE flower (
 id TEXT PRIMARY KEY, sender TEXT NOT NULL REFERENCES member, recipient TEXT NOT NULL REFERENCES member,
 kind TEXT NOT NULL CHECK(kind IN ('tulp','roos','zonnebloem','madelief','korenbloem')),
 note TEXT NOT NULL, sent INTEGER NOT NULL, task TEXT REFERENCES occurrence
) STRICT;
CREATE UNIQUE INDEX flower_once ON flower(sender,task) WHERE task IS NOT NULL;
CREATE TABLE week_cutting (
 week TEXT PRIMARY KEY, earned_at INTEGER NOT NULL,
 pot TEXT CHECK(pot IN ('klei','zee'))
) STRICT;
PRAGMA user_version=6;
COMMIT;
