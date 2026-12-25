#!/usr/bin/env python3
"""Static check of one plugin folder against AGENTS.md sections 1, 2, 4 and 5.

Usage: python3 tools/check.py plugins/<id> [--base <git ref>] [--pr-author <login>]
       python3 tools/check.py --pictures --base <git ref> --pr-author <login>   (the store owner's pull request
                                         that only adds or replaces pictures, more than one file)
       (--base: the plugin as the target branch has it, for the rules of an update; run it in the clone)
       python3 tools/check.py --libraries   (libraries.json, for a pull request that changes only it)
Prints one line per finding and ends with "RESULT: PASS" or "RESULT: FAIL" (exit code 0 or 1).
WARN lines do not fail the check; the review reads them.
"""
import argparse
import hashlib
import ipaddress
import json
import math
import pathlib
import re
import struct
import subprocess
import sys

API = 3
# The store's owner: the one account that may update any plugin (a higher version, the author
# field as it was), and add or replace any plugin's pictures without a new version (AGENTS.md
# section 9).
STORE_OWNER = "DayuanJiang"
# A plugin's two pictures: English content (the default) and Chinese content (AGENTS.md section 1).
PICTURES = ("screenshot.png", "screenshot.zh.png")
# The first PecoFence that knows interface 3 (API3_RELEASE in PecoFence's plugins.rs).
API3_RELEASE = "0.5.1"
# The first PecoFence that has pf.folder.url and the `streams` and `mediakeys` permissions (a web
# page plays the files of a picked folder and internet radios, and takes the media keys); the
# interface stays 3.
MEDIA_RELEASE = "0.5.6"
# The display languages PecoFence has (Language in its crates/core/src/i18n.rs).
# The first PecoFence whose light layer has console (console.log and its kin write a line for
# the plugin's author). A main.js that calls it under an older minPecoFence asks typeof console
# first, or has a console of its own: 0.5.6 has none and a bare call throws.
CONSOLE_RELEASE = "0.5.7"
CONSOLE_CALL = re.compile(r"(?m)^(?!\s*//).*(?<![.\w$])console\s*\.\s*(log|info|warn|error|debug)\s*\(")
CONSOLE_ASKED = re.compile(r"\btypeof\s+console\b|\b(const|let|var)\s+console\b")
LANGS = {"en", "zh-CN", "zh-TW", "ja", "ko", "de", "fr", "es", "pt-BR", "ru", "it", "tr"}
TOP_KEYS = {"id", "version", "api", "layer", "name", "description", "author", "minPecoFence",
            "permissions", "settings", "methods"}
# The first PecoFence whose plugins offer methods to other programs (pf.methods, `methods` in
# plugin.json): an older one does not read the field and has no pf.methods.
METHODS_RELEASE = "0.5.7"
METHOD_CALL = re.compile(r"\bpf\.methods\s*\??\.\s*handle\s*\(")
METHOD_ASKED = re.compile(r"\bif\s*\(\s*!?\s*pf\.methods\b|\btypeof\s+pf\.methods\b|\bpf\.methods\s*(&&|\?)")
METHOD_FIELDS = {"name", "description", "inputSchema", "outputSchema", "mutates"}
# The part of JSON Schema PecoFence checks a call with (its crates/core/src/method_schema.rs), and
# the keywords that are there for the reader. A plugin with any other keyword is refused.
SCHEMA_CHECKED = ("type", "properties", "required", "additionalProperties", "items", "enum", "minimum", "maximum")
SCHEMA_NOTES = {"title", "description", "default", "examples"}
SCHEMA_TYPES = {"null", "boolean", "object", "array", "number", "integer", "string"}
# Interface 2: a manifest using any of these says api 2 (PecoFence's API2_FIELDS).
API2 = ["commands", "drop", "launch", "media", "apps", "local"]
# Interface 3: true or false each (PecoFence's API3_FIELDS).
API3 = ["screen", "pointer", "focus", "camera", "microphone", "location", "webrtc", "streams", "mediakeys"]
PERM_KEYS = {"network", "links", "clipboard", "background", "system", "folders", "notify", *API2, *API3}
MEDIA = ["none", "read", "control"]
DROPS = {"files", "text", "links"}
CLIPBOARD = ["none", "write", "read", "readwrite"]
FOLDERS = ["none", "read", "readwrite", "any"]
# A shortcut a command brings (interface 3), as PecoFence's Hotkey::parse reads it, with Shift
# or Win in it (Ctrl+Alt+letter is AltGr on German, French, Polish and other layouts).
KEY = re.compile(r"(?i)((ctrl|alt|shift|win)\+){1,4}([a-z0-9]|f([1-9]|1[0-9]|2[0-4])|num[0-9]|space|enter|tab|esc|"
                 r"backspace|insert|delete|home|end|pageup|pagedown|up|down|left|right)")
# Common Windows shortcuts (PecoFence's RESERVED in hotkey.rs), each as the set of its keys: the
# modifiers count in any order, as PecoFence reads them.
RESERVED_KEYS = {frozenset(k.split("+")) for k in (
    "ctrl+space", "alt+space", "alt+tab", "alt+shift+tab", "ctrl+alt+tab", "alt+esc", "ctrl+esc", "ctrl+shift+esc",
    "alt+f4", "ctrl+alt+delete", "ctrl+a", "ctrl+c", "ctrl+v", "ctrl+x", "ctrl+z", "ctrl+y", "ctrl+s")}
# A page's inline code and data:/blob: addresses: interface 3 (PecoFence 0.5.0 blocks them).
INLINE = [
    (r"<script\b(?![^>]*\bsrc\s*=)[^>]*>\s*\S", "an inline <script>"),
    (r"<style\b", "a <style> element"),
    (r"<[a-z][^>]*\sstyle\s*=", "a style=\"...\" attribute"),
    (r"<[a-z][^>]*\son[a-z]+\s*=", "an on...=\"...\" attribute"),
    (r"(?i)\b(src|href)\s*=\s*['\"]?\s*(data|blob):|url\(\s*['\"]?\s*(data|blob):", "a data: or blob: address"),
]
# local: ports of this computer (loopback) and of the device the user types (lan).
LOCAL = ("loopback", "lan")
# Ports PecoFence refuses in permissions.local: debuggers and remote administration
# (plugins.rs, REFUSED_PORTS).
REFUSED_PORTS = {22, 23, 135, 139, 445, 2375, 2376, 3389, 4444, 5037, 5555, 5900, 5985, 5986, 6443, 9222, 9229, 9515,
                 10250}
# This computer by name, as PecoFence tells a loopback address (plugins.rs, local_class).
LOOPBACK = re.compile(r"localhost|127\.\d{1,3}\.\d{1,3}\.\d{1,3}")
SETTING_TYPES = {"text", "number", "switch", "choice", "secret", "device"}
SIZES = {"plugin.json": 64 << 10, "README.md": 64 << 10, "main.js": 200 << 10, "screenshot.png": 300 << 10,
         "screenshot.zh.png": 300 << 10}
