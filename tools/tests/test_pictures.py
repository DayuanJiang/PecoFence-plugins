#!/usr/bin/env python3
"""The picture rules of tools/check.py: every plugin folder has screenshot.png in the one size the
rule book names, and the store's owner may add or replace the picture of any plugin without a
new version (AGENTS.md sections 1 and 9). Run: python3 tools/tests/test_pictures.py"""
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
PNG = None  # set below: a picture of the size the rule book names
failed = 0


def png(width, height):
    """A PNG file of this size, all transparent."""
    import struct
    import zlib

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    rows = b"".join(b"\0" + bytes(4 * width) for _ in range(height))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))


SIZE = __import__("check").picture_size()
PNG = png(*SIZE)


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
            (root / "screenshot.zh.png").write_bytes(PNG)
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
    """Both pictures, new or other than before."""
    (root / "screenshot.png").write_bytes(PNG + b"\0")
    (root / "screenshot.zh.png").write_bytes(PNG + b"\0\0")


def raised(root, version="1.0.1"):
    (root / "plugin.json").write_text(json.dumps({**BASE, "version": version}), encoding="utf-8")


def picture_and_code(root):
    picture(root)
    (root / "main.js").write_text(MAIN + "// more\n", encoding="utf-8")


def picture_and_version(root):
    picture(root)
    raised(root)


case("a folder without pictures fails", "missing screenshot.png", "someone", False, raised)
case("a folder with the English picture alone fails", "missing screenshot.zh.png", "someone", False,
     lambda root: ((root / "screenshot.png").write_bytes(PNG), raised(root)))
case("the owner replaces the Chinese picture alone: no new version", "PASS", OWNER, True,
     lambda root: (root / "screenshot.zh.png").write_bytes(PNG + b"\0"))
case("the owner adds the pictures of another author's plugin: no new version", "PASS", OWNER, False, picture)
case("the owner replaces the pictures of another author's plugin: no new version", "PASS", OWNER, True, picture)
case("another account adds only the picture: the usual rules", "must be higher than 1.0.0", "stranger", False, picture)
case("the author replaces only the picture without a new version: the usual rules", "must be higher than 1.0.0", "someone", True, picture)
case("the author replaces the picture with a new version", "PASS", "someone", True, picture_and_version)
case("the owner changes the picture and the code: the usual rules", "must be higher than 1.0.0", OWNER, True, picture_and_code)
case("the owner changes another author's picture and code with a new version: an update by the owner", "PASS", OWNER, True,
     lambda root: (picture_and_code(root), raised(root)))
case("another account changes the picture and the code with a new version: refused", "can change this plugin", "stranger", True,
     lambda root: (picture_and_code(root), raised(root)))
case("a picture of another size fails", f"the store's pictures are {SIZE[0]} x {SIZE[1]} px", OWNER, True,
     lambda root: (root / "screenshot.zh.png").write_bytes(png(320, 360)))
case("a picture of the right ratio in another size fails too", f"the store's pictures are {SIZE[0]} x {SIZE[1]} px", "someone", True,
     lambda root: ((root / "screenshot.png").write_bytes(png(SIZE[0] * 2, SIZE[1] * 2)), raised(root)))
case("a picture that is no PNG file fails", "is not a png file", OWNER, True,
     lambda root: (root / "screenshot.png").write_bytes(b"GIF89a"))
def several(name, expect, author, change):
    """A repository with two plugins (each with its picture); `change` edits the tree; then the check
    of a pull request that is to change pictures only, by `author`."""
    global failed
    with tempfile.TemporaryDirectory() as tmp:
        repo = pathlib.Path(tmp)
        for pid in ("probe", "probe-two"):
            root = repo / "plugins" / pid
            root.mkdir(parents=True)
            (root / "plugin.json").write_text(json.dumps({**BASE, "id": pid}), encoding="utf-8")
            (root / "README.md").write_text("A test plugin.", encoding="utf-8")
            (root / "main.js").write_text(MAIN, encoding="utf-8")
        (repo / "plugins" / "probe" / "screenshot.png").write_bytes(PNG)
        (repo / "plugins" / "probe" / "screenshot.zh.png").write_bytes(PNG)
        git(repo, "init", "-q")
        git(repo, "add", "-A")
        git(repo, "commit", "-q", "-m", "first")
        change(repo / "plugins")
        out = subprocess.run([sys.executable, str(TOOLS / "check.py"), "--pictures", "--base", "HEAD", "--pr-author", author],
                             capture_output=True, text=True, cwd=repo).stdout
    ok = out.rstrip().endswith("RESULT: PASS") if expect == "PASS" else ("RESULT: FAIL" in out and expect in out)
    print(f"{'ok  ' if ok else 'FAIL'} {name}")
    if not ok:
        failed += 1
        print(out)


def both(plugins):
    (plugins / "probe" / "screenshot.png").write_bytes(PNG + b"\0")
    (plugins / "probe-two" / "screenshot.png").write_bytes(PNG)
    (plugins / "probe-two" / "screenshot.zh.png").write_bytes(PNG)


several("the owner replaces one picture and adds two others in one pull request", "PASS", OWNER, both)
several("the owner replaces both pictures of one plugin in one pull request", "PASS", OWNER,
        lambda plugins: picture(plugins / "probe"))
several("another account does the same: refused", "are for the store's owner", "stranger", both)
several("pictures and a line of code: refused", "may only add or replace plugins/<id>/screenshot.png and screenshot.zh.png", OWNER,
        lambda plugins: (both(plugins), (plugins / "probe" / "main.js").write_text(MAIN + "// more\n", encoding="utf-8")))
several("one of the pictures in another size: refused", f"the store's pictures are {SIZE[0]} x {SIZE[1]} px", OWNER,
        lambda plugins: (both(plugins), (plugins / "probe-two" / "screenshot.png").write_bytes(png(300, 200))))
several("a picture for a folder that is no plugin yet: refused", "is no plugin of the store yet", OWNER,
        lambda plugins: (both(plugins), (plugins / "newcomer").mkdir(), (plugins / "newcomer" / "screenshot.png").write_bytes(PNG)))
several("a picture over 300 KB: refused", "more than 307200", OWNER,
        lambda plugins: (both(plugins), (plugins / "probe-two" / "screenshot.png").write_bytes(PNG + bytes(310 * 1024))))
several("nothing changed: refused", "nothing changes", OWNER, lambda plugins: None)
print("all passed" if not failed else f"{failed} failed")
sys.exit(1 if failed else 0)
