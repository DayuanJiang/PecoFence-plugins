#!/usr/bin/env python3
"""What a plugin offers other programs (plugin.json `methods`, PecoFence 0.5.7) in tools/check.py and
tools/build-index.py. Run: python3 tools/tests/test_methods.py"""
import copy
import importlib.util
import json
import pathlib
import subprocess
import sys
import tempfile

TOOLS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(TOOLS))
rules = __import__("check")
METHOD = {"name": "add", "description": "Adds a task and returns it.", "mutates": True,
          "inputSchema": {"type": "object", "properties": {"text": {"type": "string", "description": "The task"}},
                          "required": ["text"], "additionalProperties": False},
          "outputSchema": {"type": ["object", "null"], "properties": {"id": {"type": "integer", "minimum": 1}}}}
BASE = {"id": "probe", "version": "1.0.0", "api": 1, "layer": "light", "name": {"en": "Probe"},
        "description": {"en": "A test."}, "author": "someone", "minPecoFence": "0.5.7", "permissions": {},
        "methods": [METHOD]}
MAIN = "pf.on('start', () => pf.show({ rows: [{ text: 'hi' }] }));\n"
CALL = "pf.methods.handle('add', ({ text }) => ({ id: 1, text }));\n"
PAGE = {"index.html": "<!doctype html><script src='a.js'></script>\n"}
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


PNG = png(*rules.picture_size())


def told(name, ok, out=""):
    global failed
    print(f"{'ok  ' if ok else 'FAIL'} {name}")
    if not ok:
        failed += 1
        print(out)


def case(name, expect, change=lambda m: None, files=None, **fields):
    """`expect`: "PASS", or a text the output has (and FAIL)."""
    manifest = {**copy.deepcopy(BASE), **fields}
    change(manifest)
    with tempfile.TemporaryDirectory() as tmp:
        root = pathlib.Path(tmp) / "plugins" / "probe"
        root.mkdir(parents=True)
        (root / "plugin.json").write_text(json.dumps(manifest), encoding="utf-8")
        (root / "README.md").write_text("A test plugin.", encoding="utf-8")
        (root / "screenshot.png").write_bytes(PNG)
        (root / "screenshot.zh.png").write_bytes(PNG)
        for file, text in (files or {"main.js": MAIN + CALL}).items():
            (root / file).write_text(text, encoding="utf-8")
        out = subprocess.run([sys.executable, str(TOOLS / "check.py"), str(root)], capture_output=True, text=True).stdout
    told(name, out.rstrip().endswith("RESULT: PASS") if expect == "PASS" else ("RESULT: FAIL" in out and expect in out), out)


def first(key, value):
    return lambda m: m["methods"][0].update({key: value})


def argument(**schema):
    return lambda m: m["methods"][0]["inputSchema"]["properties"].update(more=schema)


case("a method with its handler", "PASS")
case("minPecoFence 0.5.6 and a bare call", "before 0.5.7", minPecoFence="0.5.6")
for asks in ("if (pf.methods) {\n" + CALL + "}\n", "if (typeof pf.methods === 'object') " + CALL, "pf.methods && " + CALL,
             CALL.replace("methods.", "methods?.")):
    case("minPecoFence 0.5.0 and " + asks.split("handle")[0].strip().replace("\n", " "), "PASS", minPecoFence="0.5.0",
         files={"main.js": MAIN + asks})
case("no handler", "main.js never calls", files={"main.js": MAIN})
case("a handler and no methods", "declares no methods", lambda m: m.pop("methods"))
case("no methods and no handler", "PASS", lambda m: m.pop("methods"), {"main.js": MAIN})
case("a page answers", "PASS", layer="web", files={**PAGE, "a.js": CALL})
case("a web plugin's main.js gets no call", "the page never calls", layer="web",
     files={**PAGE, "a.js": "document.title = 'x';\n", "main.js": MAIN + CALL})
case("a list, not one method", "methods is a list", methods=METHOD)
case("the same name twice", "each name once", methods=[METHOD, METHOD])
case("a name with a space", "up to 64 letters", first("name", "add task"))
case("a name that starts with a digit", "up to 64 letters", first("name", "1st"))
case("a description of spaces", "says in English", first("description", "  "))
case("mutates is no text", "mutates is true", first("mutates", "yes"))
case("a field is missing", "five fields", lambda m: m["methods"][0].pop("outputSchema"))
case("a field too many", "five fields", first("title", "Add"))
case("every keyword that is checked", "PASS", argument(type="array", items={"type": ["integer", "string"], "enum": [1, "a"],
     "minimum": 1, "maximum": 2.5}, title="T", description="D", default=[], examples=[[1]]))
case("{} takes any value", "PASS", first("outputSchema", {}))
case("a pattern is not checked", "inputSchema.properties.more has 'pattern'", argument(type="string", pattern="^x"))
case("a type that is none", "more.type has no value of its kind", argument(type="text"))
case("a minimum that is a text", "more.minimum has no value", argument(minimum="1"))
case("additionalProperties with a schema", "additionalProperties has no value", argument(additionalProperties={}))
case("an empty enum", "more.enum has no value", argument(enum=[]))
case("a schema that is true", "outputSchema is an object", first("outputSchema", True))
case("a schema inside a list entry", "more.items has '$ref'", argument(items={"$ref": "#"}))

# PecoFence compares plugin.json with its entry in the index, so the index has the methods too.
spec = importlib.util.spec_from_file_location("build_index", TOOLS / "build-index.py")
bi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bi)
told("the index has a plugin's methods", "methods" in bi.FIELDS)
told("PecoFence 0.5.0 gets the entry as it is", bi.refused_by_0_5({**BASE, "files": [
    {"name": "main.js", "size": 100, "sha256": "a" * 64}]}) is None)
print("RESULT: FAIL" if failed else "RESULT: PASS")
sys.exit(1 if failed else 0)