OTHER_SIZE, TOTAL_SIZE, MAX_FILES = 1 << 20, 5 << 20, 100
# Interface 3's sizes (PecoFence's FILES, OTHER_SIZE, MAX_FILES, MAX_TOTAL from 0.5.1); the ones
# above are interface 2's, which PecoFence 0.5.0 keeps to.
SIZES3 = {**SIZES, "main.js": 512 << 10}
OTHER_SIZE3, TOTAL_SIZE3, MAX_FILES3 = 5 << 20, 20 << 20, 500
# Library files whose official SHA-256 is listed (L6): named in the review, not read, and free of
# the line-length rule only; adding one is a pull request that changes only libraries.json, which
# the owner merges.
LIBRARIES = pathlib.Path(__file__).resolve().parent.parent / "libraries.json"
WEB_EXT = {".html", ".js", ".css", ".json", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".woff2"}
TEXT_EXT = {".html", ".js", ".css", ".json", ".svg", ".md"}
CODE_EXT = {".html", ".js", ".css", ".svg"}
MAGIC = {".png": b"\x89PNG\r\n\x1a\n", ".jpg": b"\xff\xd8\xff", ".jpeg": b"\xff\xd8\xff",
         ".gif": b"GIF8", ".webp": b"RIFF", ".woff2": b"wOF2"}
LOGIN = re.compile(r"[A-Za-z0-9][A-Za-z0-9-]{0,38}")
# AGENTS.md section 1: a file or folder name, as PecoFence checks it (no Windows device names).
NAME = re.compile(r"(?ia)(?!(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$))[a-z0-9_-][a-z0-9._-]{0,63}(?<!\.)")
HOST = re.compile(r"(?=.{1,253}\Z)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]")
# XML namespaces name this host without connecting to it.
NAMESPACE_HOSTS = {"www.w3.org"}

# AGENTS.md 5.1 and 5.3: what the rules forbid outright, as far as plain text can show it.
FORBIDDEN = [
    (r"\beval\s*\(", "runs code made from text (eval)"),
    (r"\bnew\s+Function\b|(?<![.\w$])Function\s*\(", "makes code from text (Function)"),
    (r"\.constructor\s*\(\s*['\"`]|\[\s*['\"`]constructor['\"`]\s*\]", "makes code from text (constructor)"),
    (r"\bset(Timeout|Interval)\s*\(\s*['\"`]", "passes a string of code to a timer"),
    (r"(?<![.\w$])import\s*\(", "loads code at run time (dynamic import)"),
    (r"\bimportScripts\b", "loads code at run time (importScripts)"),
    (r"\bWebAssembly\b", "uses WebAssembly"),
    (r"\b(webkit)?RTC(PeerConnection|DataChannel|Rtp\w+|IceTransport)\b", "uses WebRTC (RTCPeerConnection)"),
    (r"\bpf\s*\[", "reaches pf with [ ]: write pf.name so the checks and readers can follow it"),
    (r"(\\x[0-9a-fA-F]{2}){8,}", "holds text written as \\x escapes (encoded code)"),
    (r"[A-Za-z0-9+/=]{400,}", "holds a long encoded string (base64)"),
    (r"fromCharCode\s*\(\s*(\d+\s*,\s*){9,}", "builds text from character codes (encoded code)"),
]
# A web page's files: loading anything from the network.
EXTERNAL = [
    (r"<script\b[^>]*\bsrc\s*=\s*['\"]?\s*(https?:)?//", "loads a script from the network"),
    (r"<link\b[^>]*\bhref\s*=\s*['\"]?\s*(https?:)?//", "loads a style or font from the network"),
    (r"<(img|audio|video|source|track|input)\b[^>]*\bsrc\s*=\s*['\"]?\s*(https?:)?//", "loads a picture or media from the network"),
    (r"<(iframe|frame|object|embed)\b", "has a frame or embedded object"),
    (r"url\(\s*['\"]?\s*(https?:)?//", "loads a style resource from the network (url())"),
    (r"@import\s+(url\()?\s*['\"]?\s*(https?:)?//", "imports a style from the network"),
]
# Every code file of a web plugin (AGENTS.md 4 and 5.3): a frame's own window has WebRTC and pf
# again, and the browser connects ahead to dns-prefetch and preconnect hosts whatever the CSP says.
WEB_CODE = [
    (r"\b(contentWindow|contentDocument)\b|(?<![\w$.])frames\s*\[|\b(window|self|top|parent|globalThis)\s*\.\s*frames\b",
     "reaches into a frame (contentWindow, contentDocument or frames[ ]; an array of your own needs another name)"),
    (r"\bcreateElement(NS)?\s*\([^)]*['\"`](iframe|frame|object|embed)['\"`]", "makes a frame or embedded object"),
    (r"(?i)\b(dns-prefetch|preconnect)\b", "asks the browser to connect ahead to a host (dns-prefetch or preconnect)"),
]
# pf calls and the permission each needs.
USES = [
    ("network", r"\bpf\.http\.(get|post)\b", "pf.http"),
    ("read", r"\bpf\.clipboard\.(text|files|image)\s*\(|\bpf\.on\(\s*['\"`]clipboard['\"`]", "reading the clipboard"),
    ("write", r"\bpf\.clipboard\.set(Text|Files|Image)\s*\(", "writing the clipboard"),
    ("system", r"\bpf\.run\s*\(", "pf.run"),
    ("folders", r"\bpf\.folder\.", "pf.folder"),
    ("folderwrite", r"\bpf\.folder\.(write|mkdir|trash)\s*\(", "pf.folder.write, mkdir or trash"),
    ("notify", r"\bpf\.notify\s*\(", "pf.notify"),
    ("links", r"\bpf\.open\s*\(", "pf.open"),
    ("launch", r"\bpf\.launch\.", "pf.launch"),
    ("media", r"\bpf\.media\.|\bpf\.on\(\s*['\"`]media['\"`]", "pf.media or the media event"),
    ("control", r"\bpf\.media\.control\s*\(", "pf.media.control"),
    ("apps", r"\bpf\.apps\.|\bpf\.on\(\s*['\"`]apps['\"`]", "pf.apps or the apps event"),
    ("drop", r"\bpf\.on\(\s*['\"`]drop['\"`]", "the drop event"),
    ("dropfiles", r"\bpf\.drop\.", "pf.drop"),
    # Interface 3.
    ("pointer", r"\bpf\.pointer\s*\(|\bpf\.on\(\s*['\"`]pointer['\"`]", "pf.pointer or the pointer event"),
    ("focus", r"\bpf\.(focus|caret)\s*\(|\bpf\.on\(\s*['\"`]focus['\"`]", "pf.focus, pf.caret or the focus event"),
    ("screen", r"\bgetDisplayMedia\b", "getDisplayMedia (the screen)"),
    ("media_devices", r"\bgetUserMedia\b", "getUserMedia (the camera or the microphone)"),
    ("location", r"\bgeolocation\b", "geolocation"),
    ("webrtc", r"\b(webkit)?RTC(PeerConnection|DataChannel)\b", "WebRTC"),
    ("notify", r"\bnew\s+Notification\s*\(|\bNotification\.requestPermission\b", "the web page's Notification"),
    ("folderany", r"\bpf\.folder\.writeBytes\s*\(", "pf.folder.writeBytes"),
    ("mediakeys", r"\bpf\.mediakeys\s*\(|\bpf\.on\(\s*['\"`]mediakey['\"`]", "pf.mediakeys or the mediakey event"),
]
# What only PecoFence MEDIA_RELEASE and later has, as (the call, its name, the test that asks
# whether it is there). The plugin says that version in minPecoFence, or, for the two calls of
# pf.folder, asks first (typeof pf.folder.url === "function") and goes without the call on an older
# PecoFence, as two plugins of the store do.
NEWER_CALLS = [(r"\bpf\.folder\.url\s*\(", "pf.folder.url", r"\btypeof\s+pf\.folder\.url\b"),
               (r"\bpf\.folder\.pickFile\s*\(", "pf.folder.pickFile", r"\btypeof\s+pf\.folder\.pickFile\b"),
               (r"\bpf\.mediakeys\s*\(", "pf.mediakeys", None)]
