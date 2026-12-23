BEGIN IMMEDIATE;
-- Stable member seats 1 and 2. Seat 0 is the household.
CREATE TABLE plant (
 seat INTEGER PRIMARY KEY CHECK(seat BETWEEN 0 AND 2),
 name TEXT NOT NULL DEFAULT '', visible INTEGER NOT NULL DEFAULT 1,
 version INTEGER NOT NULL DEFAULT 1
) STRICT;
INSERT INTO plant(seat) VALUES(0),(1),(2);
-- No backfill. Each accepted completion keeps its immutable inputs, even after undo.
CREATE TABLE growth_source (
 completion_id TEXT PRIMARY KEY REFERENCES completion,
 local_day TEXT NOT NULL, rule INTEGER NOT NULL, estimate INTEGER NOT NULL,
 task TEXT NOT NULL REFERENCES task, discretionary INTEGER NOT NULL,
 base INTEGER NOT NULL
) STRICT;
CREATE INDEX growth_day ON growth_source(local_day);
CREATE TABLE growth_credit (
 rule INTEGER NOT NULL, source TEXT NOT NULL, seat INTEGER NOT NULL REFERENCES plant,
 local_day TEXT NOT NULL, units INTEGER NOT NULL CHECK(units>0),
 PRIMARY KEY(rule,source,seat)
) STRICT;
CREATE INDEX credit_day ON growth_credit(local_day);
CREATE TABLE cutting (
 seat INTEGER NOT NULL REFERENCES plant, cycle INTEGER NOT NULL CHECK(cycle>0),
 earned_at INTEGER NOT NULL, PRIMARY KEY(seat,cycle)
) STRICT;
CREATE TABLE placement (
 seat INTEGER NOT NULL, cycle INTEGER NOT NULL, pot TEXT NOT NULL CHECK(pot IN ('klei','zee')),
 PRIMARY KEY(seat,cycle), FOREIGN KEY(seat,cycle) REFERENCES cutting
) STRICT;
PRAGMA user_version=5;
COMMIT;
