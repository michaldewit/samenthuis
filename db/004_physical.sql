BEGIN IMMEDIATE;
ALTER TABLE task ADD COLUMN physical TEXT NOT NULL DEFAULT 'onbekend'
 CHECK(physical IN ('onbekend','licht','gemiddeld','zwaar'));
PRAGMA user_version=4;
COMMIT;
