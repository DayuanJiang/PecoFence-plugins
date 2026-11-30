#!/usr/bin/env python3
"""The picture rules of tools/check.py: every plugin folder has screenshot.png, and the store's
owner may add or replace the picture of any plugin without a new version (AGENTS.md sections 1
and 9). Run: python3 tools/tests/test_pictures.py"""
import json
import pathlib
import subprocess
import sys
import tempfile

TOOLS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(TOOLS))
OWNER = __import__("check").STORE_OWNER
BASE = {"id": "probe", "version": "1.0.0", "api": 1, "layer": "light", "name": {"en": "Probe"},
        "description": {"en": "A test."}, "author": "someone", "minPecoFence": "0.5.0", "permissions": {}}
MAIN = "pf.on('start', () => pf.show({ rows: [{ text: 'hi' }] }));\n"
PNG = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000"
                    "1f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
failed = 0


def git(repo, *args):
    subprocess.run(["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@example.com", *args],
                   check=True, capture_output=True)


def case(name, expect, author, picture_before, change):
    """A repository whose first commit has the plugin (with a picture or not); `change` edits the
    folder; then the check of an update by `author`. `expect`: "PASS", or a text of the FAIL output."""
    global failed
    with tempfile.TemporaryDirectory() as tmp:
        repo = pathlib.Path(tmp)
        root = repo / "plugins" / "probe"
        root.mkdir(parents=True)
        (root / "plugin.json").write_text(json.dumps(BASE), encoding="utf-8")
        (root / "README.md").write_text("A test plugin.", encoding="utf-8")
        (root / "main.js").write_text(MAIN, encoding="utf-8")
        if picture_before:
            (root / "screenshot.png").write_bytes(PNG)
        git(repo, "init", "-q")
        git(repo, "add", "-A")
        git(repo, "commit", "-q", "-m", "first")
        change(root)
        out = subprocess.run([sys.executable, str(TOOLS / "check.py"), "plugins/probe", "--base", "HEAD",
                              "--pr-author", author], capture_output=True, text=True, cwd=repo).stdout
    ok = out.rstrip().endswith("RESULT: PASS") if expect == "PASS" else ("RESULT: FAIL" in out and expect in out)
    print(f"{'ok  ' if ok else 'FAIL'} {name}")
    if not ok:
        failed += 1
        print(out)


def picture(root):
    (root / "screenshot.png").write_bytes(PNG + b"\0")


def raised(root, version="1.0.1"):
    (root / "plugin.json").write_text(json.dumps({**BASE, "version": version}), encoding="utf-8")


def picture_and_code(root):
    picture(root)
    (root / "main.js").write_text(MAIN + "// more\n", encoding="utf-8")


def picture_and_version(root):
    picture(root)
    raised(root)


case("a folder without screenshot.png fails", "missing screenshot.png", "someone", False, raised)
case("the owner adds the picture of another author's plugin: no new version", "PASS", OWNER, False, picture)
case("the owner replaces the picture of another author's plugin: no new version", "PASS", OWNER, True, picture)
case("another account adds only the picture: the usual rules", "must be higher than 1.0.0", "stranger", False, picture)
case("the author replaces only the picture without a new version: the usual rules", "must be higher than 1.0.0", "someone", True, picture)
case("the author replaces the picture with a new version", "PASS", "someone", True, picture_and_version)
case("the owner changes the picture and the code: the usual rules", "must be higher than 1.0.0", OWNER, True, picture_and_code)
case("the owner changes another author's code with a new version: refused", "only someone can change this plugin", OWNER, True,
     lambda root: (picture_and_code(root), raised(root)))
case("a picture that is no PNG file fails", "is not a png file", OWNER, True,
     lambda root: (root / "screenshot.png").write_bytes(b"GIF89a"))
print("all passed" if not failed else f"{failed} failed")
sys.exit(1 if failed else 0)
