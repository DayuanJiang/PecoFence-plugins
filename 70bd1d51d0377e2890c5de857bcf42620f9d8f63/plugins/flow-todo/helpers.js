// Peco Flow Todo — constants, built-in preferences, colour parsing, date & recurrence engine.
"use strict";

const MAX_ITEMS = 400;
const MAX_TEXT = 240;
const MAX_NOTE = 2000;
const MAX_TAG = 24;
const MAX_TAGS = 8;
const MAX_FILTER = 64;
const MAX_ROW_TAGS = 2;
const DAY = 86400000;
const PRIORITIES = ["none", "low", "med", "high"];
const REPEATS = ["none", "daily", "weekly", "monthly", "yearly", "custom"];
const REPEAT_MODES = ["daily", "weekly", "monthly", "yearly", "interval"];
const INTERVAL_UNITS = ["day", "hour"];
const END_MODES = ["never", "count", "date", "both"];
const MODES = ["all", "today", "week", "open", "done"];
const SORTS = ["manual", "priority", "due", "created"];
const GROUPS = ["none", "tag", "priority", "due"];
const DONE_SORTS = ["keep", "bottom", "bottomRecent", "bottomOldest"];
const DUE_STYLES = ["off", "rel", "md"];
const DONE_LINKS = ["off", "auto", "both"];
const REMIND_BEFORE_OPTS = ["off", "0", "5", "15", "60", "1440"];
const OVERDUE_OPTS = ["off", "1", "6", "24"];
const THEME_OPTS = ["auto", "dark", "light"];
const DENSITY_OPTS = ["comfortable", "compact"];
const ARCHIVE_DAYS_OPTS = [0, 1, 3, 7, 30];

// Fluent glyphs (Segoe Fluent Icons / Segoe MDL2 Assets).
const G = {
  check: "\uE73E", dot: "\uE915",
  add: "\uE710", refresh: "\uE72C", clock: "\uE121", recent: "\uE823",
  image: "\uEB9F", delete: "\uE74D", clear: "\uE894", cancel: "\uE711",
  back: "\uE72B",
  note: "\uE70B",
  chevDown: "\uE70D", chevRight: "\uE76C",
  skip: "\uE893", history: "\uE81C", restore: "\uE7A7",
  bell: "\uEA8F", bellOff: "\uE7ED",
  star: "\uE734", starOn: "\uE735",
  calendar: "\uE787", calWeek: "\uE163", calDay: "\uE8BF", sync: "\uE895",
  sort: "\uE8CB", group: "\uE8A9", filter: "\uE71C", more: "\uE712", menu: "\uE700",
  prioLow: "\uE946", prioMed: "\uE7BA", prioHigh: "\uE783",
  settings: "\uE713", folder: "\uE8B7", edit: "\uE70F", copy: "\uE8C8",
  color: "\uE790", tag: "\uE8EC", reset: "\uE777",
  exportIcon: "\uEDE1", importIcon: "\uE8B5"
};

const PRIO_ICON = { none: "", low: G.prioLow, med: G.prioMed, high: G.prioHigh };
const REP_MODE_ICON = {
  daily: G.clock,
  weekly: G.calendar,
  monthly: G.calWeek,
  yearly: G.calDay,
  interval: G.sync
};
const TAG_COLORS = ["red", "orange", "yellow", "green", "blue", "purple"];
const CARD_COLORS = ["", "amber", "blue", "purple", "green", "red", "teal", "pink", "indigo", "gold"];
const DATA_FILE = "flow-todo.json";
// pf.data.write travels as one postMessage capped at 1 MB by the host.
const MAX_SAVE_BYTES = 950 * 1024;

// All plugin preferences live inside plugin storage (state.prefs), managed via the built-in GUI menu.
const DEFAULT_PREFS = Object.freeze({
  groupBy: "none",
  sortBy: "manual",
  hideDone: false,
  doneSort: "bottom",
  dueStyle: "rel",
  showImages: true,
  showProgress: true,
  showCaption: true,
  defaultPriority: "none",
  defaultRepeat: "none",
  remindBefore: "15",
  doneLink: "auto",
  confirmDelete: true,
  notifySound: false,
  overdue: "24",
  popupTheme: "auto",
  density: "comfortable"
});