URL = re.compile(r"(?i)\b(?:https?|wss?)://([^\s/\"'`<>()\\?#]+)")
BUILT_URL = re.compile(r"(?i)['\"`](?:https?|wss?)://['\"`]?\s*\+|`(?:https?|wss?)://\$\{")

failures = 0
# What the plugin uses that only interface 3 has: it then says api 3 and minPecoFence 0.5.1 or
# later (checked at the end, in main).
needs3 = []
# The wildcard hosts of network (*.archive.org): PecoFence MEDIA_RELEASE and later (checked in main).
wildcards = []


def libraries():
    """The SHA-256 of each listed library file (libraries.json), with its name and version."""
    try:
        listed = json.loads(LIBRARIES.read_text(encoding="utf-8")).get("libraries", [])
    except (OSError, ValueError):
        return {}
    return {lib["sha256"]: f"{lib['name']} {lib['version']}" for lib in listed if isinstance(lib, dict) and "sha256" in lib}


def fail(msg):
    global failures
    failures += 1
    print(f"FAIL: {msg}")


def warn(msg):
    print(f"WARN: {msg}")


def finish():
    print("RESULT: FAIL" if failures else "RESULT: PASS")
    sys.exit(1 if failures else 0)


def version(v):
    return tuple(int(x) for x in v.split("."))


def version_ok(v):
    """x.y.z in ASCII digits, each a number PecoFence can hold (64 bits)."""
    return isinstance(v, str) and bool(re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", v)) and max(version(v)) < 1 << 64


def no_twice(pairs):
    keys = [k for k, _ in pairs]
    if len(set(keys)) != len(keys):
        raise ValueError(f"the field '{next(k for k in keys if keys.count(k) > 1)}' is there twice")
    return dict(pairs)


def finite(text):
    if not math.isfinite(float(text)):
        raise ValueError(f"the number {text[:20]} is out of range")
    return int(text) if text.lstrip("-").isdigit() else float(text)


def read_json(data):
    """JSON as PecoFence reads it: no field twice, no NaN or Infinity, no number out of range and
    no lone surrogate in a text."""
    def constant(name):
        raise ValueError(f"{name} is not JSON")
    value = json.loads(data.decode("utf-8-sig"), object_pairs_hook=no_twice, parse_constant=constant,
                       parse_float=finite, parse_int=finite)
    json.dumps(value, ensure_ascii=False).encode("utf-8")
    return value


def texts_ok(value, field, max_len):
    if not isinstance(value, dict) or not str(value.get("en", "")).strip():
        fail(f"{field}.en is missing")
        return
    for lang, text in value.items():
        if lang not in LANGS:
            warn(f"{field} has the language '{lang}', which PecoFence does not show")
        if not isinstance(text, str) or len(text) > max_len:
            fail(f"{field}.{lang} is not a text of at most {max_len} characters")


def picture_size():
    """The one size of a plugin's pictures as (width, height), read from the rule book's sentence about
    the file (AGENTS.md section 1), so that the size is written in one place; None when the
    sentence is not found."""
    try:
        rules = (pathlib.Path(__file__).resolve().parent.parent / "AGENTS.md").read_text(encoding="utf-8")
    except OSError:
        return None
    m = re.search(r"two pictures of the plugin's fence in use, each a PNG of exactly (\d+) x (\d+) px", rules)
    return (int(m.group(1)), int(m.group(2))) if m else None


def check_picture_size(rel, shot):
    """The width and the height of a PNG file against the store's size. A PNG file starts with its
    IHDR chunk: the width and the height are its first two numbers."""
    want, size = picture_size(), struct.unpack(">II", shot[16:24]) if shot[12:16] == b"IHDR" and len(shot) >= 24 else None
    if not want:
        fail("tools/check.py found no picture size in AGENTS.md section 1 (the sentence about the two pictures)")
    elif size != want:
        fail(f"{rel} is {size[0]} x {size[1]} px: the store's pictures are {want[0]} x {want[1]} px (AGENTS.md section 1)"
             if size else f"{rel} has no readable size")


def check_pictures(base, pr_author):
    """A pull request that only adds or replaces pictures, in any number of plugin folders: the
    store's owner's way to give plugins their pictures in one go (AGENTS.md section 9)."""
    changed = subprocess.run(["git", "diff", "--name-status", "--no-renames", base], capture_output=True, text=True).stdout
    changed = [line.split("\t") for line in changed.split("\n") if line]
    new = subprocess.run(["git", "ls-files", "--others", "--exclude-standard"], capture_output=True, text=True).stdout
    changed += [["A", path] for path in new.split("\n") if path]
    if not changed:
        fail(f"nothing changes against {base}")
    if pr_author != STORE_OWNER:
        fail(f"pictures of several plugins in one pull request are for the store's owner ({STORE_OWNER}); "
             f"this one is by {pr_author or 'nobody named (--pr-author)'}")
    for status, path in changed:
        m = re.fullmatch(r"plugins/([a-z0-9-]{3,40})/screenshot(\.zh)?\.png", path)
        if not m or status not in ("A", "M"):
            fail(f"{path}: this pull request may only add or replace plugins/<id>/screenshot.png and screenshot.zh.png")
            continue
        if subprocess.run(["git", "cat-file", "-e", f"{base}:plugins/{m.group(1)}/plugin.json"], capture_output=True).returncode:
            fail(f"{path}: {m.group(1)} is no plugin of the store yet (a new plugin brings its picture in its own pull request)")
            continue
        before = failures
        data = pathlib.Path(path).read_bytes()
        if not data.startswith(MAGIC[".png"]):
            fail(f"{path} is not a png file")
        else:
            check_picture_size(path, data)
        if len(data) > SIZES["screenshot.png"]:
            fail(f"{path} is {len(data)} bytes, more than {SIZES['screenshot.png']}")
        if failures == before:
            print(f"PASS: {path} ({'new' if status == 'A' else 'replaced'}, {len(data)} bytes)")


def check_files(root, layer):
    """AGENTS.md section 1: the folder's files, their names, sizes and encoding."""
    files, total, lower = {}, 0, set()
    for path in sorted(root.rglob("*")):
        rel = path.relative_to(root).as_posix()
        if path.is_symlink():
            fail(f"{rel} is a link; a plugin folder holds plain files only")
        elif path.is_dir():
            if layer != "web":
                fail(f"{rel}/: a light plugin has no sub-folders")
        elif not all(NAME.fullmatch(part) for part in rel.split("/")):
            fail(f"{rel}: names are letters, digits, '.', '_' and '-', not starting or ending with a dot, "
                 "and no Windows device name (con, prn, aux, nul, com1 to com9, lpt1 to lpt9)")
        # Small letters: the review and the checks on Linux read app.JS as another file than
        # Windows does, and PecoFence drops a plugin with two names that differ only in case.
        elif rel != rel.lower() and rel != "README.md":
            fail(f"{rel}: file and folder names are in small letters (only README.md has capitals)")
        elif rel.lower() in lower:
            fail(f"{rel}: another file's name differs from it only in case")
        elif len(rel) > 200:
            fail(f"{rel}: a file's path in the folder has at most 200 characters")
        else:
            lower.add(rel.lower())
            files[rel] = path.read_bytes()
            total += len(files[rel])
    light = {"plugin.json", "main.js", "README.md", *PICTURES}
    for rel, data in files.items():
        ext = pathlib.PurePosixPath(rel).suffix.lower()
        if layer == "light" and rel not in light:
            fail(f"{rel}: a light plugin has only plugin.json, main.js, README.md, screenshot.png and screenshot.zh.png")
            continue
        if layer == "web" and rel not in SIZES and ext not in WEB_EXT:
            fail(f"{rel}: a web plugin's files are {', '.join(sorted(WEB_EXT))} (AGENTS.md section 1)")
            continue
        if len(data) > SIZES3.get(rel, OTHER_SIZE3):
            fail(f"{rel} is {len(data)} bytes, more than {SIZES3.get(rel, OTHER_SIZE3)}")
        elif len(data) > SIZES.get(rel, OTHER_SIZE):
            needs3.append(f"{rel} over {SIZES.get(rel, OTHER_SIZE)} bytes")
        if ext in TEXT_EXT:
            try:
                text = data.decode("utf-8-sig")
                if "\0" in text:
                    fail(f"{rel} holds NUL characters: not a text file")
            except UnicodeDecodeError as e:
                fail(f"{rel} is not UTF-8 ({e.reason} at byte {e.start})")
        elif ext in MAGIC and not data.startswith(MAGIC[ext]):
            fail(f"{rel} is not a {ext[1:]} file")
    for name in PICTURES:
        if files.get(name, b"").startswith(MAGIC[".png"]):
            check_picture_size(name, files[name])
    need = ["plugin.json", "README.md", "main.js" if layer == "light" else "index.html", *PICTURES]
    for name in need:
        if name not in files:
            fail(f"missing {name}" + (": a picture of the fence in use, English and Chinese (AGENTS.md section 1)" if name in PICTURES else ""))
    if len(files) > MAX_FILES3 or total > TOTAL_SIZE3:
        fail(f"{len(files)} files, {total} bytes: at most {MAX_FILES3} files and {TOTAL_SIZE3} bytes")
    elif len(files) > MAX_FILES or total > TOTAL_SIZE:
        needs3.append(f"more than {MAX_FILES} files or {TOTAL_SIZE} bytes")
    return files


def folders(p):
    """permissions.folders as PecoFence ranks it: 0 none (false), 1 read (true), 2 readwrite, 3 any;
    None for anything else."""
    f = p.get("folders", False)
    return int(f) if isinstance(f, bool) else FOLDERS.index(f) if f in FOLDERS else None


# Interface 3's hosts of network besides names with a dot, as PecoFence's valid_network_host takes
# them: an IPv4 address as it writes it (no leading zeros), an IPv6 address in brackets in its short
# lowercase form, a name without a dot (nas, localhost). links take names with a dot only.
DOTLESS = re.compile(r"[a-z]([a-z0-9-]{0,61}[a-z0-9])?")
LAN_V4 = [ipaddress.ip_network(n) for n in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "169.254.0.0/16", "100.64.0.0/10")]
LAN_V6 = [ipaddress.ip_network(n) for n in ("fd00::/8", "fe80::/10")]


