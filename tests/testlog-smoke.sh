#!/usr/bin/env bash
set -euo pipefail
wrapper=$(cd "$(dirname "$0")" && pwd)/testlog.sh
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export TMPDIR="$tmp"

output=$(bash "$wrapper" bash -c 'printf "%s\n" "$1"; printf "stderr\n" >&2' bash 'letterlijk argument')
log=${output#PASS (0) · }
test "$output" = "PASS (0) · $log"
test "$(cat "$log")" = $'letterlijk argument\nstderr'
test "$(find "$log" -perm 600 -print)" = "$log"

status=0
bash "$wrapper" bash -c '
  for ((i=1; i<=40; i++)); do printf "regel %s\n" "$i"; done
  printf "%2048s\n" x >&2
  printf "laatste fout\n" >&2
  exit 42
' >"$tmp/out" 2>"$tmp/error" || status=$?
test "$status" -eq 42
test ! -s "$tmp/out"
line=$(head -n 1 "$tmp/error")
log=${line#FAIL (42) · }
log=${log%% · laatste*}
test "$(wc -l < "$log")" -eq 42
grep -Fx 'regel 1' "$log" >/dev/null
grep -Fx 'laatste fout' "$tmp/error" >/dev/null
test "$(tail -n +2 "$tmp/error" | wc -c)" -eq 1536
test "$(tail -n +2 "$tmp/error" | wc -l)" -le 16

status=0
bash "$wrapper" bash -c '
  for ((i=1; i<=40; i++)); do printf "regel %s\n" "$i"; done
  exit 7
' >"$tmp/out" 2>"$tmp/error" || status=$?
test "$status" -eq 7
test "$(tail -n +2 "$tmp/error" | wc -l)" -eq 16
test "$(sed -n '2p' "$tmp/error")" = 'regel 25'

status=0
bash "$wrapper" >"$tmp/out" 2>"$tmp/error" || status=$?
test "$status" -eq 2
grep -F 'Gebruik:' "$tmp/error" >/dev/null
printf '%s\n' 'OK testlog: uitvoer, log, afkapping en exitstatus'
