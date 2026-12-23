"""Local approval and pull. Run from the dedicated VM as root."""
import argparse
import datetime
import getpass
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import tempfile

from manifest import verify

HERE = Path(__file__).resolve().parent
HOME = Path("/srv/samenthuis")
COMPOSE = ["docker", "compose"]
URL = "http://127.0.0.1:8787"


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def run(*cmd, **kwargs):
    return subprocess.run(cmd, check=True, **kwargs)


def output(*cmd):
    return run(*cmd, stdout=subprocess.PIPE, text=True).stdout.strip()


def audit(event):
    line = f"{datetime.datetime.now(datetime.timezone.utc).isoformat()} {event}"
    with open("deployment.log", "a") as log:
        print(line, file=log)
    print(line, flush=True)


def read(folder):
    return verify("cosign.pub", folder / "release.json", folder / "release.sig")


def version(item):
    return tuple(map(int, item["version"][1:].split(".")))


def check(item):
    ref = item["image"]
    run("cosign", "verify", "--key", "./cosign.pub", "--insecure-ignore-tlog", ref,
        stdout=subprocess.DEVNULL)
    run("docker", "pull", ref)
    labels = json.loads(output("docker", "image", "inspect", "--format", "{{json .Config.Labels}}", ref))
    require(labels.get("nl.samenthuis.stage") == "stateful" and
            labels.get("org.opencontainers.image.revision") == item["commit"], "Verkeerd image")


def approve(source, expected):
    stage = Path(tempfile.mkdtemp(dir=".", prefix="approval."))
    try:
        for name in ("release.json", "release.sig"):
            shutil.copyfile(source / name, stage / name)
        item = read(stage)
        require(item["version"] == expected, "Versie wijkt af")
        if Path("current").exists():
            require(version(item) > version(read(Path("current"))), "Geen nieuwere versie")
        check(item)
        require(not Path("approved").exists(), "Eerst de bestaande keuze afhandelen")
        stage.rename("approved")
        audit(f"approved {expected} {item['image']}")
    finally:
        if stage.exists():
            shutil.rmtree(stage)


def install(item, names):
    require(len(names) == 2 and names[0].casefold() != names[1].casefold(), "Kies twee accounts")
    require(not any(Path(p).exists() for p in (".env", "data", "exports", "compose.yaml")),
            "Onverwachte bestaande installatie")
    status = json.loads(output("tailscale", "status", "--json"))
    host = status["Self"]["DNSName"].rstrip(".")
    require(status["BackendState"] == "Running" and re.fullmatch(r"[a-z0-9.-]+\.ts\.net", host),
            "Tailscale is niet gereed")
    require(not json.loads(output("tailscale", "serve", "status", "--json") or "{}"),
            "Gebruik een eigen VM zonder Serve-configuratie")
    secrets = []
    for name in names:
        require(name.strip() == name and 0 < len(name.encode()) <= 48, "Ongeldige naam")
        pw = getpass.getpass(f"Wachtwoord voor {name}: ")
        require(14 <= len(pw.encode()) <= 256 and pw == getpass.getpass("Nogmaals: "),
                "Controleer het wachtwoord (14–256 bytes)")
        secrets.append(pw)
    Path("maintenance").touch(exist_ok=False)
    for folder in ("data", "exports"):
        os.mkdir(folder, 0o700)
        os.chown(folder, 10001, 10001)
    shutil.copyfile(HERE / "compose.example.yaml", "compose.yaml")
    Path(".env").write_text(f"ST_IMAGE={item['image']}\nST_ORIGIN=https://{host}\n")
    run(*COMPOSE, "config", "--quiet")
    for name, pw in zip(names, secrets):
        run(*COMPOSE, "run", "--pull", "never", "-T", "--rm", "--no-deps", "app", "add", name,
            input=(pw + "\n").encode())
    run(*COMPOSE, "up", "--pull", "never", "--wait", "--wait-timeout", "75", "-d")
    run("curl", "-fsS", "--max-time", "5", URL + "/readyz")


def update(old, item):
    require("ST_IMAGE=" + old["image"] in Path(".env").read_text().splitlines(),
            "Huidige installatie wijkt af")
    db = sqlite3.connect("file:data/home.db?mode=ro", uri=True)
    try:
        schema = db.execute("pragma user_version").fetchone()[0]
    finally:
        db.close()
    require(item["schema"] >= old["schema"], "Geen schemadaling")
    require(item["minimum"] <= schema <= item["schema"], "Incompatibele database")
    require(shutil.disk_usage(".").free > 3 * sum(p.stat().st_size for p in Path("data").iterdir()),
            "Onvoldoende ruimte voor rollback")
    run("bash", HERE / "stateful-update.sh", item["image"],
        env=dict(os.environ, ST_HOME=str(Path.cwd()), ST_MAINTENANCE="tailscale"))


def deploy(args):
    approved, current = Path("approved"), Path("current")
    if args.action == "apply" and not approved.exists():
        return
    require(not Path("maintenance").exists(), "Controleer eerst de onderbroken installatie")
    if args.action == "approve":
        approve(args.source, args.version)
        return
    item = read(approved)
    initial = args.action == "install"
    require(initial != current.exists(), "Gebruik install eenmaal en daarna apply")
    if not initial:
        old = read(current)
        require(version(item) > version(old), "Geen downgrade")
    check(item)
    audit(f"start {args.action} {item['version']} {item['image']}")
    if initial:
        install(item, args.names)
    else:
        update(old, item)
        current.rename("previous-" + old["version"])
    approved.rename(current)
    run("tailscale", "serve", "--bg", "--https=443", URL)
    Path("maintenance").unlink()
    audit("ready " + item["version"])


def main():
    import fcntl
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="action", required=True)
    approval = sub.add_parser("approve")
    approval.add_argument("source", type=Path)
    approval.add_argument("version")
    sub.add_parser("install").add_argument("names", nargs=2)
    sub.add_parser("apply")
    args = parser.parse_args()
    if args.action == "approve":
        args.source = args.source.resolve()
    require(os.geteuid() == 0, "Alleen lokaal als beheerder")
    os.umask(0o077)
    os.chdir(HOME)
    for name in ("ST_IMAGE", "ST_ORIGIN", "COMPOSE_FILE", "COMPOSE_PROJECT_NAME", "COMPOSE_ENV_FILES"):
        os.environ.pop(name, None)
    with open(".deploy.lock", "a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            deploy(args)
        except BaseException:
            audit("failed " + args.action)
            raise


if __name__ == "__main__":
    main()
