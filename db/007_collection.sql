BEGIN IMMEDIATE;
CREATE TABLE collection_clock (
  since INTEGER PRIMARY KEY
) STRICT;
INSERT INTO collection_clock SELECT min(coalesce((select min(c.received_at) from growth_source g join completion c on c.id=g.completion_id),unixepoch()*1000),unixepoch()*1000);
CREATE TABLE species_unlock (
 species TEXT NOT NULL, seat INTEGER NOT NULL REFERENCES plant, earned INTEGER NOT NULL,
 source TEXT NOT NULL, PRIMARY KEY(species,seat)
) STRICT;
CREATE TABLE specimen (
 id TEXT PRIMARY KEY, seat INTEGER NOT NULL REFERENCES plant, species TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
 acquired INTEGER NOT NULL, source TEXT NOT NULL, cycle INTEGER, version INTEGER NOT NULL DEFAULT 1, UNIQUE(seat,cycle)
) STRICT;
INSERT INTO specimen(id,seat,species,name,acquired,source)
 SELECT 'starter-'||seat,seat,case seat when 0 then 'monstera' when 1 then 'pilea' else 'calathea' end,name,
 (select since from collection_clock),'starter' from plant;
CREATE TABLE collection_display (
 seat INTEGER PRIMARY KEY REFERENCES plant, specimen TEXT NOT NULL UNIQUE REFERENCES specimen
) STRICT;
INSERT INTO collection_display SELECT seat,id FROM specimen;
CREATE TABLE next_species (
 seat INTEGER PRIMARY KEY REFERENCES plant, species TEXT NOT NULL
) STRICT;
PRAGMA user_version=7;
COMMIT;
