#!/usr/bin/env bash
# Alleen na handmatig sluiten van de proxy. Houd die dicht tot na controle.
set -euo pipefail
umask 077
cd "${ST_HOME:?Installatiemap ontbreekt}"
case "${ST_MAINTENANCE:-}" in closed|tailscale) ;; *) exit 1 ;; esac
exec 8>.update.lock
flock -n 8
unset ST_IMAGE
test -s cosign.pub && test -s data/home.db && test -d exports
test ! -L data
test "$(grep -c '^ST_IMAGE=' .env)" = 1
old=$(sed -n 's/^ST_IMAGE=//p' .env)
ref=${1:?Geef een digest}
for image in "$old" "$ref"; do
  [[ "$image" =~ ^ghcr\.io/michaldewit/samenthuis@sha256:[a-f0-9]{64}$ ]]
  cosign verify --key ./cosign.pub --insecure-ignore-tlog "$image" >/dev/null
done
running=$(docker compose ps -q app)
test -n "$running"
test "$(docker inspect --format '{{.Config.Image}}' "$running")" = "$old"
docker pull "$ref"
for image in "$old" "$ref"; do
  test "$(docker image inspect --format '{{index .Config.Labels "nl.samenthuis.stage"}}' "$image")" = stateful
done
slot=$(mktemp -d checkpoint.XXXXXXXX)
cp -p .env "$slot/previous"
sed "s|^ST_IMAGE=.*|ST_IMAGE=$ref|" .env > "$slot/candidate"
candidate=(docker compose --env-file "$slot/candidate")
"${candidate[@]}" config --quiet
if [[ $ST_MAINTENANCE == tailscale ]]; then
  (set -C; : > maintenance)
  tailscale serve --https=443 off
fi
docker compose stop app
rollback(){
  trap - EXIT INT TERM
  if test -d "$slot/data"; then
    "${candidate[@]}" stop app || exit 2
    if test -d data; then mv data "$slot/failed" || exit 2; fi
    mv "$slot/data" data || exit 2
  fi
  cp -p "$slot/previous" .env || exit 2
  docker compose up --pull never --wait --wait-timeout 75 -d || exit 2
  exit 1
}
trap rollback EXIT
trap 'exit 1' INT TERM
docker compose run --rm --no-deps app backup "/exports/$slot.db"
mv data "$slot/data"
cp -a "$slot/data" data
"${candidate[@]}" up --pull never --wait --wait-timeout 75 -d
curl -fsS --max-time 5 http://127.0.0.1:8787/readyz | grep -Fxq ok
mv "$slot/candidate" .env
trap - EXIT INT TERM
echo "Controleer beide accounts vóór heropening. Bewaar $slot en exports/$slot.db samen."
