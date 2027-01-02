#!/usr/bin/env bash
set -euo pipefail
db="${1:?pad naar de synthetische database}"
work=$(mktemp -d "${RUNNER_TEMP:?}/st-native-fixture.XXXXXX")
trap 'rm -rf "$work"' EXIT
go build -o "$work/fixture" ./cmd/samenthuis
for name in Proefbewoner Huisgenoot; do
  openssl rand -hex 16 | ST_DB="$db" "$work/fixture" add "$name"
done
test ! -s "$db-wal"
