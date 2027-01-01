"""Return recent GCC references in the Codex SessionStart output format."""

import json
import re
import subprocess
import sys
from pathlib import Path

SOURCES = ("startup", "resume", "compact")
REFERENCE = re.compile(
    r"(?m)^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z  "
    r"([A-Z0-9][A-Z0-9-]{0,39})  ([0-9a-f]{40})  "
)


def main():
    root = Path(__file__).resolve().parents[2]
    index = root / ".GCC" / "index.yaml"
    reader = root / ".agents/skills/gcc/scripts/gcc_context.sh"
    try:
        payload = sys.stdin.buffer.read(8193)
        if len(payload) > 8192:
            return
        event = json.loads(payload)
        if not isinstance(event, dict) or event.get("hook_event_name") != "SessionStart":
            return
        if event.get("source") not in SOURCES or not Path.cwd().is_relative_to(root):
            return
        checkpoint = Path(__file__).with_name("gcc-checkpoint.py")
        if checkpoint.resolve() == checkpoint and checkpoint.is_file():
            try:
                local = subprocess.run(
                    [sys.executable, "-I", "-B", str(checkpoint), "read"],
                    stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                    check=True, timeout=2,
                ).stdout
            except (OSError, subprocess.SubprocessError):
                local = b""
            if 0 < len(local) <= 1600:
                emit("Documentatie: docs/documentatie.md\n" + local.decode().rstrip())
                return
        if index.parent.is_symlink() or index.is_symlink() or not index.is_file():
            return
        if reader.resolve() != reader or index.stat().st_size > 65536:
            return
        result = subprocess.run(
            ["bash", str(reader), "--last", "3"],
            cwd=root,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=2,
        )
    except (OSError, ValueError, subprocess.SubprocessError):
        return

    # The timeline prose and the event's transcript path stay out of Codex context.
    references = REFERENCE.findall(result.stdout.decode("utf-8", errors="replace"))
    if not 1 <= len(references) <= 3:
        return
    lines = ["SamenThuis · recente GCC-referenties", "Documentatie: docs/documentatie.md"]
    lines.extend(f"{identifier} {commit}" for identifier, commit in references)
    emit("\n".join(lines))


def emit(context):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "SessionStart",
        "additionalContext": context,
    }}))


if __name__ == "__main__":
    main()
