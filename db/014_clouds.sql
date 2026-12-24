BEGIN;
ALTER TABLE growth_source ADD COLUMN boost TEXT NOT NULL DEFAULT '' CHECK(boost IN ('','stapel','regen','storm','sluier','inhaal'));
ALTER TABLE growth_source ADD COLUMN percent INTEGER NOT NULL DEFAULT 100 CHECK(percent BETWEEN 100 AND 125);
PRAGMA user_version=14;
COMMIT;
