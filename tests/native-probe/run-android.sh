#!/usr/bin/env bash
set -euo pipefail
package=nl.samenthuis.localprobe
out="${RUNNER_TEMP:?}/st-native-probe"
xml="$RUNNER_TEMP/st-native-window.xml"
dump() {
  adb shell uiautomator dump /sdcard/st-native-window.xml >/dev/null &&
    adb shell cat /sdcard/st-native-window.xml >"$xml"
}
wait_text() {
  for i in {1..18}; do
    if dump; then
      if python3 tests/native-probe/assert-ui.py "$xml" text "$1"; then return; else
        if [[ $? == 2 ]]; then return 1; fi
      fi
    fi
    sleep 1
  done
  printf 'UI ontving geen %s\n' "$1" >&2
  return 1
}
tap() {
  local x y point
  point=$(python3 tests/native-probe/assert-ui.py "$xml" tap "$1")
  read -r x y <<<"$point"
  adb shell input tap "$x" "$y"
}
receipt() { python3 tests/native-probe/assert-ui.py "$xml" receipt ''; }
start() { adb shell am start -W -n "$package/.MainActivity"; }
stop() {
  adb shell am force-stop "$package"
  if adb shell pidof "$package"; then return 1; fi
}
diagnostics() { adb logcat -b all -d -s STLocalProbe:E AndroidRuntime:E libc:F | tail -80; }
trap diagnostics ERR

adb install "$out/local-task-probe.apk"
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell settings get global airplane_mode_on | tr -d '\r' | grep -Fx 1
start
wait_text "Status: open"
python3 tests/native-probe/assert-ui.py "$xml" text "Vaatwasser uitruimen"
tap Afronden
wait_text "Status: done"
done_receipt=$(receipt)
adb exec-out screencap -p >"$out/afgerond.png"
stop
start
wait_text "Status: done"
test "$(receipt)" = "$done_receipt"
tap "Ongedaan maken"
wait_text "Status: open"
undo_receipt=$(receipt)
test "$undo_receipt" != "$done_receipt"
stop
start
wait_text "Status: open"
test "$(receipt)" = "$undo_receipt"
adb exec-out screencap -p >"$out/ongedaan.png"
bytes=$(adb shell run-as "$package" stat -c %s files/household.db | tr -d '\r')
test "$bytes" -gt 0
printf 'Android %s · vliegtuigmodus · private database %s bytes\n%s\n%s\n' \
  "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" "$bytes" "$done_receipt" "$undo_receipt" | tee "$out/resultaat.txt"
