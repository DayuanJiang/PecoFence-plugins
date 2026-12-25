#!/usr/bin/env python3
"""Updates in tools/check.py (check_update; AGENTS.md sections 2 and 9). Who may update a plugin:
its author, and the store's owner for any plugin, with a higher version and the author field as it
was. What an update is told about asking for more. Run: python3 tools/tests/test_update.py"""
import json
import pathlib
import subprocess
import sys
import tempfile

TOOLS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(TOOLS))
check = __import__("check")
OWNER = check.STORE_OWNER
BASE = {"id": "probe", "version": "1.0.0", "api": 1, "layer": "light", "name": {"en": "Probe"},
        "description": {"en": "A test."}, "author": "someone", "minPecoFence": "0.5.0", "permissions": {}}
MAIN = "pf.on('start', () => pf.show({ rows: [{ text: 'hi' }] }));\n"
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


PNG = png(*check.picture_size())


def git(repo, *args):
    subprocess.run(["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@example.com", *args],
                   check=True, capture_output=True)


def case(name, expect, pr_author, author="someone", version="1.0.1", main=MAIN + "// fixed\n", also="", absent="",
         before=None, **perms):
    """A repository whose first commit has the plugin of "someone" at 1.0.0; then the folder with
    this author field, version, main.js and permissions, checked as an update by pr_author.
    expect: "PASS", or a text of the FAIL output; also: a text the output has besides; absent: a text
    it has not; before: the permissions of the first commit."""
    global failed
    with tempfile.TemporaryDirectory() as tmp:
        repo = pathlib.Path(tmp)
        root = repo / "plugins" / "probe"
        root.mkdir(parents=True)
        (root / "plugin.json").write_text(json.dumps({**BASE, "permissions": before or {}}), encoding="utf-8")
        (root / "README.md").write_text("A test plugin. It asks example.com for the day's word and starts ipconfig.exe "
                                        "to show the computer's address.", encoding="utf-8")
        (root / "main.js").write_text(MAIN, encoding="utf-8")
        (root / "screenshot.png").write_bytes(PNG)
        (root / "screenshot.zh.png").write_bytes(PNG)
        git(repo, "init", "-q")
        git(repo, "add", "-A")
        git(repo, "commit", "-q", "-m", "first")
        (root / "plugin.json").write_text(json.dumps({**BASE, "author": author, "version": version, "permissions": perms}),
                                          encoding="utf-8")
        (root / "main.js").write_text(main, encoding="utf-8")
        out = subprocess.run([sys.executable, str(TOOLS / "check.py"), "plugins/probe", "--base", "HEAD",
                              "--pr-author", pr_author], capture_output=True, text=True, cwd=repo).stdout
    ok = out.rstrip().endswith("RESULT: PASS") if expect == "PASS" else ("RESULT: FAIL" in out and expect in out)
    ok = ok and also in out and (not absent or absent not in out)
    print(f"{'ok  ' if ok else 'FAIL'} {name}")
    if not ok:
        failed += 1
        print(out)


case("the author updates the plugin", "PASS", "someone", also="PASS: update 1.0.0 to 1.0.1")
case("the store's owner updates another author's plugin", "PASS", OWNER,
     also=f"PASS: update 1.0.0 to 1.0.1, by the store's owner for someone")
case("anyone else does not", f"only someone or the store's owner ({OWNER}) can change this plugin", "another")
case("the owner needs a higher version too", "version 1.0.0 must be higher than 1.0.0", OWNER, version="1.0.0")
case("the owner does not take a lower version", "version 0.9.0 must be higher than 1.0.0", OWNER, version="0.9.0")
case("the owner does not change the author field", f"author changed from someone to {OWNER}", OWNER, author=OWNER)
case("the owner's update is held to the code rules", "runs code made from text (eval)", OWNER,
     main=MAIN + "eval('1');\n")
case("the owner's update is held to the manifest", "pf.http, but plugin.json does not declare permissions.network", OWNER,
     main=MAIN + "pf.http.get('https://example.com/');\n")
case("an update by the owner that asks for more is named as for the author", "PASS", OWNER,
     main=MAIN + "pf.http.get('https://example.com/');\n", also="this update asks for more (network: ['example.com'])",
     network=["example.com"])
case("a link that was a network host is nothing more (as PecoFence counts it)", "PASS", "someone", also="PASS: update",
     absent="asks for more", before={"network": ["example.com"]}, links=["example.com"],
     main=MAIN + "pf.open('https://example.com/');\n")
case("a link that is new is more", "PASS", "someone", also="this update asks for more (links: ['example.com'])",
     links=["example.com"], main=MAIN + "pf.open('https://example.com/');\n")
case("a plugin that starts programs: every update asks", "PASS", "someone", also="users confirm every update of it",
     before={"system": ["ipconfig.exe"]}, system=["ipconfig.exe"], main=MAIN + "pf.run('ipconfig.exe', []);\n")
print("all passed" if not failed else f"{failed} failed")
sys.exit(1 if failed else 0)
