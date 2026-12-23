#!/usr/bin/env bash
# Disposable synthetic household. Use a local Docker daemon on a test machine.
set -euo pipefail
export ST_IMAGE=${1:?Geef de lokale testimage}
docker image inspect "$ST_IMAGE" >/dev/null
export ST_ORIGIN=http://127.0.0.1:8787
work=$(mktemp -d)
project=st-proef-$(basename "$work" | tr -dc 'a-z0-9')
cp ops/compose.example.yaml "$work/compose.yaml"
# Only these empty subdirectories inside the private 0700 temp directory.
mkdir "$work/data" "$work/exports"
chmod 0777 "$work/data" "$work/exports"
dc=(docker compose --env-file /dev/null -p "$project" -f "$work/compose.yaml")
clean(){
  "${dc[@]}" down --timeout 10
  rm -rf -- "$work"
}
trap clean EXIT
run(){ "${dc[@]}" run --pull never -T --rm --no-deps app "$@"; }
start(){
  "${dc[@]}" up --pull never --wait --wait-timeout 60 -d
  curl -fsS "$ST_ORIGIN/readyz" | grep -Fx ok
  curl -fsS "$ST_ORIGIN/" | grep -q SamenThuis
}
for name in Ada Bo; do printf 'synthetisch-%s!\n' "$name" | run add "$name"; done
start
python3 tests/shared.py
run backup /exports/proef.db
"${dc[@]}" stop app
mv "$work/data" "$work/original"
mkdir "$work/data"; chmod 0777 "$work/data"
run restore /exports/proef.db
verify(){
  start
  sleep 2
  python3 - <<'PY'
import os, json, http.cookiejar, urllib.request
url=os.environ['ST_ORIGIN']
c=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
c.open(urllib.request.Request(url+'/api/v1/session',json.dumps(dict(Name="Ada",Password="synthetisch-Ada!")).encode(),{'Origin':url,'Content-Type':'application/json'}),timeout=5)
s=json.load(c.open(url+'/api/v1/snapshot',timeout=5))
assert [x['status'] for x in s['tasks'] if x['id']=='start']==['done']
assert sum(x['actual'] for x in s['balance'])==8
print('OK één afronding en acht minuten')
PY
}
verify
"${dc[@]}" stop app
mv "$work/data" "$work/restored"
mv "$work/original" "$work/data"
verify
echo "OK Compose, export, herstel en terugzetten van de oorspronkelijke map"
