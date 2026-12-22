BEGIN IMMEDIATE;
CREATE TABLE subscription(device TEXT PRIMARY KEY, actor TEXT NOT NULL REFERENCES member, payload TEXT NOT NULL CHECK(json_valid(payload))) STRICT;
PRAGMA user_version=3;
COMMIT;
