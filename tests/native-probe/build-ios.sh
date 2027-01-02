#!/usr/bin/env bash
set -euo pipefail
probe=tests/native-probe
out="${RUNNER_TEMP:?}/st-native-ios"
work=$(mktemp -d "$RUNNER_TEMP/st-native-ios-build.XXXXXX")
trap 'rm -rf "$work"' EXIT
app="$out/LocalProbe.app"
mkdir -p "$app"
machine=$(uname -m)
case "$machine" in
  arm64) arch=arm64 ;;
  x86_64) arch=amd64 ;;
  *) exit 1 ;;
esac
export PROBE_IOS_TARGET="$machine-apple-ios17.0-simulator"
export PROBE_IOS_SDK
PROBE_IOS_SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
cat >"$work/clang" <<'WRAPPER'
#!/usr/bin/env bash
exec xcrun --sdk iphonesimulator clang -target "$PROBE_IOS_TARGET" -isysroot "$PROBE_IOS_SDK" "$@"
WRAPPER
chmod +x "$work/clang"
GOOS=ios GOARCH="$arch" CGO_ENABLED=1 CC="$work/clang" \
  go build -trimpath -buildmode=c-archive -o "$work/libstlocal.a" "./$probe/bridge"
"$work/clang" -fobjc-arc -I"$work" -framework UIKit -framework Foundation -framework CoreFoundation \
  -framework Security -framework CoreGraphics "$probe/Probe.m" "$work/libstlocal.a" -o "$app/LocalProbe"
bash "$probe/fixture.sh" "$app/household.db"
cat >"$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>nl.samenthuis.localprobe</string>
<key>CFBundleExecutable</key><string>LocalProbe</string>
<key>CFBundleDisplayName</key><string>SamenThuis taakproef</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>CFBundleSupportedPlatforms</key><array><string>iPhoneSimulator</string></array>
<key>MinimumOSVersion</key><string>17.0</string>
<key>UIDeviceFamily</key><array><integer>1</integer></array>
<key>UILaunchScreen</key><dict/>
</dict></plist>
PLIST
codesign --force --sign - "$app"
xcrun vtool -show-build "$app/LocalProbe"
