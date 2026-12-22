#!/usr/bin/env bash
# Draait zonder netwerk, echte containers of productiedata.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
export ST_HOME="$tmp"
export PATH="$tmp:$PATH"
export previous="ghcr.io/michaldewit/samenthuis@sha256:$(printf 'a%.0s' {1..64})"
next="ghcr.io/michaldewit/samenthuis@sha256:$(printf 'b%.0s' {1..64})"
echo "ST_IMAGE=$previous" > .env
cp "$root/ops/compose.example.yaml" compose.yaml
echo proef >cosign.pub
cat >docker <<'MOCK'
#!/usr/bin/env bash
echo "$*" >> calls
case "$*" in
  'compose ps -q app') echo old ;;
  inspect*) echo "$previous" ;;
  'image inspect --format'*) echo st01 ;;
  'compose --env-file '*" up "*) [[ ${FAIL_NEW:-} != 1 ]] ;;
esac
MOCK
printf '%s\n' '#!/bin/sh' 'test "$REJECT" != 1' >cosign
printf '%s\n' '#!/bin/sh' 'echo ok' >curl
chmod +x docker cosign curl
if bash "$root/ops/update.sh" "ghcr.io/michaldewit/samenthuis:latest" 2>/dev/null; then exit 1; fi
if REJECT=1 bash "$root/ops/update.sh" "$next" 2>/dev/null; then exit 1; fi
if grep -q '^pull ' calls; then exit 1; fi
if FAIL_NEW=1 bash "$root/ops/update.sh" "$next" 2>/dev/null; then exit 1; fi
grep -q '^compose up --pull never' calls
grep -Fxq "ST_IMAGE=$previous" .env
bash "$root/ops/update.sh" "$next" >/dev/null
grep -Fxq "ST_IMAGE=$next" .env
grep -Fxq "ST_IMAGE=$previous" .env.previous
echo 'OK  updateproef met simulaties voor weigering, herstel en succes'
