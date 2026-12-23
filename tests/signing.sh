#!/usr/bin/env bash
# Real offline Cosign signature with an ephemeral test key. No registry access.
set -euo pipefail
umask 077
root=$PWD
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
export COSIGN_PASSWORD=$(openssl rand -hex 24)
cosign generate-key-pair
python3 "$root/ops/manifest.py" create v1.0.1 "$(printf 'a%.0s' {1..40})" "ghcr.io/michaldewit/samenthuis@sha256:$(printf 'b%.0s' {1..64})" >release.json
cosign sign-blob --yes --use-signing-config=false --tlog-upload=false --new-bundle-format=false --key cosign.key --output-signature release.sig release.json
python3 "$root/ops/manifest.py" verify cosign.pub release.json release.sig
echo 'OK tijdelijke Cosign-sleutel en ondertekend manifest'