function sanitizePrefs(src, legacyFallback) {
  const base = (src && typeof src === "object")
    ? src
    : ((legacyFallback && typeof legacyFallback === "object") ? legacyFallback : {});
  const pick = (arr, val, def) => (arr.indexOf(val) >= 0 ? val : def);
  const doneSort = DONE_SORTS.indexOf(base.doneSort) >= 0
    ? base.doneSort
    : (base.doneAtBottom === false ? "keep" : DEFAULT_PREFS.doneSort);
  const remindBeforeRaw = base.remindBefore === undefined || base.remindBefore === null
    ? DEFAULT_PREFS.remindBefore
    : String(base.remindBefore);
  const overdueRaw = base.overdue === undefined || base.overdue === null
    ? DEFAULT_PREFS.overdue
    : String(base.overdue);
  return {
    groupBy: pick(GROUPS, base.groupBy, DEFAULT_PREFS.groupBy),
    sortBy: pick(SORTS, base.sortBy, DEFAULT_PREFS.sortBy),
    hideDone: base.hideDone === true,
    doneSort,
    dueStyle: pick(DUE_STYLES, base.dueStyle, DEFAULT_PREFS.dueStyle),
    showImages: base.showImages !== false,
    showProgress: base.showProgress !== false,
    showCaption: base.showCaption !== false,
    defaultPriority: pick(PRIORITIES, base.defaultPriority, DEFAULT_PREFS.defaultPriority),
    defaultRepeat: pick(REPEATS, base.defaultRepeat, DEFAULT_PREFS.defaultRepeat),
    remindBefore: pick(REMIND_BEFORE_OPTS, remindBeforeRaw, DEFAULT_PREFS.remindBefore),
    doneLink: pick(DONE_LINKS, base.doneLink, DEFAULT_PREFS.doneLink),
    confirmDelete: base.confirmDelete !== false,
    notifySound: base.notifySound === true,
    overdue: pick(OVERDUE_OPTS, overdueRaw, DEFAULT_PREFS.overdue),
    popupTheme: pick(THEME_OPTS, base.popupTheme, DEFAULT_PREFS.popupTheme),
    density: pick(DENSITY_OPTS, base.density, DEFAULT_PREFS.density)
  };
}

let activePrefsProvider = null;
function setPrefsProvider(fn) {
  activePrefsProvider = typeof fn === "function" ? fn : null;
}

function cfg(prefsOverride) {
  const raw = prefsOverride || (activePrefsProvider ? activePrefsProvider() : null);
  const s = raw || DEFAULT_PREFS;
  return {
    groupBy: s.groupBy,
    sortBy: s.sortBy,
    hideDone: s.hideDone === true,
    doneSort: s.doneSort,
    doneAtBottom: s.doneSort !== "keep",
    dueStyle: s.dueStyle,
    showDue: s.dueStyle !== "off",
    dateStyle: s.dueStyle === "md" ? "md" : "rel",
    showImages: s.showImages !== false,
    showProgress: s.showProgress !== false,
    showCaption: s.showCaption !== false,
    confirmDelete: s.confirmDelete !== false,
    defaultPriority: s.defaultPriority,
    defaultRepeat: s.defaultRepeat,
    remindBefore: s.remindBefore,
    notifySound: s.notifySound === true,
    overdue: s.overdue,
    overdueDaily: s.overdue !== "off",
    overdueEvery: s.overdue === "off" ? 0 : Math.max(0, Number(s.overdue) || 0),
    doneLink: s.doneLink,
    autoCompleteParent: s.doneLink === "auto" || s.doneLink === "both",
    cascadeDone: s.doneLink === "both",
    maxVisible: 200,
    popupTheme: s.popupTheme,
    density: s.density
  };
}

// --- text & validation helpers ---
function cleanText(raw, max) {
  return String(raw === undefined || raw === null ? "" : raw).replace(/\s+/g, " ").trim().slice(0, max || MAX_TEXT);
}

