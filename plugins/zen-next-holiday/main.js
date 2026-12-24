// Next holiday countdown, auto-adapts to PecoFence's language and system region.
// Small offline fallback for common regions; live refresh from public, key-free sources.
"use strict";
const BUILTIN = {
  "CN": {
    "2026": [
      { s: "2026-01-01", e: "2026-01-03", zh: "元旦", en: "New Year's Day", local: "元旦" },
      { s: "2026-02-15", e: "2026-02-23", zh: "春节", en: "Chinese New Year", local: "春节" },
      { s: "2026-04-04", e: "2026-04-06", zh: "清明节", en: "Tomb-Sweeping Day", local: "清明节" },
      { s: "2026-05-01", e: "2026-05-05", zh: "劳动节", en: "Labor Day", local: "劳动节" },
      { s: "2026-06-19", e: "2026-06-21", zh: "端午节", en: "Dragon Boat Festival", local: "端午节" },
      { s: "2026-09-25", e: "2026-09-27", zh: "中秋节", en: "Mid-Autumn Festival", local: "中秋节" },
      { s: "2026-10-01", e: "2026-10-07", zh: "国庆节", en: "National Day", local: "国庆节" },
    ],
    "2027": [
      { s: "2027-01-01", e: "2027-01-03", zh: "元旦", en: "New Year's Day", local: "元旦" },
      { s: "2027-02-05", e: "2027-02-13", zh: "春节", en: "Chinese New Year", local: "春节" },
      { s: "2027-04-03", e: "2027-04-05", zh: "清明节", en: "Tomb-Sweeping Day", local: "清明节" },
      { s: "2027-05-01", e: "2027-05-05", zh: "劳动节", en: "Labor Day", local: "劳动节" },
      { s: "2027-06-09", e: "2027-06-09", zh: "端午节", en: "Dragon Boat Festival", local: "端午节" },
      { s: "2027-09-15", e: "2027-09-15", zh: "中秋节", en: "Mid-Autumn Festival", local: "中秋节" },
      { s: "2027-10-01", e: "2027-10-07", zh: "国庆节", en: "National Day", local: "国庆节" },
    ],
  },
  "TW": {
    "2026": [
      { s: "2026-01-01", e: "2026-01-01", zh: "開國紀念日", en: "", local: "開國紀念日" },
      { s: "2026-02-15", e: "2026-02-20", zh: "春節", en: "", local: "春節" },
      { s: "2026-02-27", e: "2026-02-28", zh: "和平紀念日", en: "", local: "和平紀念日" },
      { s: "2026-04-03", e: "2026-04-06", zh: "兒童節·清明節", en: "", local: "兒童節·清明節" },
      { s: "2026-05-01", e: "2026-05-01", zh: "勞動節", en: "", local: "勞動節" },
      { s: "2026-06-19", e: "2026-06-19", zh: "端午節", en: "", local: "端午節" },
      { s: "2026-09-25", e: "2026-09-25", zh: "中秋節", en: "", local: "中秋節" },
      { s: "2026-09-28", e: "2026-09-28", zh: "孔子誕辰紀念日/教師節", en: "", local: "孔子誕辰紀念日/教師節" },
      { s: "2026-10-09", e: "2026-10-10", zh: "國慶日", en: "", local: "國慶日" },
      { s: "2026-10-25", e: "2026-10-26", zh: "臺灣光復暨金門古寧頭大捷紀念日", en: "", local: "臺灣光復暨金門古寧頭大捷紀念日" },
      { s: "2026-12-25", e: "2026-12-25", zh: "行憲紀念日", en: "", local: "行憲紀念日" },
    ],
  },
  "HK": {
    "2026": [
      { s: "2026-01-01", e: "2026-01-01", zh: "", en: "New Year's Day", local: "元旦新年" },
      { s: "2026-02-17", e: "2026-02-17", zh: "", en: "Lunar New Year", local: "農曆年初一" },
      { s: "2026-02-18", e: "2026-02-18", zh: "", en: "Second day of Lunar New Year", local: "農曆年初二" },
      { s: "2026-02-19", e: "2026-02-19", zh: "", en: "Third day of Lunar New Year", local: "農曆年初三" },
      { s: "2026-04-03", e: "2026-04-03", zh: "", en: "Good Friday", local: "耶穌受難節" },
      { s: "2026-04-04", e: "2026-04-04", zh: "", en: "Holy Saturday", local: "耶穌受難節翌日" },
      { s: "2026-04-06", e: "2026-04-06", zh: "", en: "Ching Ming Festival", local: "清明節" },
      { s: "2026-04-07", e: "2026-04-07", zh: "", en: "Easter Monday", local: "復活節星期一" },
      { s: "2026-05-01", e: "2026-05-01", zh: "", en: "Labour Day", local: "勞動節" },
      { s: "2026-05-25", e: "2026-05-25", zh: "", en: "Buddha's Birthday", local: "佛誕" },
      { s: "2026-06-19", e: "2026-06-19", zh: "", en: "Dragon Boat Festival", local: "端午節" },
      { s: "2026-07-01", e: "2026-07-01", zh: "", en: "Hong Kong Special Administrative Region Establishment Day", local: "香港特別行政區成立紀念日" },
      { s: "2026-09-26", e: "2026-09-26", zh: "", en: "Day following the Mid-Autumn Festival", local: "中秋節翌日" },
      { s: "2026-10-01", e: "2026-10-01", zh: "", en: "National Day", local: "中華人民共和國國慶日" },
      { s: "2026-10-19", e: "2026-10-19", zh: "", en: "Chung Yeung Festival", local: "重陽節" },
      { s: "2026-12-25", e: "2026-12-25", zh: "", en: "Christmas Day", local: "聖誕節" },
      { s: "2026-12-26", e: "2026-12-26", zh: "", en: "Boxing Day", local: "聖誕節翌日" },
    ],
  },
  "US": {
    "2026": [
      { s: "2026-01-01", e: "2026-01-01", zh: "", en: "New Year's Day", local: "New Year's Day" },
      { s: "2026-01-19", e: "2026-01-19", zh: "", en: "Martin Luther King, Jr. Day", local: "Martin Luther King, Jr. Day" },
      { s: "2026-02-16", e: "2026-02-16", zh: "", en: "Presidents Day", local: "Washington's Birthday" },
      { s: "2026-04-03", e: "2026-04-03", zh: "", en: "Good Friday", local: "Good Friday" },
      { s: "2026-05-25", e: "2026-05-25", zh: "", en: "Memorial Day", local: "Memorial Day" },
      { s: "2026-06-19", e: "2026-06-19", zh: "", en: "Juneteenth National Independence Day", local: "Juneteenth National Independence Day" },
      { s: "2026-07-03", e: "2026-07-03", zh: "", en: "Independence Day", local: "Independence Day" },
      { s: "2026-09-07", e: "2026-09-07", zh: "", en: "Labour Day", local: "Labor Day" },
      { s: "2026-10-12", e: "2026-10-12", zh: "", en: "Columbus Day", local: "Columbus Day" },
      { s: "2026-10-12", e: "2026-10-12", zh: "", en: "Indigenous Peoples' Day", local: "Indigenous Peoples' Day" },
      { s: "2026-11-11", e: "2026-11-11", zh: "", en: "Veterans Day", local: "Veterans Day" },
      { s: "2026-11-26", e: "2026-11-26", zh: "", en: "Thanksgiving Day", local: "Thanksgiving Day" },
      { s: "2026-12-25", e: "2026-12-25", zh: "", en: "Christmas Day", local: "Christmas Day" },
    ],
  },
};

