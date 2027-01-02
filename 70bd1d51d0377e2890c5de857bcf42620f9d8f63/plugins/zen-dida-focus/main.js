// MacDock Dida Focus - Pomodoro widget connected to Dida365 / TickTick Open API.
// UI follows the official Dida365 focus widget (idle + running/paused states).

const S = () => (pf.settings || {});
const W = () => Math.max(90, (pf.fence && pf.fence.width) || 164);
const H = () => Math.max(90, (pf.fence && pf.fence.height) || 164);
const zh = () => !String(pf.lang || "zh-CN").toLowerCase().startsWith("en");
const OFF = -new Date().getTimezoneOffset();

function pal() {
  const dark = String(pf.theme || "dark").toLowerCase() !== "light";
  return dark
    ? { fg: "#FFFFFF", dim: "#A6A6B0", soft: "#8E8E98", accent: "#FF665B",
        tomato: "#FF6B57", leaf: "#5EC26A", ray: "#686872", btnText: "#FFFFFF" }
    : { fg: "#1E1E24", dim: "#5A5A64", soft: "#7A7A84", accent: "#E55347",
        tomato: "#F46A55", leaf: "#3FA34D", ray: "#B4B4BE", btnText: "#FFFFFF" };
}

function tw(s, size, bold) {
  let u = 0;
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (c >= 0x30 && c <= 0x39) u += bold ? 0.53 : 0.515;
    else if (c === 0x3A) u += bold ? 0.26 : 0.24;
    else u += c > 0x2E80 ? 1.02 : (bold ? 0.62 : 0.56);
  }
  return u * size;
}
function TC(s, cx, y, size, color, bold) {
  return { text: String(s), at: [cx - tw(s, size, bold) / 2, y], size, color, bold: !!bold };
}
function fitSize(s, maxW, want, min, bold) {
  let sz = want;
  while (sz > min && tw(s, sz, !!bold) > maxW) sz -= 0.8;
  return sz;
}

function apiBase() {
  return S().server === "intl"
    ? "https://api.ticktick.com/open/v1"
    : "https://api.dida365.com/open/v1";
}
function token() {
  return String(S().token || "").trim();
}
function headers() {
  return { Authorization: "Bearer " + token(), "Content-Type": "application/json" };
}
function tz() {
  const sign = OFF >= 0 ? "+" : "-";
  const a = Math.abs(OFF);
  return sign + String(Math.floor(a / 60)).padStart(2, "0") + String(a % 60).padStart(2, "0");
}
function isoLocal(d) {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
    "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) + tz();
}
function minutes() {
  const v = Number(S().minutes);
  return Number.isFinite(v) && v >= 1 && v <= 180 ? Math.round(v) : 25;
}

let state = { mode: "idle", endAt: 0, remaining: 0, total: 0, startedAt: "" };
let saving = false;

async function saveState() {
  try { await pf.data.write("focus-state.json", JSON.stringify(state)); } catch (e) {}
}
async function loadState() {
  try {
    const raw = await pf.data.read("focus-state.json");
    if (raw) {
      const x = JSON.parse(raw);
      if (x && ["idle", "running", "paused"].includes(x.mode)) state = x;
    }
  } catch (e) {}
}

async function recordFocus(sec, quiet) {
  if (!token() || saving || sec < 30) return false;
  saving = true;
  try {
    const end = new Date();
    const start = new Date(end.getTime() - sec * 1000);
    const body = {
      type: 0,
      startTime: isoLocal(start),
      endTime: isoLocal(end),
      duration: Math.round(sec),
      added: false,
      status: 1
    };
    const r = await pf.http.post(apiBase() + "/focus", {
      headers: headers(), body: JSON.stringify(body)
    });
    saving = false;
    if (r && r.status >= 200 && r.status < 300) {
      if (!quiet) {
        try {
          await pf.notify(zh() ? "专注已记录到滴答清单" : "Focus saved to TickTick",
            Math.round(sec / 60) + " " + (zh() ? "分钟 · 已汇总到专注统计" : "min · added to focus stats"));
        } catch (e) {}
      }
      return true;
    }
    try {
      await pf.notify(zh() ? "专注记录写入失败" : "Could not save focus record",
        zh() ? "请检查 API 口令与网络" : "Check your API token and connection");
    } catch (e) {}
    return false;
  } catch (e) {
    saving = false;
    try {
      await pf.notify(zh() ? "专注记录写入失败" : "Could not save focus record",
        zh() ? "请检查 API 口令与网络" : "Check your API token and connection");
    } catch (e2) {}
    return false;
  }
}

function leftSec() {
  if (state.mode === "running") return Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
  return Math.max(0, Math.round(state.remaining));
}
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