def canonical_ip(h):
    """Whether `h` is an IPv4 address or a bracketed IPv6 address written as PecoFence writes it."""
    try:
        if h.startswith("[") and h.endswith("]"):
            ip = ipaddress.IPv6Address(h[1:-1])
            return h[1:-1] == (f"::ffff:{ip.ipv4_mapped}" if ip.ipv4_mapped else str(ip))
        return str(ipaddress.IPv4Address(h)) == h
    except ValueError:
        return False


def local_class(host):
    """PecoFence's network_local_class: "loopback" (localhost, 127/8, ::1), "lan" (a private, link-local
    or 100.64/10 address, fd00::/8, a name without a dot or under .local, .lan, .internal, .home.arpa),
    or None for the internet."""
    try:
        ip = ipaddress.ip_address(host.strip("[]"))
        ip = ip.ipv4_mapped or ip if ip.version == 6 else ip
    except ValueError:
        ip = None
    if host == "localhost" or ip and ip.is_loopback:
        return "loopback"
    if ip:
        # PecoFence's lan_ip, range by range (not Python's wider is_private: 198.18/15 stays out).
        nets = LAN_V4 if ip.version == 4 else LAN_V6
        return "lan" if any(ip in n for n in nets) else None
    return "lan" if "." not in host or host.endswith((".local", ".lan", ".internal", ".home.arpa")) else None


def wildcard_host(h):
    """PecoFence's valid_wildcard_host: `*.` and an internet name of two parts or more. No name under
    it may be one of the local network: `*.home.arpa`, which PecoFence 0.5.6 itself takes, is refused."""
    return h.startswith("*.") and bool(HOST.fullmatch(h[2:])) and not local_class("x." + h[2:])


def host_is(declared, host):
    """PecoFence's network_host_is: the declared name or address is `host`, or `*.domain` has it under its domain."""
    if declared.startswith("*."):
        return host.endswith(declared[1:]) and len(host) > len(declared) - 1
    return declared == host


def check_hosts(hosts, field):
    if not isinstance(hosts, list) or not all(isinstance(h, str) for h in hosts):
        fail(f"permissions.{field} is a list of host names")
        return []
    for h in hosts:
        if HOST.fullmatch(h):
            continue
        if field == "network" and wildcard_host(h):
            needs3.append(f"the wildcard host {h}")
            wildcards.append(h)
        elif field == "network" and (canonical_ip(h) or DOTLESS.fullmatch(h)):
            needs3.append(f"the host {h} (an IP address or a name without a dot)")
        elif field == "network":
            fail(f"permissions.network: '{h}' is not a host name in lower case, an IP address as PecoFence writes it "
                 "(192.168.1.20, [fd00::1]), a name without a dot or a name under a domain (*.example.com)")
        else:
            fail(f"permissions.{field}: '{h}' is not a host name in lower case with a dot")
    if len(hosts) > 20 or len(set(hosts)) != len(hosts):
        fail(f"permissions.{field}: at most 20 hosts, each once")
    return hosts


def check_key(c):
    """A command's own shortcut (interface 3)."""
    key = c.get("key")
    if key is None:
        return
    mods = {m.lower() for m in str(key).split("+")[:-1]} if isinstance(key, str) else set()
    if not isinstance(key, str) or not KEY.fullmatch(key) or len(mods) != len(str(key).split("+")[:-1]):
        fail(f"permissions.commands {c.get('id')} key {key!r} is not modifiers and a key joined by +, such as Ctrl+Shift+M")
    elif not mods & {"ctrl", "alt", "win"} or mods == {"win"} or not mods & {"shift", "win"}:
        fail(f"permissions.commands {c.get('id')} key {key}: a key of its own holds Ctrl, Alt or Win, and Shift or Win "
             "(Win alone is Windows' own; Ctrl+Alt is AltGr on many keyboards)")
    elif frozenset(key.lower().split("+")) in RESERVED_KEYS:
        fail(f"permissions.commands {c.get('id')} key {key} is a common Windows shortcut")
    else:
        needs3.append(f"the command key {key}")


