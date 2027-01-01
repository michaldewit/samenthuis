"""Exercise the exact checked-in Codex hook command without trusting or starting it."""

import json
import shutil
import subprocess
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CONFIG = Path(".codex/hooks.json")
SCRIPT = Path(".codex/hooks/gcc-session-start.py")
READER = Path(".agents/skills/gcc/scripts/gcc_context.sh")
INDEX = Path(".GCC/index.yaml")
config = json.loads((ROOT / CONFIG).read_text())
assert set(config["hooks"]) == {"SessionStart"}
group, = config["hooks"]["SessionStart"]
assert group["matcher"] == "^(startup|resume|compact)$"
handler, = group["hooks"]
assert handler["type"] == "command"


def run(command, cwd, payload=b""):
    return subprocess.run(command, cwd=cwd, input=payload, capture_output=True, timeout=6, check=True)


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
    for path in (CONFIG, SCRIPT, READER):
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