function start() {
  const total = minutes() * 60;
  state = { mode: "running", endAt: Date.now() + total * 1000, remaining: total, total: total, startedAt: isoLocal(new Date()) };
  saveState(); draw();
}
function pause() {
  state.remaining = leftSec();
  state.mode = "paused";
  saveState(); draw();
}
function resume() {
  state.endAt = Date.now() + state.remaining * 1000;
  state.mode = "running";
  saveState(); draw();
}
function stop() {
  const done = Math.max(0, (state.total || minutes() * 60) - leftSec());
  state = { mode: "idle", endAt: 0, remaining: 0, total: 0, startedAt: "" };
  saveState(); draw();
  if (done >= 30) recordFocus(done);
}

function tomato(cx, cy, r, p) {
  const d = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    d.push({ line: [cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4),
                    cx + Math.cos(a) * (r + 9), cy + Math.sin(a) * (r + 9)],
             color: p.ray, width: 1 });
  }
  d.push({ circle: [cx, cy, r], fill: p.tomato });
  d.push({ circle: [cx - r * 0.28, cy - r * 0.25, r * 0.14], fill: "#FF9B8E" });
  d.push({ line: [cx, cy - r + 1, cx, cy - r - 6], color: p.leaf, width: 2 });
  d.push({ line: [cx, cy - r - 4, cx + r * 0.42, cy - r - 8], color: p.leaf, width: 2 });
  d.push({ line: [cx, cy - r - 4, cx - r * 0.42, cy - r - 8], color: p.leaf, width: 2 });
  d.push({ circle: [cx - r * 0.25, cy - r - 6, r * 0.15], fill: p.leaf });
  d.push({ circle: [cx + r * 0.25, cy - r - 6, r * 0.15], fill: p.leaf });
  return d;
}

function ring(cx, cy, r, progress, p) {
  const d = [];
  d.push({ circle: [cx, cy, r], color: p.ray, width: 1.6 });
  const n = Math.max(1, Math.round(progress * 28));
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / 28) * Math.PI * 2;
    const b = -Math.PI / 2 + ((i + 1) / 28) * Math.PI * 2;
    d.push({ line: [cx + Math.cos(a) * r, cy + Math.sin(a) * r,
                    cx + Math.cos(b) * r, cy + Math.sin(b) * r], color: p.accent, width: 2 });
  }
  return d;
}

function titleRow(w, s, p) {
  const name = zh() ? "\u756a\u8304\u4e13\u6ce8" : "Focus";
  const fs = Math.max(12, Math.min(15 * s, 16));
  const r = Math.max(6, Math.min(8 * s, 8));
  const gap = 8 * s;
  const nw = tw(name, fs, true);
  const x0 = (w - nw) / 2;
  const th = Math.max(22, Math.round(26 * s));
  const cy = th / 2;
  const cx = Math.min(w - r - 6, x0 + nw + gap + r);
  return {
    height: th,
    draw: [
      { text: name, at: [x0, cy - fs * 0.58], size: fs, color: p.fg, bold: true },
      { circle: [cx, cy, r], color: p.soft, width: 1 },
      { text: "?", at: [cx - tw("?", r * 1.25, true) / 2, cy - r * 0.58],
        size: r * 1.25, color: p.soft, bold: true }
    ]
  };
}

