#!/usr/bin/env bash
set -euo pipefail
src="$PWD/tests/device/webview"
cd "$(mktemp -d)"
export PATH="$ANDROID_HOME/build-tools/35.0.0:$PATH"
sdk="$ANDROID_HOME/platforms/android-35/android.jar"
javac -source 8 -target 8 -classpath "$sdk" -d . "$src/MainActivity.java"
d8 --min-api 29 --lib "$sdk" --output . nl/samenthuis/probe/MainActivity.class
aapt package -f -M "$src/AndroidManifest.xml" -I "$sdk" -F probe.apk
zip -q probe.apk classes.dex
zipalign -f 4 probe.apk aligned.apk
export TEST_PASS=$(openssl rand -hex 16)
keytool -genkeypair -keystore probe.jks -storepass:env TEST_PASS -keypass:env TEST_PASS -alias probe -keyalg RSA -validity 1 -dname CN=probe
apksigner sign --ks probe.jks --ks-pass env:TEST_PASS aligned.apk
adb install aligned.apk
