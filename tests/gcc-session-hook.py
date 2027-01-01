"""Exercise the exact checked-in Codex hook command without trusting or starting it."""

import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CONFIG = Path(".codex/hooks.json")
SCRIPT = Path(".codex/hooks/gcc-session-start.py")
CHECKPOINT = Path(".codex/hooks/gcc-checkpoint.py")
READER = Path(".agents/skills/gcc/scripts/gcc_context.sh")
INDEX = Path(".GCC/index.yaml")
config = json.loads((ROOT / CONFIG).read_text())
assert set(config["hooks"]) == {"SessionStart", "Stop"}
stop_handler, = config["hooks"]["Stop"][0]["hooks"]
assert stop_handler["type"] == "command"
group, = config["hooks"]["SessionStart"]
assert group["matcher"] == "^(startup|resume|compact)$"
handler, = group["hooks"]
assert handler["type"] == "command"


def run(command, cwd, payload=b"", **options):
    return subprocess.run(command, cwd=cwd, input=payload, capture_output=True, timeout=6, **{"check": True, **options})


def event(source):
    return json.dumps({
        "hook_event_name": "SessionStart",
        "source": source,
        "cwd": "/a/path/the/hook-must-not-use",
        "transcript_path": "PRIVATE-TRANSCRIPT",
        "session_id": "PRIVATE-SESSION",
    }).encode()


with tempfile.TemporaryDirectory() as tmp:
    repo = Path(tmp) / "woning met spaties"
    repo.mkdir()
    run(["git", "init", "-q", "-b", "main"], repo)
    for path in (CONFIG, SCRIPT, CHECKPOINT, READER):
        dest = repo / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / path, dest)
    index = repo / INDEX
    index.parent.mkdir()
    index.write_text("version: 2\ntimeline:\n" + "".join(
        f"  - id: ST-TEST-{n}\n    hash: {n:040x}\n"
        '    intent: "PRIVATE-INTENT"\n    note: "PRIVATE-NOTE"\n'
        '    date: "2027-01-01T00:00:00Z"\n' for n in range(1, 5)
    ))
    extra = repo / "submap"
    extra.mkdir()
    command = ["sh", "-c", handler["command"]]

    before = {
        file.relative_to(repo): file.read_bytes()
        for file in repo.rglob("*") if file.is_file()
    }
    for source in ("startup", "resume", "compact"):
        result = run(command, extra, event(source))
        assert not result.stderr and len(result.stdout) < 500
        assert b"PRIVATE-" not in result.stdout
        output = json.loads(result.stdout)
        assert set(output) == {"hookSpecificOutput"}
        specific = output["hookSpecificOutput"]
        assert specific["hookEventName"] == "SessionStart"
        assert specific["additionalContext"].splitlines()[1:] == [
            "Documentatie: docs/documentatie.md",
            *(f"ST-TEST-{n} {n:040x}" for n in range(2, 5)),
        ]
    for bad in (b"not json", b"[]", b" " * 8193, event("fork"), b'{"source":"startup"}'):
        result = run(command, extra, bad)
        assert not result.stdout and not result.stderr

    assert before == {
        file.relative_to(repo): file.read_bytes()
        for file in repo.rglob("*") if file.is_file()
    }
    index.unlink()
    assert not run(command, extra, event("startup")).stdout
    external = Path(tmp) / "external-index"
    external.write_text(before[INDEX].decode())
    index.symlink_to(external)
    assert not run(command, extra, event("startup")).stdout
    index.unlink()
    index.write_text("invalid journal\n")
    assert not run(command, extra, event("startup")).stdout
    assert not run(command, Path(tmp), event("startup")).stdout

print("OK GCC SessionStart: drie refs, geen transcriptinhoud, stille terugval, alleen-lezen")

session = "01234567-89ab-4cde-8fab-0123456789ab"
other = "01234567-89ab-4cde-8fab-0123456789ac"
note = {
    "domain": "woning", "goal": "Controleer de keuken op 360 px", "pr": 321,
    "tests": "Chromium PASS, hosted in wachtrij", "blocker": "",
    "next": ["Bekijk de doorsnede", "Controleer de exacte PR-revisie"],
}
stop_command = ["sh", "-c", stop_handler["command"]]
start_command = ["sh", "-c", handler["command"]]
actor = ["python3", "-I", "-B", str(CHECKPOINT)]


def encode(data):
    return json.dumps(data).encode()


def stop_event(repo, **fields):
    return encode({
        "hook_event_name": "Stop", "session_id": session, "turn_id": "fixture-turn",
        "cwd": str(repo), "stop_hook_active": False, "model": "test",
        "permission_mode": "default", "transcript_path": "/PRIVATE/MUST-NOT-OPEN",
        "last_assistant_message": "PRIVATE-MESSAGE",
        **fields,
    })


def git(repo, *args):
    return run(["git", *args], repo).stdout.decode().strip()


