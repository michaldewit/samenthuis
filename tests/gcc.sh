#!/usr/bin/env bash
set -euo pipefail
scripts=$(cd "$(dirname "$0")/../.agents/skills/gcc/scripts" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

git init -q -b main "$tmp/repo"
cd "$tmp/repo"
git -c user.name=Fixture -c user.email=fixture@example.invalid commit -qm 'Synthetische start' --allow-empty
main=$(git rev-parse HEAD)
git switch -qc proef
git -c user.name=Fixture -c user.email=fixture@example.invalid commit -qm 'Andere tak' --allow-empty
head=$(git rev-parse HEAD)
printf 'lokaal\n' > notitie.txt
git add notitie.txt

"$scripts/gcc_init.sh"
cp .GCC/index.yaml "$tmp/initial"
"$scripts/gcc_init.sh"
cmp .GCC/index.yaml "$tmp/initial"
grep -Fx "    hash: $main" .GCC/index.yaml
grep -Fx '  proactive_commits: false' .GCC/index.yaml
grep -Fx '  bridge_to_aiyoucli: off' .GCC/index.yaml
test "$(git branch --show-current)" = proef
test "$(git rev-parse HEAD)" = "$head"
test "$(git diff --cached --name-only)" = notitie.txt

mkdir "$tmp/bin"
for command in git gh curl wget; do
  printf '#!/usr/bin/env bash\ntouch "$GCC_UNEXPECTED"\nexit 99\n' > "$tmp/bin/$command"
  chmod +x "$tmp/bin/$command"
done
export GCC_UNEXPECTED="$tmp/unexpected"
context() { PATH="$tmp/bin:$PATH" "$scripts/gcc_context.sh" "$@"; }

before=$(git status --porcelain=v1 --untracked-files=all)
refs=$(git for-each-ref --format='%(refname) %(objectname)')
context --summary | grep -F "INIT  $main"
context --last 1 | grep -Fx '  Tak: main'
context --decisions | grep -Fx 'Geen beslissingen vastgelegd.'
if context --last 0 || context --full; then
  echo 'GCC heeft een ongeldige optie geaccepteerd.' >&2
  exit 1
fi
test ! -e "$GCC_UNEXPECTED"
test "$before" = "$(git status --porcelain=v1 --untracked-files=all)"
test "$refs" = "$(git for-each-ref --format='%(refname) %(objectname)')"
cmp .GCC/index.yaml "$tmp/initial"
# A separate fixture verifies the bounded view and the upstream note convention.
mkdir -p "$tmp/history/.GCC"
cat > "$tmp/history/.GCC/index.yaml" <<'YAML'
version: 2
timeline:
  - id: INIT
    intent: "Oorspronkelijk moment"
  - id: LOG
    intent: "Vervolgmoment"
    note: "Bewuste keuze"
decisions: []
YAML
(
  cd "$tmp/history"
  test "$(context --summary | wc -l)" -eq 2
  test "$(context --last 1 | head -n 1)" = '  LOG    Vervolgmoment'
  test "$(context --last 1 | wc -l)" -eq 2
  context --decisions | grep -Fx '  Notitie: Bewuste keuze'
)
test ! -e "$GCC_UNEXPECTED"
printf '%s\n' 'OK GCC init, idempotentie, main-anker en lokale context'
