"""Store explicit GCC feedback locally and retrieve it only at the same revision."""

import argparse
import contextlib
import fcntl
import hashlib
import json
import os
import re
import secrets
import stat
import subprocess
import sys
import time
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
DOMAINS = {
    "architectuur": "docs/feature-map.md",
    "beeld": "docs/diorama-atelier.md",
    "planning": "docs/ontwerp.md",
    "groei": "docs/samen-groeien-architectuur.md",
    "woning": "docs/huis-2-5d.md",
    "schermen": "docs/ontwerp.md",
    "vrijgave": "docs/uitrol.md",
    "werkwijze": "docs/gerichte-context.md",
}
LIMIT = 2048
DRAFT_AGE = 15 * 60
CHECKPOINT_AGE = 30 * 24 * 60 * 60
REVISION = re.compile(r"[0-9a-f]{40}")
SESSION = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
DIRECTORY = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW


def bounded_json(stream, limit):
    data = stream.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Invoer te groot")
    value = json.loads(data)
    if not isinstance(value, dict):
        raise ValueError("Verwacht een JSON-object")
    return value


def text(value, maximum, empty=False):
    if not isinstance(value, str) or len(value) > maximum or value != value.strip():
        raise ValueError("Verwacht één korte tekstregel")
    if (not value and not empty) or (value and not value.isprintable()):
        raise ValueError("Ongeldige tekstregel")
    return value


def feedback(value):
    if set(value) != {"domain", "goal", "pr", "tests", "blocker", "next"}:
        raise ValueError("Ongeldige checkpointvelden")
    domain = text(value["domain"], 20)
    if domain not in DOMAINS:
        raise ValueError("Onbekend domein")
    pr = value["pr"]
    if pr is not None and (type(pr) is not int or not 0 < pr < 10**9):
        raise ValueError("Ongeldig PR-nummer")
    steps = value["next"]
    if not isinstance(steps, list) or not 1 <= len(steps) <= 2:
        raise ValueError("Verwacht één of twee vervolgstappen")
    return {
        "domain": domain, "goal": text(value["goal"], 120), "pr": pr,
        "tests": text(value["tests"], 180), "blocker": text(value["blocker"], 100, empty=True),
        "next": [text(step, 110) for step in steps],
    }


def git(*args):
    return subprocess.check_output(
        ["git", *args], cwd=ROOT, stdin=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL, timeout=1, text=True,
    ).rstrip("\n")


def revision():
    if not Path.cwd().is_relative_to(ROOT) or git("rev-parse", "--show-toplevel") != str(ROOT):
        raise ValueError("Gebruik deze opdracht in de eigen werkmap")
    ref = git("symbolic-ref", "--quiet", "HEAD")
    if not ref.startswith("refs/heads/"):
        raise ValueError("Geen lokale tak")
    head = git("rev-parse", "--verify", "HEAD^{commit}")
    base = git("rev-parse", "--verify", "refs/remotes/origin/main^{commit}")
    if not REVISION.fullmatch(head) or not REVISION.fullmatch(base):
        raise ValueError("Ongeldige revisie")
    return {"branch": text(ref.removeprefix("refs/heads/"), 128), "head": head, "base": base}


@contextlib.contextmanager
def storage(create=False):
    if git("ls-files", "--", ".GCC/checkpoints"):
        raise ValueError("Checkpointmap hoort buiten de Git-index")
    with contextlib.ExitStack() as stack:
        parent = os.open(ROOT / ".GCC", DIRECTORY)
        stack.callback(os.close, parent)
        if create:
            try:
                os.mkdir("checkpoints", 0o700, dir_fd=parent)
            except FileExistsError:
                pass
        directory = os.open("checkpoints", DIRECTORY, dir_fd=parent)
        stack.callback(os.close, directory)
        if create:
            fcntl.flock(directory, fcntl.LOCK_EX)
        yield directory


