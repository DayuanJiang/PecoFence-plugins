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

  // 常见公历节日（月-日 → [中文, 英文]）
  const SOLAR_FEST = {
    "1-1": ["元旦", "New Year"],
    "2-14": ["情人节", "Valentine's"],
    "3-8": ["妇女节", "Women's Day"],
    "5-1": ["劳动节", "Labor Day"],
    "5-4": ["青年节", "Youth Day"],
    "6-1": ["儿童节", "Children's Day"],
    "7-1": ["建党节", "CPC Day"],
    "8-1": ["建军节", "Army Day"],
    "9-10": ["教师节", "Teachers' Day"],
    "10-1": ["国庆节", "National Day"],
    "12-25": ["圣诞节", "Christmas"],
  };
  // 常见农历节日（农历月序号-日 → [中文, 英文]）
  const LUNAR_FEST = {
    "1-1": ["春节", "Spring Fest"],
    "1-15": ["元宵", "Lantern Fest"],
    "2-2": ["龙抬头", "Longtaitou"],
    "5-5": ["端午", "Dragon Boat"],
    "7-7": ["七夕", "Qixi"],
    "7-15": ["中元", "Ghost Fest"],
    "8-15": ["中秋", "Mid-Autumn"],
    "9-9": ["重阳", "Double 9th"],
    "12-8": ["腊八", "Laba"],
    "12-23": ["小年", "Little NY"],
  };
  const ZODIAC_BRANCH = "子丑寅卯辰巳午未申酉戌亥";
  const ZODIAC_ZH = ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"];
  const ZODIAC_EN = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
  const CONSTELLATIONS = [
    [120, "摩羯座", "Capricorn"], [219, "水瓶座", "Aquarius"], [321, "双鱼座", "Pisces"],
    [420, "白羊座", "Aries"], [521, "金牛座", "Taurus"], [622, "双子座", "Gemini"],
    [723, "巨蟹座", "Cancer"], [823, "狮子座", "Leo"], [923, "处女座", "Virgo"],
    [1024, "天秤座", "Libra"], [1123, "天蝎座", "Scorpio"], [1222, "射手座", "Sagittarius"],
  ];

  /** 返回当天所有命中的常见节日数组（支持公历与农历节日重叠日）。 */
  function festivals(date, lu) {
    const out = [];
    const m = date.getMonth() + 1;
    const d = date.getDate();
    const sk = m + "-" + d;
    if (SOLAR_FEST[sk]) out.push({ name: SOLAR_FEST[sk][0], nameEn: SOLAR_FEST[sk][1], kind: "solar" });
    if (m === 5 && date.getDay() === 0 && d >= 8 && d <= 14) {
      out.push({ name: "母亲节", nameEn: "Mother's Day", kind: "solar" });
    }
    if (m === 6 && date.getDay() === 0 && d >= 15 && d <= 21) {
      out.push({ name: "父亲节", nameEn: "Father's Day", kind: "solar" });
    }
    const info = lu || lunar(date);
    if (info && !/闰/.test(info.month || "") && Number.isFinite(info.monthNum)) {
      const lk = info.monthNum + "-" + info.day;
      if (LUNAR_FEST[lk]) out.push({ name: LUNAR_FEST[lk][0], nameEn: LUNAR_FEST[lk][1], kind: "lunar" });
      if (info.monthNum === 12 && info.day >= 29) {
        const next = lunar(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));
        if (next && !/闰/.test(next.month || "") && next.monthNum === 1 && next.day === 1) {
          out.push({ name: "除夕", nameEn: "NY Eve", kind: "lunar" });
        }
      }
    }
    return out;
  }

  /** 当天主节日（优先返回第一个命中项）；非节日返回 null。 */
  function festival(date, lu) {
    const list = festivals(date, lu);
    return list.length ? list[0] : null;
  }

  /** 从农历干支年（如「丙午」）推导生肖。 */
  function zodiac(yearName) {
    const s = String(yearName || "");
    for (let i = 0; i < s.length; i++) {
      const idx = ZODIAC_BRANCH.indexOf(s[i]);
      if (idx >= 0) return { zh: ZODIAC_ZH[idx], en: ZODIAC_EN[idx] };
    }
    return null;
  }

  /** 公历星座。 */
  function constellation(date) {
    const md = (date.getMonth() + 1) * 100 + date.getDate();
    for (let i = 0; i < CONSTELLATIONS.length; i++) {
      if (md < CONSTELLATIONS[i][0]) return { zh: CONSTELLATIONS[i][1], en: CONSTELLATIONS[i][2] };
    }
    return { zh: CONSTELLATIONS[0][1], en: CONSTELLATIONS[0][2] };
  }

  /** ISO 周数（1..53）。 */
  function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  const api = {
    lunar, terms, termsOfYear, festival, festivals, zodiac, constellation, isoWeek,
    dayName, TERM_NAMES, TERM_NAMES_EN,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PecoLunar = api;
})(typeof window !== "undefined" ? window : globalThis);
