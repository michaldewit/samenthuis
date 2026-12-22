#!/usr/bin/env bash
set -euo pipefail
test -c /dev/kvm
sudo setfacl -m "u:$(id -un):rw" /dev/kvm
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
# Keep adb and the emulator on the runner's same disposable Android home.
export ANDROID_USER_HOME="$HOME/.android" ANDROID_EMULATOR_HOME="$HOME/.android" ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
# Compile before starting the emulator to avoid competing for runner memory.
go build -o "$RUNNER_TEMP/st" ./cmd/samenthuis
adb start-server
image="system-images;android-35;google_apis_playstore;x86_64"
sdkmanager "$image" "platforms;android-35" "build-tools;35.0.0" >/dev/null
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
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell dumpsys package com.android.chrome | grep versionName
if ! bash tests/server.sh avd; then
  adb logcat -b crash -d -t 80 || true
  adb shell dumpsys activity activities | grep -E 'ResumedActivity|topResumedActivity' || true
  adb shell uiautomator dump /sdcard/probe.xml >/dev/null || true
  adb shell cat /sdcard/probe.xml | grep -o 'resource-id="[^"]*"' | sort -u | head -40 || true
  exit 1
fi