def check_api2(p, api, settings):
    """AGENTS.md 2: the fields of interface 2, as PecoFence reads them."""
    used = [k for k in API2 if p.get(k) not in (None, [], False, "none") and (k != "local" or local_ports(p) != set())]
    if (folders(p) or 0) >= 2:
        used.append("folders readwrite")
    kinds = [s.get("type") for s in settings if isinstance(s, dict)] if isinstance(settings, list) else []
    used += [f"{k} settings" for k in ("secret", "device") if k in kinds]
    if used and (type(api) is not int or api < 2):
        fail(f"{', '.join(used)} need api 2")
    commands = p.get("commands", [])
    ids = [c.get("id") for c in commands if isinstance(c, dict)] if isinstance(commands, list) else []
    if not isinstance(commands, list) or len(commands) > 8 or len(ids) != len(commands) \
            or not all(isinstance(i, str) and re.fullmatch(r"[A-Za-z0-9-]{1,32}", i, re.A) for i in ids) \
            or len(set(ids)) != len(ids):
        fail("permissions.commands is a list of at most 8 { id, title }, each id 1 to 32 letters, digits or '-', each once")
    else:
        for c in commands:
            texts_ok(c.get("title"), f"permissions.commands {c['id']} title", 40)
            check_key(c)
            for k in sorted(set(c) - {"id", "title", "key"}):
                fail(f"permissions.commands {c['id']} has the unknown field '{k}'")
    drop = p.get("drop", [])
    if not isinstance(drop, list) or not all(isinstance(d, str) and d in DROPS for d in drop) \
            or len(set(drop)) != len(drop):
        fail(f"permissions.drop is a list of {', '.join(sorted(DROPS))}, each once")
    if not isinstance(p.get("launch", False), bool):
        fail("permissions.launch is true or false")
    if p.get("media", "none") not in MEDIA:
        fail(f"permissions.media is one of {', '.join(MEDIA)}")
    apps = p.get("apps", [])
    if not isinstance(apps, list) or len(apps) > 20 or not all(
            isinstance(a, str) and NAME.fullmatch(a) and a.lower().endswith(".exe") for a in apps):
        fail("permissions.apps is a list of at most 20 program names ending in .exe (spotify.exe), no paths")
    ports = local_ports(p)
    if ports is None:
        fail("permissions.local is { loopback: [{ port, app }], lan: [{ port, app }] }: "
             "each port a number 1 to 65535 once in its list, app the program's name (1 to 40 characters)")
    else:
        if len(ports) > 4:
            needs3.append("more than 4 local ports")
        if ports & {(c, port) for c in LOCAL for port in REFUSED_PORTS}:
            fail(f"permissions.local: the ports {sorted(port for _, port in ports if port in REFUSED_PORTS)} are "
                 "debugging or administration ports PecoFence refuses")
    if bool(ports and any(c == "lan" for c, _ in ports)) != ("device" in kinds):
        fail("permissions.local.lan and a setting of type device go together: the user types the device's address there")


def local_ports(p):
    """permissions.local as a set of (class, port), or None when it is not well formed."""
    local = p.get("local", {})
    if not isinstance(local, dict) or set(local) - set(LOCAL):
        return None
    ports = set()
    for c in LOCAL:
        entries = local.get(c, [])
        if not isinstance(entries, list):
            return None
        for e in entries:
            port, app = (e.get("port"), e.get("app")) if isinstance(e, dict) else (None, None)
            if type(port) is not int or not 1 <= port <= 65535 or (c, port) in ports \
                    or not isinstance(app, str) or not app.strip() or len(app) > 40 or set(e) - {"port", "app"}:
                return None
            ports.add((c, port))
    return ports


def check_schema(s, where):
    """PecoFence's method_schema.rs: every keyword is one that is checked, with a value of its kind."""
    if not isinstance(s, dict):
        return fail(f"{where} is an object ({{}} takes any value)")
    number = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
    names = lambda v: isinstance(v, list) and all(isinstance(x, str) for x in v)
    for key, v in s.items():
        good = True
        if key == "type":
            kinds = [v] if isinstance(v, str) else v
            good = names(kinds) and bool(kinds) and set(kinds) <= SCHEMA_TYPES
        elif key == "properties":
            good = isinstance(v, dict)
            for name, field in v.items() if good else ():
                check_schema(field, f"{where}.properties.{name}")
        elif key == "items":
            check_schema(v, f"{where}.items")
        elif key == "required":
            good = names(v)
        elif key == "additionalProperties":
            good = isinstance(v, bool)
        elif key == "enum":
            good = isinstance(v, list) and bool(v)
        elif key in ("minimum", "maximum"):
            good = number(v)
        elif key not in SCHEMA_NOTES:
            fail(f"{where} has '{key}', which PecoFence does not check (it checks {', '.join(SCHEMA_CHECKED)}): "
                 "check it in the handler")
        if not good:
            fail(f"{where}.{key} has no value of its kind")


def check_methods(methods):
    """AGENTS.md section 3.6: what the plugin offers other programs, as PecoFence's check_manifest."""
    if not isinstance(methods, list) or not all(isinstance(x, dict) for x in methods):
        return fail("methods is a list of { name, description, inputSchema, outputSchema, mutates }")
    seen = set()
    for i, x in enumerate(methods):
        name = x.get("name")
        where = f"methods[{i}]"
        if set(x) != METHOD_FIELDS:
            fail(f"{where} has the five fields {', '.join(sorted(METHOD_FIELDS))} and no other")
        if not isinstance(name, str) or not re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{0,63}", name) or name in seen:
            fail(f"{where}.name is up to 64 letters, digits, _ or -, a letter first, each name once")
        seen.add(str(name))
        if not isinstance(x.get("description"), str) or not x["description"].strip():
            fail(f"{where}.description says in English what the method does and what it changes")
        if not isinstance(x.get("mutates"), bool):
            fail(f"{where}.mutates is true (a call can change something) or false")
        for side in ("inputSchema", "outputSchema"):
            if side in x:
                check_schema(x[side], f"{where}.{side}")


def check_method_calls(m, layer, files):
    """The handlers are there, and a PecoFence without pf.methods is asked for or ruled out. A web
    plugin's page answers the calls, its main.js gets none."""
    code = [d.decode("utf-8-sig", errors="replace") for r, d in files.items()
            if pathlib.PurePosixPath(r).suffix.lower() in CODE_EXT and not (layer == "web" and r == "main.js")]
    offered, handled = bool(m.get("methods")), any(METHOD_CALL.search(text) for text in code)
    if offered and not handled:
        fail(f"plugin.json declares methods, but {'the page' if layer == 'web' else 'main.js'} never calls "
             "pf.methods.handle(name, fn)")
    if handled and not offered:
        fail("the code calls pf.methods.handle, but plugin.json declares no methods")
    if handled and version_ok(m.get("minPecoFence")) and version(m["minPecoFence"]) < version(METHODS_RELEASE):
        if not any(METHOD_ASKED.search(text) for text in code):
            fail(f"the code calls pf.methods, which PecoFence before {METHODS_RELEASE} does not have (the call throws "
                 f"there): say minPecoFence {METHODS_RELEASE}, or ask if (pf.methods) first")


