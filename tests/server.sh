#!/usr/bin/env bash
# Draai na npm --prefix web run build.
set -euo pipefail
tmp=$(mktemp -d)
pid=
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" || true; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
go build -o "$tmp/st" ./cmd/samenthuis
export ST_DB="$tmp/live.db" ST_LISTEN=127.0.0.1:18080 ST_ORIGIN=http://127.0.0.1:18080
if [[ ${1:-} == avd || ${1:-} == simulator ]]; then export ST_ORIGIN=http://127.0.0.1:18081; fi
if [[ ${1:-} == setup ]]; then
  export ST_SETUP=on
else
  for name in Ada Bo; do printf 'synthetisch-%s!\n' "$name" | "$tmp/st" add "$name"; done
fi
"$tmp/st" serve &
pid=$!
curl -fsS --retry 5 --retry-connrefused "http://$ST_LISTEN/readyz"
kill -0 "$pid"
if [[ ${1:-} == avd || ${1:-} == simulator ]]; then
  bash tests/device/run.sh "$1"
elif [[ ${1:-} == setup ]]; then
  node tests/account-setup.mjs
elif [[ ${1:-} == android || ${1:-} == iphone ]]; then
  web/node_modules/.bin/playwright test --config web/mobile/playwright.config.mjs --project "$1"
  python3 tests/mobile.py "$1"
elif [[ ${1:-} == standalone ]]; then
  node tests/device/standalone.mjs
elif [[ ${1:-} == growth ]]; then
  node tests/growth-journey.mjs
elif [[ ${1:-} == clouds ]]; then
  node tests/clouds.mjs
elif [[ ${1:-} == miniature ]]; then
  node tests/miniature.mjs
elif [[ ${1:-} == facade ]]; then
  node tests/facade.mjs
elif [[ ${1:-} == facade-composition ]]; then
  node tests/facade-composition.mjs
elif [[ ${1:-} == room-pilot ]]; then
  node tests/room-pilot.mjs
elif [[ ${1:-} == layout-config ]]; then
  node tests/layout-config.mjs
elif [[ ${1:-} == layout-room ]]; then
  node tests/layout-room.mjs
elif [[ ${1:-} == art-cache ]]; then
  node tests/art-cache.mjs
elif [[ ${1:-} == reference-exterior ]]; then
  node tests/reference-exterior.mjs
elif [[ ${1:-} == room-furnishing ]]; then
  node tests/room-furnishing.mjs
elif [[ ${1:-} == room-tasks ]]; then
  node tests/room-tasks.mjs
elif [[ ${1:-} == rooms ]]; then
  node tests/rooms.mjs
elif [[ ${1:-} == scene ]]; then
  node tests/window-scene.mjs
elif [[ ${1:-} == archive ]]; then
  node tests/active-archive.mjs
elif [[ ${1:-} == acceptance ]]; then
  node tests/acceptance.mjs
elif [[ ${1:-} == browser ]]; then
  node tests/offline.mjs
else
  python3 tests/shared.py
fi
"$tmp/st" backup "$tmp/export.db"
ST_DB="$tmp/restore.db" "$tmp/st" restore "$tmp/export.db"
test -s "$tmp/restore.db"
if [[ ${1:-} == facade ]]; then
  python3 - "$tmp/restore.db" <<'PYTHON'
import sqlite3
import sys
with sqlite3.connect(sys.argv[1]) as db:
    assert db.execute("SELECT facade, facade_version FROM house_state").fetchone() == (
        "land.zand.rood.linnen.bloei.hoeve", 11)
PYTHON
fi
if [[ ${1:-} == clouds ]]; then
  python3 - "$tmp/live.db" "$tmp/restore.db" <<'PYTHON'
import sqlite3
import sys

def bonuses(path):
    with sqlite3.connect(path) as db:
        return db.execute(
            "select completion_id, boost, percent from growth_source where boost != '' order by completion_id"
        ).fetchall()

original = bonuses(sys.argv[1])
assert original and any(row[1:] == ("stapel", 115) for row in original), original
assert bonuses(sys.argv[2]) == original
PYTHON
fi
echo 'OK CLI backup/restore'
if [[ ${1:-} == room-pilot ]]; then
  python3 - "$tmp/restore.db" <<'PYTHON'
import sqlite3
import sys

with sqlite3.connect(sys.argv[1]) as db:
    restored = dict(db.execute("select item,slot from house_placement where item in ('starter-1','chair-fixture')"))
    assert restored == {
        "starter-1": "v:legacy-woonkamer:kamerplank",
        "chair-fixture": "v:legacy-woonkamer:boekenkasthoek",
    }, restored
PYTHON
fi
if [[ ${1:-} == room-furnishing ]]; then
  python3 - "$tmp/restore.db" "${ST_FURNISHING:-vloerlamp}" <<'PYTHON'
import sqlite3
import sys

with sqlite3.connect(sys.argv[1]) as db:
    model = sys.argv[2]
    anchor = "kamerplank" if model == "boeken" else "boekenkasthoek"
    restored = db.execute(
        "select d.seat,p.slot,r.cost from decoration d join redemption r on r.id=d.id "
        "join house_placement p on p.item=d.id where d.item=?", (model,)
    ).fetchall()
    assert restored == [(1, "v:legacy-woonkamer:" + anchor, 7)], restored
PYTHON
fi
