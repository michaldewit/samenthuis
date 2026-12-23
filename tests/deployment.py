"""Real signatures, disposable local state, no remote account or hypervisor."""
import argparse
import base64
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
from unittest.mock import patch

root = Path.cwd()
sys.path.insert(0, str(root / "ops"))
import deploy as app
from manifest import manifest, encode


def rejected(fn, *args):
    try:
        fn(*args)
    except (SystemExit, ValueError, subprocess.CalledProcessError):
        return
    raise AssertionError("unexpected approval")


def make(tag):
    item = manifest(tag, "a"*40, "ghcr.io/michaldewit/samenthuis@sha256:" + tag[-1]*64)
    path = Path("release.json")
    path.write_bytes(encode(item))
    sig = subprocess.check_output(["openssl", "dgst", "-sha256", "-sign", "test.key", path])
    Path("release.sig").write_bytes(base64.b64encode(sig))
    return item


def run(*cmd):
    subprocess.run(cmd, check=True)


with tempfile.TemporaryDirectory() as path:
    os.chdir(path)
    run("openssl", "genpkey", "-algorithm", "EC", "-pkeyopt", "ec_paramgen_curve:P-256", "-out", "test.key")
    run("openssl", "pkey", "-in", "test.key", "-pubout", "-out", "cosign.pub")
    first = make("v1.0.1")
    assert app.read(Path(".")) == first
    Path("release.json").write_bytes(encode(dict(first, version="v9.0.0")))
    rejected(app.read, Path("."))
    rejected(manifest, "v1.0.1", "a"*40, "ghcr.io/other/test:latest")
    make("v1.0.1")
    apply = argparse.Namespace(action="apply")
    install = argparse.Namespace(action="install", names=["Ada", "Bo"])
    with patch.object(app, "check"), patch.object(app, "run") as shell, \
         patch.object(app, "output", side_effect=['{"BackendState":"Running","Self":{"DNSName":"demo.test.ts.net."}}', '{}']), \
         patch.object(app.getpass, "getpass", return_value="fictieve-testzin"), patch.object(app.os, "chown"):
        app.deploy(apply)
        shell.assert_not_called()
        rejected(app.approve, Path("."), "v1.0.2")
        app.approve(Path("."), "v1.0.1")
        rejected(app.deploy, apply)
        app.deploy(install)
        assert sum("add" in c.args for c in shell.call_args_list) == 2
        assert "ST_IMAGE="+first["image"] in Path(".env").read_text()
        rejected(app.approve, Path("."), "v1.0.1")
        app.deploy(apply)
        make("v1.0.0")
        rejected(app.approve, Path("."), "v1.0.0")
        make("v1.0.2")
        app.approve(Path("."), "v1.0.2")
        rejected(app.deploy, install)
        db = sqlite3.connect("data/home.db")
        db.execute("pragma user_version=99")
        rejected(app.deploy, apply)
        db.execute("pragma user_version=4")
        db.close()
        def simulate(*args, **kwargs):
            if args[0] == "bash":
                Path("maintenance").touch()
        shell.side_effect = simulate
        app.deploy(apply)
        assert app.read(Path("current"))["version"] == "v1.0.2"
        assert app.read(Path("previous-v1.0.1")) == first
        assert not Path("maintenance").exists()
    print("OK manifest, tamper, initial setup, schema, update, replay and downgrade")
    os.chdir(root)