function draw() {
  const w = W(), h = H(), p = pal();
  const s = Math.max(0.62, Math.min(2.2, Math.min(w / 164, h / 164)));
  const tr = titleRow(w, s, p);
  // PecoFence adds 2 * 3 DIP vertical padding to every script row.
  const ROW_PAD = 6;
  const idle = state.mode === "idle";
  const running = state.mode === "running";
  const sec = leftSec();
  const bottomPad = Math.max(10, Math.round(13 * s));
  const btnH = Math.max(26, Math.min(38, 30 * s));
  const btnTop = Math.max(3, Math.round(4 * s));
  const avail = Math.max(50, h - tr.height - ROW_PAD * (idle ? 3 : 4));
  const hc = Math.max(40, avail - btnH - btnTop - bottomPad);
  const d = [];

  if (idle) {
    const cy = hc * 0.50;
    const r = Math.max(14, Math.min(30 * s, hc * 0.34, w * 0.19));
    d.push(...tomato(w / 2, cy, r, p));
  } else {
    const pad = Math.max(6, Math.round(7 * s));
    const rr = 5 * s;
    const total = state.total || minutes() * 60;
    const prog = Math.max(0, Math.min(1, 1 - sec / Math.max(1, total)));
    d.push(...ring(pad + rr, pad + rr + 2 * s, rr, prog, p));
    const status = running ? (zh() ? "专注中" : "Focusing") : (zh() ? "已暂停" : "Paused");
    const stSize = Math.max(9, Math.min(12 * s, 14));
    d.push({ text: status, at: [pad + rr * 2 + 7 * s, pad + s], size: stSize, color: p.dim, bold: false });
    const t = fmtTime(sec);
    const ts = fitSize(t, w - pad * 2, Math.min(50 * s, hc * 0.68), 18, false);
    // Host text ink sits ~0.32*ts below `at`; compensate so the digits read centred.
    const ty = Math.max(0, (hc - ts) / 2 - 0.18 * ts);
    d.push(TC(t, w / 2, ty, ts, p.fg, false));
  }

  const helpTip = zh()
    ? "本地可直接使用 · 也可在插件设置里配置滴答清单 API"
    : "Works locally · Configure Dida365 / TickTick API in plugin settings";
  const btn = (id, text, tip, checked) => ({
    id: id, text: text, tip: tip, color: p.btnText, bold: true,
    checked: !!checked, align: "center", fill: true
  });
  let btnRow;
  if (idle) {
    const label = zh() ? "\u5f00\u59cb" : "Start";
    const fs = Math.max(12, Math.min(18 * s, 20));
    const inset = Math.max(12, Math.round(24 * s));
    const bw = Math.max(40, (w - inset * 2) * 0.8);
    const bx = (w - bw) / 2;
    const bd = [{ rect: [bx, btnTop, bw, btnH], radius: btnH / 2, fill: p.accent }];
    const triW = fs * 0.85, labW = tw(label, fs, true);
    const x0 = w / 2 - (triW + 11 * s + labW) / 2;
    bd.push({ text: "\u25b6", at: [x0, btnTop + (btnH - fs * 0.9) / 2 - 1], size: fs * 0.9, color: p.btnText, bold: false });
    bd.push({ text: label, at: [x0 + triW + 11 * s, btnTop + (btnH - fs) / 2 - 1], size: fs, color: p.btnText, bold: true });
    btnRow = { id: "start", tip: zh() ? "\u5f00\u59cb\u4e00\u6b21\u756a\u8304\u4e13\u6ce8" : "Start a focus session",
               canvas: { height: btnH + btnTop + bottomPad, draw: bd } };
  } else {
    btnRow = { cells: [
        btn("toggle", running ? (zh() ? "\u275a\u275a  \u6682\u505c" : "\u275a\u275a  Pause")
                              : (zh() ? "\u25b6  \u7ee7\u7eed" : "\u25b6  Resume"),
            running ? (zh() ? "\u6682\u505c\u8ba1\u65f6" : "Pause timer")
                    : (zh() ? "\u7ee7\u7eed\u8ba1\u65f6" : "Resume timer"), true),
        btn("stop", zh() ? "\u25a0  \u505c\u6b62" : "\u25a0  Stop",
            zh() ? "\u7ed3\u675f\u5e76\u8bb0\u5f55\u5230\u6ef4\u7b54\u6e05\u5355" : "Finish and save to TickTick", false)
      ] };
  }

  const rows = [
    { id: "help", tip: helpTip, canvas: { height: tr.height, draw: tr.draw } },
    { id: "face", tip: zh() ? "\u70b9\u51fb\u5f00\u59cb / \u6682\u505c" : "Click to start / pause",
      canvas: { height: hc, draw: d } },
    btnRow
  ];
  if (!idle) rows.push({ canvas: { height: bottomPad, draw: [] } });
  pf.show({ rows });
}

function finished(total) {
  const mins = Math.max(1, Math.round(total / 60));
  state = { mode: "idle", endAt: 0, remaining: 0, total: 0, startedAt: "" };
  saveState(); draw();
  try {
    Promise.resolve(pf.notify(zh() ? "时间到" : "Time's up",
      mins + " " + (zh() ? "分钟已完成 · 休息一下吧" : "min done · take a break"),
      { sound: true })).catch(() => {});
  } catch (e) {}
  recordFocus(total, true);
}

function tick() {
  if (state.mode === "running" && leftSec() <= 0) {
    finished(state.total || minutes() * 60);
  } else {
    draw();
  }
}

pf.on("click", (e) => {
  const id = e && e.id;
  if (id === "start" || id === "face") {
    if (state.mode === "idle") start();
    else if (state.mode === "running") pause();
    else resume();
  } else if (id === "toggle") {
    if (state.mode === "running") pause(); else resume();
  } else if (id === "stop") stop();
});
pf.on("start", async () => {
  await loadState();
  if (state.mode === "running" && leftSec() <= 0) {
    finished(state.total || minutes() * 60);
  }
  pf.every(1, tick);
  draw();
});
pf.on("resize", draw);
pf.on("lang", draw);
pf.on("theme", draw);
pf.on("settings", draw);