// Preserve intentional newlines in task notes while normalizing CRLF.
function cleanNote(raw, max) {
  return String(raw === undefined || raw === null ? "" : raw)
    .replace(/\r\n?/g, "\n")
    .trim()
    .slice(0, max || MAX_NOTE);
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Lightweight, XSS-safe Markdown renderer for task notes and hover cards.
function renderMarkdown(src) {
  if (!src) return "";
  const codeBlocks = [];
  let text = String(src).replace(/\r\n?/g, "\n");
  text = text.replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push('<pre class="md-pre"><code>' + escapeHtml(code.replace(/\n$/, "")) + "</code></pre>");
    return "\u0000CODE" + idx + "\u0000";
  });

  const inline = line => {
    let s = escapeHtml(line);
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => {
      const i = codes.length;
      codes.push('<code class="md-code">' + c + "</code>");
      return "\u0000IC" + i + "\u0000";
    });
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, '<a class="md-link" href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/\u0000IC(\d+)\u0000/g, (_, i) => codes[Number(i)] || "");
    return s;
  };

  const lines = text.split("\n");
  const out = [];
  let inList = false;
  let inOl = false;
  const closeLists = () => {
    if (inList) { out.push("</ul>"); inList = false; }
    if (inOl) { out.push("</ol>"); inOl = false; }
  };

  for (const raw of lines) {
    const cb = /^\u0000CODE(\d+)\u0000$/.exec(raw.trim());
    if (cb) {
      closeLists();
      out.push(codeBlocks[Number(cb[1])] || "");
      continue;
    }
    if (!raw.trim()) {
      closeLists();
      continue;
    }
    if (/^\s*---+\s*$/.test(raw)) {
      closeLists();
      out.push('<hr class="md-hr">');
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(raw);
    if (h) {
      closeLists();
      const lvl = h[1].length;
      out.push('<div class="md-h' + lvl + '">' + inline(h[2]) + "</div>");
      continue;
    }
    const q = /^>\s?(.*)$/.exec(raw);
    if (q) {
      closeLists();
      out.push('<blockquote class="md-quote">' + inline(q[1]) + "</blockquote>");
      continue;
    }
    const taskLi = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(raw);
    if (taskLi) {
      closeLists();
      const checked = taskLi[1].toLowerCase() === "x";
      out.push(
        '<div class="md-task' + (checked ? " done" : "") + '">' +
        '<span class="md-chk">' + (checked ? "✓" : "") + "</span>" +
        '<span class="md-task-txt">' + inline(taskLi[2]) + "</span></div>"
      );
      continue;
    }
    const ul = /^\s*[-*]\s+(.*)$/.exec(raw);
    if (ul) {
      if (inOl) { out.push("</ol>"); inOl = false; }
      if (!inList) { out.push('<ul class="md-list">'); inList = true; }
      out.push("<li>" + inline(ul[1]) + "</li>");
      continue;
    }
    const ol = /^\s*\d+\.\s+(.*)$/.exec(raw);
    if (ol) {
      if (inList) { out.push("</ul>"); inList = false; }
      if (!inOl) { out.push('<ol class="md-list">'); inOl = true; }
      out.push("<li>" + inline(ol[1]) + "</li>");
      continue;
    }
    closeLists();
    out.push('<p class="md-p">' + inline(raw) + "</p>");
  }
  closeLists();
  return out.join("");
}

function validName(s) {
  return /^[A-Za-z0-9._-]{1,64}$/.test(String(s || "")) && String(s || "").charAt(0) !== ".";
}

function byteLen(s) {
  return typeof TextEncoder !== "undefined" ? new TextEncoder().encode(s).length : s.length;
}

function parseClock(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "").trim());
  if (!m) return "";
  const h = +m[1];
  const mi = +m[2];
  if (h > 23 || mi > 59) return "";
  return pad2(h) + ":" + m[2];
}

// --- date & recurrence helpers ---
function pad2(n) { return n < 10 ? "0" + n : String(n); }

// Format a timestamp as local YYYY-MM-DD (avoids UTC drift from toISOString()).
function formatDateInput(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

function dayStart(ms) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function todayMs() { return dayStart(Date.now()); }

function addDays(ms, n) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
}

function addMonths(ms, n) {
  const d = new Date(ms);
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return target.getTime();
}

function addYears(ms, n) {
  const d = new Date(ms);
  const target = new Date(d.getFullYear() + n, d.getMonth(), 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return target.getTime();
}

function timeMs(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(time || ""));
  if (!m) return 23 * 3600000 + 59 * 60000;
  return Math.min(23, +m[1]) * 3600000 + Math.min(59, +m[2]) * 60000;
}

