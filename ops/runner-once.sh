#!/usr/bin/env bash
# Run interactively as the unprivileged runner user inside a fresh throwaway VM.
set -euo pipefail
if [[ $(id -u) == 0 || $# != 1 || ! -x "$1/config.sh" || ! -x "$1/run.sh" ]]; then
  echo 'Geef als gewone gebruiker de map met de gecontroleerde GitHub-runner op.' >&2
  exit 2
fi
if [[ $(id -Gn) =~ (^|[[:space:]])(sudo|docker|lxd|libvirt|disk)([[:space:]]|$) ]]; then
  echo 'De runnergebruiker heeft een bevoorrechte groep.' >&2
  exit 2
fi
cd -- "$1"
if [[ -e .runner || -e .credentials ]]; then
  echo 'Begin in een lege, opnieuw opgebouwde VM met een verse runnerinstallatie.' >&2
  exit 2
fi
./config.sh --url https://github.com/michaldewit/samenthuis \
  --name "samenthuis-ci-$(hostname -s)" --labels samenthuis-isolated-linux \
  --work _work --ephemeral
exec ./run.sh
