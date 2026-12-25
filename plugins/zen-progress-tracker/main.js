// Progress tracker 1.2.24: +1/-1 default step, plain-language menu, newest-first Obsidian log
// with today's summary and automatic archiving; local by default.
"use strict";
const ACC = {
  blue: "#0A84FF", red: "#FF665B", orange: "#FF9F0A",
  green: "#30D158", purple: "#BF5AF2",
};
const W = () => Math.max(60, (pf.fence && pf.fence.width) || 342);
const H = () => Math.max(60, (pf.fence && pf.fence.height) || 164);
const fk = () => Math.sqrt(Math.max(0.45, Math.min(2.4, Math.min(W(), H()) / 164)));
const p = () => Math.max(8, Math.min(18, 12 * fk()));
const zh = () => !pf.lang || pf.lang === "zh-CN";
const dark = () => pf.theme !== "light";
const T = (s, x, y, size, color, bold) => ({ text: String(s), at: [x, y], color: color, size: Math.max(6, size), bold: !!bold });
const TR = (s, right, y, size, color, bold) => T(s, right - tw(s, size, bold), y, size, color, bold);
const R = (x, y, w, h, r, fill, color, width) => ({ rect: [x, y, w, h], radius: r, fill: fill, color: color, width: width });
const C = (x, y, r, fill, color, width) => ({ circle: [x, y, r], fill: fill, color: color, width: width });
const LN = (x1, y1, x2, y2, color, width) => ({ line: [x1, y1, x2, y2], color: color, width: width });
const palette = () => dark()
  ? { fg: "#FFFFFF", dim: "#B8B8C0", soft: "#8E8E98", line: "#3A3A44", divider: "#6E6E7C",
      pill: "#2E2E36", track: "#35353E", accent: "#FF665B", done: "#30D158" }
  : { fg: "#1E1E24", dim: "#5A5A64", soft: "#7A7A84", line: "#D8D8DE", divider: "#B0B0BE",
      pill: "#E8E8EE", track: "#DADAE2", accent: "#FF665B", done: "#28A745" };
const acc = () => {
  const v = pf.settings && pf.settings.accent;
  return (v && v !== "default" && ACC[v]) || palette().accent;
};
function tw(s, size, bold) {
  s = String(s); let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    let r;
    if (c >= 0x2E80) r = 1.0;
    else if (c >= 48 && c <= 57) r = bold ? 0.57 : 0.545;
    else if (c === 32) r = 0.28;
    else if (c >= 65 && c <= 90) r = ch === "I" ? 0.28 : (ch === "M" || ch === "W") ? 0.9 : 0.66;
    else if (c >= 97 && c <= 122) r = (ch === "i" || ch === "l") ? 0.25 : (ch === "m" || ch === "w") ? 0.82 : 0.52;
    else r = 0.36;
    w += r;
  }
  return w * size * (bold ? 1.02 : 1);
}
function fitSize(s, maxW, base, min, bold) {
  let size = base;
  while (size > min && tw(s, size, bold) > maxW) size -= 1;
  return Math.max(min, size);
}
function fitText(s, maxW, size, bold) {
  s = String(s);
  if (tw(s, size, bold) <= maxW) return s;
  let out = s;
  while (out.length > 1 && tw(out + "\u2026", size, bold) > maxW) out = out.slice(0, -1);
  return out + "\u2026";
}
const WEEK = zh()
  ? ["\u5468\u65e5", "\u5468\u4e00", "\u5468\u4e8c", "\u5468\u4e09", "\u5468\u56db", "\u5468\u4e94", "\u5468\u516d"]
  : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STEPS = [1, 5, 10, 20, 50, 100];