function dueMoment(item) {
  if (!item.due) return 0;
  if (item.repeatMode === "interval" && item.intervalUnit === "hour") return item.due;
  return dayStart(item.due) + timeMs(item.time);
}

function isHourly(item) {
  return item.repeatMode === "interval" && item.intervalUnit === "hour";
}

// Compute the next occurrence strictly after the current due date (when set) and in the future.
function nextOccurrence(item) {
  const mode = item.repeatMode || "none";
  if (mode === "none") return 0;
  const now = Date.now();
  const hasDue = item.due > 0;
  const cur = hasDue ? item.due : now;
  const tm = timeMs(item.time);
  const minDay = hasDue ? addDays(dayStart(cur), 1) : dayStart(now);

  if (mode === "interval") {
    const n = Math.max(1, item.intervalN || 1);
    if (item.intervalUnit === "hour") {
      return Math.max(cur, now) + n * 3600000;
    }
    let next = addDays(dayStart(cur), n);
    if (next + tm <= now) {
      const missed = Math.floor((now - tm - next) / DAY / n) + 1;
      next = addDays(next, missed * n);
    }
    return next;
  }

  if (mode === "daily") {
    let next = minDay;
    if (next + tm <= now) {
      const missed = Math.floor((now - tm - next) / DAY) + 1;
      next = addDays(next, missed);
    }
    return next;
  }

  if (mode === "weekly") {
    const days = item.weekdays && item.weekdays.length
      ? item.weekdays.slice().sort((a, b) => a - b)
      : [new Date(cur).getDay()];
    let next = Math.max(minDay, dayStart(now));
    for (let i = 0; i < 14; i++) {
      const d = new Date(next);
      if (days.indexOf(d.getDay()) >= 0 && next + tm > now) return next;
      next = addDays(next, 1);
    }
    return addDays(Math.max(minDay, dayStart(now)), 7);
  }

  if (mode === "monthly") {
    const md = Math.max(1, Math.min(31, item.monthDay || 1));
    let next = Math.max(minDay, dayStart(now));
    const startD = new Date(next);
    next = new Date(startD.getFullYear(), startD.getMonth(), 1).getTime();
    for (let i = 0; i < 14; i++) {
      const d = new Date(next);
      const target = new Date(d.getFullYear(), d.getMonth(), 1);
      target.setDate(Math.min(md, new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()));
      const t0 = target.getTime();
      if (t0 >= minDay && t0 + tm > now) return t0;
      next = addMonths(next, 1);
    }
    return next;
  }

  if (mode === "yearly") {
    const mo = Math.max(1, Math.min(12, item.yearMonth || 1));
    const dy = Math.max(1, Math.min(31, item.yearDay || 1));
    const baseYear = new Date(Math.max(minDay, dayStart(now))).getFullYear();
    for (let i = 0; i < 5; i++) {
      const yr = baseYear + i;
      const target = new Date(yr, mo - 1, 1);
      target.setDate(Math.min(dy, new Date(yr, mo, 0).getDate()));
      const t0 = target.getTime();
      if (t0 >= minDay && t0 + tm > now) return t0;
    }
    return addYears(Math.max(minDay, dayStart(now)), 1);
  }
  return 0;
}

function repeatStopped(item) {
  if (item.repeatEnded) return true;
  if (!item.repeatMode || item.repeatMode === "none") return false;
  const byCount = (item.endMode === "count" || item.endMode === "both") && item.cycles >= item.endCount;
  const byDate = (item.endMode === "date" || item.endMode === "both") && item.endDate > 0 && Date.now() >= item.endDate;
  return byCount || byDate;
}

function leadMinutes(item, c) {
  let v = item.remindBefore === -2 ? (c.remindBefore === "off" ? -1 : (Number(c.remindBefore) || 0)) : item.remindBefore;
  if (v === -3) {
    const mode = item.repeatMode || "none";
    if (mode === "daily") v = 1440;
    else if (mode === "weekly") v = 7 * 1440;
    else if (mode === "monthly") {
      const dm = dueMoment(item);
      const prev = addMonths(dm, -1) + (dm - dayStart(dm));
      v = Math.max(1, Math.round((dm - prev) / 60000));
    } else if (mode === "yearly") v = 365 * 1440;
    else if (mode === "interval") v = (item.intervalUnit === "hour" ? 60 : 1440) * Math.max(1, item.intervalN || 1);
    else v = 1440;
  }
  return v < 0 ? -1 : v;
}

