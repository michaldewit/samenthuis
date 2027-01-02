#!/usr/bin/env bash
set -euo pipefail
out="${RUNNER_TEMP:?}/st-native-ios"
device=${UDID:?}
package=nl.samenthuis.localprobe
xcrun simctl install "$device" "$out/LocalProbe.app"
data=$(xcrun simctl get_app_container "$device" "$package" data)
directory="$data/Library/Application Support"
result="$directory/result.json"
launch() {
  rm -f "$result"
  xcrun simctl launch "$device" "$package" "$1"
  for i in {1..25}; do
    if [[ -s "$result" ]]; then return; fi
    sleep 1
  done
  echo "Geen lokaal antwoord voor $1" >&2
  return 1
}
assert_state() {
  python3 - "$result" "$1" <<'PY'
import json
import sys
with open(sys.argv[1]) as file:
    value = json.load(file)
assert value["Error"] == "", value["Error"]
task = value["State"]["Task"]
assert task["Title"] == "Vaatwasser uitruimen", task
assert task["Status"] == sys.argv[2], task
receipt = value["Receipt"]
if receipt:
    print(receipt["ID"], receipt["Rev"])
PY
}
stop() { xcrun simctl terminate "$device" "$package"; }
launch read
initial=$(assert_state open)
test -z "$initial"
stop
launch done
done_receipt=$(assert_state done)
test -n "$done_receipt"
xcrun simctl io "$device" screenshot "$out/afgerond.png"
stop
launch read
test "$(assert_state done)" = "$done_receipt"
stop
launch undo
undo_receipt=$(assert_state open)
test -n "$undo_receipt"
test "$undo_receipt" != "$done_receipt"
stop
launch read
test "$(assert_state open)" = "$undo_receipt"
xcrun simctl io "$device" screenshot "$out/ongedaan.png"
test -s "$directory/household.db"
printf 'iPhone-simulator · private SQLite · herstart bevestigd\n%s\n%s\n' "$done_receipt" "$undo_receipt" | tee "$out/resultaat.txt"