def check_manifest(m, pid):
    """AGENTS.md section 2."""
    for key in sorted(set(m) - TOP_KEYS):
        fail(f"plugin.json has the unknown field '{key}'")
    if m.get("id") != pid:
        fail(f"plugin.json id '{m.get('id')}' differs from the folder name '{pid}'")
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{2,39}", pid):
        fail(f"'{pid}' is not a valid id (a-z, 0-9 and -, 3 to 40 characters)")
    for key in ("version", "minPecoFence"):
        if not version_ok(m.get(key)):
            fail(f"{key} {m.get(key)!r} is not x.y.z")
    if type(m.get("api")) is not int or not 1 <= m["api"] <= API:
        fail(f"api is {m.get('api')!r}; this repository knows api 1, 2 and 3")
    if m.get("layer") not in ("light", "web"):
        fail(f"layer is {m.get('layer')!r}, not light or web")
    texts_ok(m.get("name"), "name", 60)
    texts_ok(m.get("description"), "description", 300)
    if not isinstance(m.get("author"), str) or not LOGIN.fullmatch(m["author"]):
        fail(f"author '{m.get('author')}' is not a GitHub login")
    p = m.get("permissions", {})
    if not isinstance(p, dict):
        fail("permissions is an object")
        p = {}
    for key in sorted(set(p) - PERM_KEYS):
        fail(f"permissions has the unknown field '{key}'")
    check_hosts(p.get("network", []), "network")
    check_hosts(p.get("links", []), "links")
    if p.get("clipboard", "none") not in CLIPBOARD:
        fail(f"permissions.clipboard is one of {', '.join(CLIPBOARD)}")
    for key in ("background", "notify", *API3):
        if not isinstance(p.get(key, False), bool):
            fail(f"permissions.{key} is true or false")
    needs3.extend(f"permissions.{key}" for key in API3 if p.get(key) is True)
    if folders(p) is None:
        fail('permissions.folders is "none", "read", "readwrite" or "any" (false is none, true is read)')
    elif folders(p) == 3:
        needs3.append('permissions.folders "any"')
    system = p.get("system", [])
    # As PecoFence reads it: 5 to 260 bytes (UTF-8) ending in .exe (interface 3 also .cmd, .bat,
    # .ps1), a name in System32 or a full path whose parts are not empty and not "..", without
    # control characters.
    if not isinstance(system, list) or not all(
            isinstance(s, str) and 5 <= len(s.encode()) <= 260
            and (re.fullmatch(r"[A-Za-z]:\\[^/:*?\"<>|\x00-\x1f]+\.(exe|cmd|bat|ps1)", s, re.I | re.A)
                 and not any(part in ("", "..") for part in s[3:].split("\\"))
                 or re.fullmatch(r"[A-Za-z0-9._-]+\.(exe|cmd|bat|ps1)", s, re.I | re.A)) for s in system):
        fail("permissions.system is a list of programs ending in .exe (interface 3 also .cmd, .bat, .ps1): a full path "
             "(C:\\...\\x.exe, no empty part and no '..') or a name in System32 (x.exe)")
    else:
        needs3.extend(f"the script {s} in permissions.system" for s in system if not s.lower().endswith(".exe"))
        if len(system) > 20:
            needs3.append("more than 20 programs in permissions.system")
    check_api2(p, m.get("api"), m.get("settings"))
    settings = m.get("settings", [])
    if not isinstance(settings, list) or len(settings) > 20:
        fail("settings is a list of at most 20")
        settings = []
    keys = set()
    for i, s in enumerate(settings):
        where = f"settings[{i}]"
        if not isinstance(s, dict):
            fail(f"{where} is an object")
            continue
        key, kind, default = s.get("key"), s.get("type"), s.get("default")
        if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9]{1,32}", key) or key in keys:
            fail(f"{where}.key is letters and digits, 1 to 32, each key once")
        keys.add(key)
        if kind not in SETTING_TYPES:
            fail(f"{where}.type is one of {', '.join(sorted(SETTING_TYPES))}")
        texts_ok(s.get("label"), f"{where}.label", 60)
        # PecoFence reads the options of every type: each with a text value and short labels.
        options = s.get("options", [])
        if not isinstance(options, list) or not all(isinstance(o, dict) and isinstance(o.get("value"), str) for o in options) \
                or kind == "choice" and not 1 <= len(options) <= 50:
            fail(f"{where}.options is a list of {{ value, label }} (a choice has 1 to 50)")
            options = []
        for o in options:
            texts_ok(o.get("label"), f"{where}.options.label", 60)
        values = [o["value"] for o in options]
        good = {"switch": isinstance(default, bool), "text": isinstance(default, str) and len(default) <= 4000,
                "number": isinstance(default, (int, float)) and not isinstance(default, bool),
                "choice": default in values, "secret": default is None, "device": default is None}
        if kind in good and not good[kind]:
            fail(f"{where}.default does not fit its type {kind}" + {"text": " (at most 4000 characters)",
                 "secret": " (a secret has no default)", "device": " (a device has no default)"}.get(kind, ""))
    check_methods(m.get("methods", []))
    return p


def check_update(m, pid, base, pr_author):
    """Updates: a higher version, changed only by the plugin's author or by the store's owner; the
    author field stays as it was."""
    old = subprocess.run(["git", "show", f"{base}:plugins/{pid}/plugin.json"], capture_output=True)
    if old.returncode != 0:
        if pr_author and pr_author != m.get("author"):
            fail(f"a new plugin comes from its author: plugin.json says {m.get('author')}, the pull request is by {pr_author}")
        return
    old = json.loads(old.stdout.decode("utf-8-sig"))
    # The store's owner adds or replaces the picture of any plugin: nothing else of the folder
    # changes, so the version and the author stay (AGENTS.md section 9).
    changed = subprocess.run(["git", "diff", "--name-status", "--no-renames", base, "--", f"plugins/{pid}"],
                             capture_output=True, text=True).stdout.split("\n")
    changed = [line.split("\t") for line in changed if line]
    # A file not added to git yet (a self-check before the commit) counts as added.
    new = subprocess.run(["git", "ls-files", "--others", "--exclude-standard", "--", f"plugins/{pid}"],
                         capture_output=True, text=True).stdout.split("\n")
    changed += [["A", path] for path in new if path]
    mine = [f"plugins/{pid}/{name}" for name in PICTURES]
    if changed and all(path in mine and status in ("A", "M") for status, path in changed):
        if pr_author == STORE_OWNER:
            print(f"PASS: only pictures change, by the store's owner: the version stays {old['version']}")
            return
        warn(f"only pictures change: without a new version that is for the store's owner ({STORE_OWNER})")
    if not version_ok(m.get("version")) or version(m["version"]) <= version(old["version"]):
        fail(f"version {m.get('version')} must be higher than {old['version']}")
    if m.get("author") != old["author"]:
        fail(f"author changed from {old['author']} to {m.get('author')}")
    if pr_author and pr_author not in (old["author"], STORE_OWNER):
        fail(f"only {old['author']} or the store's owner ({STORE_OWNER}) can change this plugin "
             f"(this pull request is by {pr_author})")
    by_owner = pr_author == STORE_OWNER and old["author"] != STORE_OWNER
    o, n = old.get("permissions", {}), m.get("permissions", {})
    # As PecoFence's more_permissions: a link that was a network host before is not new.
    had = lambda k: set(o.get(k, [])) | (set(o.get("network", [])) if k == "links" else set())
    more = [f"{k}: {sorted(set(n.get(k, [])) - had(k))}" for k in ("network", "links", "system")
            if set(n.get(k, [])) - had(k)]
    # Reading and writing are separate rights: read to write is new too, as PecoFence counts it.
    oc, nc = o.get("clipboard", "none"), n.get("clipboard", "none")
    if any(right in nc and right not in oc for right in ("read", "write")):
        more.append(f"clipboard {oc} to {nc}")
    if m.get("layer") != old.get("layer"):
        more.append(f"layer {old.get('layer')} to {m.get('layer')}")
    more += [f"{k} turned on" for k in ("background", "notify", "launch", *API3) if n.get(k) and not o.get(k)]
    # Interface 2, as PecoFence's more_permissions: command ids exactly, drops and apps in any case.
    ids = lambda d: {c.get("id") for c in d.get("commands", []) if isinstance(c, dict)}
    lower = lambda d, k: {str(x).lower() for x in d.get(k, [])}
    more += [f"commands: {sorted(map(str, ids(n) - ids(o)))}"] if ids(n) - ids(o) else []
    # Interface 3: a command's own key added or changed (one taken away asks nothing).
    keys = lambda d: {c.get("id"): c.get("key") for c in d.get("commands", []) if isinstance(c, dict)}
    more += [f"command {i} key {k}" for i, k in keys(n).items() if k and i in keys(o) and keys(o)[i] != k]
    more += [f"{k}: {sorted(lower(n, k) - lower(o, k))}" for k in ("drop", "apps") if lower(n, k) - lower(o, k)]
    level = lambda d: MEDIA.index(d.get("media")) if d.get("media") in MEDIA else 0
    if level(n) > level(o):
        more.append(f"media {o.get('media', 'none')} to {n.get('media')}")
    if (folders(n) or 0) > (folders(o) or 0):
        more.append(f"folders {json.dumps(o.get('folders', False))} to {json.dumps(n.get('folders'))}")
    # local: each class and port on its own; a port of loopback is another than the same of lan.
    new_ports = (local_ports(n) or set()) - (local_ports(o) or set())
    if new_ports:
        more.append(f"local: {', '.join(f'{c} {port}' for c, port in sorted(new_ports))}")
    if more:
        warn(f"this update asks for more ({'; '.join(more)}): users confirm it before it installs")
    elif n.get("system"):
        # PecoFence's update_kind: a plugin that starts programs asks at every update.
        warn("this plugin starts programs (permissions.system): users confirm every update of it before it installs")
    print(f"PASS: update {old['version']} to {m.get('version')}"
          + (f", by the store's owner for {old['author']}" if by_owner else ""))


