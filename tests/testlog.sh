#!/usr/bin/env bash
# Local display wrapper. The supplied command owns the checks and their result.
set -euo pipefail

if (( $# == 0 )); then
  printf '%s\n' 'Gebruik: bash tests/testlog.sh opdracht [argumenten ...]' >&2
  exit 2
fi

log=$(mktemp "${TMPDIR:-/tmp}/samenthuis-test.XXXXXXXX")
if "$@" >"$log" 2>&1; then
  printf 'PASS (0) · %s\n' "$log"
else
  status=$?
  printf 'FAIL (%s) · %s · laatste 16 regels, maximaal 1536 bytes\n' "$status" "$log" >&2
  { tail -n 16 "$log" | tail -c 1536; } >&2 || true
  exit "$status"
fi
