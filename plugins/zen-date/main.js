// Rewritten for PecoFence's light layer from Yuniuy/MacDock V49.7 desktop widgets
// (MIT License, fork of GodrezJr2/MacDock by Jayson Christopher Lim).
// Responsive layout follows the reference's Small / Wide / Large rules.
"use strict";
const ACC = {
  red:"#FF453A", orange:"#FF9F0A", yellow:"#FFD60A", green:"#30D158",
  mint:"#63E6E2", blue:"#0A84FF", indigo:"#5E5CE6", purple:"#BF5AF2",
  pink:"#FF375F", gray:"#98989D",
};
const KIND_ACCENT = "red";
const WHITE = "#FFFFFF", DIM = "#A8A8A8", SOFT = "#8C8C8C";
const DAYS = {
  en:["SUNDAY","MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY"],
  "zh-CN":["\u661f\u671f\u65e5","\u661f\u671f\u4e00","\u661f\u671f\u4e8c","\u661f\u671f\u4e09","\u661f\u671f\u56db","\u661f\u671f\u4e94","\u661f\u671f\u516d"],
};
const MONTHS = {
  en:["January","February","March","April","May","June","July","August","September","October","November","December"],
  "zh-CN":["1\u6708","2\u6708","3\u6708","4\u6708","5\u6708","6\u6708","7\u6708","8\u6708","9\u6708","10\u6708","11\u6708","12\u6708"],
};
const L = () => (pf.lang && DAYS[pf.lang]) ? pf.lang : "en";
const zh = () => L() === "zh-CN";
const W = () => Math.max(60, (pf.fence && pf.fence.width) || 164);
const H = () => Math.max(60, (pf.fence && pf.fence.height) || 164);
const wide = () => W() > H() * 1.5;
const k = () => Math.max(0.45, Math.min(2.4, Math.min(W(), H()) / 164));
const large = () => Math.min(W(), H()) > 230;
const fk = () => Math.sqrt(k());
const pad = () => Math.max(10, Math.min(26, 15 * fk()));
const acc = () => {
  const v = pf.settings && pf.settings.accent;
  return (v && v !== "default" && ACC[v]) || ACC[KIND_ACCENT] || ACC.blue;
};
const T = (s, x, y, size, color, bold) => ({ text: String(s), at: [x, y], color: color || WHITE, size: Math.max(6, size), bold: !!bold });
const C = (x, y, r, fill, color, width) => ({ circle: [x, y, r], fill: fill, color: color, width: width });
const R = (x, y, w, h, r, fill, color, width) => ({ rect: [x, y, w, h], radius: r, fill: fill, color: color, width: width });
const LN = (x1, y1, x2, y2, color, width) => ({ line: [x1, y1, x2, y2], color: color, width: width });
// Approximate Segoe UI / Microsoft YaHei advance widths (PecoFence draws canvas text top-left).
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
    else if ("\u00b0\u3002\uff0c\uff1a\uff1b\uff08\uff09\u3010\u3011\u3001".indexOf(ch) >= 0) r = 0.75;
    else r = 0.36;
    w += r;
  }
  return w * size * (bold ? 1.02 : 1);
}
const TC = (s, cx, y, size, color, bold) => T(s, cx - tw(s, size, bold) / 2, y, size, color, bold);
const TR = (s, right, y, size, color, bold) => T(s, right - tw(s, size, bold), y, size, color, bold);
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
const fit = (s, max) => { s = String(s); return s.length > max ? s.slice(0, Math.max(1, max - 1)) + "\u2026" : s; };
const p2 = (n) => String(n).padStart(2, "0");
function weekday(y, m, d) { return new Date(y, m - 1, d).getDay(); }
function daysIn(y, m) { return new Date(y, m, 0).getDate(); }
function ring(draw, cx, cy, r, v, color, thick) {
  r = Math.max(6, r);
  draw.push(C(cx, cy, r, null, "#FFFFFF", thick));
  const n = Math.max(1, Math.round(Math.max(0, Math.min(1, v)) * 48));
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + (i / 48) * Math.PI * 2;
    const a1 = -Math.PI / 2 + ((i + 1) / 48) * Math.PI * 2;
    draw.push(LN(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r,
                 cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, color, thick));
  }
}
function wrap(s, maxChars) {
  const out = [];
  for (const para of String(s).split("\n")) {
    if (!para) { out.push(""); continue; }
    for (let i = 0; i < para.length; i += maxChars) out.push(para.slice(i, i + maxChars));
  }
  return out;
}
function monthGrid(draw, x, y, w, h, t, title, ac) {
  const u = fk(), rows = 7, cw = w / 7, top = title ? 20 * u : 0;
  const rh = Math.max(8, (h - top) / rows);
  const fs = Math.max(7.5, Math.min(20, Math.min(rh, cw) * 0.52));
  if (title) draw.push(T(MONTHS[L()][t.m - 1].toUpperCase(), x + 2 * u, y, Math.max(11, fs * 1.05), ac, true));
  const heads = zh() ? ["\u65e5","\u4e00","\u4e8c","\u4e09","\u56db","\u4e94","\u516d"] : ["S","M","T","W","T","F","S"];
  for (let c = 0; c < 7; c++) {
    draw.push(TC(heads[c], x + cw * (c + 0.5), y + top + (rh - fs) / 2, fs * 0.9, "#9A9A9A", false));
  }
  const first = weekday(t.y, t.m, 1), n = daysIn(t.y, t.m);
  for (let day = 1; day <= n; day++) {
    const cell = first + day - 1, c = cell % 7, row = Math.floor(cell / 7) + 1;
    const cx = x + cw * (c + 0.5), cy = y + top + rh * (row + 0.5);
    const today = day === t.d;
    if (today) draw.push(C(cx, cy, Math.min(rh, cw) * 0.46, ac));
    else if (t.m === 12 && day === 25) draw.push(C(cx, cy, Math.min(rh, cw) * 0.44, null, "#FF453A", 1.5));
    draw.push(TC(String(day), cx, cy - fs / 2, fs, today ? WHITE : (c === 0 || c === 6 ? "#B8B8B8" : "#F2F2F2"), today));
  }
}
function now() { const d = new Date(); return { y:d.getFullYear(), m:d.getMonth()+1, d:d.getDate(), h:d.getHours(), min:d.getMinutes(), sec:d.getSeconds(), w:d.getDay() }; }
function show(draw, height, extra) {
  pf.show(Object.assign({ rows: [{ canvas: { height: height || H(), draw: draw } }] }, extra || {}));
}