def check_code(files, p, layer):
    """AGENTS.md sections 4 and 5: what the code may do, against the manifest."""
    network, links = set(p.get("network", [])), set(p.get("links", []))
    clip = p.get("clipboard", "none")
    ports = local_ports(p) or set()
    have = {"network": bool(network | ports), "read": clip in ("read", "readwrite"),
            "write": clip in ("write", "readwrite"), "system": bool(p.get("system")),
            "folders": bool(folders(p)), "folderwrite": (folders(p) or 0) >= 2,
            "notify": bool(p.get("notify")), "links": bool(network | links),
            "launch": p.get("launch") is True, "media": p.get("media") in ("read", "control"),
            "control": p.get("media") == "control", "apps": bool(p.get("apps")), "drop": bool(p.get("drop")),
            "dropfiles": "files" in (p.get("drop") or []),
            **{k: p.get(k) is True for k in ("pointer", "focus", "screen", "location", "webrtc", "mediakeys")},
            "media_devices": p.get("camera") is True or p.get("microphone") is True, "folderany": folders(p) == 3}
    used, seen, known = set(), set(), libraries()
    for rel, data in files.items():
        ext = pathlib.PurePosixPath(rel).suffix.lower()
        if ext not in CODE_EXT and ext != ".json" or rel == "plugin.json":
            continue
        # A library file of libraries.json (its official SHA-256): not read by the review and free
        # of the line-length rule only; every other rule holds for it as for any file.
        library = known.get(hashlib.sha256(data).hexdigest())
        if library:
            print(f"INFO: {rel} is {library} (libraries.json)")
        text = data.decode("utf-8-sig", errors="replace")
        lines = text.splitlines()
        if ext in CODE_EXT:
            long = [i + 1 for i, line in enumerate(lines) if len(line) > 1000]
            if long and not library:
                fail(f"{rel}:{long[0]} has a line of {len(lines[long[0] - 1])} characters: minified or generated code is not readable")
            web = (EXTERNAL if ext != ".js" else []) + WEB_CODE if layer == "web" else []
            for pattern, what in FORBIDDEN + web:
                if p.get("webrtc") is True and "WebRTC" in what:
                    continue
                for mt in re.finditer(pattern, text):
                    fail(f"{rel}:{text.count(chr(10), 0, mt.start()) + 1} {what}")
                    break
            if layer == "web" and ext == ".html":
                needs3.extend(f"{what} in {rel}" for pattern, what in INLINE if re.search(pattern, text))
            if ext == ".svg" and re.search(r"(?i)<script\b|\son\w+\s*=", text):
                fail(f"{rel} is a picture with code in it (<script> or on...=)")
            for need, pattern, what in USES:
                if re.search(pattern, text):
                    used.add(need)
                    if not have[need]:
                        perm = {"network": "network or local", "read": "clipboard read or readwrite",
                                "write": "clipboard write or readwrite", "folderwrite": 'folders "readwrite"',
                                "links": "network or links", "media": "media read or control",
                                "control": "media control", "dropfiles": "drop files",
                                "media_devices": "camera or microphone", "folderany": 'folders "any"'}.get(need, need)
                        fail(f"{rel} uses {what}, but plugin.json does not declare permissions.{perm}")
            if BUILT_URL.search(text):
                warn(f"{rel} builds an address at run time: the run check and the review check where it goes")
        for mt in URL.finditer(text):
            if "@" in mt.group(1):
                line = text.count("\n", 0, mt.start()) + 1
                fail(f"{rel}:{line} has a user name (@) in the address {mt.group(0)}: PecoFence refuses it (AGENTS.md 3.1)")
            authority = mt.group(1).split("@")[-1].lower()
            # [fd00::1]:8080: the host is the brackets and what is in them.
            host = authority[:authority.find("]") + 1] if authority.startswith("[") else authority.split(":")[0].rstrip(".")
            if "$" in host or "{" in host or host in NAMESPACE_HOSTS:
                continue
            port = re.match(r":(\d+)", authority[len(host):])
            port = int(port[1]) if port else 443 if mt.group(0).lower().startswith(("https", "wss")) else 80
            if host in network and local_class(host):
                # A network host of this computer or the local network: PecoFence reaches it by the
                # local rules (no proxy, only through pf.http), never on a refused port.
                seen.add(host)
                if port in REFUSED_PORTS:
                    line = text.count("\n", 0, mt.start()) + 1
                    fail(f"{rel}:{line} names port {port} of {host}, a debugging or administration port PecoFence refuses")
                continue
            if LOOPBACK.fullmatch(host):
                # This computer: only the ports of permissions.local.loopback (AGENTS.md 3.1).
                seen.add(("loopback", port))
                if ("loopback", port) not in ports:
                    line = text.count("\n", 0, mt.start()) + 1
                    fail(f"{rel}:{line} names port {port} of this computer ({host}), which permissions.local.loopback does not declare")
                continue
            seen.add(host)
            if not any(host_is(d, host) for d in network) and host not in links:
                line = text.count("\n", 0, mt.start()) + 1
                lan = re.fullmatch(r"[\d.]+|.+\.local", host) and "; a device of the local network is the address the user types in a device setting"
                fail(f"{rel}:{line} names the host {host}, which neither permissions.network nor permissions.links declares{lan or ''}")
    for need, label in (("network", "network or local"), ("read", "clipboard read"), ("write", "clipboard write"),
                        ("system", "system"), ("folders", "folders"), ("folderwrite", 'folders "readwrite" (write, mkdir, trash)'),
                        ("notify", "notify"), ("launch", "launch"),
                        ("media", "media"), ("control", "media control"), ("apps", "apps"), ("drop", "drop")):
        if have[need] and need not in used and not (need == "write" and clip == "readwrite"):
            if not (need == "network" and layer == "web"):
                warn(f"plugin.json declares {label}, but the code never uses it: leave it out")
    for h in sorted(h for h in network | links if not any(host_is(h, s) for s in seen if isinstance(s, str))):
        warn(f"permissions declare {h}, but no address in the code names it")
    for c, port in sorted(ports - seen):
        if c == "loopback":
            warn(f"permissions.local.loopback declares port {port}, but no address in the code names it")
    readme = files.get("README.md", b"").decode("utf-8-sig", errors="replace")
    for h in sorted(network):
        if h not in readme:
            fail(f"README.md does not say what is sent to {h}")
    for e in [e for c in LOCAL for e in (p.get("local") or {}).get(c, [])] if ports else []:
        if e["app"].lower() not in readme.lower():
            fail(f"README.md does not say what is sent to {e['app']} (port {e['port']})")
    for prog in p.get("system", []):
        if prog.lower() not in readme.lower():
            fail(f"README.md does not say why the plugin starts {prog}")


