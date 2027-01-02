#!/usr/bin/env bash
set -euo pipefail
if [[ ! -c /dev/kvm || ! -r /dev/kvm || ! -w /dev/kvm ]]; then
  echo 'Deze proef vereist lees- en schrijftoegang tot /dev/kvm.' >&2
  exit 1
fi
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
# Keep adb and the emulator on the runner's same disposable Android home.
export ANDROID_USER_HOME="$HOME/.android" ANDROID_EMULATOR_HOME="$HOME/.android" ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
# Compile before starting the emulator to avoid competing for runner memory.
if [[ ${1:-} != native-probe ]]; then
  go build -o "$RUNNER_TEMP/st" ./cmd/samenthuis
fi
adb start-server
image="system-images;android-35;google_apis_playstore;x86_64"
sdkmanager "$image" >/dev/null
echo no | avdmanager create avd -n samen -k "$image" -d pixel_6
emulator -list-avds | grep -Fx samen
emulator -avd samen -accel on -no-window -gpu swiftshader -feature -Vulkan -memory 3072 -cores 2 -no-audio -no-boot-anim -no-snapshot -camera-back none -camera-front none >"$RUNNER_TEMP/avd.log" 2>&1 &
avd=$!
trap 'adb emu kill || true' EXIT
for i in {1..120}; do
  if ! kill -0 "$avd"; then tail -50 "$RUNNER_TEMP/avd.log"; exit 1; fi
  if [[ $i -eq 15 || $i -eq 45 ]]; then
    adb devices
    if adb devices | grep -q unauthorized; then
      echo 'ADB-autorisatie ontbreekt op de tijdelijke emulator.'
      exit 1
    fi
  fi
  if [[ $(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r') == 1 ]]; then break; fi
  sleep 2
done
adb shell getprop sys.boot_completed | grep 1
# sys.boot_completed can precede Launcher resuming and taking focus from Chrome.
# Leave enough screen time for native onboarding. Doze is still forced below.
for i in {1..25}; do
  if adb shell settings put system screen_off_timeout 600000 &&
     adb shell input keyevent KEYCODE_WAKEUP &&
     adb shell wm dismiss-keyguard &&
     adb shell dumpsys activity activities | grep -E 'ResumedActivity.*[Ll]auncher'; then
    ready=yes
    break
  fi
  sleep 1
done
if [[ ${ready:-} != yes ]]; then
  adb devices -l
  adb shell dumpsys activity activities | grep ResumedActivity || true
  tail -25 "$RUNNER_TEMP/avd.log"
  exit 1
fi
if [[ ${1:-} == native-probe ]]; then
  bash tests/native-probe/run-android.sh
  exit
fi
# Play Services can still replace its module provider after Launcher resumes.
# Require a stable provider process before opening Chrome for its first run.
stable=0
last_pid=
for check in {1..28}; do
  pid=$(adb shell pidof com.google.android.gms 2>/dev/null || true)
  if [[ -n "$pid" && "$pid" == "$last_pid" ]]; then
    stable=$((stable+1))
    if [[ $stable == 10 ]]; then break; fi
  else
    stable=0
  fi
  last_pid=$pid
  sleep 1
done
if [[ $stable != 10 ]]; then
  echo "Play Services did not stabilize before Chrome's first run."
  adb shell dumpsys activity exit-info com.google.android.gms | head -30 || true
  exit 1
fi
adb shell dumpsys package com.android.chrome | grep versionName
if ! bash tests/server.sh avd; then
  adb shell dumpsys power | grep -E "mWakefulness=|mScreenOffTimeoutSetting=" || true
  adb shell dumpsys activity exit-info com.android.chrome | head -35 || true
  adb logcat -b crash -d -t 80 || true
  adb shell dumpsys activity activities | grep -E 'ResumedActivity|topResumedActivity' || true
  adb shell uiautomator dump /sdcard/probe.xml >/dev/null || true
  adb shell cat /sdcard/probe.xml | grep -o 'resource-id="[^"]*"' | sort -u | head -40 || true
  exit 1
fi
