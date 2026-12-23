BEGIN IMMEDIATE;
CREATE TABLE reward (
 id TEXT PRIMARY KEY, wallet_scope TEXT NOT NULL CHECK(wallet_scope IN ('personal','shared')),
 name TEXT NOT NULL, cost INTEGER NOT NULL CHECK(cost BETWEEN 0 AND 5000),
 state TEXT NOT NULL CHECK(state IN ('active','disabled','archived')),
 version INTEGER NOT NULL DEFAULT 1
) STRICT;
INSERT INTO reward VALUES
 ('film','personal','Film kiezen',10,'active',1),('maaltijd','personal','Favoriete avondmaaltijd',15,'active',1),
 ('ontbijt','personal','Ontbijt op bed',25,'active',1),('eten','shared','Samen uit eten',50,'active',1),
 ('avond','shared','Date night',75,'active',1),('plant','shared','Een echte kamerplant',100,'active',1),
 ('weekend','shared','Weekendje weg',500,'active',1);
CREATE TABLE redemption (
 id TEXT PRIMARY KEY, reward TEXT NOT NULL, label TEXT NOT NULL, wallet INTEGER NOT NULL REFERENCES plant,
 requester TEXT NOT NULL REFERENCES member, cost INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('pending','accepted','declined','cancelled','fulfilled')),
 created INTEGER NOT NULL, version INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE TABLE redemption_event (
 id TEXT PRIMARY KEY, redemption TEXT NOT NULL REFERENCES redemption, state TEXT NOT NULL,
 actor TEXT NOT NULL REFERENCES member, at INTEGER NOT NULL
) STRICT;
CREATE TABLE decoration (
 id TEXT PRIMARY KEY, item TEXT NOT NULL, seat INTEGER NOT NULL REFERENCES plant, acquired INTEGER NOT NULL,
 UNIQUE(item,seat)
) STRICT;
CREATE TABLE long_open (
 occurrence TEXT PRIMARY KEY REFERENCES occurrence
) STRICT;
INSERT INTO long_open
 SELECT o.id FROM occurrence o JOIN schedule s ON s.id=o.schedule_id JOIN task t ON t.id=s.task_id
 WHERE o.status IN ('open','review') AND o.slot<>o.id AND t.category NOT IN ('Katten','Was')
 AND o.original_day<=date('now','-7 days') AND o.due_at<=(unixepoch()-604800)*1000
 AND NOT EXISTS(SELECT 1 FROM activity a WHERE a.target=o.id AND a.kind IN ('later','skip'));
CREATE TABLE real_plant (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, notes TEXT NOT NULL, acquired TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
 photo BLOB
) STRICT;
PRAGMA user_version=8;
COMMIT;