const DEF_TARGET = 200;
const LOG_LIMIT = 30;
const DEMO = [
  { id: "d1", name: "\u9605\u8bfb", value: 12, target: 30, unit: "\u9875" },
  { id: "d2", name: "\u8fd0\u52a8", value: 3, target: 10, unit: "\u6b21" },
  { id: "d3", name: "\u80cc\u5355\u8bcd", value: 8, target: 10, unit: "\u4e2a" },
];
let tasks = DEMO.map((x) => Object.assign({}, x));
let page = 0, status = "";
let mode = "", editId = "";
let obsFolder = "";
const obsKey = () => String(pf.fence && pf.fence.id || "progress") + "-obs.txt";
const obsFileName = () => {
  const v = String(s().obsNote || "").trim().replace(/[\\\/:*?"<>|]/g, "");
  if (!v) return zh() ? "\u8fdb\u5ea6\u8ffd\u8e2a.md" : "Progress Tracker.md";
  return /\.md$/i.test(v) ? v : v + ".md";
};
const obsArchiveName = () => obsFileName().replace(/\.md$/i, "") + (zh() ? "-\u5f52\u6863.md" : "-archive.md");
// The host normalises picked folder paths to '/', and its safety check compares prefixes
// literally, so always join with '/' to avoid a mixed-separator refusal.
const obsNote = () => obsFolder ? obsFolder.replace(/\\/g, "/") + "/" + obsFileName() : "";
const obsArchive = () => obsFolder ? obsFolder.replace(/\\/g, "/") + "/" + obsArchiveName() : "";
const obsOn = () => !!obsFolder;
function s() { return pf.settings || {}; }
function step() { const n = parseFloat(s().step); return isFinite(n) && n > 0 ? n : 1; }
function stepOf(it) { return it && it.step > 0 ? it.step : step(); }
function todayISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")
    + "-" + String(d.getDate()).padStart(2, "0");
}
function nowHM() {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
async function saveLocal() {
  try { await pf.data.write("progress.json", JSON.stringify({ tasks: tasks })); } catch (e) {}
}
// Obsidian mode: one fixed Markdown note inside a folder the user picks once.
// The top block is a live progress snapshot (plain text bars, no Obsidian plugin needed);
// the log block keeps the newest check-in first, today's summary, and at most LOG_LIMIT lines.
// Anything older moves to a companion archive note so nothing is lost and the note stays short.
const OB_BEG = "<!-- progress:snapshot:start -->";
const OB_END = "<!-- progress:snapshot:end -->";
const OB_LOG = "## " + "\u6253\u5361\u8bb0\u5f55";
const OB_LBEG = "<!-- progress:log:start -->";
const OB_LEND = "<!-- progress:log:end -->";
const LOG_RE = /^- (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) (.+) ([+-]\d+(?:\.\d+)?) \((.*)\)\s*$/;
function snapshot() {
  const head = "## " + (zh() ? "\u5f53\u524d\u8fdb\u5ea6" : "Current progress");
  const lines = tasks.map((it) => {
    const ratio = it.target > 0 ? Math.max(0, Math.min(1, it.value / it.target)) : 0;
    const n = Math.round(ratio * 10);
    const bar = "\u2588".repeat(n) + "\u2591".repeat(10 - n);
    return "- " + it.name + "  " + bar + "  " + it.value + "/" + it.target
      + (it.unit || (zh() ? "\u6b21" : "x")) + " (" + Math.round(ratio * 100) + "%)";
  });
  return OB_BEG + "\n" + head + "\n" + lines.join("\n") + "\n" + OB_END;
}
function withSnapshot(body) {
  const snap = snapshot();
  const a = body.indexOf(OB_BEG), b = body.indexOf(OB_END);
  if (a >= 0 && b > a) return body.slice(0, a) + snap + body.slice(b + OB_END.length);
  if (body.startsWith("# ")) {
    const nl = body.indexOf("\n");
    return body.slice(0, nl + 1) + "\n" + snap + "\n" + body.slice(nl + 1).trimEnd() + "\n";
  }
  const title = "# " + (zh() ? "\u8fdb\u5ea6\u8ffd\u8e2a" : "Progress Tracker") + "\n\n";
  return title + snap + "\n\n" + OB_LOG + "\n" + (body ? body.trimEnd() + "\n" : "");
}
function extractLogs(body) {
  const a = body.indexOf(OB_LBEG), b = body.indexOf(OB_LEND);
  if (a >= 0 && b > a) {
    const lines = body.slice(a + OB_LBEG.length, b).split("\n")
      .map((x) => x.trimEnd()).filter((x) => LOG_RE.test(x));
    return { lines: lines, tail: "", marked: true };
  }
  const h = body.indexOf(OB_LOG);
  if (h < 0) return { lines: [], tail: "", marked: false, hasHead: false };
  const arr = body.slice(h + OB_LOG.length).split("\n");
  let i = 0;
  while (i < arr.length && !arr[i].trim()) i++;
  const lines = [];
  for (; i < arr.length; i++) {
    const l = arr[i].trimEnd();
    if (LOG_RE.test(l) || l.indexOf("> ") === 0) lines.push(l);
    else break;
  }
  return { lines: lines.filter((x) => LOG_RE.test(x)), tail: arr.slice(i).join("\n"), marked: false, hasHead: true };
}
function replaceLogBlock(body, parsed, block) {
  const a = body.indexOf(OB_LBEG), b = body.indexOf(OB_LEND);
  if (a >= 0 && b > a) return body.slice(0, a) + block + body.slice(b + OB_LEND.length);
  const h = body.indexOf(OB_LOG);
  if (h >= 0) return body.slice(0, h + OB_LOG.length) + "\n" + block + "\n" + parsed.tail.trimStart();
  return body.trimEnd() + "\n\n" + OB_LOG + "\n" + block + "\n";
}
function sortDesc(lines) {
  return lines.slice().sort((a, b) => {
    const ma = LOG_RE.exec(a), mb = LOG_RE.exec(b);
    const ka = ma ? ma[1] + " " + ma[2] : "", kb = mb ? mb[1] + " " + mb[2] : "";
    return kb.localeCompare(ka);
  });
}
function todaySummary(lines) {
  const today = todayISO(), map = new Map();
  for (const l of lines) {
    const m = LOG_RE.exec(l);
    if (!m || m[1] !== today) continue;
    const d = parseFloat(m[4]);
    if (!isFinite(d)) continue;
    map.set(m[3], Math.round(((map.get(m[3]) || 0) + d) * 100) / 100);
  }
  if (!map.size) return "";
  const parts = Array.from(map.entries()).map((x) => x[0] + " " + (x[1] > 0 ? "+" : "") + x[1]);
  const now = new Date();
  const label = zh() ? ("**\u4eca\u65e5\u5408\u8ba1\uff08" + (now.getMonth() + 1) + "\u6708" + now.getDate() + "\u65e5\uff09**")
    : ("**Today (" + today + ")**");
  return label + "\uff1a" + parts.join("\uff1b");
}
async function loadObsFolder() {
  try { obsFolder = (await pf.data.read(obsKey())) || ""; } catch (e) { obsFolder = ""; }
}
async function refreshObsidian() {
  if (!obsOn()) return;
  const file = obsNote();
  const before = await pf.folder.read(file).catch(() => "");
  await pf.folder.write(file, withSnapshot(before));
}
async function readArchiveLines() {
  if (!obsOn()) return [];
  const body = await pf.folder.read(obsArchive()).catch(() => "");
  return body.split("\n").map((x) => x.trimEnd()).filter((x) => LOG_RE.test(x));
}
async function appendArchive(overflow) {
  if (!obsOn() || !overflow.length) return;
  const file = obsArchive();
  let body = await pf.folder.read(file).catch(() => "");
  const head = "# " + (zh() ? "\u8fdb\u5ea6\u8ffd\u8e2a\u5f52\u6863" : "Progress Tracker Archive") + "\n\n" + OB_LOG;
  if (body.indexOf(OB_LOG) < 0) body = head + "\n";
  const h = body.indexOf(OB_LOG);
  const tail = body.slice(h + OB_LOG.length).trimStart();
  await pf.folder.write(file, body.slice(0, h + OB_LOG.length) + "\n" + overflow.join("\n") + "\n" + (tail ? tail : ""));
}
async function appendObsidian(it, delta) {
  if (!obsOn()) return;
  const file = obsNote();
  let body = withSnapshot(await pf.folder.read(file).catch(() => ""));
  const parsed = extractLogs(body);
  let lines = parsed.lines.slice();
  // A note written before 1.2.22 has chronological logs; migrate them to newest-first once.
  if (!parsed.marked) lines.reverse();
  lines.unshift("- " + todayISO() + " " + nowHM() + " " + it.name + " "
    + (delta > 0 ? "+" : "") + delta
    + " (" + it.value + "/" + it.target + (it.unit || (zh() ? "\u6b21" : "x")) + ")");
  lines = sortDesc(lines);
  const archivedToday = await readArchiveLines();
  const overflow = lines.length > LOG_LIMIT ? lines.slice(LOG_LIMIT) : [];
  lines = lines.slice(0, LOG_LIMIT);
  const today = todaySummary(lines.concat(overflow, archivedToday));
  const baseName = obsArchiveName().replace(/\.md$/i, "");
  const block = OB_LBEG + "\n" + (today ? today + "\n" : "") + lines.join("\n")
    + (overflow.length ? "\n> " + (zh() ? "\u66f4\u65e9\u8bb0\u5f55\u89c1 [[" : "Older entries in [[") + baseName + "]]" : "")
    + "\n" + OB_LEND;
  await pf.folder.write(file, replaceLogBlock(body, parsed, block));
  if (overflow.length) await appendArchive(overflow);
}
async function afterLocalChange() {
  await saveLocal();
  if (obsOn()) {
    try { await refreshObsidian(); status = ""; }
    catch (e) { status = zh() ? "\u5199\u5165\u5931\u8d25" : "Write failed"; }
  }
}
async function pickObsidian() {
  const picked = await pf.folder.pick();
  if (!picked) return;
  obsFolder = picked;
  try { await pf.data.write(obsKey(), picked); } catch (e) {}
  status = zh() ? "\u5df2\u8fde Obsidian" : "Obsidian set";
  try { await refreshObsidian(); status = ""; }
  catch (e) { status = zh() ? "\u5199\u5165\u5931\u8d25" : "Write failed"; }
  draw();
}
async function unpickObsidian() {
  obsFolder = "";
  try { await pf.data.remove(obsKey()); } catch (e) {}
  status = zh() ? "\u5df2\u65ad\u5f00 Obsidian" : "Obsidian off";
  draw();
}
async function bumpDelta(idx, delta) {
  const it = tasks[idx];
  if (!it || !isFinite(delta) || delta === 0) return;
  const old = it.value;
  it.value = Math.max(0, Math.round((old + delta) * 100) / 100);
  await saveLocal();
  draw();
  if (obsOn()) {
    try { await appendObsidian(it, it.value - old); status = ""; }
    catch (e) { status = zh() ? "\u5199\u5165\u5931\u8d25" : "Write failed"; }
    draw();
  }
}
function bump(idx, dir) {
  const it = tasks[idx];
  if (it) bumpDelta(idx, stepOf(it) * dir);
}
// Left date / summary column appears only when the fence is wide enough.
// PecoFence starts cells at NOTE_PAD_X=16 DIP and canvas at 0, so one shared coordinate
// system keeps the right column and every canvas element on the exact same pixel.
// No drawn divider: a blank cell column acts as a "whitespace corridor" between the two
// columns, and consistent left alignment makes the boundary obvious without any line.
const NOTE = 16;
const GAP = 2;                                        // blank corridor (cell space)
// Cell widths are scaled by the host's text-size factor (~1.25) while canvas coordinates are
// not, so the right canvas column gets a measured offset to align with the cell text.
const CELL_RIGHT_DX = 34;
const sideOn = () => W() >= 265;
// The host's input box is always full-width; while typing, hide the left column so the
// whole card becomes one column and the box never cuts across the two-column boundary.
const splitOn = () => !mode && sideOn();
const sideW = () => splitOn() ? Math.max(54, Math.min(60, Math.round(W() * 0.17))) : 0;
const cw1 = () => sideW() ? sideW() - 3 : 0;
const sepX = () => sideW() ? NOTE + cw1() + GAP : 0;  // centre of the blank corridor (cell space)
const rx = () => sideW() ? NOTE + sideW() + GAP : NOTE; // right column's left edge (cell space)
const rw = () => Math.max(40, W() - rx() - NOTE);     // right column's usable width (cell space)
const cRx = () => sideW() ? rx() + CELL_RIGHT_DX : NOTE;
const cRw = () => Math.max(40, W() - cRx() - (sideW() ? 28 : NOTE));
function leftCells(kind, pal) {
  const sw = sideW();
  if (!sw) return [];
  const now = new Date();
  let text = "";
  if (kind === "week") text = WEEK[now.getDay()];
  else if (kind === "weekday") text = WEEK[now.getDay()] + " " + now.getDate();
  return [
    { text: text, color: pal.dim, width: cw1(), align: "left", gap: 0 },
    { text: "", color: pal.dim, width: GAP, align: "center", gap: 0 },
  ];
}
function leftBarDraw(kind, h, pal, d) {
  if (!sideW()) return;
  const u = fk();
  const done = tasks.filter((x) => x.value >= x.target).length;
  const todo = Math.max(0, tasks.length - done);
  if (kind === "day") {
    const now = new Date();
    const ds = (now.getMonth() + 1) + "\u6708" + now.getDate() + "\u53f7";
    const dfs = fitSize(ds, sideW() + GAP - 2, Math.min(14, h * 0.92), 9, false);
    d.push(T(ds, NOTE, (h - dfs) / 2 - 1, dfs, pal.fg, false));
  } else if (kind === "stats") {
    const fs = Math.max(9.5, Math.min(10.5, 10 * u));
    const gap = Math.max(6, Math.min(8, 6.5 * u));
    const two = h >= fs * 2 + gap + 4;
    // Bottom-align the last stats line so it sits on the same baseline as the footer text.
    const y2 = h - fs - 3;
    const y1 = two ? y2 - fs - gap : y2;
    const r = Math.max(3.2, Math.min(4.2, 3.8 * u));
    d.push(C(NOTE + 4, y1 + fs * 0.55, r, null, pal.soft, Math.max(1.2, 1.3 * u)));
    d.push(T((zh() ? "\u5f85\u5b8c\u6210 " : "To do ") + todo, NOTE + 12, y1, fs, pal.dim, false));
    if (two) {
      d.push(C(NOTE + 4, y2 + fs * 0.55, r, pal.done, null, 0));
      d.push(T((zh() ? "\u5df2\u5b8c\u6210 " : "Done ") + done, NOTE + 12, y2, fs, pal.dim, false));
    }
  }
}
function blankCanvas(h, pal, kind) {
  const d = [];
  leftBarDraw(kind || "", h, pal, d);
  return { canvas: { height: h, draw: d } };
}
function addCanvas(h, pal, label) {
  const d = [], u = fk(), x = cRx(), w = cRw(), fs = Math.max(10, Math.min(12, 11 * u));
  leftBarDraw("", h, pal, d);
  d.push(R(x, 2, w, h - 4, 5, null, pal.line, Math.max(1, 1.0 * u)));
  d.push(T(label, x + 9, (h - fs) / 2 - 1, fs, pal.dim, false));
  return { id: "add", tip: zh() ? "\u70b9\u51fb\u6dfb\u52a0\u4efb\u52a1" : "Click to add task",
    canvas: { height: h, draw: d } };
}
function barCanvas(it, h, pal, A, kind) {
  const u = fk(), d = [], x = cRx(), w = cRw();
  leftBarDraw(kind, h, pal, d);
  const ratio = it.target > 0 ? Math.max(0, Math.min(1, it.value / it.target)) : 0;
  const lab = (zh() ? "\u8fdb\u5ea6 \u00b7 \u5b8c\u6210 " : "Progress \u00b7 ")
    + it.value + "/" + it.target + (it.unit || (zh() ? "\u6b21" : "x"));
  const fs = Math.max(9.5, Math.min(12.5, Math.min(10.5 * u, h * 0.58)));
  d.push(T(fitText(lab, w, fs, false), x, 0, fs, pal.dim, false));
  const by = fs + 2;
  const bh = Math.max(4, Math.min(7, h - by - 2));
  d.push(R(x, by, w, bh, bh / 2, pal.track));
  if (ratio > 0) d.push(R(x, by, Math.max(bh, w * ratio), bh, bh / 2, A));
  return { id: "bar:" + it.id, menu: taskMenu(it),
    tip: zh() ? "\u53f3\u952e\u8bbe\u7f6e\uff0c\u53cc\u51fb\u4e34\u65f6\u589e\u51cf" : "Right-click for options, double-click a one-off amount",
    canvas: { height: h, draw: d } };
}
function taskMenu(it) {
  const st = stepOf(it);
  const cur = it.target + (it.unit || (zh() ? "\u6b21" : "x"));
  const m = [
    { id: "step:" + it.id, title: (zh() ? "\u9ed8\u8ba4\u6bcf\u6b21\u589e\u51cf\uff08\u5f53\u524d\u4e3a " : "Default step (now ") + st + (zh() ? "\uff09" : ")") },
    { id: "setstep:" + it.id, title: zh() ? "\u81ea\u5df1\u8f93\u5165\u6bcf\u6b21\u589e\u51cf\u2026" : "Enter your own step…" },
    { id: "target:" + it.id, title: (zh() ? "\u6539\u76ee\u6807 / \u5355\u4f4d\uff08\u73b0\u5728 " : "Edit target / unit (now ") + cur + (zh() ? "\uff09\u2026" : ")…") },
    { id: "rename:" + it.id, title: zh() ? "\u6539\u4efb\u52a1\u540d\u2026" : "Rename task…" },
    { id: "delete:" + it.id, title: zh() ? "\u5220\u9664\u4efb\u52a1" : "Delete task" },
  ];
  if (obsOn()) m.push({ separator: true }, { id: "refresh", title: zh() ? "\u5237\u65b0\u6570\u636e" : "Refresh data" });
  return m;
}
function inputLine(id, placeholder, value) {
  return { input: { id: id, type: "line", placeholder: placeholder, value: value || "" } };
}
function footerCanvas(h, pal, foot) {
  const u = fk(), d = [];
  leftBarDraw("stats", h, pal, d);
  const fs = Math.max(9.5, Math.min(10.5, 10 * u));
  const y = h - fs - 3;   // same baseline as the last "已完成" line
  const x = sideW() ? cRx() : NOTE;
  d.push(T("\u21bb", x, y, fs, pal.dim, false));
  d.push(T(foot, x + Math.max(16, 18 * u), y, fs, pal.soft, false));
  return { id: "refresh", tip: zh() ? "\u5237\u65b0 / \u6570\u636e\u6765\u6e90" : "Refresh / data source",
    canvas: { height: h, draw: d } };
}
function draw() {
  const w = W(), h = H(), u = fk(), pal = palette(), A = acc();
  const twoCol = splitOn();
  const nr = Math.max(16, Math.min(26, (twoCol ? 22 : 17) * u));
  const bh = Math.max(17, Math.min(24, (twoCol ? 21 : 18) * u));
  const ar = Math.max(17, Math.min(21, 17 * u));
  const fs0 = Math.max(9.5, Math.min(10.5, 10 * u));
  const gap0 = Math.max(6, Math.min(8, 6.5 * u));
  const fr = Math.max(18, Math.min(22, 20 * u));
  // Stats and footer share one row so "已完成" and "↻ Obsidian" end on the same baseline.
  const fh = twoCol ? Math.max(fr, fs0 * 2 + gap0 + 6) : Math.max(fr, fs0 + 6);
  const bottom = ar + fh;
  const avail = Math.max(nr + bh, h - bottom);
  const per = Math.max(1, Math.min(sideOn() ? 99 : 2, Math.floor(avail / (nr + bh))));
  const maxPage = Math.max(0, Math.ceil(tasks.length / per) - 1);
  if (page > maxPage) page = maxPage;
  const slice = tasks.slice(page * per, page * per + per);
  const rows = [];
  const kinds = slice.length < 2 ? ["weekday", ""] : ["week", "day"];
  while (kinds.length < slice.length * 2) kinds.push("");
  for (let i = 0; i < slice.length; i++) {
    const it = slice[i], idx = page * per + i;
    const num = it.value + "/" + it.target;
    const btnW = Math.max(20, Math.min(24, 22 * u));
    const cells = leftCells(kinds[i * 2] || "", pal);
    const reserve = btnW * 2 + 16;
    const nameMax = Math.max(24, rw() - reserve - 8);
    cells.push({ id: "name:" + idx, text: fitText(it.name, nameMax, 12, false),
      tip: num, color: pal.fg, bold: false, fill: true, align: "left" });
    cells.push({ id: "minus:" + idx, text: "\u2212", tip: (zh() ? "\u51cf\u5c11 " : "Subtract ") + stepOf(it),
      color: pal.dim, bold: true, width: btnW, align: "center" });
    cells.push({ id: "plus:" + idx, text: "+", tip: (zh() ? "\u589e\u52a0 " : "Add ") + stepOf(it),
      color: A, bold: true, width: btnW, align: "center", checked: true });
    rows.push({ id: "task:" + it.id, menu: taskMenu(it), cells: cells });
    rows.push(barCanvas(it, bh, pal, A, kinds[i * 2 + 1] || ""));
  }
  // Add button / input stays right below the last task; all flexible whitespace goes below it.
  if (mode) {
    const targetIt = mode === "target" ? byId(editId) : null;
    const ph = mode === "setstep" ? (zh() ? "\u70b9\u6b64\u8f93\u5165\u6bcf\u6b21\u589e\u51cf\u91cf\uff0c\u5982 1 \u6216 5" : "Tap to enter step size, e.g. 1 or 5")
      : mode === "delta" ? (zh() ? "\u70b9\u6b64\u8f93\u5165\u672c\u6b21\u4e34\u65f6\u589e\u51cf\uff0c\u5982 25 \u6216 -5" : "Tap for a one-off amount, e.g. 25 or -5")
      : mode === "target" ? (zh()
          ? ("\u70b9\u6b64\u6539\u300c" + (targetIt ? targetIt.name : "") + "\u300d\u7684\u76ee\u6807\uff1a\u53ea\u586b\u6570\u5b57\u548c\u5355\u4f4d\uff0c\u5982 200 \u9875")
          : "Tap to enter target and unit, e.g. 200 pages")
      : (zh() ? "\u70b9\u6b64\u8f93\u5165\u65b0\u4efb\u52a1\u540d" : "Tap to enter a task name");
    rows.push(inputLine("edit", ph, ""));
  } else {
    rows.push(addCanvas(ar, pal, zh() ? "+ \u6dfb\u52a0\u4efb\u52a1" : "+ Add task"));
  }
  // The host adds 6 DIP of vertical padding to every row and renders cells rows slightly
  // taller than declared; reserve both so the pinned footer never gets clipped.
  const gap = Math.max(0, H() - (slice.length * (nr + bh) + ar + fh)
    - 6 * (slice.length * 2 + 3) - 8 * (slice.length + 1));
  if (gap >= 8) rows.push(blankCanvas(gap, pal, ""));
  const source = obsOn() ? "Obsidian" : (zh() ? "\u672c\u5730" : "Local");
  const foot = status || source;
  const rootMenu = [
    { id: "pickObs", title: zh() ? "\u9009\u62e9 Obsidian \u6587\u4ef6\u5939\u2026" : "Choose Obsidian folder…" },
    { id: "unpickObs", title: zh() ? "\u65ad\u5f00 Obsidian \u6587\u4ef6\u5939" : "Disconnect Obsidian folder", disabled: !obsOn() },
  ];
  if (obsOn()) rootMenu.push({ id: "refresh", title: zh() ? "\u5237\u65b0\u6570\u636e" : "Refresh data" });
  if (maxPage > 0) {
    rootMenu.push({ id: "prev", title: zh() ? "\u4e0a\u4e00\u9875" : "Previous page" });
    rootMenu.push({ id: "next", title: zh() ? "\u4e0b\u4e00\u9875" : "Next page" });
  }
  rows.push(footerCanvas(fh, pal, foot));
  pf.show({ rows: rows, menu: rootMenu });
}
function byId(id) { return tasks.find((x) => x.id === id); }
async function setStep(it, v) {
  if (!it || !(v > 0)) return;
  it.step = v;
  await afterLocalChange();
  status = (zh() ? "\u6bcf\u6b21 +" : "Step +") + v;
  draw();
}
// Chinese IMEs can produce full-width digits and signs; normalise them before parsing.
function normNum(s) {
  return String(s || "")
    .replace(/[\uFF10-\uFF19]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[\uFF0B\uFF0D\u2212\u2013\u2014]/g, (c) => (c === "\uFF0B" ? "+" : "-"))
    .replace(/\s+/g, "");
}
async function handleSubmit(v) {
  const text = String(v || "").trim();
  const m = mode, id = editId;
  mode = ""; editId = "";
  if (!text) { draw(); return; }
  if (m === "rename") {
    const it = byId(id);
    if (it) { it.name = text.slice(0, 40); await afterLocalChange(); }
  } else if (m === "setstep") {
    const n = parseFloat(normNum(text));
    if (isFinite(n) && n > 0) await setStep(byId(id), n);
    else { status = zh() ? "\u8bf7\u8f93\u5165\u5927\u4e8e 0 \u7684\u6570\u5b57" : "Enter a positive number"; draw(); return; }
  } else if (m === "delta") {
    const n = parseFloat(normNum(text));
    if (isFinite(n) && n !== 0) {
      const idx = tasks.findIndex((x) => x.id === id);
      if (idx >= 0) await bumpDelta(idx, n);
    }
  } else if (m === "target") {
    const it = byId(id);
    const mt = normNum(text).match(/^(-?\d+(?:\.\d+)?)(.*)$/);
    if (it && mt) {
      it.target = Math.max(1, parseFloat(mt[1]));
      if (mt[2].trim()) it.unit = mt[2].trim().slice(0, 8);
      status = "";
      await afterLocalChange();
    } else {
      status = zh() ? "\u8bf7\u4ee5\u6570\u5b57\u5f00\u5934\uff0c\u5982 200 \u9875" : "Start with a number, e.g. 200 pages";
      draw();
      return;
    }
  } else if (m === "add") {
    await addTask(text);
    return;
  }
  draw();
}
function openInput(m, id) { mode = m; editId = id || ""; draw(); }
async function addTask(text) {
  const v = String(text || "").trim();
  if (!v) return;
  const it = { id: "t" + Date.now().toString(36), name: v.slice(0, 40), value: 0,
    target: DEF_TARGET, unit: zh() ? "\u6b21" : "x", step: step() };
  tasks.push(it);
  page = Math.max(0, Math.ceil(tasks.length / 2) - 1);
  status = "";
  await afterLocalChange();
  draw();
}
async function refresh() {
  if (obsOn()) {
    try { await refreshObsidian(); status = ""; }
    catch (e) { status = zh() ? "\u5199\u5165\u5931\u8d25" : "Write failed"; }
    draw();
    return;
  }
  draw();
}
pf.on("start", async () => {
  await loadObsFolder();
  try {
    const raw = JSON.parse((await pf.data.read("progress.json")) || "null");
    if (raw && Array.isArray(raw.tasks) && raw.tasks.length) tasks = raw.tasks;
  } catch (e) {}
  draw();
  if (obsOn()) {
    try { await refreshObsidian(); status = ""; }
    catch (e) { status = zh() ? "\u5199\u5165\u5931\u8d25" : "Write failed"; }
    draw();
  }
});
pf.on("resize", draw);
pf.on("theme", draw);
pf.on("lang", draw);
pf.on("settings", async () => { page = 0; mode = ""; await loadObsFolder(); await refresh(); });
pf.on("text", (e) => {
  const id = String((e && e.id) || "");
  if (id === "add") addTask(e && e.text);
  else if (id === "edit") handleSubmit(e && e.text);
});
pf.on("dblclick", (e) => {
  const id = String((e && e.id) || "");
  if (id.indexOf("bar:") === 0) openInput("delta", id.slice(4));
});
pf.on("click", (e) => {
  const id = String((e && e.id) || "");
  if (id.indexOf("plus:") === 0) bump(+id.slice(5), 1);
  else if (id.indexOf("minus:") === 0) bump(+id.slice(6), -1);
  else if (id === "add") openInput("add", "");
  else if (id === "refresh") refresh();
  else if (id === "prev") { page = Math.max(0, page - 1); draw(); }
  else if (id === "next") { page += 1; draw(); }
});
pf.on("command", async (e) => {
  const id = String((e && e.id) || "");
  const sep = id.indexOf(":");
  const cmd = sep > 0 ? id.slice(0, sep) : id;
  const tid = sep > 0 ? id.slice(sep + 1) : "";
  const it = tid ? byId(tid) : null;
  if (cmd === "step" && it) {
    const cur = stepOf(it), next = STEPS.find((x) => x > cur) || STEPS[0];
    await setStep(it, next);
  } else if (cmd === "setstep" && it) openInput("setstep", tid);
  else if (cmd === "delta" && it) openInput("delta", tid);
  else if (cmd === "target" && it) openInput("target", tid);
  else if (cmd === "rename" && it) openInput("rename", tid);
  else if (cmd === "delete" && it) {
    tasks = tasks.filter((x) => x.id !== tid);
    await afterLocalChange();
    draw();
  } else if (id === "pickObs") await pickObsidian();
  else if (id === "unpickObs") await unpickObsidian();
  else if (id === "refresh") await refresh();
  else if (id === "prev") { page = Math.max(0, page - 1); draw(); }
  else if (id === "next") { page += 1; draw(); }
});
