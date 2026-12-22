BEGIN IMMEDIATE;
INSERT OR IGNORE INTO home VALUES(1,'Europe/Amsterdam',lower(hex(randomblob(16))),0);
CREATE TABLE session(token TEXT PRIMARY KEY, actor TEXT REFERENCES member, csrf TEXT NOT NULL, expires INTEGER NOT NULL, touched INTEGER NOT NULL) STRICT;
PRAGMA user_version=2;
COMMIT;
