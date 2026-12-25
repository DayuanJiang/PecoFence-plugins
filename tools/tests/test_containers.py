#!/usr/bin/env python3
"""Containers in the run check (AGENTS.md 3.3, Containers; PecoFence 0.5.7): the example of the rule
book passes with minPecoFence 0.5.7 and fails under it, tools/tests/bad-container fails, and a
container PecoFence would not show fails; a row of cells inside a container passes. Needs pecofence-plugin-check of PecoFence 0.5.7 or later
on the PATH or named by PECOFENCE_PLUGIN_CHECK. Run: python3 tools/tests/test_containers.py"""
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

TESTS = pathlib.Path(__file__).resolve().parent
ROOT = TESTS.parent.parent
CHECKER = os.environ.get("PECOFENCE_PLUGIN_CHECK") or shutil.which("pecofence-plugin-check")
if not CHECKER:
    print("NOT RUN: no pecofence-plugin-check (cargo install it as AGENTS.md section 8 says, or set "
          "PECOFENCE_PLUGIN_CHECK)")
    sys.exit(2)
failed = 0


def run(case, folder, expect):
    """`expect`: "PASS", or a text the output has (and FAIL)."""
    global failed
    out = subprocess.run([CHECKER, str(folder), "--seconds", "5"], capture_output=True, text=True).stdout
    ok = out.rstrip().endswith("RESULT: PASS") if expect == "PASS" else ("RESULT: FAIL" in out and expect in out)
    print(f"{'ok  ' if ok else 'FAIL'} {case}")
    if not ok:
        failed += 1
        print(out)


def probe(case, minimum, main, expect):
    manifest = {"id": "probe", "version": "1.0.0", "api": 1, "layer": "light", "name": {"en": "Probe"},
                "description": {"en": "A test."}, "author": "someone", "minPecoFence": minimum, "permissions": {}}
    with tempfile.TemporaryDirectory() as tmp:
        root = pathlib.Path(tmp)
        (root / "plugin.json").write_text(json.dumps(manifest), encoding="utf-8")
        (root / "main.js").write_text(main, encoding="utf-8")
        run(case, root, expect)


# The rule book's own example: the first js block after the paragraph that starts "**Containers".
book = (ROOT / "AGENTS.md").read_text(encoding="utf-8")
block = book[book.index("**Containers"):]
example = block[block.index("```js") + 5:]
example = 'pf.on("start", () => {' + example[:example.index("```")] + "});\n"
FLOOR = "minPecoFence must say 0.5.7"
probe("the rule book's example with minPecoFence 0.5.7", "0.5.7", example, "PASS")
probe("the rule book's example with minPecoFence 0.5.6", "0.5.6", example, FLOOR)
run("tools/tests/bad-container: a container shown for a moment under 0.5.7", TESTS / "bad-container", FLOOR)
probe("a row of cells inside a container", "0.5.7",
      "pf.on('start', () => pf.show({ rows: [{ children: [{ cells: [{ text: 'a', id: 'a' }] }] }] }));\n", "PASS")
probe("a note inside a container", "0.5.7",
      "pf.on('start', () => pf.show({ rows: [{ children: [{ input: { type: 'note', id: 'n' } }] }] }));\n",
      "a container is not shown: a note inside a container")
probe("a plain view with minPecoFence 0.5.0", "0.5.0",
      "pf.on('start', () => pf.show({ rows: [{ text: 'plain', id: 'a' }] }));\n", "PASS")
print("RESULT: FAIL" if failed else "RESULT: PASS")
sys.exit(1 if failed else 0)
