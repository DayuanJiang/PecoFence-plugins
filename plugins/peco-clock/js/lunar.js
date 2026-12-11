"use strict";
// 农历与二十四节气。
// 农历：Intl 的中国历（zh-CN-u-ca-chinese），Chromium/WebView2 自带，不依赖任何表。
// 节气：按太阳视黄经每 15° 一个节气求交点（UTC+8 记日），精度约几分钟，足够定日。
(function (root) {
  const DAY_NAMES = [
    "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
    "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
    "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
  ];
  // 视黄经 0° 起，每 15° 一个节气。
  const TERM_NAMES = [
    "春分", "清明", "谷雨", "立夏", "小满", "芒种",
    "夏至", "小暑", "大暑", "立秋", "处暑", "白露",
    "秋分", "寒露", "霜降", "立冬", "小雪", "大雪",
    "冬至", "小寒", "大寒", "立春", "雨水", "惊蛰",
  ];
  // 24 节气英文译名，与 TERM_NAMES 一一对应（英文模式使用）。
  const TERM_NAMES_EN = [
    "Spring Equinox", "Pure Brightness", "Grain Rain", "Start of Summer", "Grain Buds", "Grain in Ear",
    "Summer Solstice", "Minor Heat", "Major Heat", "Start of Autumn", "End of Heat", "White Dew",
    "Autumn Equinox", "Cold Dew", "Frost's Descent", "Start of Winter", "Minor Snow", "Major Snow",
    "Winter Solstice", "Minor Cold", "Major Cold", "Start of Spring", "Rain Water", "Awakening of Insects",
  ];

  let cnFormat = null;
  let cnNumFormat = null;
  try {
    cnFormat = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    // 英文模式用数字月/日生成 "Lunar 11/3"，避免把中文月名硬塞进英文界面。
    cnNumFormat = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      month: "numeric",
      day: "numeric",
    });
  } catch (e) {
    cnFormat = null;
    cnNumFormat = null;
  }

  const dayName = (n) => DAY_NAMES[n - 1] || String(n);

  /** 农历：{ yearName 干支, month 名称(含闰), day, dayName, text }；Intl 不支持时为 null。 */
  function lunar(date) {
    if (!cnFormat) return null;
    const parts = cnFormat.formatToParts(date);
    const get = (type) => {
      const p = parts.find((x) => x.type === type);
      return p ? p.value : "";
    };
    const day = parseInt(get("day"), 10);
    if (!day) return null;
    const month = get("month");
    // 英文模式的月/日数字（闰月取 Intl 的 numeric，天然带闰月序号）。
    let monthNum = null;
    if (cnNumFormat) {
      const np = cnNumFormat.formatToParts(date);
      const nv = np.find((x) => x.type === "month");
      if (nv) monthNum = parseInt(nv.value, 10);
    }
    return {
      yearName: get("yearName"),
      month,
      day,
      monthNum,
      dayName: dayName(day),
      text: "农历" + month + dayName(day),
      textEn: "Lunar " + (Number.isFinite(monthNum) ? monthNum : "?") + "/" + day,
    };
  }

  const RAD = Math.PI / 180;
  const sin = (deg) => Math.sin(deg * RAD);

  /** 儒略日（UT）。 */
  const jdOf = (ms) => ms / 86400000 + 2440587.5;
  const msOf = (jd) => (jd - 2440587.5) * 86400000;

  /** 太阳视黄经（度，0..360）。 */
  function sunLongitude(jd) {
    const T = (jd - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C =
      (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) +
      (0.019993 - 0.000101 * T) * sin(2 * M) +
      0.000289 * sin(3 * M);
    const omega = 125.04 - 1934.136 * T;
    const lambda = L0 + C - 0.00569 - 0.00478 * sin(omega);
    return ((lambda % 360) + 360) % 360;
  }

  // 北京时间（UTC+8）下的年月日。
  const CN_OFFSET = 8 * 3600000;
  function cnDate(ms) {
    const d = new Date(ms + CN_OFFSET);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }
  const key = (o) => o.y * 10000 + o.m * 100 + o.d;

  const yearCache = new Map();

  /** 某年（北京时间）的 24 个节气：[{ name, nameEn, y, m, d, ms }]，按时间排序。 */
  function termsOfYear(year) {
    if (yearCache.has(year)) return yearCache.get(year);
    const out = [];
    let prev = sunLongitude(jdOf(Date.UTC(year, 0, 1) - 2 * 86400000));
    for (let jd = jdOf(Date.UTC(year, 0, 1) - 86400000); jd <= jdOf(Date.UTC(year + 1, 0, 1)) + 1; jd += 1) {
      const cur = sunLongitude(jd);
      const a = Math.floor(prev / 15);
      const b = Math.floor(cur / 15);
      if (a !== b) {
        const target = (((b * 15) % 360) + 360) % 360;
        let lo = jd - 1;
        let hi = jd;
        for (let i = 0; i < 48; i++) {
          const mid = (lo + hi) / 2;
          const diff = ((sunLongitude(mid) - target + 540) % 360) - 180;
          if (diff >= 0) hi = mid;
          else lo = mid;
        }
        const ms = msOf(hi);
        const at = cnDate(ms);
        const idx = Math.round(target / 15) % 24;
        out.push({ name: TERM_NAMES[idx], nameEn: TERM_NAMES_EN[idx], ms, y: at.y, m: at.m, d: at.d });
      }
      prev = cur;
    }
    out.sort((p, q) => p.ms - q.ms);
    yearCache.set(year, out);
    return out;
  }

  /** 当天的节气名（当天是节气才有），以及下一个节气 { name, m, d, days }。 */
  function terms(date) {
    const today = cnDate(date.getTime());
    const all = termsOfYear(today.y).concat(termsOfYear(today.y + 1));
    const k = key(today);
    const now = termsOfYear(today.y).find((t) => key(t) === k) || null;
    const next = all.find((t) => key(t) > k) || null;
    let days = null;
    if (next) {
      const a = Date.UTC(today.y, today.m - 1, today.d);
      const b = Date.UTC(next.y, next.m - 1, next.d);
      days = Math.round((b - a) / 86400000);
    }
    return { today: now, next, days };
  }

  const api = { lunar, terms, termsOfYear, dayName, TERM_NAMES, TERM_NAMES_EN };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PecoLunar = api;
})(typeof window !== "undefined" ? window : globalThis);
