// Street-level 5-day, 5-slot hourly weather for PecoFence's light layer.
// Layout follows wanghcongcong-lulu/MacDock's weather widget; colours follow pf.theme.
"use strict";
const ACC = {
  red:"#FF453A", orange:"#FF9F0A", yellow:"#FFD60A", green:"#30D158",
  mint:"#63E6E2", blue:"#0A84FF", purple:"#BF5AF2", pink:"#FF375F",
};
const W = () => Math.max(60, (pf.fence && pf.fence.width) || 342);
const H = () => Math.max(60, (pf.fence && pf.fence.height) || 164);
const wide = () => W() > H() * 1.5;
const k = () => Math.max(0.45, Math.min(2.4, Math.min(W(), H()) / 164));
const fk = () => Math.sqrt(k());
const pad = () => Math.max(10, Math.min(22, 14 * fk()));
const zh = () => !pf.lang || pf.lang === "zh-CN";
const dark = () => pf.theme !== "light";
const T = (s, x, y, size, color, bold) => ({ text: String(s), at: [x, y], color: color, size: Math.max(6, size), bold: !!bold });
const C = (x, y, r, fill, color, width) => ({ circle: [x, y, r], fill: fill, color: color, width: width });
const R = (x, y, w, h, r, fill, color, width) => ({ rect: [x, y, w, h], radius: r, fill: fill, color: color, width: width });
const LN = (x1, y1, x2, y2, color, width) => ({ line: [x1, y1, x2, y2], color: color, width: width });
const palette = () => dark()
  ? { fg:"#FFFFFF", dim:"#B8B8C0", soft:"#8E8E98", line:"#3A3A44", pill:"#33333B", sun:"#FFD60A", accent:"#FFFFFF" }
  : { fg:"#1E1E24", dim:"#5A5A64", soft:"#7A7A84", line:"#D8D8DE", pill:"#E8E8EE", sun:"#E5A400", accent:"#2C2C34" };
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
const CALM = {
  0:["晴","Clear"],1:["大部晴朗","Mostly Clear"],2:["局部多云","Partly Cloudy"],
  3:["多云","Cloudy"],45:["雾","Fog"],48:["雾","Fog"],
  51:["毛毛雨","Drizzle"],53:["毛毛雨","Drizzle"],55:["毛毛雨","Drizzle"],
  56:["冻雨","Freezing Drizzle"],57:["冻雨","Freezing Drizzle"],
  61:["小雨","Light Rain"],63:["中雨","Rain"],65:["大雨","Heavy Rain"],
  66:["冻雨","Freezing Rain"],67:["冻雨","Freezing Rain"],
  71:["小雪","Light Snow"],73:["中雪","Snow"],75:["大雪","Heavy Snow"],77:["雪粒","Snow Grains"],
  80:["阵雨","Showers"],81:["阵雨","Showers"],82:["强阵雨","Heavy Showers"],
  85:["阵雪","Snow Showers"],86:["强阵雪","Heavy Snow Showers"],
  95:["雷阵雨","Thunderstorm"],96:["雷暴","Thunderstorm"],99:["雷暴","Thunderstorm"],
};
const cond = (code) => (CALM[code] || ["未知", "Unknown"])[zh() ? 0 : 1];
const WEEK = zh() ? ["周日","周一","周二","周三","周四","周五","周六"] : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function dayLabel(i, dayStr) {
  if (i === 0) return zh() ? "今天" : "Today";
  if (dayStr) {
    const dt = new Date(dayStr + "T12:00:00");
    if (!isNaN(dt.getTime())) return WEEK[dt.getDay()];
  }
  const now = new Date();
  const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
  return WEEK[dt.getDay()];
}
function hourSlots() {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), h0 = now.getHours();
  const out = [];
  for (let i = 0; i < 5; i++) {
    const dt = new Date(y, m, d, h0 + i);
    const dateStr = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0")
      + "-" + String(dt.getDate()).padStart(2, "0");
    const hh = dt.getHours();
    out.push({ dateStr: dateStr, hour: hh, label: i === 0 ? (zh() ? "现在" : "Now") : (hh + (zh() ? "时" : "h")) });
  }
  return out;
}
function weatherIcon(d, cx, cy, r, code, pal) {
  const c = pal.fg, sun = pal.sun;
  const rainy = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
  const snowy = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const storm = code >= 95;
  const fog = code === 45 || code === 48;
  const cloudy = code >= 2 && code !== 45 && code !== 48;
  if (code <= 1) {
    d.push(C(cx, cy, r * 0.52, sun));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      d.push(LN(cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68,
                cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92, sun, Math.max(1.2, r * 0.12)));
    }
    return;
  }
  if (cloudy) {
    const sx = cx + r * 0.25, sy = cy - r * 0.30;
    d.push(C(sx, sy, r * 0.34, sun));
    d.push(C(cx - r * 0.30, cy + r * 0.12, r * 0.40, c));
    d.push(C(cx + r * 0.05, cy + r * 0.02, r * 0.48, c));
    d.push(C(cx + r * 0.42, cy + r * 0.16, r * 0.34, c));
  } else if (fog) {
    d.push(LN(cx - r * 0.8, cy - r * 0.25, cx + r * 0.8, cy - r * 0.25, c, Math.max(1.2, r * 0.14)));
    d.push(LN(cx - r * 0.6, cy + r * 0.05, cx + r * 0.6, cy + r * 0.05, c, Math.max(1.2, r * 0.14)));
    d.push(LN(cx - r * 0.8, cy + r * 0.35, cx + r * 0.8, cy + r * 0.35, c, Math.max(1.2, r * 0.14)));
    return;
  } else {
    d.push(C(cx - r * 0.28, cy - r * 0.05, r * 0.38, c));
    d.push(C(cx + r * 0.10, cy - r * 0.12, r * 0.46, c));
    d.push(C(cx + r * 0.44, cy + r * 0.04, r * 0.32, c));
  }
  if (rainy || snowy || storm) {
    for (let i = -1; i <= 1; i++) {
      const dx = cx + i * r * 0.38;
      if (storm && i === 0) {
        d.push(LN(dx + r * 0.10, cy + r * 0.35, dx - r * 0.08, cy + r * 0.68, sun, Math.max(1.2, r * 0.12)));
      } else if (snowy) {
        d.push(C(dx, cy + r * 0.55, Math.max(1.2, r * 0.10), c));
      } else {
        d.push(LN(dx, cy + r * 0.42, dx - r * 0.10, cy + r * 0.70, c, Math.max(1.2, r * 0.11)));
      }
    }
  }
}

