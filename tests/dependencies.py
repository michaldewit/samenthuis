"""Inventory after npm ci and build. Uses Go and the installed npm lock."""
from pathlib import Path
import json
import re
import subprocess


def read(path):
    return json.loads(Path(path).read_text())


def require(condition, reason):
    if not condition:
        raise SystemExit(reason)


pkg = read("web/package.json")
lock = read("web/package-lock.json")["packages"]
runtime = pkg["dependencies"]
dev = pkg["devDependencies"]
for section in ("dependencies", "devDependencies"):
    require(lock[""][section] == pkg[section], section + " differs from lock")
    for name in pkg[section]:
        require((Path("web/node_modules") / name / "package.json").is_file(), name + " missing")
require("playwright" in dev and "@playwright/test" not in dev, "Use one Playwright runner")
require(lock["node_modules/playwright"]["version"] == dev["playwright"], "Pin Playwright exactly")
packages = {k: v for k, v in lock.items() if k}
production = sum(not v.get("dev") for v in packages.values())
print("npm runtime / dev / locked / installed", len(runtime), len(dev), len(packages),
      sum((Path("web") / k).exists() for k in packages))
print("runtime incl. indirect / dev incl. indirect / optional",
      production, len(packages) - production, sum(bool(v.get("optional")) for v in packages.values()))
built = list(Path("web/dist/assets").iterdir())
for suffix in (".woff2", ".css", ".js"):
    require(any(p.suffix == suffix and p.stat().st_size for p in built), "Missing asset " + suffix)

modules = json.loads(subprocess.check_output(["go", "mod", "edit", "-json"]))["Require"]
direct = {m["Path"] for m in modules if not m.get("Indirect")}
linked = set(subprocess.check_output(
    ["go", "list", "-buildvcs=false", "-mod=readonly", "-deps", "-f", "{{with .Module}}{{.Path}}{{end}}", "./cmd/samenthuis"],
    text=True).split())
require(direct <= linked, "Review direct Go modules no longer used by the application")
print("Go direct / indirect", len(direct), len(modules) - len(direct))

actions = set()
for workflow in Path(".github/workflows").glob("*.yml"):
    for name, sha in re.findall(r"(?m)^\s*(?:- )?uses: ([^@\s]+)@(\S+)", workflow.read_text()):
        require(re.fullmatch("[a-f0-9]{40}", sha), "Pin action " + name)
        actions.add(name)
print("Actions", len(actions), sorted(actions))
for line in Path("Dockerfile").read_text().splitlines():
    if line.startswith("FROM ") and line != "FROM scratch":
        require(re.search("@sha256:[0-9a-f]{64} ", line), "Pin builder images")
