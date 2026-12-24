// Time Remaining: pure clock arithmetic, no network, no system permissions.
// Apple-inspired: tinted capsules and slim colour-tinted progress rails filled to the real share.
"use strict";
const ZH = ["\u4eca\u65e5", "\u672c\u5468", "\u672c\u6708", "\u672c\u5e74"];
const EN = ["Today", "This week", "This month", "This year"];
// Apple dark-mode system tints: orange, cyan, purple, green.
const DARK = [
  { fill: "#FF9F0A", pill: "#4A3B28", text: "#FFD591", rail: "#4A3E30" },
  { fill: "#5AC8FA", pill: "#2A414D", text: "#A8E2FF", rail: "#2F434D" },
  { fill: "#BF5AF2", pill: "#41304E", text: "#E0B6F7", rail: "#41344D" },
  { fill: "#30D158", pill: "#2C4434", text: "#9BE8AD", rail: "#2F4436" }
];
const LIGHT = [
  { fill: "#FF9500", pill: "#FBEAD2", text: "#A65E00", rail: "#F4E3CB" },
  { fill: "#32ADE6", pill: "#DCF1FA", text: "#0076A8", rail: "#D7EDF7" },
  { fill: "#AF52DE", pill: "#F0E0F8", text: "#8B32B8", rail: "#ECDCF5" },
  { fill: "#34C759", pill: "#DDF4E3", text: "#1F803A", rail: "#D8F0DF" }
];
const W = () => Math.max(80, (pf.fence && pf.fence.width) || 329);
const H = () => Math.max(80, (pf.fence && pf.fence.height) || 164);
const zh = () => !pf.lang || pf.lang.indexOf("zh") === 0;

function tw(s, size, bold) {
  s = String(s);
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    let r;
    if (c >= 0x2E80) r = 1.0;
    else if (c === 32) r = 0.28;
    else if (c === 46 || c === 58) r = 0.28;
    else if (c >= 48 && c <= 57) r = 0.55;
    else if (c >= 65 && c <= 90) r = (ch === "I") ? 0.28 : (ch === "M" || ch === "W") ? 0.88 : 0.66;
    else if (c >= 97 && c <= 122) r = (ch === "i" || ch === "l") ? 0.26 : (ch === "m" || ch === "w") ? 0.84 : 0.52;
    else r = 0.44;
    w += r;
  }
  return w * size * (bold ? 1.02 : 1.0);
}
function fitSize(s, maxW, base, min) {
  let size = base;
  while (size > min && tw(s, size, false) > maxW) size -= 0.5;
  return Math.max(min, size);
}

// Remaining share of each natural period, from this exact instant to its end.
function periods(now) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const dayStart = new Date(y, m, d, 0, 0, 0, 0);
  const dayEnd = new Date(y, m, d + 1, 0, 0, 0, 0);
  const dow = now.getDay();
  const back = dow === 0 ? 6 : dow - 1;
  const weekStart = new Date(y, m, d - back, 0, 0, 0, 0);
  const weekEnd = new Date(y, m, d - back + 7, 0, 0, 0, 0);
  const monthStart = new Date(y, m, 1, 0, 0, 0, 0);
  const monthEnd = new Date(y, m + 1, 1, 0, 0, 0, 0);
  const yearStart = new Date(y, 0, 1, 0, 0, 0, 0);
  const yearEnd = new Date(y + 1, 0, 1, 0, 0, 0, 0);
  return [[dayStart, dayEnd], [weekStart, weekEnd], [monthStart, monthEnd], [yearStart, yearEnd]];
}
function remainingPct(now, start, end) {
  const total = end.getTime() - start.getTime();
  const left = end.getTime() - now.getTime();
  return Math.max(0, Math.min(100, left * 100 / total));
}

function draw() {
  const w = W(), h = H(), dark = pf.theme !== "light";
  const pal = dark ? DARK : LIGHT;
  const labels = zh() ? ZH : EN;
  const now = new Date();
  const spans = periods(now);
  const s = Math.max(0.60, Math.min(1.60, Math.min(w / 329, h / 164)));
  const pad = Math.max(7, Math.min(24, 14 * s));
  const rowH = (h - pad * 2) / 4;
  const fg = dark ? "#F5F5F7" : "#1E1E24";
  const maxLabelW = w * 0.28;
  const longest = labels.reduce((a, b) => tw(a, 13, false) > tw(b, 13, false) ? a : b, labels[0]);
  const lsz = fitSize(longest, maxLabelW, Math.max(9.5, Math.min(17, 13 * s)), 8.5);
  const labelW = tw(longest, lsz, false);
  const capSize = Math.max(8.5, Math.min(14, 11 * s));
  const capH = Math.max(15, Math.min(26, rowH * 0.46));
  const barH = Math.max(3, Math.min(5.5, capH * 0.26));
  const widestCap = zh() ? "\u5269\u4f59 100.0%" : "100.0% left";
  const capW = Math.min(w * 0.34, tw(widestCap, capSize, true) + Math.max(9, capSize * 1.15));
  const capX = pad + labelW + Math.max(4, 7 * s);
  const gx = capX + capW + Math.max(5, 9 * s);
  const gw = Math.max(12, w - pad - gx);
  const d = [];

  for (let i = 0; i < 4; i++) {
    const cy = pad + (i + 0.5) * rowH;
    const pctNum = remainingPct(now, spans[i][0], spans[i][1]);
    const pct = pctNum.toFixed(1) + "%";
    const capText = zh() ? ("\u5269\u4f59 " + pct) : (pct + " left");
    const c = pal[i];
    d.push({ text: labels[i], at: [pad, cy - lsz * 0.58], size: lsz, color: fg, bold: false });
    d.push({ rect: [capX, cy - capH / 2, capW, capH], radius: capH / 2, fill: c.pill });
    d.push({ text: capText, at: [capX + (capW - tw(capText, capSize, true)) / 2, cy - capSize * 0.58], size: capSize, color: c.text, bold: true });
    d.push({ rect: [gx, cy - barH / 2, gw, barH], radius: barH / 2, fill: c.rail });
    d.push({ rect: [gx, cy - barH / 2, Math.max(barH, gw * pctNum / 100), barH], radius: barH / 2, fill: c.fill });
  }
  pf.show({ rows: [{ id: "timeRemaining", canvas: { height: h, draw: d } }] });
}

pf.on("resize", draw);
pf.on("theme", draw);
pf.every(10, draw);
draw();
