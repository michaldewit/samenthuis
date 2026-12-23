#!/usr/bin/env bash
set -euo pipefail
root=$PWD
export ST_HOME=$(mktemp -d)
trap 'rm -rf "$ST_HOME"' EXIT
cd "$ST_HOME"
mkdir data exports
echo original >data/home.db
echo synthetic >cosign.pub
export PATH="$PWD:$PATH" ST_MAINTENANCE=closed
export old=ghcr.io/michaldewit/samenthuis@sha256:$(printf 'a%.0s' {1..64})
next=ghcr.io/michaldewit/samenthuis@sha256:$(printf 'b%.0s' {1..64})
echo "ST_IMAGE=$old" >.env
cat >docker <<'MOCK'
#!/bin/bash
case "$*" in
 'compose ps -q app') echo running;;
 inspect*) echo "$old";;
 'image inspect'*) echo stateful;;
 'compose run'*) test "${FAIL:-}" != backup;;
 'compose --env-file '*" up "*) echo migrated >data/home.db; test "${FAIL:-}" != start;;
esac
MOCK
printf '%s\n' '#!/bin/sh' 'test "$FAIL" != signature' >cosign
printf '%s\n' '#!/bin/sh' 'test "$FAIL" != health && echo ok' >curl
chmod +x docker cosign curl
for fault in signature backup start health; do
 if FAIL=$fault bash "$root/ops/stateful-update.sh" "$next"; then exit 1;fi
 grep -Fxq original data/home.db
 grep -Fxq "ST_IMAGE=$old" .env
done
bash "$root/ops/stateful-update.sh" "$next"
grep -Fxq migrated data/home.db
grep -Fxq "ST_IMAGE=$next" .env
echo 'OK stateful rollback'
