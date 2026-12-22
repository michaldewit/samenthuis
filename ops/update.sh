#!/usr/bin/env bash
# Alleen voor ST-01 zonder datamigraties. Verifieer een exacte kandidaat en herstel bij een mislukte healthcheck.
set -euo pipefail
cd "${ST_HOME:-/opt/samenthuis}"
umask 077
exec 8>.update.lock
flock -n 8 || { echo 'Er draait al een update.'; exit 1; }
test -f .env && test -f compose.yaml && test -s cosign.pub
ref=${1:?Geef de volledige referentie uit image.txt op}
[[ "$ref" =~ ^ghcr\.io/michaldewit/samenthuis@sha256:[a-f0-9]{64}$ ]] || { echo 'Onverwachte imagenaam of digest.'; exit 1; }
unset ST_IMAGE
test "$(grep -c '^ST_IMAGE=' .env)" = 1
old=$(sed -n 's/^ST_IMAGE=//p' .env)
running=$(docker compose ps -q app)
if [[ -n "$running" ]]; then
  [[ "$old" =~ ^ghcr\.io/michaldewit/samenthuis@sha256:[a-f0-9]{64}$ ]]
  test "$(docker inspect --format '{{.Config.Image}}' "$running")" = "$old"
  docker image inspect "$old" >/dev/null
fi
# De beheersleutel is vooraf via een vertrouwd kanaal geplaatst. De publicatie gebruikt geen publiek log.
cosign verify --key ./cosign.pub --insecure-ignore-tlog "$ref" >/dev/null
docker pull "$ref"
test "$(docker image inspect --format '{{index .Config.Labels "nl.samenthuis.stage"}}' "$ref")" = "st01" || {
  echo 'Andere fase. Gebruik de migratieprocedure.'; exit 1;
}
tmp=$(mktemp .env.candidate.XXXXXX)
trap 'rm -f "$tmp"' EXIT
sed "s|^ST_IMAGE=.*|ST_IMAGE=$ref|" .env > "$tmp"
docker compose --env-file "$tmp" config --quiet
if docker compose --env-file "$tmp" up --pull never --wait --wait-timeout 75 -d && curl -fsS --max-time 5 http://127.0.0.1:8787/readyz | grep -Fxq ok; then
  cp -p .env .env.previous
  mv "$tmp" .env
  echo "Actief: $ref"
else
  echo 'Controle mislukt. Vorige configuratie blijft behouden.' >&2
  if [[ -n "$running" ]]; then
    docker compose up --pull never --wait --wait-timeout 75 -d
  else
    docker compose --env-file "$tmp" stop app
  fi
  exit 1
fi