const W = () => Math.max(60, (pf.fence && pf.fence.width) || 342);
const H = () => Math.max(60, (pf.fence && pf.fence.height) || 164);
const zhUI = () => pf.lang === "zh-CN" || pf.lang === "zh-TW";
const dark = () => pf.theme !== "light";
const T = (s, x, y, size, color, bold) => ({ text: String(s), at: [x, y], color: color, size: Math.max(6, size), bold: !!bold });
const LN = (x1, y1, x2, y2, color, width) => ({ line: [x1, y1, x2, y2], color: color, width: width });
const palette = () => dark()
  ? { fg:"#FFFFFF", dim:"#C6C6CE", soft:"#A6A6B0", line:"#3A3A44", accent:"#FF665B" }
  : { fg:"#1E1E24", dim:"#5A5A64", soft:"#74747E", line:"#D8D8DE", accent:"#D94F45" };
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
    else r = 0.38;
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
function dashes(x1, y1, x2, y2, color, width) {
  const out = [], step = 5, gap = 5;
  if (Math.abs(x2 - x1) < 0.5) {
    for (let y = y1; y < y2; y += step + gap) out.push(LN(x1, y, x1, Math.min(y + step, y2), color, width));
  } else {
    for (let x = x1; x < x2; x += step + gap) out.push(LN(x, y1, Math.min(x + step, x2), y1, color, width));
  }
  return out;
}