let place = null, wx = null, viewMode = "days", addressSeen = "", hideAddr = false;
function partsOf(addr) {
  return String(addr || "").trim().replace(/^中国/, "")
    .replace(/[\s,，、\/\\]+/g, "")
    .split(/(?:自治区|特别行政区|省|市|区|县|街道|镇|乡|新区)/)
    .map((x) => x.trim()).filter(Boolean);
}
function scorePlace(r, parts, idx) {
  const name = r.name || "", a1 = r.admin1 || "", a2 = r.admin2 || "", a3 = r.admin3 || "";
  let s = 0;
  if (name === parts[idx]) s += 3;
  else if (name.indexOf(parts[idx]) >= 0 || parts[idx].indexOf(name) >= 0) s += 1;
  for (let i = 0; i < idx; i++) {
    if (a1.indexOf(parts[i]) >= 0 || a2.indexOf(parts[i]) >= 0 || a3.indexOf(parts[i]) >= 0) s += 3;
  }
  if (r.feature_code === "PPLA4") s += 4;
  else if (r.feature_code === "PPLA3") s += 2;
  else if (r.feature_code === "PPLA2" || r.feature_code === "PPL") s += 1;
  return s;
}
async function locate(addr) {
  const manual = ((pf.settings && pf.settings.coords) || "").trim();
  if (/^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(manual)) {
    const p = manual.split(",").map((x) => parseFloat(x));
    return { lat:p[0], lon:p[1], label: addr || "自定义坐标", level: "custom" };
  }
  const parts = partsOf(addr);
  if (!parts.length) return { lat:39.9042, lon:116.4074, label:"北京", level:"city" };
  for (let idx = parts.length - 1; idx >= 0; idx--) {
    try {
      const url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(parts[idx])
        + "&count=20&language=zh&format=json";
      const g = await pf.http.get(url);
      const j = JSON.parse(g.body);
      const list = (j.results || []).map((r) => ({ r, s: scorePlace(r, parts, idx) }));
      list.sort((a, b) => b.s - a.s);
      const best = list[0];
      const need = idx > 0 ? 6 : 4;
      if (best && best.s >= need) {
        const level = idx === parts.length - 1 ? "street" : (idx === parts.length - 2 ? "district" : "city");
        return { lat:best.r.latitude, lon:best.r.longitude,
                 label: parts.slice(0, idx + 1).join(""), level: level };
      }
    } catch (e) {}
  }
  return null;
}
async function resolvePlace(force) {
  const s = pf.settings || {};
  const addr = (s.address || "").trim();
  if (!force && place && addressSeen === addr + "|" + (s.coords || "")) return place;
  addressSeen = addr + "|" + (s.coords || "");
  try {
    const cached = JSON.parse((await pf.data.read("place.json")) || "null");
    if (cached && cached.key === addressSeen) { place = cached.place; return place; }
  } catch (e) {}
  place = await locate(addr);
  if (place) {
    try { await pf.data.write("place.json", JSON.stringify({ key:addressSeen, place:place })); } catch (e) {}
  }
  return place;
}
async function loadWeather(force) {
  const p = await resolvePlace(force);
  if (!p) { wx = null; draw(); return; }
  try {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + p.lat + "&longitude=" + p.lon
      + "&current=temperature_2m,weather_code"
      + "&hourly=temperature_2m,weather_code,precipitation_probability"
      + "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6";
    const r = await pf.http.get(url);
    wx = JSON.parse(r.body);
    wx.fetchedAt = Date.now();
  } catch (e) { if (!wx) wx = null; }
  draw();
}
function hourIndex(dayStr, hour) {
  if (!wx || !wx.hourly || !wx.hourly.time) return -1;
  const hh = String(hour).padStart(2, "0");
  const times = wx.hourly.time;
  for (let i = 0; i < times.length; i++) {
    if (times[i].slice(0, 10) === dayStr && times[i].slice(11, 13) === hh) return i;
  }
  return -1;
}
function hourData(dayStr, hour, isNow) {
  if (!wx || !wx.hourly) return null;
  if (isNow && wx.current) {
    return { t:wx.current.temperature_2m, c:wx.current.weather_code, p:0 };
  }
  const i = hourIndex(dayStr, hour);
  if (i < 0) return null;
  return { t:wx.hourly.temperature_2m[i], c:wx.hourly.weather_code[i],
           p:(wx.hourly.precipitation_probability && wx.hourly.precipitation_probability[i]) || 0 };
}
const topH = () => Math.max(24, Math.min(36, 26 * fk()));
const CH = () => Math.max(60, H() - topH());
function show(d, extra) {
  const w = W(), u = fk(), p = pad(), pal = palette(), s = pf.settings || {};
  const badge = viewMode === "days" ? (zh() ? "时段 ›" : "Hours ›") : (zh() ? "5 天 ›" : "5 days ›");
  const showPlace = (place && place.label) || (s.address || "").trim() || (zh() ? "加载中…" : "Loading…");
  const narrow = w < 280;
  const topFs = Math.max(10, Math.min(14, 13 * u));
  const addrBtn = hideAddr ? (zh() ? "显示" : "Show") : (zh() ? "隐藏" : "Hide");
  const addrBtnW = narrow ? 28 : 34;
  const modeBtnW = narrow ? 48 : 58;
  const nameTxt = narrow ? (partsOf(s.address).pop() || showPlace) : showPlace;
  const nameAvail = Math.max(20, w - 2 * p - addrBtnW - modeBtnW - 42);
  const nameShown = fitText(nameTxt, nameAvail, topFs, true);
  const addrTip = hideAddr
    ? (zh() ? "点击显示地址" : "Click to show address")
    : (zh() ? "点击隐藏地址" : "Click to hide address");
  const topRow = { cells: [
    { id:"addr", text: hideAddr ? "" : nameShown, tip: addrTip, color: pal.fg, bold: true, fill: true, align: "left" },
    { id:"toggleAddr", text: addrBtn,
      tip: addrTip, color: pal.dim, bold: false, width: addrBtnW, align: "center" },
    { id:"toggleMode", text: badge, tip: zh() ? "点击切换 5 天 / 5 时段" : "Click to switch 5 days / 5 hours",
      color: pal.fg, bold: false, width: modeBtnW, align: "center" },
  ]};
  pf.show(Object.assign({ rows: [ topRow,
    { id:"weather", tip: zh() ? "点击切换 5 天 / 5 时段" : "Click to switch 5 days / 5 hours",
      canvas: { height: CH(), draw: d } } ] }, extra || {}));
}
function draw() {
  const w = W(), h = CH(), u = fk(), p = pad(), pal = palette(), d = [], A = acc();
  const s = pf.settings || {};
  const days = wx && wx.daily && wx.daily.time ? wx.daily.time : [];
  const slots = hourSlots();
  const narrow = w < 280;
  const midTop = p - 2 * u;
  const midBot = h * (wide() ? 0.58 : 0.56);
  const midH = Math.max(30, midBot - midTop);
  const mainT = wx && wx.current ? wx.current.temperature_2m : null;
  const mainC = wx && wx.current ? wx.current.weather_code : 0;
  const hi = wx && wx.daily && wx.daily.temperature_2m_max ? wx.daily.temperature_2m_max[0] : null;
  const lo = wx && wx.daily && wx.daily.temperature_2m_min ? wx.daily.temperature_2m_min[0] : null;
  const tmp = mainT === null || mainT === undefined ? "--°" : Math.round(mainT) + "\u00b0";
  const leftW = w * (narrow ? 0.42 : (wide() ? 0.42 : 0.46));
  const bigFs = fitSize(tmp, leftW - 2 * u, Math.min(54, midH * 0.90), 20, false);
  const bigY = midTop + Math.max(0, (midH - bigFs - (narrow ? 12 * u : 0)) * 0.45);
  d.push(T(tmp, p - 2 * u, bigY, bigFs, pal.fg, false));
  const rx = p + leftW + 4 * u;
  const rw = w - p - rx;
  const rFs = narrow ? Math.max(10, 11 * u) : Math.max(11, Math.min(16, 15 * u));
  const cTxt = cond(mainC);
  const hl = (zh() ? "高 " : "H ") + (hi === null || hi === undefined ? "--" : Math.round(hi))
    + "\u00b0  " + (zh() ? "低 " : "L ") + (lo === null || lo === undefined ? "--" : Math.round(lo)) + "\u00b0";
  const lineY = midBot + 2 * u;
  if (narrow) {
    d.push(T(fitText(hl, leftW, 10, false), p, Math.min(bigY + bigFs + 2 * u, lineY - 12), 10, pal.dim, false));
    d.push(T(fitText(cTxt, Math.max(30, rw - 15 * u), rFs, true), rx, midTop + 2 * u, rFs, pal.fg, true));
    weatherIcon(d, w - p - 9 * u, midTop + 10 * u, Math.min(10 * u, midH * 0.24), mainC, pal);
  } else {
    d.push(T(fitText(cTxt, rw - 26 * u, rFs, true), rx, midTop + 2 * u, rFs, pal.fg, true));
    weatherIcon(d, w - p - 16 * u, midTop + 15 * u, Math.min(18 * u, midH * 0.34), mainC, pal);
    d.push(T(fitText(hl, rw, 12 * u, false), rx, midTop + rFs + 8 * u, 12 * u, pal.dim, false));
  }
  d.push(LN(p, lineY, w - p, lineY, pal.line, Math.max(1, 1.1 * u)));

  const showPrecip = !!(s.showPrecip && viewMode === "hours");
  const footTop = lineY + 4 * u;
  const footH = Math.max(24, h - p - footTop - (showPrecip ? 9 * u : 0));
  const colW = (w - 2 * p) / 5;
  let labelFs = Math.max(8, Math.min(11.5, 10.5 * u));
  let tempFs = Math.max(8.5, Math.min(13.5, 12.5 * u));
  const gap = Math.max(0.8, 1.2 * u);
  const iconR = Math.max(3.5, Math.min(10 * u, (footH - labelFs - tempFs - 2 * gap) / 2));
  const yLab = footTop;
  const yIco = yLab + labelFs + gap + iconR;
  const yTmp = Math.min(yIco + iconR + gap, h - p - tempFs - (showPrecip ? 9 * u : 0));
  for (let i = 0; i < 5; i++) {
    const cx = p + colW * (i + 0.5);
    let lab, code, val, precip = 0;
    if (viewMode === "days") {
      const ds = days[i] || "";
      lab = dayLabel(i, ds);
      code = wx && wx.daily && wx.daily.weather_code ? wx.daily.weather_code[i] : 2;
      const loD = wx && wx.daily && wx.daily.temperature_2m_min ? wx.daily.temperature_2m_min[i] : null;
      const hiD = wx && wx.daily && wx.daily.temperature_2m_max ? wx.daily.temperature_2m_max[i] : null;
      val = (loD === null || loD === undefined || hiD === null || hiD === undefined)
        ? "--°" : Math.round(loD) + "~" + Math.round(hiD) + "\u00b0";
    } else {
      const sl = slots[i];
      lab = sl.label;
      const v = hourData(sl.dateStr, sl.hour, i === 0);
      code = v ? v.c : 2;
      val = v ? Math.round(v.t) + "\u00b0" : "--°";
      precip = v ? v.p : 0;
    }
    const vFs = fitSize(val, colW - 2 * u, tempFs, 8, true);
    d.push(TC(fitText(lab, colW - 2 * u, labelFs, false), cx, yLab, labelFs, pal.dim, false));
    weatherIcon(d, cx, yIco, iconR, code, pal);
    d.push(TC(fitText(val, colW - 2 * u, vFs, true), cx, yTmp, vFs, pal.fg, true));
    if (showPrecip && precip) {
      d.push(TC(Math.round(precip) + "%", cx, Math.min(yTmp + vFs + 2 * u, h - p - 9 * u), 9, pal.soft, false));
    }
  }
  show(d, { menu: [
    { id:"toggle", title: viewMode === "days" ? (zh() ? "切换到 5 个时段" : "Show 5 hours") : (zh() ? "切换到 5 天日期" : "Show 5 days") },
    { id:"toggleAddr", title: hideAddr ? (zh() ? "显示地址" : "Show address") : (zh() ? "隐藏地址" : "Hide address") },
    { id:"refresh", title: zh() ? "重新获取天气" : "Refresh weather" },
  ]});
}
function toggleMode() {
  viewMode = viewMode === "days" ? "hours" : "days";
  draw();
}
async function toggleAddr() {
  hideAddr = !hideAddr;
  try { await pf.data.write("pref.json", JSON.stringify({ hideAddr: hideAddr })); } catch (e) {}
  draw();
}
pf.on("start", async () => {
  try {
    const pref = JSON.parse((await pf.data.read("pref.json")) || "null");
    hideAddr = !!(pref && pref.hideAddr);
  } catch (e) {}
  await loadWeather(true);
  draw();
});
pf.on("resize", draw);
pf.on("theme", draw);
pf.on("lang", draw);
pf.on("settings", async () => { await loadWeather(true); draw(); });
pf.on("click", (e) => {
  if (e.id === "weather" || e.id === "toggleMode") toggleMode();
  else if (e.id === "addr" || e.id === "toggleAddr") toggleAddr();
});
pf.on("command", (e) => {
  if (e.id === "toggle") toggleMode();
  else if (e.id === "toggleAddr") toggleAddr();
  else if (e.id === "refresh") loadWeather(true);
});
pf.every(600, () => loadWeather(false));
let lastHour = -1;
pf.every(60, () => {
  const hour = new Date().getHours();
  if (hour !== lastHour) { lastHour = hour; draw(); }
}, { align: "minute" });
draw();
