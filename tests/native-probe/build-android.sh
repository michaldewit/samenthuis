#!/usr/bin/env bash
set -euo pipefail
probe=tests/native-probe
out="${RUNNER_TEMP:?}/st-native-probe"
work=$(mktemp -d "$RUNNER_TEMP/st-native-build.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$out" "$work"/{classes,dex,assets,apk/lib/x86_64}
sdk="${ANDROID_HOME:?}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
ndk="$sdk/ndk/28.2.13676358"
cc="$ndk/toolchains/llvm/prebuilt/linux-x86_64/bin/x86_64-linux-android26-clang"
if [[ ! -f "$platform" || ! -x "$tools/d8" || ! -x "$cc" ]]; then
  "$sdk/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.0" "ndk;28.2.13676358"
fi
go version
"$cc" --version | head -1
go build -o "$work/fixture" ./cmd/samenthuis
for name in Proefbewoner Huisgenoot; do
  openssl rand -hex 16 | ST_DB="$work/household.db" "$work/fixture" add "$name"
done
test ! -s "$work/household.db-wal"
cp "$work/household.db" "$work/assets/household.db"

GOOS=android GOARCH=amd64 CGO_ENABLED=1 CC="$cc" \
  go build -trimpath -buildmode=c-shared -o "$work/apk/lib/x86_64/libstlocal.so" "./$probe/bridge"
javac --release 8 -encoding UTF-8 -classpath "$platform" -d "$work/classes" "$probe/MainActivity.java"
"$tools/d8" --min-api 26 --lib "$platform" --output "$work/dex" "$work/classes/nl/samenthuis/localprobe/MainActivity.class"
cp "$work/dex/classes.dex" "$work/apk/"
"$tools/aapt" package -f -M "$probe/AndroidManifest.xml" -I "$platform" -A "$work/assets" -F "$work/unsigned.apk"
(cd "$work/apk" && zip -q "$work/unsigned.apk" classes.dex lib/x86_64/libstlocal.so)
"$tools/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
keytool -genkeypair -keystore "$work/debug.p12" -storetype PKCS12 -storepass android \
  -alias test -keyalg RSA -keysize 2048 -validity 30 -dname "CN=SamenThuis CI debug"
"$tools/apksigner" sign --ks "$work/debug.p12" --ks-pass pass:android --out "$out/local-task-probe.apk" "$work/aligned.apk"
"$tools/apksigner" verify "$out/local-task-probe.apk"
"$tools/aapt" dump permissions "$out/local-task-probe.apk" >"$out/permissions.txt"
if grep -F 'android.permission.INTERNET' "$out/permissions.txt"; then exit 1; fi
sha256sum "$out/local-task-probe.apk"
