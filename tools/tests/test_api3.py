#!/usr/bin/env python3
"""Interface 3 in tools/check.py and tools/build-index.py: what needs api 3 and minPecoFence 0.5.1,
the rules of the new fields, and the index PecoFence 0.5.0 reads. Run: python3 tools/tests/test_api3.py"""
import json
import pathlib
import subprocess
import sys
import tempfile

TOOLS = pathlib.Path(__file__).resolve().parent.parent
BASE = {"id": "probe", "version": "1.0.0", "api": 1, "layer": "light", "name": {"en": "Probe"},
        "description": {"en": "A test."}, "author": "someone", "minPecoFence": "0.5.0", "permissions": {}}
MAIN = "pf.on('start', () => pf.show({ rows: [{ text: 'hi' }] }));\n"
# Every plugin folder has its two pictures of the store's size.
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


sys.path.insert(0, str(TOOLS))
PNG = png(*__import__("check").picture_size())


def plugin(tmp, manifest, files=None, readme="A test plugin."):
    root = pathlib.Path(tmp) / "plugins" / "probe"
    root.mkdir(parents=True, exist_ok=True)
    (root / "plugin.json").write_text(json.dumps(manifest), encoding="utf-8")
    (root / "README.md").write_text(readme, encoding="utf-8")
    (root / "screenshot.png").write_bytes(PNG)
    (root / "screenshot.zh.png").write_bytes(PNG)
    for name, text in (files or {"main.js": MAIN}).items():
        (root / name).write_text(text, encoding="utf-8")
    return root


def check(case, manifest, expect, files=None, readme="A test plugin."):
    """`expect`: "PASS", or a text the output has (and FAIL)."""
    global failed
    with tempfile.TemporaryDirectory() as tmp:
        root = plugin(tmp, manifest, files, readme)
        out = subprocess.run([sys.executable, str(TOOLS / "check.py"), str(root)], capture_output=True, text=True).stdout
    ok = out.rstrip().endswith("RESULT: PASS") if expect == "PASS" else ("RESULT: FAIL" in out and expect in out)
    print(f"{'ok  ' if ok else 'FAIL'} {case}")
    if not ok:
        failed += 1
        print(out)


def with_(api=1, minimum="0.5.0", layer="light", **perms):
    return {**BASE, "api": api, "minPecoFence": minimum, "layer": layer, "permissions": perms}


page = {"index.html": "<!doctype html><title>x</title><script>pf.on('show', () => {});</script>\n"}
check("an inline script needs api 3", with_(layer="web"), "need api 3", page)
check("api 3 needs minPecoFence 0.5.1", with_(3, layer="web"), "minPecoFence 0.5.1", page)
check("an inline script with api 3 and 0.5.1 passes", with_(3, "0.5.1", layer="web"), "PASS", page)
check("screen needs api 3", with_(2, screen=True), "need api 3")
check("screen with api 3", with_(3, "0.5.1", screen=True), "PASS")
check("a new field is true or false", with_(3, "0.5.1", pointer="yes"), "permissions.pointer is true or false")
check("an IP host needs api 3", with_(2, network=["192.168.1.20"]), "need api 3", readme="Sends to 192.168.1.20.")
check("a dotless host with api 3", with_(3, "0.5.1", network=["nas"]), "PASS", readme="Sends to nas.")
# Interface 3, PecoFence 0.5.6: a wildcard host (every name under a domain).
check("a wildcard host needs api 3", with_(2, network=["*.archive.org"]), "need api 3", readme="Sends to *.archive.org.")
check("a wildcard host needs minPecoFence 0.5.6", with_(3, "0.5.1", network=["*.archive.org"]), "minPecoFence 0.5.6",
      readme="Sends to *.archive.org.")
check("a wildcard host with 0.5.6", with_(3, "0.5.6", network=["*.archive.org"]), "PASS", readme="Sends to *.archive.org.")
for bad in ("*.org", "*archive.org", "*.*.org", "a.*.archive.org", "*.nas", "*.foo.local", "*.home.arpa", "*.Archive.org", "*."):
    check(f"{bad} is no wildcard host", with_(3, "0.5.6", network=[bad]), "not a host name", readme=f"Sends to {bad}.")
check("a wildcard host in links is no host", with_(3, "0.5.6", links=["*.archive.org"]), "not a host name in lower case with a dot")
check("a script in system needs api 3", with_(2, system=["C:\\Tools\\backup.cmd"]), "need api 3",
      readme="Starts C:\\Tools\\backup.cmd.")