def read(directory, name, current, age):
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
            raise ValueError("Geen checkpointbestand")
        record = bounded_json(stream, LIMIT)
    saved = record.get("saved")
    if (type(saved) is not int or not 0 <= int(time.time()) - saved <= age
            or record.get("revision") != current):
        raise ValueError("Checkpoint hoort bij een andere revisie of is verlopen")
    record["feedback"] = feedback(record["feedback"])
    return record


def write(directory, name, record):
    data = json.dumps(record, ensure_ascii=False, separators=(",", ":")).encode()
    if len(data) > LIMIT:
        raise ValueError("Checkpoint te groot")
    temporary = ".writing-" + secrets.token_hex(8)
    fd = os.open(temporary, os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600, dir_fd=directory)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(data)
        os.replace(temporary, name, src_dir_fd=directory, dst_dir_fd=directory)
    finally:
        with contextlib.suppress(FileNotFoundError):
            os.unlink(temporary, dir_fd=directory)


def session(value):
    if not isinstance(value, str) or not SESSION.fullmatch(value):
        raise ValueError("Geen geldige Codex-sessie")
    return value


def names(current):
    key = hashlib.sha256(current["branch"].encode()).hexdigest()
    return key + ".json", key + ".pending"


def summary(current, note):
    pr = f" · PR #{note['pr']}" if note["pr"] is not None else ""
    return "\n".join([
        f"GCC · open werk · {current['branch']}{pr}",
        f"Head {current['head'][:12]} · base {current['base'][:12]}",
        f"Doel: {note['goal']}",
        f"Testbewijs: {note['tests']}",
        *([f"Blokkade: {note['blocker']}"] if note["blocker"] else []),
        "Volgende: " + " / ".join(note["next"]),
        "Contract: " + DOMAINS[note["domain"]],
    ])


def local_context(domain=None):
    current = revision()
    checkpoint, _ = names(current)
    with storage() as directory:
        note = read(directory, checkpoint, current, CHECKPOINT_AGE)["feedback"]
    return summary(current, note) if domain in (None, note["domain"]) else ""


def stop():
    event = bounded_json(sys.stdin.buffer, 65536)
    if event.get("hook_event_name") != "Stop" or event.get("stop_hook_active") is not False:
        return
    owner = session(event.get("session_id"))
    cwd = Path(event["cwd"])
    if not cwd.is_absolute() or not cwd.resolve().is_relative_to(ROOT):
        return
    current = revision()
    checkpoint, pending = names(current)
    with storage() as directory:
        fcntl.flock(directory, fcntl.LOCK_EX | fcntl.LOCK_NB)
        record = read(directory, pending, current, DRAFT_AGE)
        if record.get("session") != owner or revision() != current:
            return
        write(directory, checkpoint, {key: record[key] for key in ("revision", "feedback", "saved")})
        os.unlink(pending, dir_fd=directory)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("stage", "save", "read", "stop"))
    parser.add_argument("--domain", choices=DOMAINS)
    args = parser.parse_args()
    try:
        if args.action == "stop":
            stop()
        elif args.action == "read":
            result = local_context(args.domain)
            if result:
                print(result)
        else:
            current = revision()
            checkpoint, pending = names(current)
            note = feedback(bounded_json(sys.stdin.buffer, LIMIT))
            record = {"revision": current, "saved": int(time.time()), "feedback": note}
            if args.action == "stage":
                record["session"] = session(os.getenv("CODEX_THREAD_ID"))
            with storage(create=True) as directory:
                if revision() != current:
                    raise ValueError("Tak of revisie is gewijzigd")
                write(directory, pending if args.action == "stage" else checkpoint, record)
                if args.action == "save":
                    with contextlib.suppress(FileNotFoundError):
                        os.unlink(pending, dir_fd=directory)
    except (OSError, TypeError, ValueError, KeyError, subprocess.SubprocessError) as exc:
        if args.action in ("stage", "save"):
            # Never echo invalid private input or Git/tool stdout.
            message = str(exc) if type(exc) is ValueError and not isinstance(exc, UnicodeError) else "Controlepunt niet bewaard"
            print(f"GCC: {message}", file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
