#!/usr/bin/env bash
# Local Git-only initialization adapted from GCC v2 (MIT), see ../SKILL.md.
set -euo pipefail

if (( $# != 0 )); then
  echo 'Gebruik: gcc_init.sh vanuit de repo-root' >&2
  exit 2
fi

index=.GCC/index.yaml
if [[ -L .GCC || -L "$index" ]]; then
  echo 'GCC verwacht een lokale map en index.' >&2
  exit 1
fi
prefix=$(git rev-parse --show-prefix)
if [[ -n "$prefix" ]]; then
  echo 'Start GCC vanuit de repo-root.' >&2
  exit 1
fi
if [[ -f "$index" ]]; then
  echo 'GCC is al geïnitialiseerd.'
  exit 0
fi
if [[ -e "$index" || -e .GCC/metadata.yaml ]]; then
  echo 'Bestaande GCC-indeling vraagt handmatige controle.' >&2
  exit 1
fi

export GIT_NO_LAZY_FETCH=1
hash=$(git rev-parse --verify 'refs/heads/main^{commit}' 2>/dev/null ||
  git rev-parse --verify 'refs/remotes/origin/main^{commit}')
now=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
mkdir -p .GCC
(
  set -o noclobber
  cat >"$index" <<YAML
version: 2
mode: git
created: "$now"
config:
  proactive_commits: false
  bridge_to_aiyoucli: off

current_branch: main

timeline:
  - id: INIT
    hash: $hash
    intent: "Lokale GCC-basis geïnitialiseerd"
    branch: main
    date: "$now"

worktrees: []
decisions: []
YAML
)
