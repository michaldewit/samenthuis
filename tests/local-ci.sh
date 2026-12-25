#!/usr/bin/env bash
# Run in the isolated Ubuntu test VM as its unprivileged user.
set -eu -o pipefail
cd "$(dirname "$0")/.."
commit=${1:-}
report() { printf '%s\t%s\t%s\t%s\n' "$commit" "$1" "$2" "${3:-}"; }
if [[ ! "$commit" =~ ^[0-9a-f]{40}$ ]] || [[ "$(git rev-parse --verify HEAD)" != "$commit" ]]; then
  report preflight FAIL 'Geef de volledige SHA van de huidige checkout op.'
  exit 2
fi
report ios-simulator NOT_RUN 'Vereist macOS en Xcode.'
report container-image NOT_RUN 'Vereist de afzonderlijke containeromgeving of hosted CI.'
missing=()
for tool in git tar go node npm python3 curl cc cosign openssl systemd-analyze trivy; do
  command -v "$tool" >/dev/null || missing+=("$tool")
done
[[ "$(uname -s)" == Linux && "$EUID" != 0 ]] || missing+=('Linux zonder root')
for binary in platform-tools/adb emulator/emulator cmdline-tools/latest/bin/{sdkmanager,avdmanager}; do
  [[ -n "${ANDROID_HOME:-}" && -x "$ANDROID_HOME/$binary" ]] || missing+=("ANDROID_HOME/$binary")
done
[[ -c /dev/kvm && -r /dev/kvm && -w /dev/kvm ]] || missing+=(/dev/kvm)
if (("${#missing[@]}")); then
  report preflight FAIL "${missing[*]}"
  for gate in core trivy-source chromium webkit android-emulator; do report "$gate" BLOCKED; done
  exit 1
fi
report preflight PASS
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir "$scratch/source" "$scratch/runner"
git archive "$commit" | tar -x -C "$scratch/source"
cd "$scratch/source"
export RUNNER_TEMP="$scratch/runner"
unset CHROMIUM
failed=0
gate() {
  local name=$1
  shift
  if "$@" >&2; then report "$name" PASS; else report "$name" FAIL; failed=1; fi
}
gate build bash -ec 'npm --prefix web ci && npm --prefix web run build'
if ((failed)); then
  for name in core trivy-source chromium webkit android-emulator; do report "$name" BLOCKED; done
  exit 1
fi
gate core bash -ec '
  python3 tests/controle.py
  bash tests/update-proef.sh
  bash tests/stateful.sh
  python3 tests/gate.py
  python3 tests/deployment.py
  bash tests/proxmox.sh
  systemd-analyze verify ops/samenthuis.service ops/samenthuis.timer
  bash tests/signing.sh
  python3 tests/dependencies.py
  go test ./internal/home -run "^TestVitalityCalendarSimulation$"
  go vet ./...
  go test -race ./...
  bash tests/server.sh
'
gate trivy-source trivy fs --scanners vuln,secret --severity HIGH,CRITICAL --exit-code 1 .
browser() {
  PROJECT="$1" bash -ec '
    node --input-type=module -e \
      "import { chromium, webkit } from \"./web/node_modules/playwright/index.mjs\"; const browser = await (process.env.PROJECT === \"android\" ? chromium : webkit).launch(); await browser.close()"
    for probe in "$PROJECT" acceptance growth scene archive setup; do bash tests/server.sh "$probe"; done
    if [[ "$PROJECT" == android ]]; then bash tests/server.sh miniature; bash tests/server.sh standalone; fi
  '
}
gate chromium browser android
gate webkit browser iphone
gate android-emulator bash tests/device/start-android.sh
report linux-summary "$(if ((failed)); then echo FAIL; else echo PASS; fi)"
exit "$failed"