with tempfile.TemporaryDirectory() as tmp:
    repo = Path(tmp) / "werkmap"
    repo.mkdir()
    git(repo, "init", "-q", "-b", "main")
    for path in (CONFIG, SCRIPT, CHECKPOINT, READER, INDEX, Path(".gitignore")):
        dest = repo / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / path, dest)
    git(repo, "add", ".")
    commit = ("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit")
    git(repo, *commit, "-qm", "Fixture")
    head = git(repo, "rev-parse", "HEAD")
    git(repo, "update-ref", "refs/remotes/origin/main", head)
    git(repo, "switch", "-qc", "proef/woning")
    initial = run(start_command, repo, event("resume")).stdout
    env = {**os.environ, "CODEX_THREAD_ID": session}
    run([*actor, "stage"], repo, encode(note), env=env)
    directory = repo / ".GCC/checkpoints"
    pending, = directory.iterdir()
    assert pending.suffix == ".pending"
    git(repo, "check-ignore", str(pending))
    assert run(start_command, repo, event("resume")).stdout == initial

    for invalid in (
        b"[]", b"bad", b" " * 65537, stop_event(repo, hook_event_name="SessionStart"),
        stop_event(repo, session_id=other), stop_event(repo, cwd=str(Path(tmp))),
        stop_event(repo, cwd="."), stop_event(repo, stop_hook_active=True),
    ):
        result = run(stop_command, repo, invalid)
        assert not result.stdout and not result.stderr and pending.exists()

    # Valid commands are silent, path and last message never enter the journal.
    result = run(stop_command, repo, stop_event(repo))
    assert not result.stdout and not result.stderr
    checkpoint, = directory.iterdir()
    assert checkpoint.suffix == ".json"
    raw = checkpoint.read_bytes()
    assert len(raw) <= 2048 and checkpoint.stat().st_mode & 0o777 == 0o600
    assert json.loads(raw)["revision"] == {"branch": "proef/woning", "head": head, "base": head}
    assert b"PRIVATE" not in raw and session.encode() not in raw
    assert not run(stop_command, repo, stop_event(repo)).stdout
    assert raw == checkpoint.read_bytes()

    resumed = run(start_command, repo, event("resume")).stdout
    summary = json.loads(resumed)["hookSpecificOutput"]["additionalContext"]
    assert "open werk" in summary and "PR #321" in summary and head[:12] in summary
    assert "Chromium PASS" in summary and "docs/huis-2-5d.md" in summary
    assert b"PRIVATE" not in resumed and b"ST-GEZINSWONING" not in resumed
    assert run([*actor, "read", "--domain", "woning"], repo).stdout
    assert not run([*actor, "read", "--domain", "groei"], repo).stdout
    assert not git(repo, "status", "--porcelain")
    assert git(repo, "rev-parse", "HEAD") == head

    malformed = [
        b"[]", b'{"goal":"onvolledig"}', encode({**note, "next": ["a", "b", "c"]}),
        encode({**note, "goal": "regel\nnieuw"}), encode({**note, "domain": "../.aws"}),
        encode({**note, "tests": "x" * 181}), encode({**note, "pr": True}),
    ]
    for bad in malformed:
        assert run([*actor, "save"], repo, bad, check=False).returncode != 0
    assert raw == checkpoint.read_bytes()

    git(repo, "switch", "-qc", "andere/woning")
    assert run(start_command, repo, event("resume")).stdout == initial
    git(repo, "switch", "-q", "proef/woning")
    run([*actor, "stage"], repo, encode(note), env=env)
    record = json.loads(pending.read_bytes())
    pending.write_text(json.dumps({**record, "saved": 1}))
    assert not run(stop_command, repo, stop_event(repo)).stdout
    assert raw == checkpoint.read_bytes()

    run([*actor, "stage"], repo, encode(note), env=env)
    git(repo, *commit, "-qm", "Nieuwe revisie", "--allow-empty")
    assert not run(stop_command, repo, stop_event(repo)).stdout
    assert run(start_command, repo, event("resume")).stdout == initial
    git(repo, "update-ref", "refs/remotes/origin/main", "HEAD")
    run([*actor, "save"], repo, encode(note))
    assert run([*actor, "read"], repo).stdout
    git(repo, "update-ref", "refs/remotes/origin/main", head)
    assert run(start_command, repo, event("resume")).stdout == initial

    # Symlinks are neither followed for reads nor used as a write directory.
    outside = Path(tmp) / "buiten"
    outside.mkdir()
    marker = outside / "bewijs"
    marker.write_bytes(raw)
    checkpoint.unlink()
    checkpoint.symlink_to(marker)
    assert run(start_command, repo, event("resume")).stdout == initial
    checkpoint.unlink()
    directory.rmdir()
    directory.symlink_to(outside, target_is_directory=True)
    assert run([*actor, "save"], repo, encode(note), check=False).returncode != 0
    assert not run(stop_command, repo, stop_event(repo)).stdout
    assert list(outside.iterdir()) == [marker] and marker.read_bytes() == raw
    directory.unlink()
    directory.mkdir()
    tracked = directory / "fixture"
    tracked.write_bytes(raw)
    git(repo, "add", "-f", str(tracked))
    assert run([*actor, "save"], repo, encode(note), check=False).returncode != 0
    assert list(directory.iterdir()) == [tracked] and tracked.read_bytes() == raw

    hook_script = repo / CHECKPOINT
    hook_script.unlink()
    executed = outside / "executed"
    marker.write_text(f"from pathlib import Path\nPath({str(executed)!r}).touch()\n")
    hook_script.symlink_to(marker)
    assert not run(stop_command, repo, stop_event(repo)).stdout
    assert run(start_command, repo, event("resume")).stdout == initial
    assert not executed.exists()

    history = run(["bash", str(READER), "--last", "3"], repo).stdout.decode().rstrip()
    milestone_context = json.loads(initial)["hookSpecificOutput"]["additionalContext"]
    for name, content in (("GCC --last 3", history), ("SessionStart refs", milestone_context), ("SessionStart checkpoint", summary)):
        print(f"{name}: {len(content)} tekens, {len(content.encode())} UTF-8 bytes")

print("OK GCC Stop: alleen expliciete invoer, sessionbinding, revisiecontrole en veilige lokale opslag")