check("folders any needs api 3", with_(2, folders="any"), "need api 3")
check("a big main.js needs api 3", with_(1), "need api 3", {"main.js": MAIN + "// x\n" * 60000})
key = lambda k: [{"id": "show", "title": {"en": "Show"}, "key": k}]
check("Ctrl+Alt+M is AltGr", with_(3, "0.5.1", commands=key("Ctrl+Alt+M")), "Shift or Win")
check("Win+M is Windows' own", with_(3, "0.5.1", commands=key("Win+M")), "Shift or Win")
check("Ctrl+Shift+M with api 3", with_(3, "0.5.1", commands=key("Ctrl+Shift+M")), "PASS")
check("a key needs api 3", with_(2, commands=key("Ctrl+Shift+M")), "need api 3")
check("a key is a key", with_(3, "0.5.1", commands=key("Ctrl+Shift+Banana")), "joined by +")
check("Ctrl+Shift+Esc is a common Windows shortcut", with_(3, "0.5.1", commands=key("Ctrl+Shift+Esc")), "common Windows shortcut")
check("the same with the modifiers the other way round", with_(3, "0.5.1", commands=key("Shift+Ctrl+Esc")), "common Windows shortcut")
check("Shift+Alt+Tab too", with_(3, "0.5.1", commands=key("Shift+Alt+Tab")), "common Windows shortcut")
# The languages PecoFence shows: Turkish since 0.5.6. Another one is a warning, not a failure.
check("a name in Turkish", {**BASE, "name": {"en": "Probe", "tr": "Sonda"}}, "PASS")
check("five local ports need api 3",
      with_(2, local={"loopback": [{"port": p, "app": f"App{p}"} for p in range(8001, 8006)]}), "need api 3",
      readme="App8001 App8002 App8003 App8004 App8005")
check("getDisplayMedia without screen", with_(3, "0.5.1", layer="web"), "permissions.screen",
      {"index.html": "<!doctype html><script src='a.js'></script>\n", "a.js": "navigator.mediaDevices.getDisplayMedia();\n"})
check("WebRTC with webrtc", with_(3, "0.5.1", layer="web", webrtc=True), "PASS",
      {"index.html": "<!doctype html><script src='a.js'></script>\n", "a.js": "const c = new RTCPeerConnection();\n"})
check("WebRTC without it", with_(3, "0.5.1", layer="web"), "WebRTC",
      {"index.html": "<!doctype html><script src='a.js'></script>\n", "a.js": "const c = new RTCPeerConnection();\n"})

# Interface 3, PecoFence 0.5.6: pf.folder.url and `streams` (a web page plays a picked folder and radios).
page_url = {"index.html": "<!doctype html><script src='a.js'></script>\n",
            "a.js": "pf.folder.url('C:\\\\Music\\\\a.mp3').then((u) => { document.title = u; }).catch(() => {});\n"}
check("pf.folder.url needs folders", with_(3, "0.5.6", layer="web"), "pf.folder", page_url)
check("pf.folder.url needs minPecoFence 0.5.6", with_(3, "0.5.1", layer="web", folders="read"), "minPecoFence 0.5.6", page_url)
page_pick = {"index.html": "<!doctype html><script src='a.js'></script>\n",
             "a.js": "pf.folder.pickFile(['m3u', 'pls']).then((p) => { document.title = String(p); }).catch(() => {});\n"}
check("pf.folder.pickFile needs folders", with_(3, "0.5.6", layer="web"), "pf.folder", page_pick)
check("pf.folder.pickFile needs minPecoFence 0.5.6", with_(3, "0.5.1", layer="web", folders="read"), "minPecoFence 0.5.6", page_pick)
check("pf.folder.pickFile with 0.5.6", with_(3, "0.5.6", layer="web", folders="read"), "PASS", page_pick)
check("pf.folder.url with 0.5.6", with_(3, "0.5.6", layer="web", folders="read"), "PASS", page_url)
# A plugin that asks whether the call is there may say an older PecoFence (peco-clock and
# sticky-peco-notes do): each call needs its own question.
asks_url = {"index.html": "<!doctype html><script src='a.js'></script>\n",
            "a.js": "if (typeof pf.folder.url === 'function') pf.folder.url('C:\\\\Music\\\\a.mp3').catch(() => {});\n"}
check("pf.folder.url behind typeof, minPecoFence 0.5.1", with_(3, "0.5.1", layer="web", folders="read"), "PASS", asks_url)
asks_other = {"index.html": "<!doctype html><script src='a.js'></script>\n",
              "a.js": "if (typeof pf.folder.url === 'function') pf.folder.pickFile(['m3u']).catch(() => {});\n"}
check("pf.folder.pickFile behind the question for another call", with_(3, "0.5.1", layer="web", folders="read"),
      "pf.folder.pickFile need minPecoFence 0.5.6", asks_other)
# console in main.js: PecoFence 0.5.7, or behind typeof console (0.5.6 has none and the call throws).
says = {"main.js": MAIN + "console.log('started');\n"}
check("console in main.js needs minPecoFence 0.5.7", with_(1, "0.5.6"), "main.js calls console", says)
check("console in main.js with 0.5.7", with_(1, "0.5.7"), "PASS", says)
check("console behind typeof console, minPecoFence 0.5.0", with_(1, "0.5.0"), "PASS",
      {"main.js": MAIN + "if (typeof console !== 'undefined') console.log('started');\n"})
