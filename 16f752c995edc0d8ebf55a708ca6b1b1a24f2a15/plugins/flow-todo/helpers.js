// Peco Flow Todo — constants, settings, colour parsing, date & recurrence engine.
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

// Fluent glyphs (Segoe Fluent Icons / Segoe MDL2 Assets).
const G = {
  check: "\uE73E", dot: "\uE915",
  add: "\uE710", refresh: "\uE72C", clock: "\uE121", recent: "\uE823",
  image: "\uEB9F", delete: "\uE74D", clear: "\uE894", cancel: "\uE711",
  back: "\uE72B",
  note: "\uE70B",
  chevDown: "\uE70D", chevRight: "\uE76C",
  skip: "\uE893", history: "\uE81C", restore: "\uE7A7",
  // Reminder bell: Ringer (EA8F) / RingerOff (E7ED).
  bell: "\uEA8F", bellOff: "\uE7ED",
  // Favourite star: FavoriteStar (E734) / FavoriteStarFill (E735).
  star: "\uE734", starOn: "\uE735",
  calendar: "\uE787", calWeek: "\uE163", calDay: "\uE8BF", sync: "\uE895",
  sort: "\uE8CB", group: "\uE8A9", filter: "\uE71C", more: "\uE712", menu: "\uE700",
  prioLow: "\uE946", prioMed: "\uE7BA", prioHigh: "\uE783"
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

function cfg() {
  const s = (typeof pf !== "undefined" && pf.settings) || {};
  return {
    groupBy: GROUPS.indexOf(s.groupBy) >= 0 ? s.groupBy : "none",
    sortBy: SORTS.indexOf(s.sortBy) >= 0 ? s.sortBy : "manual",
    hideDone: s.hideDone === true,
    doneSort: ["keep", "bottom", "bottomRecent", "bottomOldest"].indexOf(s.doneSort) >= 0
      ? s.doneSort
      : (s.doneAtBottom === false ? "keep" : "bottom"),
    doneAtBottom: (["keep", "bottom", "bottomRecent", "bottomOldest"].indexOf(s.doneSort) >= 0
      ? s.doneSort !== "keep"
      : s.doneAtBottom !== false),
    showDue: s.dueStyle !== "off",
    showImages: s.showImages !== false,
    showProgress: s.showProgress !== false,
    showCaption: s.showCaption !== false,
    confirmDelete: s.confirmDelete !== false,
    defaultPriority: PRIORITIES.indexOf(s.defaultPriority) >= 0 ? s.defaultPriority : "none",
    defaultRepeat: REPEATS.indexOf(s.defaultRepeat) >= 0 ? s.defaultRepeat : "none",
    remindBefore: s.remindBefore === undefined ? "15" : String(s.remindBefore),
    dateStyle: s.dueStyle === "md" ? "md" : "rel",
    notifySound: s.notifySound === true,
    overdueDaily: s.overdue !== "off",
    overdueEvery: s.overdue === undefined ? 24 : Math.max(0, Number(s.overdue) || 0),
    autoCompleteParent: s.doneLink === "auto",
    maxVisible: 200,
    popupTheme: ["dark", "light"].indexOf(s.popupTheme) >= 0 ? s.popupTheme : "auto"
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
    // Inline code first so markers inside backticks stay literal.
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => {
      const i = codes.length;
      codes.push('<code class="md-code">' + c + "</code>");
      return "\u0000IC" + i + "\u0000";
    });
    // Links: allow only safe protocols.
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

function nextOccurrence(item) {
  const mode = item.repeatMode || "none";
  if (mode === "none") return 0;
  const now = Date.now();
  const cur = item.due > 0 ? item.due : now;
  const tm = timeMs(item.time);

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
    let next = dayStart(cur);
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
    let next = Math.max(dayStart(cur), dayStart(now));
    for (let i = 0; i < 8; i++) {
      const d = new Date(next);
      if (days.indexOf(d.getDay()) >= 0 && next + tm > now) return next;
      next = addDays(next, 1);
    }
    return addDays(dayStart(now), 7);
  }

  if (mode === "monthly") {
    const md = Math.max(1, Math.min(31, item.monthDay || 1));
    let next = dayStart(cur);
    const dn = new Date(now);
    const sn = new Date(next);
    const monthsBehind = (dn.getFullYear() - sn.getFullYear()) * 12 + (dn.getMonth() - sn.getMonth());
    if (monthsBehind > 1) next = addMonths(next, monthsBehind - 1);
    for (let i = 0; i < 14; i++) {
      const d = new Date(next);
      const target = new Date(d.getFullYear(), d.getMonth(), 1);
      target.setDate(Math.min(md, new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()));
      const t0 = target.getTime();
      if (t0 + tm > now && t0 >= dayStart(cur)) return t0;
      next = addMonths(next, 1);
    }
    return next;
  }

  if (mode === "yearly") {
    const mo = Math.max(1, Math.min(12, item.yearMonth || 1));
    const dy = Math.max(1, Math.min(31, item.yearDay || 1));
    let next = dayStart(cur);
    const yearsBehind = new Date(now).getFullYear() - new Date(next).getFullYear();
    if (yearsBehind > 1) next = addYears(next, yearsBehind - 1);
    for (let i = 0; i < 4; i++) {
      const d = new Date(next);
      const target = new Date(d.getFullYear(), mo - 1, 1);
      target.setDate(Math.min(dy, new Date(target.getFullYear(), mo, 0).getDate()));
      const t0 = target.getTime();
      if (t0 + tm > now && t0 >= dayStart(cur)) return t0;
      next = addYears(next, 1);
    }
    return next;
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
  const moment = dueMoment(item);
  if (now >= moment + DAY) return "overdue";
  if (now >= moment) return "due";
  const lead = leadMinutes(item, c);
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
  if (style === "md") return (d.getMonth() + 1) + "/" + d.getDate();
  const base = Number.isFinite(todayStartMs) ? todayStartMs : todayMs();
  const diff = Math.round((dayStart(ms) - base) / DAY);
  if (diff === 0) return t.today;
  if (diff === 1) return t.tomorrow;
  if (diff === 7) return t.week;
  return (d.getMonth() + 1) + "/" + d.getDate();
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
