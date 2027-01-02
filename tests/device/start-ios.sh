#!/usr/bin/env bash
set -euo pipefail
# Select an iPhone already provisioned with the default Xcode runtime.
UDID=$(xcrun simctl list devices available --json | python3 -c '
import json,sys
for runtime,devices in sorted(json.load(sys.stdin)["devices"].items(),reverse=True):
    if ".iOS-" not in runtime: continue
    for device in devices:
        if device["name"].startswith("iPhone"):
            print(device["name"], runtime, file=sys.stderr)
            print(device["udid"])
            sys.exit()
sys.exit("Geen iPhone-simulator beschikbaar")')
export UDID
trap 'xcrun simctl shutdown "$UDID" || true' EXIT
xcrun simctl bootstatus "$UDID" -b
if [[ ${1:-} == native-probe ]]; then
  bash tests/native-probe/run-ios.sh
  exit
fi
xcrun simctl help openurl
xcrun simctl help push
# Warm Safari while the Go test binary is being built.
xcrun simctl launch "$UDID" com.apple.mobilesafari || echo "Safari wordt via openurl gestart."
bash tests/server.sh simulator