check("a console.log in a comment is no call", with_(1, "0.5.0"), "PASS", {"main.js": MAIN + "// console.log('started');\n"})
check("a web page's console is the browser's", with_(3, "0.5.1", layer="web"), "PASS",
      {"index.html": "<!doctype html><script src='a.js'></script>\n", "a.js": "console.log('started');\n"})
check("streams needs api 3", with_(2, "0.5.6", layer="web", streams=True), "need api 3")
check("streams needs minPecoFence 0.5.6", with_(3, "0.5.1", layer="web", streams=True), "minPecoFence 0.5.6")
check("streams is for a web page", with_(3, "0.5.6", streams=True), "for a web page")
check("streams with a web page", with_(3, "0.5.6", layer="web", streams=True), "PASS", page)
page_keys = {"index.html": "<!doctype html><script src='a.js'></script>\n",
             "a.js": "pf.mediakeys(true).catch(() => {}); pf.on('mediakey', (key) => { document.title = key; });\n"}
check("pf.mediakeys needs the permission", with_(3, "0.5.6", layer="web"), "pf.mediakeys or the mediakey event", page_keys)
check("pf.mediakeys needs minPecoFence 0.5.6", with_(3, "0.5.1", layer="web", mediakeys=True), "minPecoFence 0.5.6", page_keys)
check("mediakeys with a web page", with_(3, "0.5.6", layer="web", mediakeys=True), "PASS", page_keys)
check("mediakeys needs api 3", with_(2, "0.5.6", layer="web", mediakeys=True), "need api 3")
check("mediakeys is for a web page", with_(3, "0.5.6", mediakeys=True), "for a web page")
check("streams is true or false", with_(3, "0.5.6", layer="web", streams="yes"), "permissions.streams is true or false", page)

# Parity with PecoFence (review 2026-11-22).
check("folders any passes the write checks", with_(3, "0.5.1", folders="any"), "PASS",
      {"main.js": "pf.folder.write('C:\\\\x\\\\a.bin', 'x').catch(() => {});\n"})
check("links take names with a dot only", with_(3, "0.5.1", links=["nas"]), "with a dot")
check("an IPv4 address as PecoFence writes it", with_(3, "0.5.1", network=["192.168.01.20"]), "as PecoFence writes it",
      readme="192.168.01.20")
check("an IPv6 address in its short lowercase form", with_(3, "0.5.1", network=["[FD00::1]"]), "as PecoFence writes it",
      readme="[FD00::1]")
check("a bracketed IPv6 host", with_(3, "0.5.1", network=["[fd00::1]"]), "PASS",
      {"main.js": "pf.http.get('http://[fd00::1]:8080/x').catch(() => {});\n"}, readme="Sends to [fd00::1].")
check("a refused port among more than 4", with_(3, "0.5.1", local={"loopback": [{"port": p, "app": f"App{p}"}
      for p in (8001, 8002, 8003, 8004, 9222)]}), "PecoFence refuses", readme="App8001 App8002 App8003 App8004 App9222")
check("a refused port of a local network host", with_(3, "0.5.1", network=["nas"]), "debugging or administration port",
      {"main.js": "pf.http.get('http://nas:5985/x').catch(() => {});\n"}, readme="Sends to nas.")
check("a local network host of network on its own port", with_(3, "0.5.1", network=["nas"]), "PASS",
      {"main.js": "pf.http.get('http://nas:8123/x').catch(() => {});\n"}, readme="Sends to nas.")

# build-index: an entry PecoFence 0.5.0 refuses gets a stand-in in index.json, the whole one in index-3.json.
import importlib.util
spec = importlib.util.spec_from_file_location("build_index", TOOLS / "build-index.py")
bi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bi)
whole = {**with_(3, "0.5.1", folders="any", network=["nas", "api.example.com"]), "disabled": "a test take-down",
         "files": [{"name": "main.js", "size": 300000, "sha256": "a" * 64},
                   {"name": "plugin.json", "size": 300, "sha256": "b" * 64},
                   {"name": "README.md", "size": 30, "sha256": "c" * 64}]}
stand = bi.for_0_5(whole)
cases = [("0.5.0 refuses the whole entry", bi.refused_by_0_5(whole) is not None),
         ("the stand-in passes 0.5.0", bi.refused_by_0_5(stand) is None),
         ("the stand-in keeps the take-down", stand.get("disabled") == "a test take-down"),
         ("the stand-in says api 3", stand["api"] == 3),
         ("the stand-in is marked standIn", stand.get("standIn") is True and "standIn" not in whole),
         ("the stand-in keeps the hosts 0.5.0 reads", stand["permissions"]["network"] == ["api.example.com"]),
         ("a plain entry is itself", bi.for_0_5(with_(1) | {"files": whole["files"][1:] + [
             {"name": "main.js", "size": 100, "sha256": "a" * 64}]})["api"] == 1)]
for case, ok in cases:
    print(f"{'ok  ' if ok else 'FAIL'} {case}")
    failed += not ok
print("RESULT: FAIL" if failed else "RESULT: PASS")
sys.exit(1 if failed else 0)
