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
assert "needs: [ci, security, android, iphone]" in gate
assert "uses: ./.github/workflows/security.yml" in gate
security = Path(".github/workflows/security.yml").read_text()
assert security.count("aquasecurity/trivy-action@") == security.count("exit-code: '1'") == 2
for project in ("android", "iphone"):
    assert f"project: {project}" in gate
    assert f"needs.{project}.result" in gate
for ci, scan, android, iphone in itertools.product(("success", "failure", "cancelled", "skipped"), repeat=4):
    run = subprocess.run(["bash", "-ec", gate.split("run: |")[-1]],
                         env={"CI_RESULT": ci, "SECURITY_RESULT": scan, "ANDROID_RESULT":android,"IPHONE_RESULT":iphone},
                         stdout=subprocess.DEVNULL)
    assert (run.returncode == 0) == (ci == scan == android == iphone == "success")
print("OK security-only config and 256 gate outcomes")
