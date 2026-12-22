"""Dismiss only Chrome's unsigned first-run choice on a disposable AVD."""
import re
import subprocess
from xml.etree import ElementTree

xml = subprocess.check_output(["adb", "exec-out", "cat", "/sdcard/probe.xml"])
try:
    root = ElementTree.fromstring(xml)
except ElementTree.ParseError:
    print("Incomplete Chrome UI snapshot, waiting for first run")
    raise SystemExit(0)
for node in root.iter("node"):
    if node.get("package") != "com.android.chrome":
        continue
    if node.get("resource-id", "").split("/")[-1] not in {
        "signin_fre_dismiss_button", "fre_dismiss_button", "negative_button"
    } and node.get("text") not in {"Use without an account", "No thanks", "Don't sign in"}:
        continue
    x, y, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
    subprocess.run(["adb", "shell", "input", "tap", str((x+right)//2), str((y+bottom)//2)], check=True)
    break
