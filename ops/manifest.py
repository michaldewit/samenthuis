"""Strict release metadata. The VM trusts its own Cosign P-256 public key."""
import base64
import json
from pathlib import Path
import re
import subprocess
import sys


def manifest(version, commit, image):
    if not re.fullmatch(r"v(?:0|[1-9][0-9]{0,9})(?:\.(?:0|[1-9][0-9]{0,9})){2}", version):
        raise ValueError("Ongeldige versie")
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Ongeldige commit")
    if not re.fullmatch(r"ghcr\.io/michaldewit/samenthuis@sha256:[0-9a-f]{64}", image):
        raise ValueError("Onverwacht image")
    return dict(version=version, commit=commit, image=image, schema=15, minimum=3)


def encode(item):
    return (json.dumps(item, sort_keys=True) + "\n").encode()


def verify(key, path, sig):
    signature = base64.b64decode(Path(sig).read_bytes().strip(), validate=True)
    data = Path(path).read_bytes()
    subprocess.run(["openssl", "dgst", "-sha256", "-verify", key,
                    "-signature", "/dev/stdin", path], input=signature,
                   check=True, stdout=subprocess.DEVNULL)
    item = json.loads(data)
    expected = manifest(item["version"], item["commit"], item["image"])
    if item.get("schema") in range(4, expected["schema"]):
        expected["schema"] = item["schema"]
    if encode(expected) != data:
        raise ValueError("Onbekend formaat of incompatibel schema")
    return expected


if __name__ == "__main__":
    if sys.argv[1] == "create":
        sys.stdout.buffer.write(encode(manifest(*sys.argv[2:])))
    elif sys.argv[1] == "verify":
        print(verify(*sys.argv[2:])["version"])
    else:
        sys.exit(2)