const EN2ZH = {
  "New Year's Day":"\u5143\u65e6", "New Year":"\u5143\u65e6", "Christmas Day":"\u5723\u8bde\u8282",
  "Christmas":"\u5723\u8bde\u8282", "Boxing Day":"\u8282\u793c\u65e5", "Thanksgiving Day":"\u611f\u6069\u8282",
  "Thanksgiving":"\u611f\u6069\u8282", "Independence Day":"\u72ec\u7acb\u65e5", "Halloween":"\u4e07\u5723\u8282",
  "Valentine's Day":"\u60c5\u4eba\u8282", "Easter Sunday":"\u590d\u6d3b\u8282", "Easter Monday":"\u590d\u6d3b\u8282\u6b21\u65e5",
  "Good Friday":"\u53d7\u96be\u65e5", "Labor Day":"\u52b3\u52a8\u8282", "Labour Day":"\u52b3\u52a8\u8282",
  "May Day":"\u52b3\u52a8\u8282", "National Day":"\u56fd\u5e86\u65e5", "Memorial Day":"\u9635\u4ea1\u5c06\u58eb\u7eaa\u5ff5\u65e5",
  "Martin Luther King Jr. Day":"\u9a6c\u4e01\u00b7\u8def\u5fb7\u00b7\u91d1\u7eaa\u5ff5\u65e5",
  "Presidents' Day":"\u603b\u7edf\u65e5", "Columbus Day":"\u54e5\u4f26\u5e03\u65e5", "Veterans Day":"\u9000\u4f53\u5c06\u58eb\u65e5",
  "Juneteenth":"\u5173\u597d\u65e5", "Groundhog Day":"\u571f\u62d0\u65e5", "St. Patrick's Day":"\u5723\u6d58\u8fe0\u65e5",
  "Summer Bank Holiday":"\u590f\u5b63\u94f6\u884c\u4f11\u5047",
  "Spring Bank Holiday":"\u6625\u5b63\u94f6\u884c\u4f11\u5047", "Early May Bank Holiday":"\u4e94\u6708\u94f6\u884c\u4f11\u5047",
  "Remembrance Day":"\u8bb0\u5ff5\u65e5", "Victoria Day":"\u7ef4\u591a\u5229\u4e9a\u65e5", "Canada Day":"\u52a0\u62ff\u5927\u65e5",
  "Anzac Day":"\u6fb3\u65b0\u519b\u65e5", "Australia Day":"\u6fb3\u5927\u5229\u4e9a\u65e5",
  "Waitangi Day":"\u5f85\u57fa\u5b89\u65e5", "Matariki":"\u6bdb\u5229\u5e73\u65e5",
  "Chinese New Year":"\u6625\u8282", "Spring Festival":"\u6625\u8282", "Lunar New Year":"\u6625\u8282",
  "Tomb-Sweeping Day":"\u6e05\u660e\u8282", "Dragon Boat Festival":"\u7aef\u5348\u8282",
  "Mid-Autumn Festival":"\u4e2d\u79cb\u8282", "National Day of Singapore":"\u65b0\u52a0\u5761\u56fd\u5e86\u65e5",
  "Deepavali":"\u72ed\u6d2a\u8282", "Hari Raya Puasa":"\u5f00\u658b\u8282", "Hari Raya Haji":"\u5b89\u7279\u8282",
  "University Holiday":"\u5927\u5b66\u4f11\u5047", "Christmas Eve":"\u5723\u8bde\u524d\u591c",
  "New Year's Eve":"\u5143\u65e6\u524d\u591c", "Epiphany":"\u4e3b\u663e\u8282", "Assumption of Mary":"\u5723\u6bcd\u5347\u5929\u8282",
  "All Saints' Day":"\u8bf8\u5723\u65e5", "Whit Monday":"\u5723\u7075\u964d\u4e34\u8282\u6b21\u65e5",
  "Ascension Day":"\u5411\u5929\u5347\u5929\u8282", "Corpus Christi":"\u57fa\u7763\u5723\u4f53\u8282",
  "German Unity Day":"\u5fb7\u56fd\u7edf\u4e00\u65e5", "Bastille Day":"\u5df4\u58eb\u5e95\u680f\u65e5",
  "Liberation Day":"\u89e3\u653e\u65e5", "Republic Day":"\u5171\u548c\u56fd\u65e5",
  "Carnival":"\u719c\u5960\u8282", "King's Day":"\u56fd\u738b\u65e5", "Sinterklaas":"\u5723\u5c3c\u53e4\u62c9\u65af\u8282",
  "Independence and Republic Day":"\u72ec\u7acb\u4e0e\u5171\u548c\u56fd\u65e5",
};
const LABELS = {
  "zh-CN": { in:"\u8fd8\u6709", unit:"\u5929", today:"\u4eca\u5929\u5f00\u59cb", during:"\u5047\u671f\u4e2d", left:"\u5269\u4f59" },
  "zh-TW": { in:"\u9084\u6709", unit:"\u5929", today:"\u4eca\u65e5\u958b\u59cb", during:"\u5047\u671f\u4e2d", left:"\u5269\u9918" },
  "en": { in:"in", unit:"days", today:"Starts today", during:"Ongoing", left:"left" },
  "ja": { in:"\u307e\u3067", unit:"\u65e5", today:"\u672c\u65e5\u958b\u59cb", during:"\u4f11\u5047\u4e2d", left:"\u6b8b\u308a" },
  "ko": { in:"\uae4c\u9c0c", unit:"\uc77c", today:"\uc624\ub298 \uc2dc\uc791", during:"\uc5f0\ud6c8 \uc911", left:"\ub0a8\uc740" },
};
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function ui() { return LABELS[pf.lang] || LABELS.en; }
function tzCountry() {
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  const M = {
    "Asia/Shanghai":"CN","Asia/Chongqing":"CN","Asia/Urumqi":"CN","Asia/Taipei":"TW",
    "Asia/Hong_Kong":"HK","Asia/Macau":"HK","Asia/Tokyo":"JP","Asia/Seoul":"KR",
    "Asia/Singapore":"SG","Asia/Kolkata":"IN","Asia/Bangkok":"TH","Asia/Kuala_Lumpur":"MY",
    "Asia/Jakarta":"ID","Asia/Manila":"PH","Asia/Ho_Chi_Minh":"VN","Asia/Dubai":"AE",
    "Europe/London":"GB","Europe/Dublin":"IE","Europe/Berlin":"DE","Europe/Paris":"FR",
    "Europe/Rome":"IT","Europe/Madrid":"ES","Europe/Amsterdam":"NL","Europe/Warsaw":"PL",
    "Europe/Stockholm":"SE","Europe/Moscow":"RU","Europe/Istanbul":"TR","Europe/Zurich":"CH",
    "America/New_York":"US","America/Chicago":"US","America/Denver":"US","America/Los_Angeles":"US",
    "America/Toronto":"CA","America/Vancouver":"CA","America/Sao_Paulo":"BR","America/Mexico_City":"MX",
    "Australia/Sydney":"AU","Australia/Melbourne":"AU","Australia/Perth":"AU","Pacific/Auckland":"NZ",
    "Africa/Johannesburg":"ZA",
  };
  return M[tz] || "US";
}
function country() {
  const s = pf.settings || {};
  const v = String(s.country || "auto");
  if (v === "auto") {
    const lang = String(pf.lang || "zh-CN");
    if (lang === "zh-CN") return "CN";
    if (lang === "zh-TW") return "TW";
    if (lang === "ja") return "JP";
    if (lang === "ko") return "KR";
    return tzCountry();
  }
  if (v === "custom") {
    const code = String(s.customCode || "").trim().toUpperCase();
    return /^[A-Z]{2}$/.test(code) ? code : "CN";
  }
  return v;
}
function nameOf(h, cc) {
  const lang = String(pf.lang || "zh-CN");
  if (lang === "zh-TW" && h.tw) return h.tw;
  if (lang === "ja" && h.ja) return h.ja;
  if (lang === "ko" && h.ko) return h.ko;
  if (zhUI()) {
    if (cc === "CN" || cc === "TW" || cc === "HK") return h.zh || h.local || h.en || "\u5047\u671f";
    if (h.en && EN2ZH[h.en]) return EN2ZH[h.en];
    return h.en || h.local || "\u5047\u671f";
  }
  if (lang === "ja" || lang === "ko") {
    if (BUILTIN[cc]) return h.local || h.zh || h.en || "Holiday";
    return h.en || h.local || "Holiday";
  }
  return h.en || h.local || h.zh || "Holiday";
}
function todayISO() {
  const d = new Date();
  const p = (n) => n < 10 ? "0" + n : String(n);
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function dayNum(iso) {
  const a = iso.split("-");
  return Math.floor(Date.UTC(+a[0], +a[1] - 1, +a[2]) / 86400000);
}
function diffDays(a, b) { return dayNum(b) - dayNum(a); }
function rangeText(s, e, cc) {
  const lang = String(pf.lang || "zh-CN");
  const a = s.split("-"), b = e.split("-");
  const sm = +a[1], sd = +a[2], em = +b[1], ed = +b[2];
  if (s === e) {
    if (lang === "en") return MONTHS[sm - 1] + " " + sd;
    if (lang === "ja") return sm + "/" + sd;
    return sm + "." + sd;
  }
  if (lang === "en") {
    return sm === em ? MONTHS[sm - 1] + " " + sd + "\u2013" + ed
      : MONTHS[sm - 1] + " " + sd + "\u2013" + MONTHS[em - 1] + " " + ed;
  }
  const sep = lang === "ja" ? "/" : ".";
  return sm + sep + sd + "-" + em + sep + ed;
}

const live = {};
let lastCountry = "", lastYear = 0, lastToday = "";
function rowsFor(cc, year) {
  const k = cc + ":" + year;
  if (live[k] && live[k].length) return live[k];
  return (BUILTIN[cc] && BUILTIN[cc][String(year)]) || [];
}
// Popular cultural observances that are widely celebrated but not statutory days off.
// All are computed by fixed dates or "Nth weekday of month" rules, so no yearly upkeep.
const FOLK_NAMES = {
  christmas: { zh:"\u5723\u8bde\u8282", tw:"\u5723\u8bde\u8282", en:"Christmas", ja:"\u30af\u30ea\u30b9\u30de\u30b9", ko:"\uD06C\uB9AC\uC2A4\uB9C8\uC2A4" },
  valentine: { zh:"\u60c5\u4eba\u8282", tw:"\u60c5\u4eba\u7bc0", en:"Valentine's Day", ja:"\u30d0\u30ec\u30f3\u30bf\u30a4\u30f3\u30c7\u30fc", ko:"\uBC1C\uB80C\uD0C0\uC784\uB370\uC774" },
  whiteday: { zh:"\u767d\u8272\u60c5\u4eba\u8282", tw:"\u767d\u8272\u60c5\u4eba\u7bc0", en:"White Day", ja:"\u30db\u30ef\u30a4\u30c8\u30c7\u30fc", ko:"\uD654\uC774\uD2B8\uB370\uC774" },
  fool: { zh:"\u611a\u4eba\u8282", tw:"\u611a\u4eba\u7bc0", en:"April Fools' Day", ja:"\u30a8\u30a4\u30d7\u30ea\u30eb\u30d5\u30fc\u30eb", ko:"\uB9CC\uC6B0\uC808" },
  halloween: { zh:"\u4e07\u5723\u8282", tw:"\u842c\u5723\u7bc0", en:"Halloween", ja:"\u30cf\u30ed\u30a6\u30a3\u30f3", ko:"\uD560\uB85C\uC704\uB9C8" },
  mothers: { zh:"\u6bcd\u4eb2\u8282", tw:"\u6bcd\u89aa\u7bc0", en:"Mother's Day", ja:"\u6bcd\u306e\u65e5", ko:"\uC5B4\uBA38\uB2C8\uC758 \uB0A0" },
  fathers: { zh:"\u7236\u4eb2\u8282", tw:"\u7236\u89aa\u7bc0", en:"Father's Day", ja:"\u7236\u306e\u65e5", ko:"\uC544\uBC84\uC9C0\uC758 \uB0A0" },
  singles: { zh:"\u5149\u68cd\u8282", tw:"\u5149\u68cd\u7bc0", en:"Singles' Day", ja:"\u72ec\u8eab\u306e\u65e5", ko:"\uC2F1\uAE00\uC988 \uB370\uC774" },
};
const FOLK_DATE = {
  christmas: { m:12, d:25 }, valentine: { m:2, d:14 }, whiteday: { m:3, d:14 },
  fool: { m:4, d:1 }, halloween: { m:10, d:31 }, singles: { m:11, d:11 },
  mothers: { m:5, nth:2, wd:0 }, fathers: { m:6, nth:3, wd:0 },
};
const FOLK_BY_CC = {
  CN: ["christmas","valentine","whiteday","fool","halloween","mothers","fathers","singles"],
  TW: ["valentine","whiteday","fool","halloween","mothers","fathers"],
  HK: ["valentine","whiteday","fool","halloween","mothers","fathers"],
  JP: ["christmas","valentine","whiteday","fool","halloween","mothers","fathers"],
  KR: ["valentine","whiteday","fool","halloween"],
};
const FOLK_DEFAULT = ["valentine","whiteday","fool","halloween","mothers","fathers"];
function folkRows(cc, year) {
  const keys = FOLK_BY_CC[cc] || FOLK_DEFAULT;
  const p2 = (n) => n < 10 ? "0" + n : String(n);
  const out = [];
  for (const k of keys) {
    const r = FOLK_DATE[k], n = FOLK_NAMES[k];
    if (!r || !n) continue;
    let day = r.d;
    if (r.nth) {
      const firstDow = new Date(Date.UTC(year, r.m - 1, 1)).getUTCDay();
      day = 1 + ((r.wd - firstDow + 7) % 7) + (r.nth - 1) * 7;
    }
    const iso = year + "-" + p2(r.m) + "-" + p2(day);
    out.push({ s:iso, e:iso, zh:n.zh, tw:n.tw, en:n.en, ja:n.ja, ko:n.ko,
               local:(cc === "JP" ? n.ja : (cc === "KR" ? n.ko : n.zh)), _o:0 });
  }
  return out;
}
function allUpcoming(cc, today) {
  const y = +today.slice(0, 4);
  let list = rowsFor(cc, y).concat(rowsFor(cc, y + 1)).map((h) => Object.assign({}, h, { _o:1 }));
  if (pf.settings && pf.settings.folk) list = list.concat(folkRows(cc, y), folkRows(cc, y + 1));
  list = list.filter((h) => h && h.e && h.e >= today);
  list.sort((a, b) => a.s < b.s ? -1 : (a.s > b.s ? 1 : (b._o || 0) - (a._o || 0)));
  const out = [];
  for (const h of list) {
    const last = out[out.length - 1];
    if (last && (h.s === last.s || (h.s <= last.e && h.e <= last.e))) continue;
    out.push(h);
    if (out.length >= 8) break;
  }
  return out;
}
function draw() {
  const cc = country(), today = todayISO(), pal = palette(), L = ui();
  const w = W(), h = H(), s = Math.max(0.58, Math.min(1.8, Math.min(w / 254, h / 122)));
  const pad = Math.max(8, Math.min(18, 11 * s));
  const compact = w < 205;
  const wide = w >= 300;
  const d = [];
  const up = allUpcoming(cc, today);
  const first = up[0];
  if (!first) {
    d.push(TC(zhUI() ? "\u6682\u65e0\u5047\u671f\u6570\u636e" : "No holiday data", w / 2, h / 2 - 10 * s, 14 * s, pal.dim, false));
    d.push(TC(cc, w / 2, h / 2 + 12 * s, 11 * s, pal.soft, false));
    pf.show({ rows: [{ id: "nextHoliday", canvas: { height: h, draw: d } }] });
    return;
  }
  const days = diffDays(today, first.s);
  const active = days <= 0 && today <= first.e;
  const big = active ? String(diffDays(today, first.e) + 1) : String(days);
  const unit = () => (pf.lang === "en" && big === "1") ? "day" : L.unit;
  const nm = nameOf(first, cc);
  const sub = rangeText(first.s, first.e, cc);

  if (compact) {
    const head = nm + (active ? (" " + L.during) : (zhUI() ? L.in : " " + L.in));
    const hs = fitSize(head, w - pad * 2, Math.max(10, 12 * s), 9);
    d.push(TC(fitText(head, w - pad * 2, hs, false), w / 2, pad, hs, pal.accent, false));
    const numSize = fitSize(big, w - pad * 2 - 36, Math.max(36, Math.min(54 * s, h * 0.46)), 28, true);
    const unitSize = Math.max(10, Math.min(14 * s, numSize * 0.28));
    const numW = tw(big, numSize, true), unitW = tw(unit(), unitSize, false);
    const bx = w / 2 - (numW + 4 * s + unitW) / 2;
    const by = pad + hs + Math.max(3, (h - pad * 2 - hs - numSize) * 0.28);
    d.push(T(big, bx, by, numSize, pal.fg, true));
    d.push(T(unit(), bx + numW + 4 * s, by + numSize - unitSize * 1.25, unitSize, pal.dim, false));
    const ss = fitSize(sub, w - pad * 2, Math.max(9, 11 * s), 8);
    const subY = h - pad - ss * 1.05;
    d.push(TC(sub, w / 2, subY, ss, pal.soft, false));
    const next = up[1];
    if (next) {
      const nd = diffDays(today, next.s);
      const line = nameOf(next, cc) + "  " + (nd <= 0 ? L.during : (nd + " " + ((pf.lang === "en" && nd === 1) ? "day" : L.unit)));
      const fs = fitSize(line, w - pad * 2, 9.5, 8);
      d.push(TC(fitText(line, w - pad * 2, fs, false), w / 2, subY - fs - 7, fs, pal.dim, false));
    }
    pf.show({ rows: [{ id: "nextHoliday", canvas: { height: h, draw: d } }] });
    return;
  }

  const sep = w * 0.43, rx = sep + Math.max(10, 11 * s), rw = w - rx - pad;
  const leftW = sep - pad * 1.7;
  const head = nm + (active ? (" " + L.during) : (zhUI() ? L.in : " " + L.in));
  const headSize = fitSize(head, leftW, Math.max(11, 13 * s), 9);
  d.push(T(fitText(head, leftW, headSize, false), pad, pad, headSize, pal.accent, false));
  const numSize = fitSize(big, leftW - 28, Math.min(58 * s, h * 0.50), 28, true);
  const unitSize = Math.max(10, Math.min(14 * s, numSize * 0.26));
  const numW = tw(big, numSize, true), unitW = tw(unit(), unitSize, false);
  const leftMid = pad + leftW / 2;
  const bx = leftMid - (numW + 4 * s + unitW) / 2;
  const by = pad + headSize + Math.max(3, (h - pad * 2 - headSize - numSize) * 0.34);
  d.push(T(big, bx, by, numSize, pal.fg, true));
  d.push(T(unit(), bx + numW + 4 * s, by + numSize - unitSize * 1.2, unitSize, pal.dim, false));
  const subSize = fitSize(sub, leftW, Math.max(10, 12 * s), 9);
  d.push(TC(sub, leftMid, h - pad - subSize * 1.05, subSize, pal.soft, false));
  d.push(...dashes(sep, pad * 0.9, sep, h - pad * 0.9, pal.line, 1));

  const rest = up.slice(1, wide ? 5 : 4);
  const rowH = (h - pad * 2) / Math.max(1, rest.length);
  const nameSize = Math.max(11, Math.min(15, 13 * s));
  const daySize = Math.max(11, Math.min(16, 14 * s));
  const dateSize = Math.max(9, Math.min(12, 10.5 * s));
  for (let i = 0; i < rest.length; i++) {
    const item = rest[i];
    const top = pad + i * rowH;
    const full = nameOf(item, cc);
    const dd = diffDays(today, item.s);
    const dv = dd <= 0 ? (L.during) : (dd + " " + ((pf.lang === "en" && dd === 1) ? "day" : L.unit));
    const dsz = fitSize(dv, rw * 0.48, daySize, 9, true);
    const nsz = fitSize(full, rw - tw(dv, dsz, true) - 8 * s, nameSize, 9);
    if (wide) {
      d.push(T(fitText(full, rw - tw(dv, dsz, true) - 8 * s, nsz, false), rx, top + rowH * 0.10, nsz, pal.fg, false));
      d.push(T(fitText(rangeText(item.s, item.e, cc), rw * 0.9, dateSize, false), rx, top + rowH * 0.56, dateSize, pal.soft, false));
      d.push(TR(dv, w - pad, top + rowH * 0.26, dsz, pal.fg, true));
    } else {
      d.push(T(fitText(full, rw - tw(dv, dsz, true) - 8 * s, nsz, false), rx, top + Math.max(2, (rowH - nsz) * 0.42), nsz, pal.fg, false));
      d.push(TR(dv, w - pad, top + Math.max(2, (rowH - dsz) * 0.38), dsz, pal.fg, true));
    }
    if (i < rest.length - 1) d.push(...dashes(rx, top + rowH - 2, w - pad, top + rowH - 2, pal.line, 1));
  }
  pf.show({ rows: [{ id: "nextHoliday", canvas: { height: h, draw: d } }] });
}

function mergeDaily(rows) {
  const by = {};
  for (const r of rows) {
    const rec = by[r.key];
    if (rec && rec.next === r.date) { rec.e = r.date; rec.next = stepDay(r.date); }
    else by[r.key] = { s:r.date, e:r.date, next:stepDay(r.date), zh:r.zh, en:r.en, local:r.local };
  }
  return Object.keys(by).map((k) => {
    const r = by[k];
    return { s:r.s, e:r.e, zh:r.zh, en:r.en, local:r.local };
  });
}
function stepDay(iso) {
  const a = iso.split("-");
  const dt = new Date(Date.UTC(+a[0], +a[1] - 1, +a[2]) + 86400000);
  const p = (n) => n < 10 ? "0" + n : String(n);
  return dt.getUTCFullYear() + "-" + p(dt.getUTCMonth() + 1) + "-" + p(dt.getUTCDate());
}
async function fetchText(url) {
  const r = await pf.http.get(url);
  return typeof r === "string" ? r : (r && r.body) || "";
}
async function loadYear(cc, year) {
  const key = cc + ":" + year;
  let url = "";
  let kind = "nager";
  if (cc === "CN") { url = "https://unpkg.com/holiday-calendar/data/CN/" + year + ".json"; kind = "cn"; }
  else if (cc === "TW") { url = "https://cdn.jsdelivr.net/gh/imsyuan/taiwan-holidays/data/" + year + "/holidays.json"; kind = "tw"; }
  else url = "https://date.nager.at/api/v3/PublicHolidays/" + year + "/" + cc;
  const body = await fetchText(url);
  if (!body) return null;
  const j = JSON.parse(body);
  if (kind === "cn") {
    const rows = (j.dates || []).filter((x) => x.type === "public_holiday").map((x) => ({
      date:x.date, key:x.name_cn || x.name, zh:x.name_cn || x.name, en:x.name_en || x.name, local:x.name_cn || x.name
    }));
    return mergeDaily(rows);
  }
  if (kind === "tw") {
    const rows = [];
    for (const x of (j || [])) {
      if (!x.isHoliday) continue;
      const raw = String(x.date || ""), day = raw.slice(0,4) + "-" + raw.slice(4,6) + "-" + raw.slice(6,8);
      rows.push({ date:day, key:x.description || "", zh:x.description || "", en:"", local:x.description || "" });
    }
    const segs = [];
    for (const r of rows) {
      if (segs.length && stepDay(segs[segs.length - 1].e) === r.date) {
        segs[segs.length - 1].e = r.date; segs[segs.length - 1].names.push(r.local);
      } else segs.push({ s:r.date, e:r.date, names:[r.local] });
    }
    const vague = ["\u8865\u5047", "\u5c0f\u5e74\u591c", "\u8fb2\u66c6\u9664\u5915"];
    return segs.map((g) => {
      let names = [];
      for (const n of g.names) if (names.indexOf(n) < 0) names.push(n);
      const main = names.filter((n) => !vague.some((v) => n.indexOf(v) >= 0));
      const label = (main.length ? main : names).slice(0, 2).join("\u00b7");
      return { s:g.s, e:g.e, zh:label, en:"", local:label };
    });
  }
  const list = Array.isArray(j) ? j : [];
  const pub = list.filter((x) => (x.types || []).indexOf("Public") >= 0 || x.nationalHoliday);
  const rows = (pub.length ? pub : list).map((x) => ({
    date:x.date, key:x.localName || x.name, zh:"", en:x.name, local:x.localName || x.name
  }));
  return mergeDaily(rows);
}
async function refresh() {
  const cc = country(), year = new Date().getFullYear();
  for (const y of [year, year + 1]) {
    const key = cc + ":" + y;
    const name = "nh-" + cc + "-" + y + ".json";
    let cached = null;
    try {
      cached = JSON.parse((await pf.data.read(name)) || "null");
    } catch (e) {}
    if (cached && cached.day === todayISO() && Array.isArray(cached.rows) && cached.rows.length) {
      live[key] = cached.rows;
      draw();
      continue;
    }
    try {
      const rows = await loadYear(cc, y);
      if (rows && rows.length) {
        live[key] = rows;
        draw();
        try { await pf.data.write(name, JSON.stringify({ day: todayISO(), rows: rows })); } catch (e) {}
      }
    } catch (e) {}
  }
}
function changed() {
  const cc = country(), y = new Date().getFullYear(), t = todayISO();
  if (cc !== lastCountry || y !== lastYear || t !== lastToday) {
    lastCountry = cc; lastYear = y; lastToday = t;
    refresh();
  }
  draw();
}
pf.on("start", changed);
pf.on("lang", changed);
pf.on("settings", changed);
pf.on("theme", draw);
pf.on("resize", draw);
pf.every(3600, changed);