function overdueHours(item, c) {
  const v = item.overdueEvery === -1 ? c.overdueEvery : item.overdueEvery;
  return v < 0 ? 0 : v;
}

function taskStatus(item, c, nowMs) {
  if (item.done) return "done";
  if (item.repeatEnded) return "paused";
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  if (item.snoozeUntil > now) return "paused";
  if (!item.due) return "waiting";
  const lead = leadMinutes(item, c);
  const hourly = isHourly(item);
  const hasClock = !!item.time || hourly;
  if (!hasClock) {
    const today = dayStart(now);
    const dueDay = dayStart(item.due);
    if (today > dueDay) return "overdue";
    if (today === dueDay) return "due";
    if (lead > 0 && now >= dueDay - lead * 60000) return "soon";
    return "waiting";
  }
  const moment = dueMoment(item);
  if (now >= moment + 3600000 || (!hourly && dayStart(now) > dayStart(moment))) return "overdue";
  if (now >= moment) return "due";
  if (lead >= 0 && now >= moment - lead * 60000) return "soon";
  return "waiting";
}

function repeatBadge(item) {
  const m = item.repeatMode;
  const wd = x => pickLang(WEEKDAYS[x]);
  if (m === "daily") return t.unitDay;
  if (m === "weekly") {
    const ds = (item.weekdays || []).slice().sort((a, b) => a - b).map(wd).join("");
    return ds || t.unitDay;
  }
  if (m === "monthly") return item.monthDay + t.unitDay;
  if (m === "yearly") return item.yearMonth + "/" + item.yearDay;
  if (m === "interval") return item.intervalN + (item.intervalUnit === "hour" ? "h" : t.unitDay);
  return "";
}

function dueLabel(ms, style, todayStartMs) {
  const d = new Date(ms);
  const base = Number.isFinite(todayStartMs) ? todayStartMs : todayMs();
  const baseYear = new Date(base).getFullYear();
  const mdStr = (d.getFullYear() !== baseYear ? (d.getFullYear() + "/") : "") + (d.getMonth() + 1) + "/" + d.getDate();
  if (style === "md") return mdStr;
  const diff = Math.round((dayStart(ms) - base) / DAY);
  if (diff === -1) return t.yesterday;
  if (diff === 0) return t.today;
  if (diff === 1) return t.tomorrow;
  if (diff === 7) return t.week;
  return mdStr;
}

function tagColor(tag) {
  let h = 0;
  const s = String(tag || "");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return TAG_COLORS[h % TAG_COLORS.length];
}

function imageMimeFromName(name) {
  const m = /\.([a-z0-9]+)$/i.exec(String(name || ""));
  const ext = m ? m[1].toLowerCase() : "png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  if (ext === "bmp") return "image/bmp";
  return "image/png";
}

function isImageFileName(name) {
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(String(name || ""));
}

// Downscale a dropped image data URL via offscreen canvas so previews stay compact inside pf.data.
function compressImageDataUrl(dataUrl, maxDim, quality) {
  maxDim = maxDim || 640;
  quality = quality || 0.78;
  return new Promise(resolve => {
    if (typeof Image === "undefined" || typeof document === "undefined") { resolve(dataUrl); return; }
    if (dataUrl.indexOf("data:image/gif") === 0) { resolve(dataUrl); return; }
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) { resolve(dataUrl); return; }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const nw = Math.max(1, Math.round(w * scale));
        const nh = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = nw;
        canvas.height = nh;
        const ctx = canvas.getContext("2d");
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(img, 0, 0, nw, nh);
        const out = canvas.toDataURL("image/webp", quality);
        if (out && out.indexOf("data:image/webp") === 0 && out.length < dataUrl.length) {
          resolve(out);
          return;
        }
        const jpg = canvas.toDataURL("image/jpeg", quality);
        resolve(jpg && jpg.length < dataUrl.length ? jpg : dataUrl);
      } catch (e) {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
