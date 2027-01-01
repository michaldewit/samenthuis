#!/usr/bin/env bash
# Local index-only reader adapted from GCC v2 (MIT), see ../SKILL.md.
set -euo pipefail

usage() {
  echo 'Gebruik: gcc_context.sh [--summary | --last N | --decisions]' >&2
  exit 2
}

mode=${1:---last}
limit=5
case "$mode" in
  --summary|--decisions) (( $# == 1 )) || usage ;;
  --last)
    (( $# <= 2 )) || usage
    limit=${2-5}
    [[ "$limit" =~ ^([1-9]|[1-9][0-9]|100)$ ]] || usage
    ;;
  *) usage ;;
esac

index=.GCC/index.yaml
if [[ -L .GCC || -L "$index" || ! -f "$index" ]]; then
  echo 'Lokale GCC-index ontbreekt. Start vanuit de repo-root.' >&2
  exit 1
fi

# Read the flat, single-line timeline fields in the GCC v2 index.
awk -v mode="$mode" -v limit="$limit" '
  function value(line) {
    sub(/^[^:]*:[[:space:]]*/, "", line)
    sub(/^"/, "", line)
    sub(/"[[:space:]]*$/, "", line)
    return line
  }
  /^timeline:[[:space:]]*$/ { timeline=1; next }
  /^[^[:space:]]/ { timeline=0 }
  !timeline { next }
  /^  - id:/ { ++n; id[n]=value($0); next }
  n && /^    hash:/ { hash[n]=value($0) }
  n && /^    intent:/ { intent[n]=value($0) }
  n && /^    note:/ { note[n]=value($0) }
  n && /^    branch:/ { branch[n]=value($0) }
  n && /^    date:/ { date[n]=value($0) }
  END {
    start=(mode=="--last" && n>limit) ? n-limit+1 : 1
    for (i=start; i<=n; i++) {
      if (mode=="--decisions" && note[i]=="") continue
      printf "%s  %s  %s  %s\n", date[i], id[i], hash[i], intent[i]
      if (mode=="--last" && branch[i]!="") printf "  Tak: %s\n", branch[i]
      if (mode!="--summary" && note[i]!="") printf "  Notitie: %s\n", note[i]
      shown++
    }
    if (!shown && mode=="--decisions") print "Geen beslissingen vastgelegd."
  }
' "$index"
