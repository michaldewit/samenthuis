#!/usr/bin/env bash
set -euo pipefail
export PROGRESS=$(mktemp)
node tests/device/proxy.mjs &
proxy=$!
trap 'kill "$proxy" || true' EXIT
wait_stage(){
  for ((i=0;i<60;i++)); do
    if grep -q '^error ' "$PROGRESS"; then cat "$PROGRESS"; exit 1; fi
    if grep -Fxq "$1" "$PROGRESS"; then return; fi
    sleep 1
  done
  echo "Geen bevestiging voor $1"; cat "$PROGRESS"; exit 1
}
curl -fsS --retry 5 --retry-connrefused "$ST_ORIGIN/readyz"
if [[ "$1" == avd ]]; then
  adb reverse tcp:18081 tcp:18081
  adb shell pm path com.android.chrome | grep '^package:'
  package=com.android.chrome
  launcher(){
    adb shell dumpsys activity activities | grep -F 'ResumedActivity' | grep -F 'com.google.android.apps.nexuslauncher/'
  }
  wait_home(){
    for attempt in {1..15}; do
      if launcher; then return; fi
      sleep 1
    done
    return 1
  }
  dispatch(){
    adb shell am start -W -a android.intent.action.VIEW -d "$1" -p "$package"
  }
  open_app(){
    local stage= form_pid redirected=no
    case "$1" in
      */__smoke) stage=smoke ;;
      *fast) stage=fast-recovered ;;
      *restart) stage=reopened ;;
      *) stage=form ;;
    esac
    dispatch "$1"
    form_pid=$(adb shell pidof "$package")
    for check in {1..12}; do
      if grep -q '^error ' "$PROGRESS"; then cat "$PROGRESS"; return 1; fi
      if grep -Fxq "$stage" "$PROGRESS"; then return; fi
      test "$(adb shell pidof "$package")" = "$form_pid" || return 1
      # ChromeLauncherActivity is a trampoline, not the actual tab.
      if adb shell dumpsys activity activities | grep -E 'ResumedActivity.*com.android.chrome/.*(ChromeTabbedActivity|FirstRunActivity)'; then return; fi
      if [[ "$check" -ge 4 && "$redirected" == no ]] && launcher; then
        if grep -Fxq "$stage" "$PROGRESS"; then return; fi
        echo "Intent left Launcher foreground before $stage, refocusing Chrome PID $form_pid"
        dispatch "$1"
        test "$(adb shell pidof "$package")" = "$form_pid" || return 1
        redirected=yes
      fi
      sleep 1
    done
    echo "Chrome did not become active for $stage"
    return 1
  }
  adb logcat -b crash -c
  open_app "$ST_ORIGIN/__smoke"
  refocused=no
  dependency_recovered=no
  for attempt in {1..14}; do
    sleep 2
    if grep -Fxq smoke "$PROGRESS"; then break; fi
    if ! adb shell pidof "$package"; then
      # A cold Play Store image can restart its provider during first run.
      # Repair only this evidenced runner dependency, before opening the app.
      if [[ "$dependency_recovered" == no ]] &&
          adb shell dumpsys activity exit-info "$package" | grep -F 'DEPENDENCY DIED' &&
          launcher; then
        dependency_recovered=yes
        for poll in {1..10}; do
          if adb shell pidof com.google.android.gms; then break; fi
          sleep 1
        done
        adb shell pidof com.google.android.gms
        open_app "$ST_ORIGIN/__smoke"
      else
        break
      fi
    fi
    # Before the first handshake only, return to the still-running browser
    # if the cold AVD has returned to Launcher. Never restart a dead process.
    if [[ "$refocused" == no ]] && launcher; then
      pid=$(adb shell pidof "$package")
      if grep -Fxq smoke "$PROGRESS"; then break; fi
      echo "Launcher took focus before smoke, returning to Chrome PID $pid"
      open_app "$ST_ORIGIN/__smoke"
      test "$(adb shell pidof "$package")" = "$pid"
      refocused=yes
    fi
    if timeout 12 adb shell uiautomator dump /sdcard/probe.xml | grep -F "dumped to:"; then
      python3 tests/device/chrome-onboarding.py
    fi
  done
  if ! grep -Fxq smoke "$PROGRESS"; then
    adb logcat -d -s chromium:E AndroidRuntime:E libc:F | tail -30
    exit 1
  fi
  echo "Android lifecycle engine: $package" | tee -a "$GITHUB_STEP_SUMMARY"
else
  open_app(){
    # A cold Simulator may time out while dispatching the URL. Never restart
    # the test if WebKit has already sent the expected handshake.
    local url=$1 expected=form
    if [[ "$url" == *restart ]]; then expected=reopened; fi
    for attempt in 1 2 3; do
      if xcrun simctl openurl "$UDID" "$url"; then return; fi
      sleep 3
      if grep -Fxq "$expected" "$PROGRESS"; then return; fi
      if grep -q '^error ' "$PROGRESS"; then return 1; fi
    done
    return 1
  }
fi
open_app "$ST_ORIGIN/"
wait_stage signed-in
wait_stage queued
if [[ "$1" == avd ]]; then
  # Stop immediately after local acknowledgement. No waiting for sync.
  adb shell am force-stop "$package"
  if adb shell pidof "$package"; then exit 1; fi
  echo "Chrome stopped at $(date -u +%FT%T.%3NZ)"
  open_app "$ST_ORIGIN/?fast"
  wait_stage fast-recovered
fi
if [[ "$1" == avd ]]; then
  adb shell input keyevent KEYCODE_HOME
  wait_home
  # Repeat while still offline after entering deep idle.
  adb shell dumpsys battery unplug
  adb shell dumpsys deviceidle force-idle
  adb shell dumpsys deviceidle get deep | grep -w IDLE
  adb shell am force-stop "$package"
  if adb shell pidof "$package"; then exit 1; fi
  adb shell dumpsys deviceidle unforce
  adb shell dumpsys battery reset
  adb shell input keyevent KEYCODE_WAKEUP
  adb shell wm dismiss-keyguard
  wait_home
else
  xcrun simctl terminate "$UDID" com.apple.mobilesafari
fi
open_app "$ST_ORIGIN/?restart"
if [[ "$1" == avd ]]; then
  # Chrome may show its own tab-restore prompt after force-stop. Decline only
  # native first-run/restore UI. Never interact with the page during replay.
  for attempt in 1 2; do
    if grep -Fxq verified "$PROGRESS"; then break; fi
    if timeout 10 adb shell uiautomator dump /sdcard/probe.xml | grep -F "dumped to:"; then
      python3 tests/device/chrome-onboarding.py
    fi
  done
fi
wait_stage verified
python3 - <<'PY'
import os, sqlite3
db=sqlite3.connect("file:"+os.environ['ST_DB']+"?mode=ro",uri=True)
assert db.execute("select count(*),sum(minutes) from completion c join effort e on e.completion_id=c.id where c.occurrence_id='start'").fetchone()==(1,8)
print("OK OS restart, one completion, eight minutes")
PY
