"""Fail closed on skipped projects, duplicated work or incorrect groceries."""
import json
import os
from pathlib import Path
import sqlite3
import sys

report = json.loads(Path("test-results/report.json").read_text())
stats = report["stats"]
assert stats["expected"] == 1 and not any(stats[k] for k in ("unexpected", "skipped", "flaky")), stats
assert report["suites"][0]["specs"][0]["tests"][0]["projectName"] == sys.argv[1]
with sqlite3.connect(f"file:{os.environ['ST_DB']}?mode=ro", uri=True) as db:
    def rows(sql):
        return db.execute(sql).fetchall()
    assert rows("select count(*),count(distinct occurrence_id) from completion") == [(3, 3)]
    assert rows("select count(*) from effort") == [(3,)]
    assert rows("select count(*) from activity where kind='done'") == [(3,)]
    assert rows("select count(*) from receipt where http_code=409") == [(2,)]
    assert rows("select state,quantity from grocery order by state") == [('bought','1'), ('open','1')]
    print("OK", sys.argv[1], "3 unieke afrondingen, 3 tijdposten, 2 conflicten, 1 open product")