# Where a listed library comes from: an npm package's file as jsDelivr or unpkg serve it, or a
# project's release on GitHub (the review fetches it and compares the SHA-256).
LIBRARY_URL = re.compile(r"https://(cdn\.jsdelivr\.net/npm/|unpkg\.com/|github\.com/[\w.-]+/[\w.-]+/releases/download/)"
                         r"[\w@./+-]+\.js")


def check_libraries():
    """libraries.json: { libraries: [{ name, version, url, sha256 }] }, each hash once."""
    try:
        listed = read_json(LIBRARIES.read_bytes()).get("libraries")
    except (OSError, ValueError, AttributeError) as e:
        fail(f"libraries.json is not readable JSON: {e}")
        return
    if not isinstance(listed, list):
        fail("libraries.json is { libraries: [{ name, version, url, sha256 }] }")
        return
    hashes = set()
    for i, lib in enumerate(listed):
        good = isinstance(lib, dict) and set(lib) == {"name", "version", "url", "sha256"} and all(
            isinstance(v, str) for v in lib.values())
        if not good or not re.fullmatch(r"[a-z0-9@/._-]{1,100}", lib["name"]) \
                or not re.fullmatch(r"[0-9A-Za-z.+-]{1,40}", lib["version"]) or not LIBRARY_URL.fullmatch(lib["url"]) \
                or not re.fullmatch(r"[0-9a-f]{64}", lib["sha256"]):
            fail(f"libraries[{i}] is {{ name, version, url, sha256 }}: a small-letter name, a version, a .js file at "
                 "cdn.jsdelivr.net/npm, unpkg.com or a GitHub release, and the file's SHA-256 in small hex digits")
        elif lib["sha256"] in hashes:
            fail(f"libraries[{i}] ({lib['name']}) has the SHA-256 of another entry")
        else:
            hashes.add(lib["sha256"])
    print(f"PASS: libraries.json lists {len(hashes)} files" if not failures else "")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("plugin", nargs="?")
    ap.add_argument("--libraries", action="store_true", help="check libraries.json only")
    ap.add_argument("--pictures", action="store_true", help="check a pull request that only changes picture files")
    ap.add_argument("--base", default="", help="git ref of the target branch, for updates")
    ap.add_argument("--pr-author", default="", help="GitHub login of the pull request's author")
    args = ap.parse_args()
    if args.pictures:
        check_pictures(args.base or "origin/main", args.pr_author)
        finish()
    if args.libraries or not args.plugin:
        check_libraries()
        finish()
    root = pathlib.Path(args.plugin).resolve()
    pid = root.name
    try:
        m = read_json((root / "plugin.json").read_bytes())
        if not isinstance(m, dict):
            raise ValueError("not an object")
    except (OSError, ValueError) as e:
        fail(f"plugin.json is not readable JSON: {e}")
        finish()
    layer = m.get("layer") if m.get("layer") in ("light", "web") else "light"
    files = check_files(root, layer)
    if not failures:
        print(f"PASS: files of {pid} ({len(files)}, {layer} layer)")
    before = failures
    p = check_manifest(m, pid)
    if failures == before:
        print(f"PASS: manifest of {pid} {m.get('version')}")
    if args.base:
        check_update(m, pid, args.base, args.pr_author)
    before = failures
    check_code(files, p, layer)
    if failures == before:
        print("PASS: code rules")
    # pf.folder.url and `streams` (a web page): PecoFence 0.5.6 or later.
    code = [d.decode("utf-8-sig", errors="replace") for r, d in files.items()
            if pathlib.PurePosixPath(r).suffix.lower() in CODE_EXT]
    newer, asked = [], []
    for pattern, what, test in NEWER_CALLS:
        if any(re.search(pattern, text) for text in code):
            (asked if test and any(re.search(test, text) for text in code) else newer).append(what)
    if wildcards:
        newer.append("the wildcard host " + ", ".join(wildcards))
    for field in ("streams", "mediakeys"):
        if p.get(field) is True:
            newer.append(f"permissions.{field}")
            if layer != "web":
                fail(f"permissions.{field} is for a web page, not for a light plugin's main.js")
    older = version_ok(m.get("minPecoFence")) and version(m["minPecoFence"]) < version(MEDIA_RELEASE)
    if newer and older:
        fail(f"{', '.join(newer)} need minPecoFence {MEDIA_RELEASE} or later (the first PecoFence that has it)")
    if asked and older:
        warn(f"{', '.join(asked)}: only PecoFence {MEDIA_RELEASE} and later has it. The code asks whether the call is "
             "there (typeof), so minPecoFence may stay lower: the plugin must work without the call there")
    check_method_calls(m, layer, files)
    # console in main.js, which runs in the light layer (a web plugin's too; a page has the browser's).
    main_js = files.get("main.js", b"").decode("utf-8-sig", errors="replace")
    if CONSOLE_CALL.search(main_js) and version_ok(m.get("minPecoFence")) \
            and version(m["minPecoFence"]) < version(CONSOLE_RELEASE):
        if CONSOLE_ASKED.search(main_js):
            warn(f"main.js calls console, which only PecoFence {CONSOLE_RELEASE} and later has. The code asks "
                 "typeof console (or has a console of its own), so minPecoFence may stay lower")
        else:
            fail(f"main.js calls console, which PecoFence before {CONSOLE_RELEASE} does not have (the call throws "
                 f"there): say minPecoFence {CONSOLE_RELEASE}, or ask typeof console first")
    # Interface 3: what PecoFence 0.5.0 drops or blocks needs api 3 and minPecoFence 0.5.1 or later.
    if needs3 and m.get("api") != 3:
        fail(f"{'; '.join(dict.fromkeys(needs3))}: need api 3")
    if m.get("api") == 3 and version_ok(m.get("minPecoFence")) and version(m["minPecoFence"]) < version(API3_RELEASE):
        fail(f"api 3 needs minPecoFence {API3_RELEASE} or later (the first PecoFence that knows it)")
    finish()


if __name__ == "__main__":
    main()