function draw() {
  const t = now(), w = W(), h = H(), u = fk(), p = pad(), a = acc(), d = [];
  const month = zh() ? (t.y + "\u5e74" + t.m + "\u6708") : (MONTHS.en[t.m - 1] + " " + t.y);
  if (wide() || large()) {
    const lw = wide() ? h : w;
    d.push(T(DAYS[L()][t.w], p, p, Math.min(15, 12 * u), a, true));
    const big = fitSize(String(t.d), (wide() ? lw : w) - 2 * p, 58 * Math.min(1.4, u), 26, false);
    d.push(T(String(t.d), p - 2 * u, p + 12 * u, big, WHITE, false));
    if (wide()) {
      d.push(T(fitText(month, lw - 2 * p, 13, false), p, p + lw - p - 32 * u, 13, "#D0D0D0", false));
      monthGrid(d, p + lw - 4 * u, p + 12 * u, Math.max(70, w - lw - 8 * u), h - 24 * u, t, false, a);
    } else {
      d.push(TR(fitText(month, w - 2 * p, 13, false), w - p, p + 2 * u, 13, "#D0D0D0", false));
      const lh = h * 0.34;
      monthGrid(d, p, p + lh, w - 2 * p, h - lh - p, t, false, a);
    }
  } else {
    const mid = w / 2;
    d.push(TC(DAYS[L()][t.w], mid, p - 2 * u, 15, "#FF665B", true));
    const big = fitSize(String(t.d), w - 2 * p, Math.min(76, h * 0.48), 34, false);
    d.push(TC(String(t.d), mid, p + 26 * u, big, WHITE, false));
    d.push(TC(fitText(month, w - 2 * p, 13, false), mid, h - p - 18, 13, "#D5D5D5", false));
  }
  show(d);
}
pf.on("start", draw); pf.on("resize", draw); pf.on("lang", draw); pf.on("settings", draw);
pf.every(60, draw, { align:"minute" });
draw();
