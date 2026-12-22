#!/usr/bin/env bash
# Gebruik vanuit het uitgepakte pakket op een computer met Git en GitHub CLI.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=michaldewit/samenthuis
export GH_HOST=github.com
test "$(gh api user --jq .login)" = michaldewit || { echo 'Meld aan als michaldewit met gh auth login.' >&2; exit 1; }
python3 tests/controle.py
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
# Alleen de distributiebestanden uit de meegeleverde lijst worden gekopieerd.
python3 - "$tmp" <<'PY'
import hashlib, pathlib, sys
root = pathlib.Path(sys.argv[1])
for line in pathlib.Path("MANIFEST.sha256").read_text().splitlines():
    digest, filename = line.split('  ',1)
    src = pathlib.Path(filename)
    if src.is_absolute() or '..' in src.parts or src.is_symlink() or hashlib.sha256(src.read_bytes()).hexdigest()!=digest:
        sys.exit('Bestand wijkt af: '+filename)
    dst = root / src
    dst.parent.mkdir(parents=True,exist_ok=True)
    dst.write_bytes(src.read_bytes())
PY
if gh repo view "$repo" --json isPrivate >/dev/null 2>&1; then
  test "$(gh repo view "$repo" --json isPrivate --jq .isPrivate)" = true || { echo 'Stop. Doel is niet privé.'; exit 1; }
else
  gh repo create "$repo" --private --disable-wiki
fi
test "$(gh repo view "$repo" --json isPrivate --jq .isPrivate)" = true
url="https://github.com/$repo.git"
gitcmd=(git -c credential.helper= -c "credential.https://github.com.helper=!gh auth git-credential")
cd "$tmp"
git init -q -b main
git remote add origin "$url"
refs=$("${gitcmd[@]}" ls-remote --heads origin)
branch=main
if test -n "$refs"; then
  "${gitcmd[@]}" fetch origin main
  # Alleen een lege repository of een startcommit met alleen README wordt ondersteund.
  test "$(git ls-tree -r --name-only origin/main)" = README.md || { echo 'Stop. Repository bevat al projectbestanden.'; exit 1; }
  git reset --mixed origin/main
  branch=setup/samenthuis-github
  git switch -c "$branch"
fi
git add .
git -c user.name=michaldewit -c user.email=93602085+michaldewit@users.noreply.github.com commit -qm 'Start SamenThuis met private build en lokale uitrol'
"${gitcmd[@]}" push origin "HEAD:refs/heads/$branch"
if test "$branch" != main; then
  gh pr create --repo "$repo" --base main --head "$branch" --title 'SamenThuis op GitHub' --body 'Technische basis en ontwerp. Controleer CI en Security vóór samenvoegen.'
fi
gh repo view "$repo" --json url,isPrivate
