"""Check the repository policy and exercise the real final gate without credentials."""
import json
from pathlib import Path
import subprocess
import itertools

config = json.loads(Path("renovate.json").read_text())
for flag in ("automerge", "ignoreTests", "platformAutomerge"):
    assert config[flag] is False
assert config["vulnerabilityAlerts"]["automerge"] is True
assert config["vulnerabilityAlerts"]["automergeType"] == "pr"
assert all("automerge" not in rule for rule in config["packageRules"])
gate = Path(".github/workflows/pr.yml").read_text()
assert "needs: [ci, security, android, iphone, avd, simulator]" in gate
assert "uses: ./.github/workflows/security.yml" in gate
security = Path(".github/workflows/security.yml").read_text()
assert security.count("aquasecurity/trivy-action@") == security.count("exit-code: '1'") == 2
for project in ("android", "iphone"):
    assert f"project: {project}" in gate
    assert f"needs.{project}.result" in gate
names = ("CI", "SECURITY", "ANDROID", "IPHONE", "AVD", "SIMULATOR")
for name in names:
    assert f"needs.{name.lower()}.result" in gate
cases = list(itertools.product(("success", "failure", "cancelled", "skipped"), repeat=len(names)))
script = gate.split("run: |")[-1]
# One shell, so checking every combination stays inexpensive.
assign = " ".join(f"{name}_RESULT" for name in names)
out = subprocess.run(["bash","-c", f"while read -r {assign}; do if ( {script} ) >/dev/null; then echo yes; else echo no; fi; done"],
                     input="".join(" ".join(case)+"\n" for case in cases), text=True, capture_output=True, check=True)
assert out.stdout.splitlines() == ["yes" if set(case)=={"success"} else "no" for case in cases]
print("OK security-only config and 4096 gate outcomes")

release = Path(".github/workflows/release.yml").read_text()
assert "branches: [main]" in release and "workflow_call:" in gate
assert "uses: ./.github/workflows/pr.yml" in release
assert "needs.checks.result == 'success'" in release
assert release.count("vars.RELEASE_ENABLED == 'true'") == 2
assert release.count("format: spdx-json") == 2
assert "release.json release.sig" in release
assert "self-hosted" not in "".join(p.read_text() for p in Path(".github/workflows").glob("*.yml"))
print("OK private release after complete gate")
