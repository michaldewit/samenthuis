BEGIN IMMEDIATE;
ALTER TABLE house_state ADD COLUMN facade TEXT NOT NULL DEFAULT 'gracht.blauw.inkt.open.groen';
ALTER TABLE house_state ADD COLUMN facade_version INTEGER NOT NULL DEFAULT 1;
PRAGMA user_version=16;
COMMIT;
