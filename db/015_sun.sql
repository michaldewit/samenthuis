-- Extend the constrained weather catalogue without recalculating any award.
BEGIN IMMEDIATE;
ALTER TABLE growth_source RENAME COLUMN boost TO previous_boost;
ALTER TABLE growth_source ADD COLUMN boost TEXT NOT NULL DEFAULT ''
  CHECK(boost IN ('','stapel','regen','storm','sluier','inhaal','zon'));
UPDATE growth_source SET boost=previous_boost;
ALTER TABLE growth_source DROP COLUMN previous_boost;
PRAGMA user_version=15;
COMMIT;
