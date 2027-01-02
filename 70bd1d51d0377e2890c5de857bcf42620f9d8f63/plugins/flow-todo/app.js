// Peco Flow Todo — state, storage, built-in settings GUI, reminder engine, DOM rendering & events.
// Runs in WebView2 at pecofence-plugin://flow-todo/. All state & preferences live in pf.data (JSON)
// with large images in the plugin data folder. No network.
// Requires i18n.js and helpers.js loaded before this script.
"use strict";

let t = texts();

// --- state ---
function freshView(prefs) {
  const c = cfg(prefs);
  return { mode: "all", dateMode: "all", doneMode: "all", sort: c.sortBy, group: c.groupBy, tagFilter: "", text: "" };
}

let state = {
  v: 6,
  nextId: 1,
  items: [],
  prefs: sanitizePrefs(null),
  view: freshView(DEFAULT_PREFS),
  overdueNoticeDay: "",
  autoArchiveDays: 0
};
setPrefsProvider(() => state.prefs);

let loaded = false;
let expandedId = 0;
let menuField = "";
let menuFromMore = false;
let editing = null;
let confirmDelId = 0;
let filterOpen = false;
let historyOpen = false;
let tagMgrOpen = false;
let tplOpen = false;
let settingsOpen = false;
let settingsTab = "display";
let multiSel = new Set();
let selectedId = 0;
let inlineSubAddId = 0;
let menuAnchor = null;
let menuAnchorEl = null;
let menuCloseTimer = null;
let lastPopId = 0;
let lastPopField = "";
let lastPopFromMore = false;
let dragId = 0;
let filterComposing = false;
let hoverTimer = null;
let hoverTaskId = 0;
let lastAddedId = 0;
let lastExpandedParentId = 0;
let animateListSwap = false;
let prevEmptyKey = "";
let qbRefs = null;
let panelClearTimer = null;
let lastPanelKind = "";
let lastSettingsTab = "";

let saveQueue = Promise.resolve();
let saveTimer = null;
let saveWarned = false;
let reminderTimer = null;
let toastTimer = null;
let pendingDelete = null;
let titleClickTimer = null;
let filterTimer = null;
let pendingDoneTimers = new Map();
let reminderPrimed = false;

function clearTitleClickTimer() {
  if (titleClickTimer) {
    clearTimeout(titleClickTimer);
    titleClickTimer = null;
  }
}

function clearPendingDone(id) {
  const pending = pendingDoneTimers.get(id);
  if (!pending) return;
  if (pending.exit) clearTimeout(pending.exit);
  if (pending.done) clearTimeout(pending.done);
  pendingDoneTimers.delete(id);
}

function closeSidePanels() {
  historyOpen = false;
  tplOpen = false;
  tagMgrOpen = false;
  settingsOpen = false;
}

function setPref(key, value) {
  const next = Object.assign({}, state.prefs, { [key]: value });
  state.prefs = sanitizePrefs(next);
  if (key === "sortBy") state.view.sort = state.prefs.sortBy;
  if (key === "groupBy") state.view.group = state.prefs.groupBy;
  save();
  render();
}

function resetPrefs() {
  state.prefs = sanitizePrefs(null);
  state.view.sort = state.prefs.sortBy;
  state.view.group = state.prefs.groupBy;
  state.autoArchiveDays = 0;
  save();
  render();
  toast(t.setResetDone);
}

function sanitizeItem(src, used, counters) {
  if (!src || typeof src !== "object") return null;
  const text = cleanText(src.text, MAX_TEXT);
  if (!text) return null;
  const id = Number.isInteger(src.id) && src.id > 0 && !used.has(src.id) ? src.id : counters.nextId++;
  used.add(id);
  if (id >= counters.nextId) counters.nextId = id + 1;

  const tags = [];
  if (Array.isArray(src.tags)) {
    for (const x of src.tags) {
      const tag = cleanText(x, MAX_TAG);
      if (tag && tags.length < MAX_TAGS && tags.indexOf(tag) < 0) tags.push(tag);
    }
  }
  const images = [];
  if (Array.isArray(src.images)) {
    for (const x of src.images) {
      const s = String(x || "");
      if ((s.indexOf("data:image/") === 0 || s.indexOf("file:") === 0) && images.indexOf(s) < 0) images.push(s);
    }
  }

  const due0 = Number.isFinite(src.due) && src.due > 0 ? Number(src.due) : 0;
  const date0 = due0 ? new Date(due0) : new Date();
  const oldRepeat = REPEATS.indexOf(src.repeat) >= 0 ? src.repeat : "none";
  const modeMap = { daily: "daily", weekly: "weekly", monthly: "monthly", yearly: "yearly", custom: "interval" };
  const repeatMode = REPEAT_MODES.indexOf(src.repeatMode) >= 0
    ? src.repeatMode
    : (oldRepeat !== "none" ? modeMap[oldRepeat] : "none");
  const weekdays = Array.isArray(src.weekdays)
    ? src.weekdays.filter(x => Number.isInteger(x) && x >= 0 && x <= 6).slice(0, 7)
    : (repeatMode === "weekly" && due0 ? [date0.getDay()] : []);
  const monthDay = Number.isInteger(src.monthDay) && src.monthDay >= 1 && src.monthDay <= 31
    ? src.monthDay : (due0 ? date0.getDate() : 1);
  const yearMonth = Number.isInteger(src.yearMonth) && src.yearMonth >= 1 && src.yearMonth <= 12
    ? src.yearMonth : (due0 ? date0.getMonth() + 1 : 1);
  const yearDay = Number.isInteger(src.yearDay) && src.yearDay >= 1 && src.yearDay <= 31
    ? src.yearDay : (due0 ? date0.getDate() : 1);
  const intervalUnit = INTERVAL_UNITS.indexOf(src.intervalUnit) >= 0 ? src.intervalUnit : "day";
  const intervalN = Math.max(1, Math.min(999, Number.isInteger(src.intervalN) ? src.intervalN : (Number.isInteger(src.every) ? src.every : 1)));
  const endMode = END_MODES.indexOf(src.endMode) >= 0 ? src.endMode : "never";
  const endCount = Math.max(1, Math.min(9999, Number.isInteger(src.endCount) && src.endCount > 0 ? src.endCount : 10));
  const endDateSrc = Number.isFinite(src.endDate) && src.endDate > 0 ? Number(src.endDate) : 0;
  const remindBefore = Number.isFinite(src.remindBefore) ? Math.max(-3, Math.min(10080, Number(src.remindBefore))) : -2;
  const overdueEvery = Number.isFinite(src.overdueEvery) ? Math.max(-1, Math.min(720, Number(src.overdueEvery))) : -1;
  const progress = (Number.isFinite(src.progress) && Number(src.progress) >= 0) ? Math.max(0, Math.min(100, Number(src.progress))) : -1;

  return {
    id, text, done: src.done === true, starred: src.starred === true,
    priority: PRIORITIES.indexOf(src.priority) >= 0 ? src.priority : "none",
    tags, due: due0,
    time: parseClock(src.time),
    repeatMode, repeat: oldRepeat,
    every: Math.max(1, Math.min(365, Number.isInteger(src.every) ? src.every : 1)),
    weekdays, monthDay, yearMonth, yearDay, intervalUnit, intervalN,
    endMode, endCount, endDate: endDateSrc,
    remindBefore, overdueEvery, progress,
    remindAt: Number.isFinite(src.remindAt) && src.remindAt > 0 ? Math.round(Number(src.remindAt)) : 0,
    remindAtNotified: src.remindAtNotified === true,
    repeatEnded: src.repeatEnded === true,
    parent: Number.isInteger(src.parent) && src.parent > 0 && src.parent !== id ? src.parent : 0,
    note: cleanNote(src.note, MAX_NOTE),
    bgColor: CARD_COLORS.indexOf(src.bgColor) >= 0 ? src.bgColor : "",
    archived: src.archived === true,
    images, collapsed: src.collapsed === true,
    created: Number.isFinite(src.created) && src.created > 0 ? Number(src.created) : Date.now(),
    doneAt: Number.isFinite(src.doneAt) && src.doneAt > 0 ? Number(src.doneAt) : 0,
    autoDone: src.autoDone === true,
    cycles: Number.isInteger(src.cycles) && src.cycles >= 0 ? src.cycles : 0,
    notified: src.notified === true,
    dueNotified: src.dueNotified === true,
    overdueDay: Number.isFinite(src.overdueDay) && src.overdueDay > 0 ? Number(src.overdueDay) : 0,
    overdueAt: Number.isFinite(src.overdueAt) && src.overdueAt > 0 ? Number(src.overdueAt) : 0,
    snoozeUntil: Number.isFinite(src.snoozeUntil) && src.snoozeUntil > 0 ? Number(src.snoozeUntil) : 0,
    remindOverride: ["off", "on"].indexOf(src.remindOverride) >= 0 ? src.remindOverride : ""
  };
}

function defaultTemplates() {
  return [
    {
      name: pickLang({ en: "Release checklist", "zh-CN": "发版检查清单", "zh-TW": "發版檢查清單" }),
      priority: "high",
      tags: [],
      subs: pickLang({
        en: ["Run tests", "Update version & changelog", "Build & smoke test", "Publish release"],
        "zh-CN": ["跑通测试", "更新版本号与日志", "构建并冒烟测试", "正式发布"],
        "zh-TW": ["跑通測試", "更新版本號與日誌", "建置並冒煙測試", "正式發布"]
      })
    },
    {
      name: pickLang({ en: "Daily review", "zh-CN": "每日复盘", "zh-TW": "每日復盤" }),
      priority: "med",
      tags: [],
      subs: pickLang({
        en: ["Check completed tasks", "Move unfinished to tomorrow", "Plan top 3 priorities"],
        "zh-CN": ["回顾今日已完成", "整理未完成顺延项", "确定明日 Top 3 重点"],
        "zh-TW": ["回顧今日已完成", "整理未完成順延項", "確定明日 Top 3 重點"]
      })
    }
  ];
}

function sanitizeTemplates(raw) {
  if (!Array.isArray(raw)) return defaultTemplates();
  const out = [];
  for (const tp of raw.slice(0, 20)) {
    if (!tp || typeof tp !== "object") continue;
    const name = cleanText(tp.name, MAX_TEXT);
    if (!name) continue;
    const priority = PRIORITIES.indexOf(tp.priority) >= 0 ? tp.priority : "none";
    const tags = Array.isArray(tp.tags) ? tp.tags.map(x => cleanText(x, MAX_TAG)).filter(Boolean).slice(0, MAX_TAGS) : [];
    const subs = Array.isArray(tp.subs) ? tp.subs.map(x => cleanText(x, MAX_TEXT)).filter(Boolean).slice(0, 20) : [];
    out.push({ name, priority, tags, subs });
  }
  return out;
}

function sanitizeState(raw, legacyHostSettings) {
  const prefs = sanitizePrefs(raw && raw.prefs, legacyHostSettings);
  const c = cfg(prefs);
  const used = new Set();
  const counters = { nextId: Number.isInteger(raw && raw.nextId) && raw.nextId > 0 ? raw.nextId : 1 };
  const items = [];
  const source = raw && Array.isArray(raw.items) ? raw.items : [];
  for (const x of source) {
    if (items.length >= MAX_ITEMS) break;
    const item = sanitizeItem(x, used, counters);
    if (item) items.push(item);
  }
  const byId = new Map(items.map(x => [x.id, x]));
  for (const it of items) {
    if (!it.parent) continue;
    const p = byId.get(it.parent);
    if (!p || p.id === it.id || p.parent) it.parent = 0;
  }
  const rv = raw && raw.view && typeof raw.view === "object" ? raw.view : {};
  const legacyMode = MODES.indexOf(rv.mode) >= 0 ? rv.mode : "all";
  const dateMode = ["all", "today", "week"].indexOf(rv.dateMode) >= 0
    ? rv.dateMode
    : (legacyMode === "today" ? "today" : (legacyMode === "week" ? "week" : "all"));
  const doneMode = ["all", "open", "done"].indexOf(rv.doneMode) >= 0
    ? rv.doneMode
    : (legacyMode === "done" ? "done" : (legacyMode === "open" ? "open" : "all"));
  return {
    v: 6,
    nextId: counters.nextId,
    items,
    prefs,
    templates: sanitizeTemplates(raw && raw.templates),
    overdueNoticeDay: typeof (raw && raw.overdueNoticeDay) === "string" ? raw.overdueNoticeDay : "",
    autoArchiveDays: Number.isInteger(raw && raw.autoArchiveDays) && raw.autoArchiveDays >= 0 ? raw.autoArchiveDays : 0,
    view: {
      mode: legacyMode,
      dateMode,
      doneMode,
      sort: SORTS.indexOf(rv.sort) >= 0 ? rv.sort : c.sortBy,
      group: GROUPS.indexOf(rv.group) >= 0 ? rv.group : c.groupBy,
      tagFilter: cleanText(rv.tagFilter, MAX_TAG),
      text: String(rv.text || "").slice(0, MAX_FILTER)
    }
  };
}

function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const payload = JSON.stringify(state);
  if (byteLen(payload) > MAX_SAVE_BYTES) {
    if (!saveWarned) { toast(t.saveTooBig); saveWarned = true; }
    return Promise.resolve();
  }
  saveWarned = false;
  saveQueue = saveQueue.then(() => pf.data.write(DATA_FILE, payload)).catch(err => {
    const msg = err && err.message ? String(err.message) : "";
    toast(msg.toLowerCase().indexOf("size") >= 0 || msg.toLowerCase().indexOf("large") >= 0 ? t.saveTooBig : (t.saveFailed || msg || t.saveTooBig));
  });
  return saveQueue;
}

function save() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushSave();
  }, 60);
  return saveQueue;
}

function load() {
  const legacySettings = (typeof pf !== "undefined" && pf.settings && Object.keys(pf.settings).length)
    ? pf.settings
    : null;
  return pf.data.read(DATA_FILE).then(raw => {
    let parsed = null;
    try { parsed = raw ? JSON.parse(raw) : null; } catch (e) { parsed = null; }
    const migratedPrefs = !(parsed && parsed.prefs) && !!legacySettings;
    state = sanitizeState(parsed, legacySettings);
    loaded = true;
    runAutoArchive(false);
    checkReminders();
    if (migratedPrefs) save();
    render();
  }).catch(() => {
    state = sanitizeState(null, legacySettings);
    loaded = true;
    checkReminders();
    render();
  });
}

const fileUrlCache = new Map();
function revokeFileUrl(name) {
  const url = fileUrlCache.get(name);
  if (url) {
    try { URL.revokeObjectURL(url); } catch (_) {}
    fileUrlCache.delete(name);
  }
}
function loadFileObjectUrl(name) {
  if (!name || !validName(name)) return Promise.resolve(null);
  if (fileUrlCache.has(name)) return Promise.resolve(fileUrlCache.get(name));
  if (!pf.data || typeof pf.data.readBytes !== "function") return Promise.resolve(null);
  return pf.data.readBytes(name).then(b64 => {
    if (!b64) return null;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: imageMimeFromName(name) });
    const url = URL.createObjectURL(blob);
    fileUrlCache.set(name, url);
    return url;
  }).catch(() => null);
}

function cleanupFileRef(ref) {
  if (!ref || ref.indexOf("file:") !== 0) return;
  const name = ref.slice(5);
  if (!validName(name)) return;
  const stillUsed = state.items.some(it => it.images.indexOf(ref) >= 0);
  if (stillUsed) return;
  revokeFileUrl(name);
  if (pf.data && pf.data.remove) {
    pf.data.remove(name).catch(() => {});
  }
}

// --- queries ---
function findItem(id) { return state.items.find(x => x.id === id) || null; }
function childrenOf(id) { return state.items.filter(x => x.parent === id && !x.archived); }
function roots() { return state.items.filter(x => !x.parent && !x.archived); }

function itemProgress(item) {
  if (Number.isFinite(item.progress) && item.progress >= 0) return Math.max(0, Math.min(100, item.progress));
  const kids = childrenOf(item.id);
  if (!kids.length) return -1;
  const done = kids.filter(k => k.done).length;
  return Math.round(done / kids.length * 100);
}

// Count only root/parent tasks in the overall progress. Subtasks never count toward total;
// they only update their parent task's progress bar.
function stats(c, nowMs) {
  c = c || cfg();
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  const today = dayStart(now);
  let total = 0, done = 0, open = 0, overdue = 0, todayOpen = 0, subtasks = 0;
  for (const it of state.items) {
    if (it.archived) continue;
    if (it.parent) { subtasks++; continue; }
    total++;
    if (it.done) done++;
    else {
      open++;
      if (it.due && dayStart(it.due) === today) todayOpen++;
      if (taskStatus(it, c, now) === "overdue") overdue++;
    }
  }
  return { total, done, open, overdue, todayOpen, subtasks };
}

function runAutoArchive(notify) {
  const days = state.autoArchiveDays || 0;
  if (days <= 0) return 0;
  const cutoff = Date.now() - days * DAY;
  let count = 0;
  for (const it of state.items) {
    if (it.archived || it.parent || !it.done || !it.doneAt || it.doneAt > cutoff) continue;
    if (it.repeatMode && it.repeatMode !== "none" && !it.repeatEnded) continue;
    it.archived = true;
    count++;
  }
  const archIds = new Set(state.items.filter(x => x.archived && !x.parent).map(x => x.id));
  for (const it of state.items) {
    if (!it.archived && it.parent && archIds.has(it.parent)) {
      it.archived = true;
    }
  }
  if (count > 0) {
    save();
    if (notify) toast(fmt(t.autoArchived, count));
  }
  return count;
}

function restoreTask(id) {
  const item = findItem(id);
  if (!item) return;
  item.done = false;
  item.doneAt = 0;
  item.archived = false;
  item.autoDone = false;
  if (item.parent) {
    const p = findItem(item.parent);
    if (p && p.archived) p.archived = false;
  } else {
    for (const ch of state.items) {
      if (ch.parent === item.id && ch.archived) ch.archived = false;
    }
  }
  toast(t.restored);
  save();
  render();
}

function allTags() {
  const out = [];
  for (const it of state.items) {
    if (it.archived) continue;
    for (const tag of it.tags) {
      if (out.indexOf(tag) < 0) out.push(tag);
    }
  }
  return out;
}

function matchesSearchAndTag(item, v) {
  if (v.tagFilter && item.tags.indexOf(v.tagFilter) < 0) return false;
  const qRaw = String(v.text || "").trim().toLowerCase();
  if (qRaw) {
    const qNoHash = qRaw.charAt(0) === "#" ? qRaw.slice(1) : qRaw;
    const hitText = item.text.toLowerCase().indexOf(qRaw) >= 0;
    const hitNote = item.note && item.note.toLowerCase().indexOf(qRaw) >= 0;
    const hitTag = qNoHash && item.tags.some(g => g.toLowerCase().indexOf(qNoHash) >= 0);
    if (!hitText && !hitNote && !hitTag) return false;
  }
  return true;
}

function matchesDateAndDone(item, v) {
  const dm = v.dateMode || "all";
  const sm = v.doneMode || "all";
  if (dm === "today") {
    if (!item.due || dayStart(item.due) !== todayMs()) return false;
  } else if (dm === "week") {
    if (!item.due) return false;
    const d0 = dayStart(item.due);
    const t0 = todayMs();
    if (d0 > addDays(t0, 6)) return false;
  }
  if (sm === "open") { if (item.done) return false; }
  else if (sm === "done") { if (!item.done) return false; }
  return true;
}

function matchesFilter(item) {
  const v = state.view;
  return matchesSearchAndTag(item, v) && matchesDateAndDone(item, v);
}

function sortList(list, sortBy) {
  const out = list.slice();
  if (sortBy === "priority") out.sort((a, b) => PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority));
  else if (sortBy === "due") {
    out.sort((a, b) => {
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return dueMoment(a) - dueMoment(b);
    });
  } else if (sortBy === "created") {
    out.sort((a, b) => (b.created || 0) - (a.created || 0) || (b.id - a.id));
  }
  out.sort((a, b) => (b.starred ? 1 : 0) - (a.starred ? 1 : 0));
  const ds = cfg().doneSort || "bottom";
  if (ds !== "keep") {
    out.sort((a, b) => {
      const ad = a.done ? 1 : 0;
      const bd = b.done ? 1 : 0;
      if (ad !== bd) return ad - bd;
      if (ad === 1 && ds === "bottomRecent") return (b.doneAt || 0) - (a.doneAt || 0);
      if (ad === 1 && ds === "bottomOldest") return (a.doneAt || 0) - (b.doneAt || 0);
      return 0;
    });
  }
  return out;
}

function groupMeta(item, groupBy, c) {
  if (groupBy === "priority") {
    const rank = { high: 0, med: 1, low: 2, none: 3 }[item.priority];
    const lbl = ({ none: t.prioNone, low: t.prioLow, med: t.prioMed, high: t.prioHigh })[item.priority];
    return { key: String(rank), title: fmt(t.groupPrio, lbl) };
  }
  if (groupBy === "tag") {
    if (item.tags.length) {
      const meta = tagMeta(item.tags[0]);
      return { key: "0:" + item.tags[0].toLowerCase(), title: fmt(t.groupTag, meta.label) };
    }
    return { key: "1:", title: t.noTag };
  }
  if (groupBy === "due") {
    if (item.due) return { key: "0:" + String(dayStart(item.due)).padStart(15, "0"), title: fmt(t.groupDue, dueLabel(item.due, c.dateStyle)) };
    return { key: "1:", title: t.groupNone };
  }
  return { key: "", title: "" };
}

function groupAndSort(items, groupBy, sortBy, c) {
  const sorted = sortList(items, sortBy);
  if (groupBy === "none") return sorted.map(item => ({ item, group: "" }));
  const bucketMap = new Map();
  for (const item of sorted) {
    const gm = groupMeta(item, groupBy, c);
    if (!bucketMap.has(gm.key)) bucketMap.set(gm.key, { title: gm.title, items: [] });
    bucketMap.get(gm.key).items.push(item);
  }
  const keys = Array.from(bucketMap.keys()).sort();
  const out = [];
  for (const k of keys) {
    const b = bucketMap.get(k);
    for (const item of b.items) out.push({ item, group: b.title });
  }
  return out;
}

// --- mutations ---
function toast(msg, actionLabel, onAction) {
  const n = document.getElementById("toast");
  if (!n) return;
  n.textContent = "";
  const textSpan = document.createElement("span");
  textSpan.className = "toast-msg";
  textSpan.textContent = String(msg || "");
  n.appendChild(textSpan);
  const hasAction = !!(actionLabel && typeof onAction === "function");
  n.classList.toggle("has-action", hasAction);
  if (hasAction) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-btn";
    btn.textContent = actionLabel;
    btn.addEventListener("click", e => {
      e.stopPropagation();
      n.classList.remove("show", "has-action");
      if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
      onAction();
    });
    n.appendChild(btn);
  }
  n.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    n.classList.remove("show", "has-action");
  }, hasAction ? 5200 : 2000);
}

function newTask(fields) {
  const counters = { nextId: state.nextId };
  const item = sanitizeItem(Object.assign({ id: state.nextId, created: Date.now() }, fields), new Set(), counters);
  state.nextId = counters.nextId;
  return item;
}

function addTask(text, parent, opts) {
  const silent = !!(opts && opts.silent);
  if (state.items.length >= MAX_ITEMS) { if (!silent) toast(fmt(t.limit, MAX_ITEMS)); return null; }
  const clean = cleanText(text, MAX_TEXT);
  if (!clean) return null;
  const c = cfg();
  const dm = { daily: "daily", weekly: "weekly", monthly: "monthly", yearly: "yearly", custom: "interval" }[c.defaultRepeat] || "none";
  const now = new Date();
  const item = newTask({
    text: clean,
    priority: c.defaultPriority,
    repeatMode: dm,
    repeat: c.defaultRepeat,
    weekdays: dm === "weekly" ? [now.getDay()] : [],
    monthDay: now.getDate(),
    yearMonth: now.getMonth() + 1,
    yearDay: now.getDate(),
    parent: parent || 0
  });
  state.items.push(item);
  lastAddedId = item.id;
  if (!silent) {
    save();
    render();
  }
  return item;
}

function duplicateTask(id) {
  const src = findItem(id);
  if (!src) return;
  const kids = src.parent ? [] : childrenOf(src.id);
  if (state.items.length + 1 + kids.length > MAX_ITEMS) {
    toast(fmt(t.limit, MAX_ITEMS));
    return;
  }
  const cloneData = JSON.parse(JSON.stringify(src));
  delete cloneData.id;
  cloneData.done = false;
  cloneData.doneAt = 0;
  cloneData.autoDone = false;
  cloneData.created = Date.now();
  cloneData.notified = false;
  cloneData.dueNotified = false;
  cloneData.overdueDay = 0;
  cloneData.overdueAt = 0;
  cloneData.snoozeUntil = 0;
  cloneData.remindAtNotified = false;
  cloneData.cycles = 0;
  cloneData.repeatEnded = false;
  const copy = newTask(cloneData);
  const idx = state.items.indexOf(src);
  state.items.splice(idx >= 0 ? idx + 1 : state.items.length, 0, copy);
  for (const kid of kids) {
    const kData = JSON.parse(JSON.stringify(kid));
    delete kData.id;
    kData.parent = copy.id;
    kData.done = false;
    kData.doneAt = 0;
    kData.autoDone = false;
    kData.created = Date.now();
    state.items.push(newTask(kData));
  }
  lastAddedId = copy.id;
  toast(t.duplicated);
  save();
  render();
}

function updateParentProgressDom(parentId, c) {
  c = c || cfg();
  const parent = findItem(parentId);
  const row = $("list") && $("list").querySelector('.task[data-id="' + parentId + '"]');
  if (!parent || !row) return;
  const kids = childrenOf(parentId);
  const p = itemProgress(parent);

  let bgProg = row.querySelector(".task-bg-prog");
  if (c.showProgress && p > 0) {
    if (!bgProg) {
      bgProg = el("div", "task-bg-prog");
      row.insertBefore(bgProg, row.firstChild);
    }
    bgProg.style.width = Math.round(p) + "%";
  } else if (bgProg) {
    bgProg.remove();
  }

  const badges = row.querySelector(".t-badges");
  if (!badges) return;

  let progBdg = badges.querySelector(".progress-badge");
  if (c.showProgress && p >= 0) {
    if (!progBdg) {
      progBdg = badge(Math.round(p) + "%", "progress-badge clickable");
      progBdg.addEventListener("click", e => { e.stopPropagation(); toggleMenu(parentId, "remind", progBdg, false); });
      const subBdgRef = badges.querySelector(".bdg.sub");
      if (subBdgRef) badges.insertBefore(progBdg, subBdgRef);
      else badges.appendChild(progBdg);
    } else {
      progBdg.textContent = Math.round(p) + "%";
    }
  } else if (progBdg) {
    progBdg.remove();
  }

  let subBdg = badges.querySelector(".bdg.sub");
  if (kids.length) {
    const label = fmt(t.subCount, kids.filter(k => k.done).length, kids.length);
    if (!subBdg) badges.appendChild(badge(label, "sub"));
    else subBdg.textContent = label;
  } else if (subBdg) {
    subBdg.remove();
  }
}

function updateProgressOnly(c) {
  c = c || cfg();
  const st = stats(c);
  const prog = $("progress");
  if (prog) {
    prog.textContent = st.done + "/" + st.total;
    prog.title = fmt(t.stat, st.done, st.total, st.open);
    prog.style.setProperty("--pct", (st.total ? Math.round(st.done / st.total * 100) : 0) + "%");
  }
  if (pf.post) {
    pf.post({
      type: "flow-todo:progress",
      done: st.done,
      total: st.total,
      overdue: st.overdue,
      enabled: c.showCaption
    }).catch(() => {});
  }
}

// Update the DOM in place for simple done/undone toggles so list.innerHTML is never rebuilt.
// Falls back to render() for structural changes or badge changes (due/overdue/repeat/links).
function animateToggleDone(id, want) {
  const item = findItem(id);
  if (!item || item.done === want) return;
  const c = cfg();
  const row = $("list") && $("list").querySelector('.task[data-id="' + id + '"]');
  const isRepeating = want && item.repeatMode && item.repeatMode !== "none";
  const hasCascade = c.cascadeDone && childrenOf(item.id).length > 0;
  const hasParentLink = item.parent > 0 && (c.autoCompleteParent || !want);
  const modeFiltersDone = state.view.doneMode === "open" || state.view.doneMode === "done";
  const hasDynamicBadge = !!(item.due || item.snoozeUntil > Date.now());
  const needsFullRender = !row || isRepeating || hasCascade || hasParentLink || hasDynamicBadge || c.hideDone || c.doneAtBottom || modeFiltersDone;

  if (needsFullRender) {
    if (row && want && c.hideDone && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      clearPendingDone(id);
      const chk = row.querySelector(".t-chk");
      if (chk) { chk.classList.add("ic"); chk.textContent = G.check; }
      row.classList.add("completing");
      const exit = setTimeout(() => row.classList.add("exiting"), 120);
      const done = setTimeout(() => {
        pendingDoneTimers.delete(id);
        setDone(id, true);
      }, 340);
      pendingDoneTimers.set(id, { exit, done });
      return;
    }
    clearPendingDone(id);
    setDone(id, want);
    return;
  }

  item.done = want;
  item.doneAt = want ? Date.now() : 0;
  item.autoDone = false;
  if (want) item.snoozeUntil = 0;

  row.classList.toggle("done", want);
  const chk = row.querySelector(".t-chk");
  if (chk) {
    chk.classList.toggle("ic", want);
    chk.textContent = want ? G.check : "";
    const animCls = want ? "completing" : "uncompleting";
    row.classList.remove("completing", "uncompleting");
    void row.offsetWidth;
    row.classList.add(animCls);
    setTimeout(() => row.classList.remove(animCls), 300);
  }
  if (item.parent) {
    updateParentProgressDom(item.parent, c);
  } else {
    updateProgressOnly(c);
  }
  save();
}

function setDone(id, want, silent) {
  clearPendingDone(id);
  const item = findItem(id);
  if (!item) return;
  const c = cfg();
  if (want && !item.done) {
    item.done = true;
    item.doneAt = Date.now();
    item.snoozeUntil = 0;
    item.autoDone = false;
    const kids = childrenOf(item.id);
    if (c.cascadeDone && kids.length) {
      for (const kid of kids) {
        if (!kid.done) { kid.done = true; kid.doneAt = Date.now(); kid.autoDone = true; }
      }
    }
    if (c.autoCompleteParent && item.parent) {
      const sibs = childrenOf(item.parent);
      if (sibs.length && sibs.every(x => x.done)) {
        const p = findItem(item.parent);
        if (p && !p.done) { p.done = true; p.doneAt = Date.now(); p.autoDone = true; }
      }
    }
    if (item.repeatMode && item.repeatMode !== "none") {
      item.cycles++;
      if (repeatStopped(item)) {
        item.repeatEnded = true;
        if (!silent) toast(t.repeatStopped);
      } else {
        const next = nextOccurrence(item);
        item.due = next;
        if (isHourly(item)) item.time = "";
        item.done = false;
        item.doneAt = 0;
        item.notified = false;
        item.dueNotified = false;
        item.overdueDay = 0;
        item.overdueAt = 0;
        item.snoozeUntil = 0;
        if (c.cascadeDone && kids.length) {
          for (const kid of kids) { kid.done = false; kid.doneAt = 0; kid.autoDone = false; }
        }
        const label = isHourly(item) ? new Date(next).toLocaleString() : dueLabel(item.due, c.dateStyle) + (item.time ? " " + item.time : "");
        if (!silent) toast(fmt(t.repeatDone, label));
      }
    }
  } else if (!want && item.done) {
    item.done = false;
    item.doneAt = 0;
    item.autoDone = false;
    if (c.cascadeDone && !item.parent) {
      for (const kid of childrenOf(item.id)) {
        if (kid.done && kid.autoDone) { kid.done = false; kid.doneAt = 0; kid.autoDone = false; }
      }
    }
    if (item.parent) {
      const p = findItem(item.parent);
      if (p && p.done && p.autoDone) {
        const sibs = childrenOf(p.id);
        if (sibs.some(x => !x.done)) { p.done = false; p.doneAt = 0; p.autoDone = false; }
      }
    }
  }
  if (!silent) {
    save();
    render();
  }
}

function skipCycle(id) {
  const item = findItem(id);
  if (!item || !item.repeatMode || item.repeatMode === "none" || item.repeatEnded) return;
  const c = cfg();
  const next = nextOccurrence(item);
  if (!next) return;
  item.due = next;
  if (isHourly(item)) item.time = "";
  item.done = false;
  item.doneAt = 0;
  item.notified = false;
  item.dueNotified = false;
  item.overdueDay = 0;
  item.overdueAt = 0;
  item.snoozeUntil = 0;
  if (c.cascadeDone) {
    for (const kid of childrenOf(item.id)) { kid.done = false; kid.doneAt = 0; kid.autoDone = false; }
  }
  const label = isHourly(item) ? new Date(next).toLocaleString() : dueLabel(item.due, c.dateStyle) + (item.time ? " " + item.time : "");
  toast(fmt(t.skippedCycle, label));
  save();
  render();
}

function finalizePendingDelete() {
  if (!pendingDelete) return;
  if (pendingDelete.timer) clearTimeout(pendingDelete.timer);
  for (const ref of pendingDelete.refs) cleanupFileRef(ref);
  pendingDelete = null;
}

function deleteItemsWithUndo(idList, message) {
  if (!idList || !idList.length) return;
  finalizePendingDelete();
  const gone = new Set(idList);
  for (const x of state.items) {
    if (gone.has(x.parent)) gone.add(x.id);
  }
  const removedRefs = [];
  const snapshot = [];
  for (let idx = 0; idx < state.items.length; idx++) {
    const x = state.items[idx];
    if (gone.has(x.id)) {
      clearPendingDone(x.id);
      removedRefs.push(...x.images);
      snapshot.push({ idx, item: JSON.parse(JSON.stringify(x)) });
    }
  }
  if (!snapshot.length) return;
  state.items = state.items.filter(x => !gone.has(x.id));
  if (gone.has(expandedId)) closeMenuState();
  if (gone.has(inlineSubAddId)) inlineSubAddId = 0;
  if (gone.has(selectedId)) selectedId = 0;
  for (const id of gone) multiSel.delete(id);

  const undoLabel = pickLang({ en: "Undo", "zh-CN": "撤销", "zh-TW": "復原" });
  const timer = setTimeout(() => {
    if (pendingDelete && pendingDelete.timer === timer) finalizePendingDelete();
  }, 5400);
  pendingDelete = { refs: removedRefs, snapshot, timer };
  save();
  render();
  toast(message, undoLabel, () => {
    if (!pendingDelete || pendingDelete.timer !== timer) return;
    clearTimeout(pendingDelete.timer);
    const restored = pendingDelete.snapshot;
    pendingDelete = null;
    for (const entry of restored) {
      if (!findItem(entry.item.id)) {
        const pos = Math.max(0, Math.min(state.items.length, entry.idx));
        state.items.splice(pos, 0, entry.item);
      }
    }
    save();
    render();
  });
}

function removeTask(id) {
  clearPendingDone(id);
  const c = cfg();
  if (c.confirmDelete && confirmDelId !== id) {
    confirmDelId = id;
    expandedId = id;
    syncOpenRowClass();
    renderPopover();
    return;
  }
  confirmDelId = 0;
  const target = findItem(id);
  if (!target) return;
  const delMsg = pickLang({ en: "Deleted: ", "zh-CN": "已删除：", "zh-TW": "已刪除：" }) + target.text;
  const row = $("list") && $("list").querySelector('.task[data-id="' + id + '"]');
  if (row && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    closeMenuState();
    renderPopover();
    row.classList.add("completing", "exiting");
    setTimeout(() => deleteItemsWithUndo([id], delMsg), 220);
  } else {
    deleteItemsWithUndo([id], delMsg);
  }
}

function clearCompletedTasks() {
  const doneRootIds = state.items.filter(x => x.done && !x.parent).map(x => x.id);
  if (!doneRootIds.length) {
    toast(t.noDoneToClear);
    return;
  }
  deleteItemsWithUndo(doneRootIds, fmt(t.clearedDone, doneRootIds.length));
}

function removeImage(id, name) {
  const item = findItem(id);
  if (!item) return;
  const pos = item.images.indexOf(name);
  if (pos >= 0) item.images.splice(pos, 1);
  cleanupFileRef(name);
  save();
  render();
}

function setField(id, field, value) {
  const item = findItem(id);
  if (!item) return;
  item[field] = value;
  if (field === "due" || field === "time") {
    item.notified = false;
    item.dueNotified = false;
    item.overdueDay = 0;
    item.overdueAt = 0;
    item.snoozeUntil = 0;
  }
  save();
  render();
}

function toggleTag(id, tag) {
  const item = findItem(id);
  if (!item) return;
  const clean = cleanText(tag, MAX_TAG);
  if (!clean) return;
  const pos = item.tags.indexOf(clean);
  if (pos >= 0) item.tags.splice(pos, 1);
  else if (item.tags.length < MAX_TAGS) item.tags.push(clean);
  save();
  render();
}

function reorderTask(dragTaskId, targetId, mode) {
  const drag = findItem(dragTaskId);
  const target = findItem(targetId);
  if (!drag || !target || dragTaskId === targetId) return;
  const before = mode === true || mode === "before";
  const inside = mode === "inside";
  const dragKids = childrenOf(drag.id);

  if (inside) {
    if (target.parent || dragKids.length > 0) return;
    drag.parent = target.id;
    target.collapsed = false;
    const from = state.items.indexOf(drag);
    state.items.splice(from, 1);
    const tIdx = state.items.indexOf(target);
    state.items.splice(tIdx + 1, 0, drag);
    save();
    render();
    return;
  }

  if (drag.parent !== target.parent) {
    if (target.parent && dragKids.length > 0) return;
    drag.parent = target.parent;
  }
  const from = state.items.indexOf(drag);
  state.items.splice(from, 1);
  let to = state.items.indexOf(target);
  if (!before) to += 1;
  state.items.splice(to, 0, drag);
  if (state.view.sort !== "manual") {
    state.view.sort = "manual";
    toast(t.switchedManual);
  }
  save();
  render();
}

function attachImage(ref, targetId, fallbackText) {
  if (!ref || (ref.indexOf("data:image/") !== 0 && ref.indexOf("file:") !== 0)) return;
  const isFileRef = ref.indexOf("file:") === 0;
  const resolvedId = targetId || expandedId || 0;
  const target = resolvedId ? findItem(resolvedId) : null;
  let flashId = 0;
  let flashEntry = false;
  if (target) {
    if (target.images.indexOf(ref) < 0) target.images.push(ref);
    flashId = target.id;
    toast(fmt(isFileRef ? t.attachedFileTo : t.attachedTo, target.text));
  } else {
    if (state.items.length >= MAX_ITEMS) { toast(fmt(t.limit, MAX_ITEMS)); return; }
    const label = cleanText(fallbackText, MAX_TEXT) || t.image;
    const created = newTask({ text: label, images: [ref], priority: cfg().defaultPriority });
    state.items.push(created);
    flashId = created.id;
    flashEntry = true;
    toast(fmt(isFileRef ? t.createdWithFile : t.createdWithImg, label));
  }
  save();
  render();
  if (flashId) flashDropTarget(flashId, flashEntry);
}

function flashDropTarget(taskId, alsoEntry) {
  setTimeout(() => {
    const row = $("list") && $("list").querySelector('.task[data-id="' + taskId + '"]');
    if (row) {
      row.classList.remove("drop-flash");
      void row.offsetWidth;
      row.classList.add("drop-flash");
      if (row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
      setTimeout(() => row.classList.remove("drop-flash"), 1200);
    }
    if (alsoEntry) {
      const box = document.querySelector(".entry-box");
      if (box) {
        box.classList.remove("drop-flash");
        void box.offsetWidth;
        box.classList.add("drop-flash");
        setTimeout(() => box.classList.remove("drop-flash"), 1200);
      }
    }
  }, 20);
}

function snooze(id, minutes) {
  const item = findItem(id);
  if (!item) return;
  item.snoozeUntil = Date.now() + minutes * 60000;
  item.notified = true;
  item.dueNotified = true;
  toast(fmt(t.snoozed, minutes));
  save();
  render();
}

function resumeReminder(id) {
  const item = findItem(id);
  if (!item) return;
  item.snoozeUntil = 0;
  item.notified = false;
  item.dueNotified = false;
  toast(t.resumed);
  save();
  render();
}

function closeMenuState() {
  clearTitleClickTimer();
  if (menuCloseTimer) {
    clearTimeout(menuCloseTimer);
    menuCloseTimer = null;
  }
  expandedId = 0;
  menuField = "";
  menuFromMore = false;
  editing = null;
  confirmDelId = 0;
  menuAnchor = null;
  menuAnchorEl = null;
  lastPopId = 0;
  lastPopField = "";
  lastPopFromMore = false;
  document.body.classList.remove("has-pop");
}

function formatOverdueLabel(item, nowMs) {
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  const days = Math.floor((dayStart(now) - dayStart(item.due)) / DAY);
  if (days > 0) return fmt(t.overdue, days);
  const hrs = Math.max(1, Math.floor((now - dueMoment(item)) / 3600000));
  if (item.time || isHourly(item)) return fmt(t.overdueHours, hrs);
  return t.lateBadge;
}

// --- reminders ---
function sendNotice(title, body) {
  if (!pf.notify) return;
  const c = cfg();
  try { pf.notify(title, body, { sound: c.notifySound }); } catch (e) {}
}

function checkReminders() {
  if (!loaded) return;
  const c = cfg();
  const now = Date.now();
  const today = todayMs();
  let changed = false;
  let overdueCount = 0;
  const whenText = item => dueLabel(item.due, c.dateStyle, today) + (item.time ? " " + item.time : "");

  for (const item of state.items) {
    if (item.archived) continue;
    if (item.remindAt > 0 && !item.remindAtNotified && !item.done && item.remindOverride !== "off") {
      if (now >= item.remindAt) {
        item.remindAtNotified = true;
        changed = true;
        if (reminderPrimed) sendNotice("🔔 " + fmt(t.notifyDue, item.text), new Date(item.remindAt).toLocaleString());
      }
    }
    if (item.done || !item.due || item.remindOverride === "off") continue;
    const moment = dueMoment(item);

    if (item.snoozeUntil > 0) {
      if (now >= item.snoozeUntil) {
        sendNotice("⏰ " + fmt(t.notifySnooze, item.text), whenText(item));
        item.snoozeUntil = 0;
        changed = true;
      }
      continue;
    }

    const status = taskStatus(item, c, now);
    if (status === "soon") {
      if (!item.notified) {
        item.notified = true;
        changed = true;
        if (reminderPrimed) sendNotice("⏳ " + fmt(t.notifyBefore, item.text), whenText(item));
      }
    } else if (status === "due") {
      if (!item.dueNotified) {
        item.dueNotified = true;
        changed = true;
        if (reminderPrimed) sendNotice("🔔 " + fmt(t.notifyDue, item.text), whenText(item));
      }
    } else if (status === "overdue") {
      if (!item.parent) overdueCount++;
      const oh = overdueHours(item, c);
      if (oh > 0 && item.overdueAt === 0) { item.overdueAt = moment; changed = true; }
      if (reminderPrimed && oh > 0 && now - item.overdueAt >= oh * 3600000) {
        item.overdueAt = now;
        item.overdueDay = today;
        changed = true;
        sendNotice("⚠ " + fmt(t.notifyOverdue, 1) + " · " + item.text, formatOverdueLabel(item, now) + " · " + whenText(item));
      }
    }
  }

  const todayKey = String(today);
  if (reminderPrimed && c.overdueDaily && overdueCount > 0 && state.overdueNoticeDay !== todayKey) {
    sendNotice(fmt(t.notifyOverdue, overdueCount), t.modeOpen);
    state.overdueNoticeDay = todayKey;
    changed = true;
  }
  reminderPrimed = true;
  if (changed) save();
  runAutoArchive(true);
}

// --- DOM helpers ---
const $ = id => document.getElementById(id);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function badge(text, cls) { return el("span", "bdg" + (cls ? " " + cls : ""), text); }

function badgeIc(glyph, text, cls) {
  const b = el("span", "bdg" + (cls ? " " + cls : ""));
  b.appendChild(el("span", "ic", glyph));
  if (text) b.appendChild(document.createTextNode(text));
  return b;
}

function icEl(glyph, cls) { return el("span", "ic" + (cls ? " " + cls : ""), glyph); }

// Unified priority indicator: clean colored dot (hollow ring for "none").
function prioDotEl(level) {
  return el("span", "prio-dot prio-" + (level || "none"));
}

function startInlineRename(item, textEl) {
  if (!textEl || textEl.querySelector("input")) return;
  const inp = el("input", "inline-rename");
  inp.type = "text";
  inp.value = item.text;
  inp.maxLength = MAX_TEXT;
  inp.addEventListener("click", e => e.stopPropagation());
  inp.addEventListener("dblclick", e => e.stopPropagation());
  textEl.textContent = "";
  textEl.appendChild(inp);
  inp.focus();
  inp.select();
  let done = false;
  const finish = commit => {
    if (done) return;
    done = true;
    if (commit) {
      const cl = cleanText(inp.value, MAX_TEXT);
      if (cl && cl !== item.text) { item.text = cl; save(); }
    }
    render();
  };
  inp.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); finish(true); }
    else if (e.key === "Escape") { e.preventDefault(); finish(false); }
  });
  inp.addEventListener("blur", () => finish(true));
}

function inlineSubAddNode(item) {
  const row = el("div", "task child sub-add");
  const main = el("div", "t-main");
  main.appendChild(el("div", "t-chk ic", G.add));
  const inp = el("input", "inline-subadd");
  inp.id = "inlineSubAddInput";
  inp.type = "text";
  inp.maxLength = MAX_TEXT;
  inp.placeholder = t.subPh;
  inp.addEventListener("click", e => e.stopPropagation());
  let dead = false;
  const add = () => {
    const cl = cleanText(inp.value, MAX_TEXT);
    if (!cl) return;
    if (state.items.length >= MAX_ITEMS) { toast(fmt(t.limit, MAX_ITEMS)); return; }
    dead = true;
    addTask(cl, item.id);
  };
  const close = () => { if (dead) return; dead = true; inlineSubAddId = 0; render(); };
  inp.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); add(); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  inp.addEventListener("blur", () => close());
  main.appendChild(inp);
  row.appendChild(main);
  return row;
}

function taskNode(item, isChild, c, animParentId) {
  const prioCls = item.priority !== "none" ? " prio-" + item.priority : "";
  let extraCls = "";
  if (item.id === lastAddedId) extraCls += " anim-in";
  else if (isChild && animParentId && animParentId === lastExpandedParentId) extraCls += " anim-sub";
  const box = el("div", "task" + prioCls + extraCls + (item.done ? " done" : "") + (isChild ? " child" : "") + (expandedId === item.id ? " open" : "") + (selectedId === item.id ? " kb-sel" : "") + (multiSel.has(item.id) ? " multi-sel" : ""));
  box.dataset.id = String(item.id);
  if (item.bgColor) box.dataset.bg = item.bgColor;
  const p = itemProgress(item);
  if (c.showProgress && p > 0) {
    const bgProg = el("div", "task-bg-prog");
    bgProg.style.width = Math.round(p) + "%";
    box.appendChild(bgProg);
  }
  const main = el("div", "t-main");

  const grip = el("span", "grip");
  grip.title = t.dragTip;
  grip.setAttribute("aria-label", t.dragTip);
  grip.addEventListener("mousedown", e => e.stopPropagation());
  grip.addEventListener("click", e => e.stopPropagation());
  grip.draggable = true;
  grip.addEventListener("dragstart", e => {
    dragId = item.id;
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", String(item.id)); } catch (err) {}
    box.classList.add("dragging");
  });
  grip.addEventListener("dragend", () => { dragId = 0; box.classList.remove("dragging"); });
  main.appendChild(grip);

  const chk = el("div", "t-chk" + (item.done ? " ic" : ""), item.done ? G.check : "");
  chk.addEventListener("click", e => {
    e.stopPropagation();
    animateToggleDone(item.id, !item.done);
  });
  main.appendChild(chk);

  const kids = childrenOf(item.id);
  let foldBtn = null;
  const toggleFold = () => {
    item.collapsed = !item.collapsed;
    const grp = box.closest && box.closest(".task-group");
    if (grp) {
      grp.classList.toggle("expanded", !item.collapsed);
      if (foldBtn) {
        foldBtn.title = item.collapsed ? t.expandSub : t.collapseSub;
        foldBtn.setAttribute("aria-expanded", item.collapsed ? "false" : "true");
      }
      save();
      return;
    }
    save();
    render();
  };
  if (!isChild && kids.length) {
    foldBtn = el("button", "t-fold");
    foldBtn.type = "button";
    foldBtn.title = item.collapsed ? t.expandSub : t.collapseSub;
    foldBtn.setAttribute("aria-expanded", item.collapsed ? "false" : "true");
    foldBtn.appendChild(icEl(G.chevRight));
    foldBtn.addEventListener("click", e => {
      e.stopPropagation();
      toggleFold();
    });
    main.appendChild(foldBtn);
  }

  const textEl = el("div", "t-text");
  const labelEl = el("span", "t-label", item.text);
  const hasPreview = !!(item.note || item.images.length || kids.length || item.due || item.remindAt || (item.repeatMode && item.repeatMode !== "none") || item.priority !== "none" || item.tags.length);
  labelEl.title = hasPreview ? "" : item.text;
  labelEl.addEventListener("click", e => {
    e.stopPropagation();
    hideHoverCard();
    clearTitleClickTimer();
    if (expandedId) { closeMenu(); return; }
    const targetId = item.id;
    titleClickTimer = setTimeout(() => {
      titleClickTimer = null;
      if (expandedId || !findItem(targetId)) return;
      startInlineRename(item, textEl);
    }, 220);
  });
  labelEl.addEventListener("dblclick", e => {
    e.preventDefault();
    e.stopPropagation();
    clearTitleClickTimer();
    hideHoverCard();
    toggleMenu(item.id, "note", labelEl, false);
  });
  textEl.addEventListener("click", e => {
    if (e.target !== textEl) return;
    e.stopPropagation();
    hideHoverCard();
    if (expandedId) { closeMenu(); return; }
    if (!isChild && kids.length) { toggleFold(); return; }
    animateToggleDone(item.id, !item.done);
  });
  labelEl.addEventListener("mouseenter", () => scheduleHoverCard(item, labelEl));
  labelEl.addEventListener("mouseleave", () => hideHoverCard());
  labelEl.addEventListener("mousedown", () => hideHoverCard());
  textEl.appendChild(labelEl);
  main.appendChild(textEl);

  // Compact tag slot: shows up to MAX_ROW_TAGS pills (+N if more), or a subtle '+' button on hover.
  if (!item.tags.length) {
    const addTagBtn = el("button", "t-tag-add", "+");
    addTagBtn.type = "button";
    addTagBtn.title = t.addTag;
    addTagBtn.addEventListener("click", e => {
      e.stopPropagation();
      toggleMenu(item.id, "tags", addTagBtn, false);
    });
    main.appendChild(addTagBtn);
  } else {
    const tagsEl = el("div", "t-tags");
    const shownTags = item.tags.slice(0, MAX_ROW_TAGS);
    for (const tag of shownTags) {
      const meta = tagMeta(tag);
      const chipEl = el("button", "t-tag tag-" + meta.color + (state.view.tagFilter === tag ? " on" : "") + " clickable");
      chipEl.type = "button";
      chipEl.appendChild(document.createTextNode(meta.label));
      chipEl.title = t.addTag + ": " + meta.label;
      chipEl.addEventListener("click", e => {
        e.stopPropagation();
        toggleMenu(item.id, "tags", chipEl, false);
      });
      tagsEl.appendChild(chipEl);
    }
    if (item.tags.length > MAX_ROW_TAGS) {
      const moreTag = el("button", "t-tag t-tag-more clickable", "+" + (item.tags.length - MAX_ROW_TAGS));
      moreTag.type = "button";
      moreTag.title = item.tags.map(tg => tagMeta(tg).label).join(", ");
      moreTag.addEventListener("click", e => {
        e.stopPropagation();
        toggleMenu(item.id, "tags", moreTag, false);
      });
      tagsEl.appendChild(moreTag);
    }
    main.appendChild(tagsEl);
  }

  const badges = el("div", "t-badges");
  const clickable = (glyph, text, cls, field) => {
    const b = glyph ? badgeIc(glyph, text, cls + " clickable") : badge(text, cls + " clickable");
    b.addEventListener("click", e => { e.stopPropagation(); toggleMenu(item.id, field, b, false); });
    return b;
  };
  if (item.priority !== "none") {
    const lbl = ({ low: t.prioLow, med: t.prioMed, high: t.prioHigh })[item.priority];
    const pb = el("span", "bdg prio-badge prio-" + item.priority + " clickable");
    pb.appendChild(prioDotEl(item.priority));
    pb.appendChild(document.createTextNode(lbl));
    pb.title = t.priority + ": " + lbl;
    pb.addEventListener("click", e => { e.stopPropagation(); toggleMenu(item.id, "priority", pb, false); });
    badges.appendChild(pb);
  }

  const status = taskStatus(item, c);
  if (item.remindAt && !item.done) {
    const rd = new Date(item.remindAt);
    const shortRemind = (rd.getMonth() + 1) + "/" + rd.getDate() + " " + pad2(rd.getHours()) + ":" + pad2(rd.getMinutes());
    const rb = badgeIc(G.bell, shortRemind, "remind-at clickable");
    rb.title = t.remindTime + ": " + rd.toLocaleString();
    rb.addEventListener("click", e => { e.stopPropagation(); toggleMenu(item.id, "remind", rb, false); });
    badges.appendChild(rb);
  } else if (status === "soon" || status === "due" || status === "overdue") {
    const label = status === "soon" ? t.soonBadge : status === "due" ? (item.time || t.dueBadge) : formatOverdueLabel(item);
    const flag = badgeIc(status === "soon" ? G.recent : status === "due" ? G.clock : "\uE7BA", label, "st-" + status + " due-flag clickable");
    flag.title = t.dueDate + " · " + t.snooze;
    flag.addEventListener("click", e => { e.stopPropagation(); snooze(item.id, 10); });
    badges.appendChild(flag);
  } else if (item.due && c.showDue && !item.done) {
    const dl = dueLabel(item.due, c.dateStyle) + (item.time ? " " + item.time : "");
    badges.appendChild(clickable(G.calendar, dl, "", "due"));
  }
  if (item.snoozeUntil > Date.now() && !item.done) {
    const paused = badgeIc(G.bellOff, "", "st-paused clickable");
    paused.title = t.resumeRemind;
    paused.addEventListener("click", e => {
      e.stopPropagation();
      resumeReminder(item.id);
    });
    badges.appendChild(paused);
  }
  if (item.repeatEnded) badges.appendChild(badgeIc(G.cancel, t.repeatStopped, "st-paused"));
  if (item.repeatMode && item.repeatMode !== "none" && !item.repeatEnded) {
    const rb = clickable(G.refresh, repeatBadge(item), "repeat-badge", "repeat");
    if (item.cycles > 0 || item.endMode === "count" || item.endMode === "both") {
      const cap = (item.endMode === "count" || item.endMode === "both") ? "/" + item.endCount : "";
      rb.title = pickLang({
        en: "Cycle " + (item.cycles + 1) + cap,
        "zh-CN": "第 " + (item.cycles + 1) + cap + " 次",
        "zh-TW": "第 " + (item.cycles + 1) + cap + " 次"
      });
    }
    badges.appendChild(rb);
  }
  if (c.showProgress && p >= 0) {
    const pb = clickable("", Math.round(p) + "%", "progress-badge", "remind");
    pb.title = t.progress;
    badges.appendChild(pb);
  }
  if (c.showImages && item.images.length) badges.appendChild(clickable(G.image, fmt(t.pic, item.images.length), "", "images"));
  if (kids.length) badges.appendChild(badge(fmt(t.subCount, kids.filter(k => k.done).length, kids.length), "sub"));
  main.appendChild(badges);

  // Zero-jitter card colour dot: clicking opens the 5x2 swatch popover (never shifts row on hover).
  const colorBtn = el("button", "t-color-btn clickable");
  colorBtn.type = "button";
  colorBtn.title = t.cardColor;
  const colorDot = el("span", "t-color-dot");
  colorDot.dataset.c = item.bgColor || "";
  colorBtn.appendChild(colorDot);
  colorBtn.addEventListener("click", e => {
    e.stopPropagation();
    toggleMenu(item.id, "color", colorBtn, false);
  });
  main.appendChild(colorBtn);

  const noteBtn = el("button", "t-note-btn clickable" + (item.note ? " has-note" : ""));
  noteBtn.type = "button";
  noteBtn.appendChild(icEl(G.note));
  noteBtn.title = item.note ? (item.note.length > 140 ? item.note.slice(0, 140) + "…" : item.note) : t.noteAddTip;
  noteBtn.addEventListener("click", e => {
    e.stopPropagation();
    toggleMenu(item.id, "note", noteBtn, false);
  });
  main.appendChild(noteBtn);

  const starBtn = el("button", "t-star" + (item.starred ? " on" : ""));
  starBtn.type = "button";
  starBtn.appendChild(icEl(item.starred ? G.starOn : G.star));
  starBtn.title = item.starred ? t.unfavorite : t.favorite;
  starBtn.setAttribute("aria-pressed", item.starred ? "true" : "false");
  starBtn.addEventListener("click", e => {
    e.stopPropagation();
    toggleStar(item, starBtn);
  });
  main.appendChild(starBtn);

  const more = el("button", "more");
  more.type = "button";
  more.appendChild(icEl(G.more));
  more.title = t.moreActions;
  more.addEventListener("click", e => { e.stopPropagation(); toggleMenu(item.id, "more", more, false); });
  main.appendChild(more);

  if (!isChild) {
    const addSub = el("button", "t-addsub");
    addSub.type = "button";
    addSub.appendChild(icEl(G.add));
    addSub.title = t.subtask;
    addSub.addEventListener("click", e => {
      e.stopPropagation();
      closeMenuState();
      item.collapsed = false;
      inlineSubAddId = item.id;
      render();
    });
    main.appendChild(addSub);
  } else {
    const spacer = el("span", "t-addsub placeholder");
    spacer.setAttribute("aria-hidden", "true");
    main.appendChild(spacer);
  }
  box.appendChild(main);

  const clearDragCls = () => {
    box.classList.remove("drag-over", "drag-before", "drag-after", "drag-inside", "drop-target");
  };
  const dropModeFor = e => {
    const rect = box.getBoundingClientRect();
    const ratio = rect.height ? (e.clientY - rect.top) / rect.height : 0.5;
    const dragItem = findItem(dragId);
    const canNest = !item.parent && dragItem && dragItem.parent !== item.id && childrenOf(dragItem.id).length === 0;
    if (canNest && ratio >= 0.28 && ratio <= 0.72) return "inside";
    return ratio < 0.5 ? "before" : "after";
  };
  box.addEventListener("dragover", e => {
    const hasFiles = e.dataTransfer && e.dataTransfer.types && Array.from(e.dataTransfer.types).indexOf("Files") >= 0;
    if (hasFiles) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      box.classList.add("drop-target");
      return;
    }
    if (!dragId || dragId === item.id) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    const listEl = $("list");
    if (listEl) listEl.classList.remove("drag-root-end");
    const mode = dropModeFor(e);
    box.classList.remove("drag-over", "drag-before", "drag-after", "drag-inside");
    box.classList.add("drag-" + mode);
  });
  box.addEventListener("dragleave", e => {
    if (e.relatedTarget && box.contains(e.relatedTarget)) return;
    clearDragCls();
  });
  box.addEventListener("drop", e => {
    e.preventDefault();
    e.stopPropagation();
    const mode = dropModeFor(e);
    clearDragCls();
    const listEl = $("list");
    if (listEl) listEl.classList.remove("drag-root-end");
    if (!dragId || dragId === item.id) return;
    reorderTask(dragId, item.id, mode);
    dragId = 0;
  });

  box.addEventListener("contextmenu", e => {
    e.preventDefault();
    e.stopPropagation();
    hideHoverCard();
    if (menuCloseTimer) { clearTimeout(menuCloseTimer); menuCloseTimer = null; }
    expandedId = item.id;
    menuField = "more";
    menuFromMore = false;
    editing = null;
    confirmDelId = 0;
    menuAnchorEl = null;
    menuAnchor = { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY };
    syncOpenRowClass();
    renderPopover();
  });

  box.addEventListener("click", e => {
    hideHoverCard();
    if (e.ctrlKey || e.metaKey) {
      e.stopPropagation();
      if (multiSel.has(item.id)) multiSel.delete(item.id);
      else multiSel.add(item.id);
      render();
      return;
    }
    if (expandedId) closeMenu();
  });

  return box;
}

function toggleStar(item, starBtn) {
  const sibs = state.items.filter(x => x.parent === item.parent && !x.archived);
  const beforeOrder = sortList(sibs, state.view.sort).map(x => x.id).join(",");
  item.starred = !item.starred;
  const afterOrder = sortList(sibs, state.view.sort).map(x => x.id).join(",");
  if (starBtn) {
    starBtn.classList.toggle("on", item.starred);
    starBtn.innerHTML = "";
    starBtn.appendChild(icEl(item.starred ? G.starOn : G.star));
    starBtn.title = item.starred ? t.unfavorite : t.favorite;
    starBtn.setAttribute("aria-pressed", item.starred ? "true" : "false");
  }
  toast(item.starred ? t.favorite : t.unfavorite);
  save();
  if (beforeOrder !== afterOrder) {
    captureFlipPositions();
    render();
    playFlipPositions();
  }
}

function syncOpenRowClass() {
  const listEl = $("list");
  if (!listEl) return;
  const openRows = listEl.querySelectorAll(".task.open");
  for (const r of openRows) {
    if (Number(r.dataset.id) !== expandedId) r.classList.remove("open");
  }
  if (expandedId) {
    const target = listEl.querySelector('.task[data-id="' + expandedId + '"]');
    if (target) target.classList.add("open");
  }
}

function toggleMenu(id, field, anchor, fromMore) {
  if (expandedId === id && menuField === field) { closeMenu(); return; }
  if (menuCloseTimer) { clearTimeout(menuCloseTimer); menuCloseTimer = null; }
  expandedId = id;
  menuField = field;
  menuFromMore = !!fromMore;
  editing = null;
  confirmDelId = 0;
  if (anchor && anchor.getBoundingClientRect) {
    menuAnchorEl = anchor;
    const r = anchor.getBoundingClientRect();
    menuAnchor = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  } else {
    menuAnchorEl = null;
    menuAnchor = null;
  }
  // Update .open highlight in place and render only the popover — never rebuild #list
  // (avoids tearing down backdrop-filter layers and eliminates row flicker on click).
  syncOpenRowClass();
  renderPopover();
}

function menuItem(icon, label, onClick, opts) {
  opts = opts || {};
  const b = el("button", "mi" + (opts.on ? " on" : "") + (opts.danger ? " danger" : ""));
  b.type = "button";
  if (opts.dot) b.appendChild(el("span", "mi-ico tag-dot"));
  else if (opts.on) b.appendChild(el("span", "mi-ico ic mark" + (opts.radio ? " dot" : ""), opts.radio ? G.dot : G.check));
  else b.appendChild(el("span", "mi-ico" + (icon ? " ic" : ""), icon || ""));
  b.appendChild(el("span", "mi-label", label));
  if (opts.meta) b.appendChild(el("span", "mi-meta", opts.meta));
  b.addEventListener("click", e => { e.stopPropagation(); onClick(); });
  return b;
}

function menuHeader(title) {
  if (!menuFromMore) return menuTitle(title);
  const row = el("div", "mi-title mi-head");
  const back = el("button", "mi-back");
  back.type = "button";
  back.title = t.back;
  back.appendChild(icEl(G.back));
  back.addEventListener("click", e => {
    e.stopPropagation();
    menuField = "more";
    menuFromMore = false;
    editing = null;
    renderPopover();
  });
  row.appendChild(back);
  row.appendChild(el("span", "", title));
  return row;
}

function chip(icon, label, on, onClick) {
  const b = el("button", "mi-chip" + (on ? " on" : ""));
  b.type = "button";
  if (icon) b.appendChild(el("span", "ic", icon));
  b.appendChild(document.createTextNode(label));
  b.addEventListener("click", e => { e.stopPropagation(); onClick(); });
  return b;
}

function tagMeta(tag) {
  const preset = (typeof PRESET_TAGS !== "undefined" && PRESET_TAGS.find(p => p.id === tag)) || null;
  return {
    color: preset && preset.color ? preset.color : tagColor(tag),
    label: preset ? pickLang(preset) : tag
  };
}

function tagFilterChip(tag, on, onClick) {
  const meta = tagMeta(tag);
  const b = el("button", "t-tag tag-" + meta.color + (on ? " on" : ""));
  b.type = "button";
  b.appendChild(document.createTextNode(meta.label));
  b.addEventListener("click", e => { e.stopPropagation(); onClick(); });
  return b;
}

function menuSep() { return el("div", "mi-sep"); }
function menuTitle(text) { return el("div", "mi-title", text); }
function cfgLabel(text) { return el("div", "mi-cfg-label", text); }

function numberInput(value, min, max, onChange) {
  const inp = el("input", "mi-num");
  inp.type = "number";
  inp.min = min;
  inp.max = max;
  inp.value = value;
  inp.addEventListener("click", e => e.stopPropagation());
  inp.addEventListener("change", e => {
    e.stopPropagation();
    const v = Math.max(min, Math.min(max, Number(inp.value) || min));
    inp.value = v;
    onChange(v);
  });
  return inp;
}

function cfgInputRow(label, value, placeholder, onChange) {
  const row = el("div", "mi-cfg-row");
  row.appendChild(el("span", "mi-cfg-label", label));
  const inp = el("input", "mi-text");
  inp.type = "text";
  inp.value = value;
  inp.placeholder = placeholder;
  inp.addEventListener("click", e => e.stopPropagation());
  inp.addEventListener("change", e => { e.stopPropagation(); onChange(inp.value); });
  row.appendChild(inp);
  return row;
}

function cfgNumberRow(label, value, min, max, onChange) {
  const row = el("div", "mi-cfg-row");
  row.appendChild(el("span", "mi-cfg-label", label));
  row.appendChild(numberInput(value, min, max, onChange));
  return row;
}

function buildSwatchGrid(item, closeOnPick) {
  const grid = el("div", "mi-swatches");
  for (const col of CARD_COLORS) {
    const sw = el("button", "mi-swatch" + ((item.bgColor || "") === col ? " on" : ""));
    sw.type = "button";
    sw.dataset.c = col;
    sw.title = col || t.colorDefault;
    sw.addEventListener("click", e => {
      e.stopPropagation();
      item.bgColor = col;
      save();
      render();
      if (closeOnPick) closeMenu();
    });
    grid.appendChild(sw);
  }
  return grid;
}

function menuPanel(item, c) {
  const wrap = el("div", "menu-body");
  if (editing && editing.id === item.id && (editing.kind === "sub" || editing.kind === "time")) {
    wrap.appendChild(editorNode(item));
    return wrap;
  }

  if (menuField === "priority") {
    wrap.appendChild(menuHeader(t.priority));
    for (const p of PRIORITIES) {
      const label = ({ none: t.prioNone, low: t.prioLow, med: t.prioMed, high: t.prioHigh })[p];
      const mi = menuItem("", label, () => { setField(item.id, "priority", p); closeMenu(); }, { on: item.priority === p, radio: true });
      const icoSlot = mi.querySelector(".mi-ico");
      if (icoSlot) {
        icoSlot.className = "mi-ico prio-ico-slot";
        icoSlot.textContent = "";
        icoSlot.appendChild(prioDotEl(p));
      }
      wrap.appendChild(mi);
    }
  } else if (menuField === "color") {
    wrap.appendChild(menuHeader(t.cardColor));
    wrap.appendChild(buildSwatchGrid(item, true));
  } else if (menuField === "repeat") {
    wrap.appendChild(menuHeader(t.repeatMode));
    const modes = el("div", "mi-grid-3");
    const modeList = [["none", "", pickLang(REP_LABEL.none)]].concat(
      REPEAT_MODES.map(m => [m, REP_MODE_ICON[m], pickLang(REP_LABEL[m])])
    );
    for (const [val, ico, label] of modeList) {
      modes.appendChild(chip(ico, label, item.repeatMode === val, () => {
        item.repeatMode = val;
        item.repeat = val === "none" ? "none" : (val === "interval" ? "custom" : val);
        item.repeatEnded = false;
        if (val !== "none" && !item.due) item.due = todayMs();
        save();
        render();
      }));
    }
    wrap.appendChild(modes);

    if (item.repeatMode && item.repeatMode !== "none") {
      if (!(item.repeatMode === "interval" && item.intervalUnit === "hour")) {
        const timeRow = el("div", "mi-cfg-row");
        timeRow.appendChild(el("span", "mi-cfg-label", t.timeOfDay));
        const tInp = el("input", "mi-picker");
        tInp.type = "time";
        tInp.value = item.time || "09:00";
        tInp.addEventListener("click", e => e.stopPropagation());
        tInp.addEventListener("change", e => {
          e.stopPropagation();
          item.time = parseClock(tInp.value);
          save();
          render();
        });
        timeRow.appendChild(tInp);
        wrap.appendChild(timeRow);
      }
      if (item.repeatMode === "weekly") {
        const days = el("div", "mi-chips");
        for (let i = 0; i < 7; i++) {
          const on = (item.weekdays || []).indexOf(i) >= 0;
          days.appendChild(chip("", pickLang(WEEKDAYS[i]), on, () => {
            const arr = (item.weekdays || []).slice();
            const k = arr.indexOf(i);
            if (k >= 0) arr.splice(k, 1); else arr.push(i);
            item.weekdays = arr;
            save();
            render();
          }));
        }
        wrap.appendChild(cfgLabel(t.weekdays));
        wrap.appendChild(days);
      } else if (item.repeatMode === "monthly") {
        wrap.appendChild(cfgNumberRow(t.monthDay, item.monthDay, 1, 31, v => { item.monthDay = v; save(); render(); }));
      } else if (item.repeatMode === "yearly") {
        const r = el("div", "mi-stepper");
        r.appendChild(el("span", "", t.yearDate));
        r.appendChild(numberInput(item.yearMonth, 1, 12, v => { item.yearMonth = v; save(); render(); }));
        r.appendChild(el("span", "", "/"));
        r.appendChild(numberInput(item.yearDay, 1, 31, v => { item.yearDay = v; save(); render(); }));
        wrap.appendChild(r);
      } else if (item.repeatMode === "interval") {
        const r = el("div", "mi-stepper");
        r.appendChild(el("span", "", t.everyN));
        r.appendChild(numberInput(item.intervalN, 1, 999, v => { item.intervalN = v; save(); render(); }));
        r.appendChild(chip(item.intervalUnit === "hour" ? G.clock : G.calendar, item.intervalUnit === "hour" ? t.unitHour : t.unitDay, true, () => {
          item.intervalUnit = item.intervalUnit === "hour" ? "day" : "hour";
          save();
          render();
        }));
        wrap.appendChild(r);
      }

      wrap.appendChild(menuSep());
      wrap.appendChild(cfgLabel(t.endMode));
      const ends = el("div", "mi-grid-2");
      for (const em of END_MODES) {
        const lbl = ({ never: t.endNever, count: t.endCount, date: t.endDate, both: t.endBoth })[em];
        ends.appendChild(chip("", lbl, item.endMode === em, () => { item.endMode = em; save(); render(); }));
      }
      wrap.appendChild(ends);
      if (item.endMode === "count" || item.endMode === "both") {
        wrap.appendChild(cfgNumberRow(t.endTimes, item.endCount, 1, 9999, v => { item.endCount = v; save(); render(); }));
      }
      if (item.endMode === "date" || item.endMode === "both") {
        const edRow = el("div", "mi-cfg-row");
        edRow.appendChild(el("span", "mi-cfg-label", t.endDateLabel));
        const edInp = el("input", "mi-picker");
        edInp.type = "date";
        edInp.value = formatDateInput(item.endDate);
        edInp.addEventListener("click", e => e.stopPropagation());
        edInp.addEventListener("change", e => {
          e.stopPropagation();
          const ms = edInp.value ? Date.parse(edInp.value + "T23:59:59") : 0;
          item.endDate = ms > 0 ? ms : 0;
          save();
          render();
        });
        edRow.appendChild(edInp);
        wrap.appendChild(edRow);
      }
      const nx = nextOccurrence(item);
      if (nx) {
        wrap.appendChild(cfgLabel(fmt(t.nextOn, isHourly(item) ? new Date(nx).toLocaleString() : dueLabel(nx, c.dateStyle) + (item.time ? " " + item.time : ""))));
      }
    }
  } else if (menuField === "remind") {
    wrap.appendChild(menuHeader(t.remindCfg));
    wrap.appendChild(cfgLabel(t.remindBefore));
    const leadOpts = [
      [-2, t.useDefault], [-1, t.remindBeforeOff], [0, t.remindBeforeAt],
      [5, fmt(t.remindMin, 5)], [15, fmt(t.remindMin, 15)], [60, fmt(t.remindHour, 1)],
      [1440, fmt(t.remindDay, 1)], [-3, t.remindCycle]
    ];
    const leadRow = el("div", "mi-grid-4");
    for (const [val, label] of leadOpts) {
      leadRow.appendChild(chip("", label, item.remindBefore === val, () => { item.remindBefore = val; item.notified = false; save(); render(); }));
    }
    wrap.appendChild(leadRow);
    wrap.appendChild(cfgNumberRow(t.remindCustom, item.remindBefore >= 0 ? item.remindBefore : 15, 1, 10080, v => {
      item.remindBefore = v; item.notified = false; save(); render();
    }));

    wrap.appendChild(menuSep());
    wrap.appendChild(cfgLabel(t.remindTime));
    const ra = item.remindAt ? new Date(item.remindAt) : null;
    const dateStr = formatDateInput(item.remindAt);
    const clockStr = ra ? pad2(ra.getHours()) + ":" + pad2(ra.getMinutes()) : "";

    const quickRow = el("div", "mi-grid-4");
    const setRemindTs = ts => {
      item.remindAt = ts;
      item.remindAtNotified = false;
      save();
      render();
    };
    const nextMon = () => {
      const d = new Date(todayMs());
      const diff = (8 - d.getDay()) % 7 || 7;
      return addDays(todayMs(), diff) + 9 * 3600000;
    };
    quickRow.appendChild(chip("", t.quick1h, false, () => setRemindTs(Date.now() + 3600000)));
    quickRow.appendChild(chip("", t.quickToday18, false, () => setRemindTs(todayMs() + 18 * 3600000)));
    quickRow.appendChild(chip("", t.quickTmr9, false, () => setRemindTs(addDays(todayMs(), 1) + 9 * 3600000)));
    quickRow.appendChild(chip("", t.quickMon9, false, () => setRemindTs(nextMon())));
    wrap.appendChild(quickRow);

    const pickerRow = el("div", "mi-picker-row");
    const dateInp = el("input", "mi-picker");
    dateInp.type = "date";
    dateInp.value = dateStr;
    dateInp.addEventListener("click", e => e.stopPropagation());
    dateInp.addEventListener("change", e => {
      e.stopPropagation();
      if (!dateInp.value) { setRemindTs(0); return; }
      const d = Date.parse(dateInp.value + "T00:00:00");
      if (!(d > 0)) return;
      const cur = item.remindAt ? new Date(item.remindAt) : null;
      const hh = cur ? cur.getHours() : 9;
      const mm = cur ? cur.getMinutes() : 0;
      setRemindTs(d + hh * 3600000 + mm * 60000);
    });
    const timeInp = el("input", "mi-picker");
    timeInp.type = "time";
    timeInp.value = clockStr || "09:00";
    timeInp.addEventListener("click", e => e.stopPropagation());
    timeInp.addEventListener("change", e => {
      e.stopPropagation();
      const cl = parseClock(timeInp.value);
      if (!cl) return;
      const [hh, mm] = cl.split(":").map(Number);
      const base = dayStart(item.remindAt || item.due || todayMs());
      setRemindTs(base + hh * 3600000 + mm * 60000);
    });
    pickerRow.appendChild(dateInp);
    pickerRow.appendChild(timeInp);
    wrap.appendChild(pickerRow);
    if (item.remindAt) {
      wrap.appendChild(menuItem(G.cancel, t.remindClear, () => setRemindTs(0)));
    }

    wrap.appendChild(menuSep());
    wrap.appendChild(cfgLabel(t.overdueCfg));
    const odOpts = [[-1, t.useDefault], [0, t.overdueOff], [24, t.overdueOnce], [6, fmt(t.overdueEvery, 6)], [1, fmt(t.overdueEvery, 1)]];
    const odRow = el("div", "mi-grid-5");
    for (const [val, label] of odOpts) {
      odRow.appendChild(chip("", label, item.overdueEvery === val, () => { item.overdueEvery = val; item.overdueAt = 0; save(); render(); }));
    }
    wrap.appendChild(odRow);

    wrap.appendChild(menuSep());
    wrap.appendChild(cfgLabel(t.progress));
    const prRow = el("div", "mi-grid-5");
    prRow.appendChild(chip("", t.progressClear, item.progress < 0, () => { item.progress = -1; save(); render(); }));
    for (const val of [25, 50, 75, 100]) {
      prRow.appendChild(chip("", val + "%", item.progress === val, () => { item.progress = val; save(); render(); }));
    }
    wrap.appendChild(prRow);
  } else if (menuField === "tags") {
    const headRow = el("div", "mi-title mi-head mi-tag-head");
    if (menuFromMore) {
      const back = el("button", "mi-back");
      back.type = "button";
      back.title = t.back;
      back.appendChild(icEl(G.back));
      back.addEventListener("click", e => {
        e.stopPropagation();
        menuField = "more";
        menuFromMore = false;
        editing = null;
        renderPopover();
      });
      headRow.appendChild(back);
    }
    headRow.appendChild(el("span", "", t.addTag));
    if (item.tags.length) {
      const clr = el("button", "mi-head-clear", t.noteClear);
      clr.type = "button";
      clr.title = t.clearTags;
      clr.addEventListener("click", e => {
        e.stopPropagation();
        item.tags = [];
        save();
        render();
      });
      headRow.appendChild(clr);
    }
    wrap.appendChild(headRow);

    const presetIds = new Set();
    const presets = (typeof PRESET_TAGS !== "undefined") ? PRESET_TAGS : [];
    const chipWrap = el("div", "mi-chips mi-tag-chips");
    for (const p of presets) {
      if (!p.id) continue;
      presetIds.add(p.id);
      const on = item.tags.indexOf(p.id) >= 0;
      const b = chip("", pickLang(p), on, () => toggleTag(item.id, p.id));
      b.classList.add("tag-" + (p.color || "blue"));
      b.insertBefore(el("span", "tag-dot"), b.firstChild);
      chipWrap.appendChild(b);
    }
    const customTags = allTags().filter(tg => !presetIds.has(tg));
    for (const tg of customTags) {
      const on = item.tags.indexOf(tg) >= 0;
      const b = chip("", tg, on, () => toggleTag(item.id, tg));
      b.classList.add("tag-" + tagColor(tg));
      b.insertBefore(el("span", "tag-dot"), b.firstChild);
      chipWrap.appendChild(b);
    }
    wrap.appendChild(chipWrap);

    const customRow = el("div", "mi-tag-add-row");
    const inp = el("input", "mi-text");
    inp.type = "text";
    inp.maxLength = MAX_TAG;
    inp.placeholder = t.tagPh;
    inp.addEventListener("click", e => e.stopPropagation());
    const commitTag = () => {
      const val = cleanText(inp.value, MAX_TAG);
      if (!val) return;
      if (item.tags.indexOf(val) < 0 && item.tags.length < MAX_TAGS) {
        item.tags.push(val);
        save();
        render();
      }
      inp.value = "";
    };
    inp.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); commitTag(); }
      else if (e.key === "Escape") { e.preventDefault(); closeMenu(); }
    });
    const addBtn = chip(G.add, "", true, commitTag);
    addBtn.classList.add("mi-tag-add-btn");
    customRow.appendChild(inp);
    customRow.appendChild(addBtn);
    wrap.appendChild(customRow);
  } else if (menuField === "note") {
    wrap.appendChild(menuHeader(t.noteContent));
    const nwrap = el("div", "mi-note-wrap");
    nwrap.appendChild(el("div", "mi-note-task-title", item.text));
    const bar = el("div", "mi-md-bar");
    const ta = el("textarea", "mi-textarea");
    ta.id = "noteInput";
    ta.maxLength = MAX_NOTE;
    ta.value = item.note || "";
    ta.placeholder = t.notePh;
    ta.addEventListener("click", e => e.stopPropagation());

    const preview = el("div", "mi-md-preview");
    preview.hidden = true;
    let previewing = false;

    const wrapSelection = (before, after, placeholder) => {
      if (previewing) return;
      const start = ta.selectionStart || 0;
      const end = ta.selectionEnd || 0;
      const sel = ta.value.slice(start, end) || placeholder;
      const next = ta.value.slice(0, start) + before + sel + after + ta.value.slice(end);
      ta.value = next.slice(0, MAX_NOTE);
      ta.focus();
      const ns = start + before.length;
      ta.setSelectionRange(ns, ns + sel.length);
    };

    const mdBtn = (label, title, onClick) => {
      const b = el("button", "mi-md-btn", label);
      b.type = "button";
      b.title = title;
      b.addEventListener("click", e => { e.stopPropagation(); onClick(); });
      return b;
    };

    bar.appendChild(mdBtn("H", "Heading (# Title)", () => wrapSelection("# ", "", "heading")));
    bar.appendChild(mdBtn("B", "Bold (**text**)", () => wrapSelection("**", "**", "text")));
    bar.appendChild(mdBtn("I", "Italic (*text*)", () => wrapSelection("*", "*", "text")));
    bar.appendChild(mdBtn("S", "Strike (~~text~~)", () => wrapSelection("~~", "~~", "text")));
    bar.appendChild(mdBtn("<>", "Code (`code`)", () => wrapSelection("`", "`", "code")));
    bar.appendChild(mdBtn("•", "List (- item)", () => wrapSelection("\n- ", "", "item")));
    bar.appendChild(mdBtn(">", "Quote (> text)", () => wrapSelection("\n> ", "", "quote")));
    bar.appendChild(mdBtn("🔗", "Link", () => wrapSelection("[", "](https://)", "link")));
    bar.appendChild(el("span", "mi-md-spacer"));
    const pvBtn = mdBtn(t.notePreview, t.notePreview, () => {
      previewing = !previewing;
      pvBtn.textContent = previewing ? t.noteEdit : t.notePreview;
      pvBtn.classList.toggle("active", previewing);
      if (previewing) {
        preview.innerHTML = renderMarkdown(ta.value) || '<span class="hc-more">' + escapeHtml(t.notePh) + "</span>";
        ta.hidden = true;
        preview.hidden = false;
      } else {
        preview.hidden = true;
        ta.hidden = false;
        ta.focus();
      }
    });
    bar.appendChild(pvBtn);
    nwrap.appendChild(bar);

    const commitNote = () => {
      item.note = cleanNote(ta.value, MAX_NOTE);
      toast(t.noteSaved);
      save();
      closeMenu();
    };
    ta.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        commitNote();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
      }
    });
    nwrap.appendChild(ta);
    nwrap.appendChild(preview);
    const acts = el("div", "mi-actions");
    if (item.note) {
      acts.appendChild(chip("", t.noteClear, false, () => {
        item.note = "";
        save();
        closeMenu();
      }));
    }
    acts.appendChild(chip(G.check, t.noteSave, true, commitNote));
    nwrap.appendChild(acts);
    wrap.appendChild(nwrap);
  } else if (menuField === "due") {
    wrap.appendChild(menuHeader(t.dueDate));
    const wd = new Date(todayMs()).getDay();
    const weekendDay = addDays(todayMs(), wd === 0 ? 0 : 6 - wd);
    const onDue = x => !!item.due && dayStart(item.due) === x;
    const quick = el("div", "mi-grid-2");
    quick.appendChild(chip("", t.today, onDue(todayMs()), () => { setField(item.id, "due", todayMs()); closeMenu(); }));
    quick.appendChild(chip("", t.tomorrow, onDue(addDays(todayMs(), 1)), () => { setField(item.id, "due", addDays(todayMs(), 1)); closeMenu(); }));
    quick.appendChild(chip("", t.weekend, onDue(weekendDay), () => { setField(item.id, "due", weekendDay); closeMenu(); }));
    quick.appendChild(chip("", t.week, onDue(addDays(todayMs(), 7)), () => { setField(item.id, "due", addDays(todayMs(), 7)); closeMenu(); }));
    wrap.appendChild(quick);

    wrap.appendChild(menuSep());
    wrap.appendChild(cfgLabel(t.customDate));
    const pickerRow = el("div", "mi-picker-row");
    const dateInp = el("input", "mi-picker");
    dateInp.type = "date";
    dateInp.value = formatDateInput(item.due);
    dateInp.addEventListener("click", e => e.stopPropagation());
    dateInp.addEventListener("change", e => {
      e.stopPropagation();
      if (!dateInp.value) { setField(item.id, "due", 0); return; }
      const d = Date.parse(dateInp.value + "T00:00:00");
      if (d > 0) setField(item.id, "due", d);
    });
    const timeInp = el("input", "mi-picker");
    timeInp.type = "time";
    timeInp.value = item.time || "";
    timeInp.addEventListener("click", e => e.stopPropagation());
    timeInp.addEventListener("change", e => {
      e.stopPropagation();
      item.time = parseClock(timeInp.value);
      if (item.time && !item.due) item.due = todayMs();
      item.notified = false;
      item.dueNotified = false;
      item.overdueDay = 0;
      item.overdueAt = 0;
      item.snoozeUntil = 0;
      save();
      render();
    });
    pickerRow.appendChild(dateInp);
    pickerRow.appendChild(timeInp);
    wrap.appendChild(pickerRow);

    if (item.due || item.time) {
      wrap.appendChild(menuSep());
      wrap.appendChild(menuItem(G.cancel, t.clearDate, () => {
        item.due = 0;
        item.time = "";
        item.notified = false;
        item.dueNotified = false;
        item.overdueDay = 0;
        item.overdueAt = 0;
        item.snoozeUntil = 0;
        save();
        closeMenu();
      }));
    }
  } else if (menuField === "images") {
    wrap.appendChild(menuHeader(t.image));
    const row = el("div", "img-row");
    for (const ref of item.images) {
      const imgWrap = el("div", "img-item");
      if (ref.indexOf("data:image/") === 0) {
        const img = el("img", "thumb");
        img.src = ref;
        img.alt = "image";
        img.style.cursor = "zoom-in";
        img.addEventListener("click", e => { e.stopPropagation(); openLightbox(ref); });
        imgWrap.appendChild(img);
      } else {
        const fname = ref.slice(5);
        const saved = el("div", "saved-img");
        saved.title = t.fileNoPreview;
        saved.style.cursor = "pointer";
        saved.appendChild(el("span", "ic", G.image));
        saved.appendChild(el("span", "", fname));
        saved.addEventListener("click", e => {
          e.stopPropagation();
          if (pf.data && typeof pf.data.reveal === "function") pf.data.reveal(fname).catch(() => {});
        });
        imgWrap.appendChild(saved);
        if (pf.data && typeof pf.data.readBytes === "function") {
          loadFileObjectUrl(fname).then(url => {
            if (!url || !imgWrap.isConnected) return;
            const img = el("img", "thumb");
            img.src = url;
            img.alt = fname;
            img.style.cursor = "zoom-in";
            img.addEventListener("click", e => { e.stopPropagation(); openLightbox(url); });
            if (saved.parentNode === imgWrap) imgWrap.replaceChild(img, saved);
          });
        }
        if (pf.data && typeof pf.data.reveal === "function") {
          const rev = el("span", "img-reveal ic", G.folder);
          rev.title = t.revealFile || t.fileNoPreview;
          rev.addEventListener("click", e => {
            e.stopPropagation();
            pf.data.reveal(fname).catch(() => {});
          });
          imgWrap.appendChild(rev);
        }
      }
      const del = el("span", "img-del ic", G.cancel);
      del.title = t.removeImg;
      del.addEventListener("click", e => { e.stopPropagation(); removeImage(item.id, ref); });
      imgWrap.appendChild(del);
      row.appendChild(imgWrap);
    }
    if (item.images.length) wrap.appendChild(row);
    const tipText = (pf.data && typeof pf.data.readBytes === "function") ? t.imgTipFileOnly : t.imgTipPreview;
    wrap.appendChild(menuItem(G.add, tipText, () => toast(tipText)));
  } else if (menuField === "more") {
    // Inline 1-click Priority selector at top of context / more menu.
    wrap.appendChild(cfgLabel(t.priority));
    const prioRow = el("div", "mi-grid-4");
    for (const p of PRIORITIES) {
      const lbl = ({ none: t.prioNone, low: t.prioLow, med: t.prioMed, high: t.prioHigh })[p];
      const ch = el("button", "mi-chip prio-chip" + (item.priority === p ? " on" : "") + (p !== "none" ? " prio-chip-" + p : ""));
      ch.type = "button";
      ch.appendChild(prioDotEl(p));
      ch.appendChild(document.createTextNode(lbl));
      ch.addEventListener("click", e => { e.stopPropagation(); setField(item.id, "priority", p); closeMenu(); });
      prioRow.appendChild(ch);
    }
    wrap.appendChild(prioRow);

    // Inline 1-click Due Date shortcuts.
    wrap.appendChild(cfgLabel(t.dueDate));
    const dueRow = el("div", "mi-grid-4");
    const onDue = x => !!item.due && dayStart(item.due) === x;
    dueRow.appendChild(chip("", t.today, onDue(todayMs()), () => { setField(item.id, "due", todayMs()); closeMenu(); }));
    dueRow.appendChild(chip("", t.tomorrow, onDue(addDays(todayMs(), 1)), () => { setField(item.id, "due", addDays(todayMs(), 1)); closeMenu(); }));
    dueRow.appendChild(chip("", t.week, onDue(addDays(todayMs(), 7)), () => { setField(item.id, "due", addDays(todayMs(), 7)); closeMenu(); }));
    dueRow.appendChild(chip(G.calendar, "…", false, () => { menuField = "due"; menuFromMore = true; renderPopover(); }));
    wrap.appendChild(dueRow);

    wrap.appendChild(menuSep());
    wrap.appendChild(menuItem(G.tag, t.addTag, () => { menuField = "tags"; menuFromMore = true; renderPopover(); }, {
      meta: item.tags.length ? String(item.tags.length) : ""
    }));
    wrap.appendChild(menuItem(G.refresh, t.repeatMode, () => { menuField = "repeat"; menuFromMore = true; renderPopover(); }, {
      meta: (item.repeatMode && item.repeatMode !== "none") ? repeatBadge(item) : ""
    }));
    if (item.repeatMode && item.repeatMode !== "none" && !item.repeatEnded) {
      wrap.appendChild(menuItem(G.skip, t.skipCycle, () => { skipCycle(item.id); closeMenu(); }));
    }
    wrap.appendChild(menuItem(G.clock, t.remindCfg, () => { menuField = "remind"; menuFromMore = true; renderPopover(); }));
    wrap.appendChild(menuItem(G.color, t.cardColor, () => { menuField = "color"; menuFromMore = true; renderPopover(); }));
    wrap.appendChild(menuItem(G.note, t.noteContent, () => { menuField = "note"; menuFromMore = true; renderPopover(); }));
    wrap.appendChild(menuItem(G.image, t.image, () => { menuField = "images"; menuFromMore = true; renderPopover(); }, {
      meta: item.images.length ? String(item.images.length) : ""
    }));

    wrap.appendChild(menuSep());
    if (!item.parent) {
      wrap.appendChild(menuItem(G.add, t.subtask, () => {
        closeMenuState();
        item.collapsed = false;
        inlineSubAddId = item.id;
        render();
      }));
    }
    wrap.appendChild(menuItem(G.edit, t.rename, () => {
      const targetId = item.id;
      closeMenuState();
      render();
      const textEl = $("list") && $("list").querySelector('.task[data-id="' + targetId + '"] .t-text');
      const liveItem = findItem(targetId);
      if (liveItem && textEl) startInlineRename(liveItem, textEl);
    }));
    wrap.appendChild(menuItem(G.copy, t.duplicate, () => { closeMenuState(); duplicateTask(item.id); }));

    if (!item.done && (item.due || item.remindAt)) {
      if (item.snoozeUntil > Date.now()) {
        wrap.appendChild(menuItem(G.bell, t.resumeRemind, () => { resumeReminder(item.id); closeMenu(); }));
      } else {
        wrap.appendChild(menuItem(G.bell, t.snooze, () => { snooze(item.id, 10); closeMenu(); }));
      }
    }
    const rm = item.remindOverride === "off" ? G.bellOff : G.bell;
    const remindLabel = () => item.remindOverride === "off" ? t.remindOff : item.remindOverride === "on" ? t.remindOn : t.remindDefault;
    const remindBtn = menuItem(rm, remindLabel(), () => {
      const order = ["", "off", "on"];
      item.remindOverride = order[(order.indexOf(item.remindOverride) + 1) % order.length];
      item.notified = false;
      item.dueNotified = false;
      const ico = remindBtn.querySelector(".mi-ico");
      const lbl = remindBtn.querySelector(".mi-label");
      if (ico) ico.textContent = item.remindOverride === "off" ? G.bellOff : G.bell;
      if (lbl) lbl.textContent = remindLabel();
      save();
    });
    wrap.appendChild(remindBtn);

    wrap.appendChild(menuSep());
    wrap.appendChild(menuItem(G.delete, confirmDelId === item.id ? t.delConfirm : t.del, () => removeTask(item.id), { danger: true }));
  }
  return wrap;
}

function hideHoverCard() {
  if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
  hoverTaskId = 0;
  const hc = $("hoverCard");
  if (hc) { hc.hidden = true; hc.innerHTML = ""; }
}

function openLightbox(src) {
  const lb = $("lightbox");
  if (!lb) return;
  lb.innerHTML = "";
  const img = el("img", "");
  img.src = src;
  img.alt = "preview";
  lb.appendChild(img);
  lb.hidden = false;
  lb.onclick = () => closeLightbox();
}

function closeLightbox() {
  const lb = $("lightbox");
  if (!lb) return;
  lb.hidden = true;
  lb.innerHTML = "";
}

function scheduleHoverCard(item, anchor) {
  hideHoverCard();
  if (expandedId || dragId || historyOpen || settingsOpen) return;
  const kids = childrenOf(item.id);
  const hasContent = !!(item.note || kids.length || item.images.length || item.due || item.remindAt || (item.repeatMode && item.repeatMode !== "none") || item.priority !== "none" || item.tags.length);
  if (!hasContent) return;
  hoverTaskId = item.id;
  hoverTimer = setTimeout(() => {
    hoverTimer = null;
    if (hoverTaskId !== item.id || expandedId || dragId || historyOpen || settingsOpen) return;
    showHoverCard(item, kids, anchor);
  }, 360);
}

function showHoverCard(item, kids, anchor) {
  const hc = $("hoverCard");
  if (!hc) return;
  hc.innerHTML = "";
  const c = cfg();

  const head = el("div", "hc-head");
  head.appendChild(el("div", "hc-title", item.text));
  const meta = el("div", "hc-meta");
  const addPill = (txt, accent) => meta.appendChild(el("span", "hc-pill" + (accent ? " accent" : ""), txt));
  const st = taskStatus(item, c);
  const stLabel = ({ waiting: t.stWaiting, soon: t.stDueSoon, due: t.stDue, overdue: t.stOverdue, done: t.stDone, paused: t.stPaused })[st];
  if (stLabel) addPill(stLabel, st === "overdue" || st === "due" || st === "soon");
  if (item.priority !== "none") {
    addPill(t.priority + ": " + ({ low: t.prioLow, med: t.prioMed, high: t.prioHigh })[item.priority], item.priority === "high");
  }
  if (item.starred) addPill("★", true);
  for (const tag of item.tags) {
    addPill("#" + tagMeta(tag).label, false);
  }
  if (meta.children.length) head.appendChild(meta);
  hc.appendChild(head);

  const schedRows = [];
  if (item.due) {
    schedRows.push([t.hcDue, dueLabel(item.due, c.dateStyle) + (item.time ? " " + item.time : "") + " (" + formatDateInput(item.due) + ")"]);
  }
  if (item.remindAt) {
    schedRows.push([t.hcRemind, new Date(item.remindAt).toLocaleString()]);
  }
  if (item.repeatMode && item.repeatMode !== "none") {
    const repTxt = item.repeatEnded ? t.repeatStopped : (pickLang(REP_LABEL[item.repeatMode]) + " · " + repeatBadge(item));
    const nx = !item.repeatEnded ? nextOccurrence(item) : 0;
    const cap = (item.endMode === "count" || item.endMode === "both") ? "/" + item.endCount : "";
    const cycTxt = (item.cycles > 0 || cap)
      ? " · " + pickLang({
        en: "Cycle " + (item.cycles + 1) + cap,
        "zh-CN": "第 " + (item.cycles + 1) + cap + " 次",
        "zh-TW": "第 " + (item.cycles + 1) + cap + " 次"
      })
      : "";
    const extra = nx ? " · " + fmt(t.nextOn, isHourly(item) ? new Date(nx).toLocaleString() : dueLabel(nx, c.dateStyle) + (item.time ? " " + item.time : "")) : "";
    schedRows.push([t.hcRepeat, repTxt + cycTxt + extra]);
  }
  if (schedRows.length) {
    const sec = el("div", "hc-sec hc-kv");
    for (const [k, v] of schedRows) {
      const r = el("div", "hc-kv-row");
      r.appendChild(el("span", "hc-kv-k", k));
      r.appendChild(el("span", "hc-kv-v", v));
      sec.appendChild(r);
    }
    hc.appendChild(sec);
  }

  if (item.note) {
    const sec = el("div", "hc-sec");
    const noteBox = el("div", "hc-note");
    noteBox.innerHTML = renderMarkdown(item.note);
    sec.appendChild(noteBox);
    hc.appendChild(sec);
  }

  if (kids.length) {
    const doneCount = kids.filter(k => k.done).length;
    const sec = el("div", "hc-sec");
    const sh = el("div", "hc-sec-head");
    sh.appendChild(el("div", "hc-sec-title", t.subtask));
    sh.appendChild(el("div", "hc-sec-title", doneCount + "/" + kids.length));
    sec.appendChild(sh);
    const pbar = el("div", "hc-prog");
    const pfill = el("div", "hc-prog-fill");
    pfill.style.width = Math.round(doneCount / kids.length * 100) + "%";
    pbar.appendChild(pfill);
    sec.appendChild(pbar);
    const list = el("div", "hc-subs");
    for (const k of kids.slice(0, 6)) {
      const r = el("div", "hc-sub" + (k.done ? " done" : ""));
      r.appendChild(el("span", "hc-sub-chk", k.done ? "✓" : ""));
      r.appendChild(el("span", "hc-sub-txt", k.text));
      list.appendChild(r);
    }
    if (kids.length > 6) list.appendChild(el("div", "hc-more", "… +" + (kids.length - 6)));
    sec.appendChild(list);
    hc.appendChild(sec);
  }

  if (item.images.length) {
    const sec = el("div", "hc-sec");
    const grid = el("div", "hc-imgs" + (item.images.length === 1 ? " single" : ""));
    for (const ref of item.images.slice(0, 4)) {
      if (ref.indexOf("data:image/") === 0) {
        const box = el("div", "hc-thumb-box");
        const img = el("img", "hc-thumb");
        img.src = ref;
        img.alt = "image";
        box.appendChild(img);
        grid.appendChild(box);
      } else {
        const fname = ref.slice(5);
        const f = el("div", "hc-file");
        f.title = t.fileNoPreview;
        f.appendChild(icEl(G.image));
        f.appendChild(el("span", "hc-file-txt", fname));
        grid.appendChild(f);
        if (pf.data && typeof pf.data.readBytes === "function") {
          loadFileObjectUrl(fname).then(url => {
            if (!url || !f.isConnected) return;
            const box = el("div", "hc-thumb-box");
            const img = el("img", "hc-thumb");
            img.src = url;
            img.alt = fname;
            box.appendChild(img);
            if (f.parentNode === grid) grid.replaceChild(box, f);
          });
        }
      }
    }
    sec.appendChild(grid);
    if (item.images.length > 4) sec.appendChild(el("div", "hc-more", "… +" + (item.images.length - 4)));
    hc.appendChild(sec);
  }

  const r = anchor.getBoundingClientRect();
  const margin = 8;
  const maxW = Math.max(220, window.innerWidth - margin * 2);
  const cardW = Math.min(360, maxW, Math.max(280, Math.round(window.innerWidth * 0.72)));
  hc.style.width = cardW + "px";
  hc.hidden = false;

  let left = r.left;
  if (left + cardW > window.innerWidth - margin) left = window.innerWidth - cardW - margin;
  if (left < margin) left = margin;

  const spaceBelow = window.innerHeight - r.bottom - margin - 6;
  const spaceAbove = r.top - margin - 6;
  const ch = hc.offsetHeight;
  let top = r.bottom + 6;
  if (spaceBelow < ch && spaceAbove > spaceBelow) {
    hc.style.maxHeight = Math.max(120, spaceAbove) + "px";
    top = Math.max(margin, r.top - Math.min(ch, spaceAbove) - 6);
  } else {
    hc.style.maxHeight = Math.max(120, spaceBelow) + "px";
    top = Math.min(window.innerHeight - margin - Math.min(ch, Math.max(120, spaceBelow)), r.bottom + 6);
  }
  hc.style.left = Math.round(left) + "px";
  hc.style.top = Math.round(Math.max(margin, top)) + "px";
}

function hidePopoverImmediately(pop) {
  if (menuCloseTimer) { clearTimeout(menuCloseTimer); menuCloseTimer = null; }
  pop.classList.remove("pop-enter", "pop-closing", "pop-smooth", "pop-above");
  pop.hidden = true;
  pop.innerHTML = "";
  document.body.classList.remove("has-pop");
}

function renderPopover() {
  const pop = $("popover");
  if (!pop) return;
  if (!expandedId) {
    if (!pop.hidden && !pop.classList.contains("pop-closing")) {
      hidePopoverImmediately(pop);
    } else if (pop.hidden) {
      pop.innerHTML = "";
      document.body.classList.remove("has-pop");
    }
    return;
  }
  hideHoverCard();
  const item = findItem(expandedId);
  if (!item) {
    hidePopoverImmediately(pop);
    return;
  }
  if (menuCloseTimer) { clearTimeout(menuCloseTimer); menuCloseTimer = null; }

  const isSameTask = !pop.hidden && !pop.classList.contains("pop-closing") && lastPopId === item.id;
  const sameField = isSameTask && lastPopField === menuField;
  const fieldChanged = isSameTask && lastPopField !== menuField;
  const goingForward = fieldChanged && menuFromMore && !lastPopFromMore;
  const goingBack = fieldChanged && !menuFromMore && lastPopFromMore;
  const prevSc = sameField ? pop.querySelector(".pop-scroll") : null;
  const prevScrollTop = prevSc ? prevSc.scrollTop : 0;

  if (menuAnchorEl && menuAnchorEl.isConnected && menuAnchorEl.getBoundingClientRect) {
    const r = menuAnchorEl.getBoundingClientRect();
    if (r.width || r.height) {
      menuAnchor = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    }
  }

  document.body.classList.add("has-pop");
  pop.classList.remove("pop-closing");
  pop.classList.toggle("pop-wide", menuField === "repeat" || menuField === "remind" || menuField === "note" || menuField === "due" || menuField === "more");
  pop.classList.toggle("pop-smooth", isSameTask && !sameField);
  pop.innerHTML = "";
  const sc = el("div", "pop-scroll");
  const body = menuPanel(item, cfg());
  if (sameField) body.classList.add("no-anim");
  else if (goingForward) body.classList.add("swap-forward");
  else if (goingBack) body.classList.add("swap-back");
  sc.appendChild(body);
  pop.appendChild(sc);
  pop.hidden = false;
  if (sameField && prevScrollTop > 0) sc.scrollTop = prevScrollTop;

  if (editing && editing.id === item.id) {
    const inp = $("editInput");
    if (inp) { inp.focus(); inp.select(); }
  } else if (menuField === "note") {
    const ta = $("noteInput");
    if (ta) ta.focus();
  }

  let placedAbove = false;
  if (menuAnchor) {
    const a = menuAnchor;
    const gap = 10;
    const margin = 8;
    const pw = pop.offsetWidth;
    const naturalH = pop.offsetHeight;
    const anchorCenterX = (a.left + a.right) / 2;
    const anchorCenterY = (a.top + a.bottom) / 2;

    const spaceRight = Math.max(0, window.innerWidth - (a.right + gap) - margin);
    const spaceLeft = Math.max(0, (a.left - gap) - margin);
    const spaceBelow = Math.max(0, window.innerHeight - (a.bottom + gap) - margin);
    const spaceAbove = Math.max(0, (a.top - gap) - margin);
    const bestX = Math.max(spaceRight, spaceLeft);
    const bestY = Math.max(spaceBelow, spaceAbove);

    let left = margin;
    let top = margin;
    let maxH = window.innerHeight - margin * 2;
    let ox = 0;
    let oy = 0;

    // Prefer whichever axis actually has more room: in wide/short fences, open to the right or left
    // so the menu gets the full fence height and stays completely clear of the clicked row.
    const preferHorizontal = bestX >= pw && (bestY < naturalH || bestX > bestY * 1.1);
    if (preferHorizontal) {
      const putRight = spaceRight >= pw && (spaceRight >= spaceLeft || spaceLeft < pw);
      left = putRight ? (a.right + gap) : (a.left - pw - gap);
      maxH = Math.max(100, window.innerHeight - margin * 2);
      const actualH = Math.min(naturalH, maxH);
      top = Math.max(margin, Math.min(window.innerHeight - actualH - margin, Math.round(anchorCenterY - actualH / 2)));
      ox = putRight ? 0 : pw;
      oy = Math.max(8, Math.min(actualH - 8, Math.round(anchorCenterY - top)));
      placedAbove = false;
    } else if (bestY >= 100) {
      left = anchorCenterX < window.innerWidth / 2 ? a.left : (a.right - pw);
      if (left + pw > window.innerWidth - margin) left = window.innerWidth - pw - margin;
      if (left < margin) left = margin;

      const putBelow = spaceBelow >= naturalH || spaceBelow >= spaceAbove;
      if (putBelow) {
        maxH = Math.max(100, spaceBelow);
        top = a.bottom + gap;
        placedAbove = false;
        oy = 0;
      } else {
        maxH = Math.max(100, spaceAbove);
        const actualH = Math.min(naturalH, maxH);
        top = Math.max(margin, a.top - actualH - gap);
        placedAbove = true;
        oy = actualH;
      }
      ox = Math.max(8, Math.min(pw - 8, Math.round(anchorCenterX - left)));
    } else {
      // Extreme tiny window: put beside cursor on whichever side has more width.
      const putRight = spaceRight >= spaceLeft;
      left = putRight ? Math.min(window.innerWidth - pw - margin, a.right + gap) : Math.max(margin, a.left - pw - gap);
      maxH = Math.max(96, window.innerHeight - margin * 2);
      top = margin;
      ox = putRight ? 0 : pw;
      oy = Math.round(maxH / 2);
    }

    pop.style.maxHeight = maxH + "px";
    pop.style.setProperty("--pop-ox", ox + "px");
    pop.style.setProperty("--pop-oy", oy + "px");
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
    pop.style.transform = "none";
  } else {
    pop.style.maxHeight = "calc(100vh - 16px)";
    pop.style.setProperty("--pop-ox", "50%");
    pop.style.setProperty("--pop-oy", "50%");
    pop.style.left = "50%";
    pop.style.top = "50%";
    pop.style.transform = "translate(-50%,-50%)";
  }
  pop.classList.toggle("pop-above", placedAbove);

  if (!isSameTask) {
    pop.classList.remove("pop-enter");
    void pop.offsetWidth;
    pop.classList.add("pop-enter");
  }

  lastPopId = item.id;
  lastPopField = menuField;
  lastPopFromMore = menuFromMore;
}

function closeMenu() {
  const pop = $("popover");
  if (!expandedId && (!pop || pop.hidden)) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  closeMenuState();
  if (pop && !pop.hidden && !reduced) {
    pop.classList.remove("pop-enter", "pop-smooth");
    void pop.offsetWidth;
    pop.classList.add("pop-closing");
    menuCloseTimer = setTimeout(() => {
      menuCloseTimer = null;
      pop.classList.remove("pop-closing", "pop-above");
      pop.hidden = true;
      pop.innerHTML = "";
    }, 130);
    const openRow = $("list") && $("list").querySelector(".task.open");
    if (openRow) openRow.classList.remove("open");
    return;
  }
  render();
}

function editorNode(item) {
  const wrap = el("div", "edit");
  const inp = el("input", "");
  inp.id = "editInput";
  inp.type = "text";
  inp.autocomplete = "off";
  inp.addEventListener("click", e => e.stopPropagation());
  if (editing.kind === "sub") { inp.value = ""; inp.placeholder = t.subPh; }
  else if (editing.kind === "time") { inp.value = item.time; inp.placeholder = t.timePh; }
  let closed = false;
  const commit = () => {
    if (closed || !editing || editing.id !== item.id) return;
    closed = true;
    const kind = editing.kind;
    const value = inp.value;
    if (kind === "time") {
      item.time = parseClock(value);
      item.notified = false;
      item.dueNotified = false;
      if (!item.due) item.due = todayMs();
      editing = null;
      save();
      closeMenu();
    } else if (kind === "sub") {
      editing = null;
      if (cleanText(value, MAX_TEXT)) addTask(value, item.id);
      closeMenu();
    }
  };
  const cancel = () => {
    if (closed) return;
    closed = true;
    closeMenu();
  };
  inp.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); commit(); }
    else if (e.key === "Escape") { e.preventDefault(); cancel(); }
  });
  inp.addEventListener("blur", () => {
    if (editing && editing.kind === "time") commit();
    else cancel();
  });
  wrap.appendChild(inp);
  return wrap;
}

function resolveTheme(explicitTheme, c) {
  c = c || cfg();
  if (c.popupTheme === "light" || c.popupTheme === "dark") return c.popupTheme;
  const hostTheme = explicitTheme || (typeof pf !== "undefined" ? pf.theme : "");
  if (hostTheme === "dark") return "light";
  if (hostTheme === "light") return "dark";
  return (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "dark" : "light";
}

function applyTheme(explicitTheme, c) {
  c = c || cfg();
  const mode = resolveTheme(explicitTheme, c);
  document.body.dataset.pop = mode;
  document.body.dataset.density = c.density || "comfortable";
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  return mode;
}

let marqueeRaf = 0;
function updateMarquees() {
  marqueeRaf = 0;
  const list = $("list");
  if (!list) return;
  const rows = list.querySelectorAll(".t-text");
  for (const wrap of rows) {
    const lbl = wrap.querySelector(".t-label");
    if (!lbl) continue;
    lbl.classList.remove("marquee");
    lbl.style.removeProperty("--mq-dist");
    lbl.style.removeProperty("--mq-dur");
    const overflow = lbl.scrollWidth - wrap.clientWidth;
    if (overflow > 2 && wrap.clientWidth > 0) {
      lbl.style.setProperty("--mq-dist", "-" + Math.ceil(overflow + 8) + "px");
      lbl.style.setProperty("--mq-dur", Math.max(4, (overflow * 0.055)).toFixed(2) + "s");
      lbl.classList.add("marquee");
    }
  }
}
function scheduleMarquees() {
  if (marqueeRaf) return;
  marqueeRaf = requestAnimationFrame(updateMarquees);
}

// --- Backup export / import helpers ---
function exportBackup() {
  try {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "flow-todo-backup-" + formatDateInput(Date.now()) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(pickLang({ en: "Backup exported", "zh-CN": "已导出备份", "zh-TW": "已匯出備份" }));
  } catch (e) {
    toast(pickLang({ en: "Export failed", "zh-CN": "导出失败", "zh-TW": "匯出失敗" }));
  }
}

function importBackup() {
  const fi = document.createElement("input");
  fi.type = "file";
  fi.accept = ".json,application/json";
  fi.addEventListener("change", () => {
    const f = fi.files && fi.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        if (!parsed || !Array.isArray(parsed.items)) throw new Error("invalid");
        state = sanitizeState(parsed, state.prefs);
        save();
        render();
        toast(pickLang({ en: "Backup imported", "zh-CN": "已导入备份", "zh-TW": "已匯入備份" }));
      } catch (err) {
        toast(pickLang({ en: "Invalid backup file", "zh-CN": "备份文件格式无效", "zh-TW": "備份檔案格式無效" }));
      }
    };
    reader.readAsText(f);
  });
  fi.click();
}

// --- Built-in Settings GUI Panel ---
function renderSettingsPanel(container, c) {
  const p = state.prefs;
  const wrap = el("div", "inline-panel panel-full-card settings-panel");

  // Single merged compact header: title icon + segmented tabs + close button (saves a full row of height).
  const head = el("div", "panel-sticky-head set-top-bar");
  const titleBox = el("div", "panel-title-group set-title-mini");
  titleBox.appendChild(icEl(G.settings, "panel-title-ico"));
  titleBox.appendChild(el("span", "panel-title-txt", t.settings));
  head.appendChild(titleBox);

  const tabs = [
    ["display", t.settingsTabDisplay],
    ["tasks", t.settingsTabTasks],
    ["remind", t.settingsTabRemind],
    ["data", t.settingsTabData]
  ];
  const tabBar = el("div", "set-tabs-inline");
  for (const [id, label] of tabs) {
    const tb = el("button", "set-tab" + (settingsTab === id ? " on" : ""), label);
    tb.type = "button";
    tb.addEventListener("click", () => {
      if (settingsTab === id) return;
      settingsTab = id;
      render();
    });
    tabBar.appendChild(tb);
  }
  head.appendChild(tabBar);

  const closeBtn = el("button", "panel-close-btn", "×");
  closeBtn.type = "button";
  closeBtn.title = t.historyBack;
  closeBtn.addEventListener("click", () => { settingsOpen = false; animateListSwap = true; render(); });
  head.appendChild(closeBtn);
  wrap.appendChild(head);

  const body = el("div", "panel-scroll set-body" + (settingsTab === "data" ? " set-body-data" : " set-body-grid"));

  const addToggleRow = (label, checked, onChange) => {
    const row = el("label", "set-row set-row-toggle");
    row.appendChild(el("span", "set-label", label));
    const sw = el("button", "set-toggle" + (checked ? " on" : ""));
    sw.type = "button";
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-checked", checked ? "true" : "false");
    sw.appendChild(el("span", "set-toggle-thumb"));
    sw.addEventListener("click", e => { e.preventDefault(); onChange(!checked); });
    row.appendChild(sw);
    body.appendChild(row);
  };

  const addChoiceRow = (label, current, options, onChange, cols) => {
    const block = el("div", "set-block");
    block.appendChild(el("div", "set-label", label));
    const group = el("div", "set-pills" + (cols ? " cols-" + cols : ""));
    for (const [val, txt] of options) {
      const btn = el("button", "set-pill" + (current === val ? " on" : ""), txt);
      btn.type = "button";
      btn.addEventListener("click", () => onChange(val));
      group.appendChild(btn);
    }
    block.appendChild(group);
    body.appendChild(block);
  };

  if (settingsTab === "display") {
    addChoiceRow(t.setTheme, p.popupTheme, [
      ["auto", t.setThemeAuto],
      ["dark", t.setThemeDark],
      ["light", t.setThemeLight]
    ], v => setPref("popupTheme", v), 3);

    addChoiceRow(t.setDensity, p.density, [
      ["comfortable", t.setDensityComfort],
      ["compact", t.setDensityCompact]
    ], v => setPref("density", v), 2);

    addChoiceRow(t.setDueStyle, p.dueStyle, [
      ["rel", t.setDueRel],
      ["md", t.setDueMd],
      ["off", t.setDueOff]
    ], v => setPref("dueStyle", v), 3);

    addToggleRow(t.setShowProgress, p.showProgress, v => setPref("showProgress", v));
    addToggleRow(t.setShowImages, p.showImages, v => setPref("showImages", v));
    addToggleRow(t.setShowCaption, p.showCaption, v => setPref("showCaption", v));
    addToggleRow(t.setHideDone, p.hideDone, v => setPref("hideDone", v));
  } else if (settingsTab === "tasks") {
    addChoiceRow(t.setSortBy, p.sortBy, [
      ["manual", pickLang(SORT_LABEL.manual)],
      ["priority", pickLang(SORT_LABEL.priority)],
      ["due", pickLang(SORT_LABEL.due)],
      ["created", pickLang(SORT_LABEL.created)]
    ], v => setPref("sortBy", v), 4);

    addChoiceRow(t.setGroupBy, p.groupBy, [
      ["none", pickLang(GROUP_LABEL.none)],
      ["tag", pickLang(GROUP_LABEL.tag)],
      ["priority", pickLang(GROUP_LABEL.priority)],
      ["due", pickLang(GROUP_LABEL.due)]
    ], v => setPref("groupBy", v), 4);

    addChoiceRow(t.setDoneSort, p.doneSort, [
      ["keep", t.setDoneKeep],
      ["bottom", t.setDoneBottom],
      ["bottomRecent", t.setDoneRecent],
      ["bottomOldest", t.setDoneOldest]
    ], v => setPref("doneSort", v), 2);

    addChoiceRow(t.setDefPriority, p.defaultPriority, [
      ["none", t.prioNone],
      ["low", t.prioLow],
      ["med", t.prioMed],
      ["high", t.prioHigh]
    ], v => setPref("defaultPriority", v), 4);

    addChoiceRow(t.setDefRepeat, p.defaultRepeat, [
      ["none", pickLang(REP_LABEL.none)],
      ["daily", pickLang(REP_LABEL.daily)],
      ["weekly", pickLang(REP_LABEL.weekly)],
      ["monthly", pickLang(REP_LABEL.monthly)],
      ["yearly", pickLang(REP_LABEL.yearly)],
      ["custom", pickLang(REP_LABEL.custom)]
    ], v => setPref("defaultRepeat", v), 3);

    addChoiceRow(t.setDoneLink, p.doneLink, [
      ["off", t.setDoneLinkOff],
      ["auto", t.setDoneLinkAuto],
      ["both", t.setDoneLinkBoth]
    ], v => setPref("doneLink", v), 3);

    addToggleRow(t.setConfirmDelete, p.confirmDelete, v => setPref("confirmDelete", v));
  } else if (settingsTab === "remind") {
    addChoiceRow(t.setRemindBefore, p.remindBefore, [
      ["off", t.remindBeforeOff],
      ["0", t.remindBeforeAt],
      ["5", fmt(t.remindMin, 5)],
      ["15", fmt(t.remindMin, 15)],
      ["60", fmt(t.remindHour, 1)],
      ["1440", fmt(t.remindDay, 1)]
    ], v => setPref("remindBefore", v), 3);

    addChoiceRow(t.setOverdue, p.overdue, [
      ["off", t.overdueOff],
      ["1", fmt(t.overdueEvery, 1)],
      ["6", fmt(t.overdueEvery, 6)],
      ["24", t.overdueOnce]
    ], v => setPref("overdue", v), 4);

    addToggleRow(t.setNotifySound, p.notifySound, v => setPref("notifySound", v));

    addChoiceRow(t.setAutoArchive, state.autoArchiveDays || 0, ARCHIVE_DAYS_OPTS.map(d => [
      d, d === 0 ? t.archiveOff : fmt(t.archiveDays, d)
    ]), d => {
      state.autoArchiveDays = d;
      runAutoArchive(true);
      save();
      render();
    }, 5);
  } else if (settingsTab === "data") {
    const st = stats(c);
    const bytes = byteLen(JSON.stringify(state));
    const kb = Math.max(1, Math.round(bytes / 1024));
    const maxKb = Math.round(MAX_SAVE_BYTES / 1024);
    const pct = Math.min(100, Math.round(bytes / MAX_SAVE_BYTES * 100));

    const summary = el("div", "set-card");
    summary.appendChild(el("div", "set-card-title", t.setDataSummary));
    summary.appendChild(el("div", "set-card-sub", fmt(t.setDataStats, st.total, st.subtasks, st.done)));
    summary.appendChild(el("div", "set-card-sub", fmt(t.setStorage, kb, maxKb)));
    const bar = el("div", "set-meter");
    const fill = el("div", "set-meter-fill" + (pct > 80 ? " warn" : ""));
    fill.style.width = pct + "%";
    bar.appendChild(fill);
    summary.appendChild(bar);

    const actions = el("div", "set-actions");
    actions.appendChild(makeSw(t.setExport, false, exportBackup, G.exportIcon));
    actions.appendChild(makeSw(t.setImport, false, importBackup, G.importIcon));
    actions.appendChild(makeSw(t.clearDone, false, clearCompletedTasks, G.delete));
    if (pf.data && typeof pf.data.reveal === "function") {
      actions.appendChild(makeSw(t.setRevealData, false, () => pf.data.reveal(DATA_FILE).catch(() => {}), G.folder));
    }
    actions.appendChild(makeSw(t.setResetPrefs, false, resetPrefs, G.reset));
    summary.appendChild(actions);
    body.appendChild(summary);

    const kbCard = el("div", "set-card");
    kbCard.appendChild(el("div", "set-card-title", t.setShortcuts));
    const kbGrid = el("div", "set-kb-grid");
    const pairs = [
      ["↑ / ↓", pickLang({ en: "Select task", "zh-CN": "选择任务", "zh-TW": "選擇任務" })],
      ["Space", pickLang({ en: "Toggle done", "zh-CN": "切换完成", "zh-TW": "切換完成" })],
      ["E / Enter", t.rename],
      ["N", t.note],
      ["D / P / T", pickLang({ en: "Due / Priority / Tag", "zh-CN": "日期 / 优先 / 标签", "zh-TW": "日期 / 優先 / 標籤" })],
      ["R / C / S", pickLang({ en: "Repeat / Color / Star", "zh-CN": "循环 / 颜色 / 收藏", "zh-TW": "循環 / 顏色 / 收藏" })],
      ["Shift+Enter", t.subtask],
      ["A / / / ,", pickLang({ en: "Add / Filter / Settings", "zh-CN": "添加 / 筛选 / 设置", "zh-TW": "新增 / 篩選 / 設定" })],
      ["Ctrl+Click", pickLang({ en: "Multi-select", "zh-CN": "多选批量操作", "zh-TW": "多選批次操作" })]
    ];
    for (const [k, desc] of pairs) {
      const r = el("div", "set-kb-item");
      r.appendChild(el("kbd", "set-kbd", k));
      r.appendChild(el("span", "set-kb-desc", desc));
      kbGrid.appendChild(r);
    }
    kbCard.appendChild(kbGrid);
    body.appendChild(kbCard);
  }

  wrap.appendChild(body);
  container.appendChild(wrap);
}

function render(opts) {
  if (!loaded) return;
  clearTitleClickTimer();
  const skipPost = !!(opts && opts.skipPost);
  const c = cfg();
  const v = state.view;
  const now = Date.now();
  const st = stats(c, now);
  document.documentElement.lang = langCode();
  applyTheme("", c);

  if (!skipPost && pf.post) {
    pf.post({
      type: "flow-todo:progress",
      done: st.done,
      total: st.total,
      overdue: st.overdue,
      enabled: c.showCaption
    }).catch(() => {});
  }

  const add = $("addInput");
  if (add) add.placeholder = t.add;
  const addBtn = $("addSubmit");
  if (addBtn) {
    addBtn.title = t.addTaskTip;
    addBtn.hidden = !(add && add.value.trim());
  }
  const entryEl = $("entry");
  if (entryEl) {
    entryEl.hidden = false;
    entryEl.classList.toggle("entry-collapsed", !!(settingsOpen || historyOpen));
  }

  const prog = $("progress");
  if (prog) {
    prog.textContent = st.done + "/" + st.total;
    prog.title = pickLang({
      en: "Done " + st.done + "/" + st.total + " · Open " + st.open + " · Today " + st.todayOpen + " · Overdue " + st.overdue + " (click for History)",
      "zh-CN": "已完成 " + st.done + "/" + st.total + " · 待办 " + st.open + " · 今日 " + st.todayOpen + " · 逾期 " + st.overdue + "（点击打开回顾）",
      "zh-TW": "已完成 " + st.done + "/" + st.total + " · 待辦 " + st.open + " · 今日 " + st.todayOpen + " · 逾期 " + st.overdue + "（點擊開啟回顧）"
    });
    prog.style.setProperty("--pct", (st.total ? Math.round(st.done / st.total * 100) : 0) + "%");
  }

  const fw = $("filterWrap");
  if (fw) fw.classList.toggle("collapsed", !filterOpen);
  const filter = $("filterInput");
  if (filter) {
    filter.placeholder = t.filter;
    if (!filterComposing && document.activeElement !== filter) filter.value = v.text;
  }
  const fClear = $("filterClear");
  if (fClear) fClear.hidden = !(v.text || v.tagFilter);

  const filterTagBar = $("filterTagBar");
  const tagNames = allTags();
  if (filterTagBar) {
    if (filterOpen && tagNames.length > 0) {
      filterTagBar.hidden = false;
      filterTagBar.innerHTML = "";
      for (const tag of tagNames) {
        filterTagBar.appendChild(tagFilterChip(tag, v.tagFilter === tag, () => {
          state.view.tagFilter = v.tagFilter === tag ? "" : tag;
          save();
          render();
        }));
      }
      const mgrBtn = el("button", "filter-mgr-btn" + (tagMgrOpen ? " on" : ""), pickLang({ en: "Manage", "zh-CN": "管理标签", "zh-TW": "管理標籤" }));
      mgrBtn.type = "button";
      mgrBtn.addEventListener("click", () => {
        tagMgrOpen = !tagMgrOpen;
        if (tagMgrOpen) { historyOpen = false; tplOpen = false; settingsOpen = false; closeMenuState(); }
        render();
      });
      filterTagBar.appendChild(mgrBtn);
    } else {
      filterTagBar.hidden = true;
      filterTagBar.innerHTML = "";
    }
  }

  // Persistent quick bar updated in place so buttons never flash or rebuild on click.
  const qb = $("quickBar");
  if (qb) {
    const dateModes = ["all", "today", "week"];
    const doneModes = ["all", "open", "done"];
    if (!qbRefs) {
      qb.innerHTML = "";
      const makePersistentQb = (glyph, onClick, extraCls) => {
        const b = el("button", "qb" + (extraCls ? " " + extraCls : ""));
        b.type = "button";
        const ico = glyph ? icEl(glyph) : null;
        if (ico) b.appendChild(ico);
        const lbl = document.createElement("span");
        lbl.className = "qb-lbl";
        b.appendChild(lbl);
        b.addEventListener("click", onClick);
        return { btn: b, ico, lbl };
      };
      const seg = el("div", "qb-seg");
      const dateRef = makePersistentQb(G.calendar, () => {
        closeSidePanels();
        closeMenuState();
        const cur = dateModes.indexOf(state.view.dateMode);
        state.view.dateMode = dateModes[((cur < 0 ? 0 : cur) + 1) % dateModes.length];
        animateListSwap = true;
        save();
        render();
      }, "qb-date");
      seg.appendChild(dateRef.btn);
      seg.appendChild(el("span", "qb-sep"));
      const doneRef = makePersistentQb(G.check, () => {
        closeSidePanels();
        closeMenuState();
        const cur = doneModes.indexOf(state.view.doneMode);
        state.view.doneMode = doneModes[((cur < 0 ? 0 : cur) + 1) % doneModes.length];
        animateListSwap = true;
        save();
        render();
      }, "qb-done");
      seg.appendChild(doneRef.btn);
      qb.appendChild(seg);

      const viewGrp = el("div", "qb-group");
      const sortRef = makePersistentQb(G.sort, () => {
        if (historyOpen || settingsOpen) { historyOpen = false; settingsOpen = false; }
        state.view.sort = SORTS[(SORTS.indexOf(state.view.sort) + 1) % SORTS.length];
        captureFlipPositions();
        save();
        render();
        playFlipPositions();
      });
      const groupRef = makePersistentQb(G.group, () => {
        if (historyOpen || settingsOpen) { historyOpen = false; settingsOpen = false; }
        state.view.group = GROUPS[(GROUPS.indexOf(state.view.group) + 1) % GROUPS.length];
        captureFlipPositions();
        save();
        render();
        playFlipPositions();
      });
      viewGrp.appendChild(sortRef.btn);
      viewGrp.appendChild(groupRef.btn);
      qb.appendChild(viewGrp);

      const toolsGrp = el("div", "qb-tools");
      const filterRef = makePersistentQb(G.filter, () => {
        if (historyOpen || settingsOpen) { historyOpen = false; settingsOpen = false; }
        filterOpen = !filterOpen;
        if (!filterOpen) tagMgrOpen = false;
        render();
        if (filterOpen) setTimeout(() => { if ($("filterInput")) $("filterInput").focus(); }, 60);
      }, "qb-icon-tool");
      const histRef = makePersistentQb(G.history, () => {
        const next = !historyOpen;
        closeSidePanels();
        historyOpen = next;
        if (historyOpen) closeMenuState();
        animateListSwap = true;
        render();
      }, "qb-icon-tool");
      const tplRef = makePersistentQb(G.note, () => {
        const next = !tplOpen;
        closeSidePanels();
        tplOpen = next;
        if (tplOpen) closeMenuState();
        render();
      }, "qb-icon-tool");
      const setRef = makePersistentQb(G.settings, () => {
        const next = !settingsOpen;
        closeSidePanels();
        settingsOpen = next;
        if (settingsOpen) closeMenuState();
        animateListSwap = true;
        render();
      }, "qb-icon-tool qb-settings");
      toolsGrp.appendChild(filterRef.btn);
      toolsGrp.appendChild(histRef.btn);
      toolsGrp.appendChild(tplRef.btn);
      toolsGrp.appendChild(setRef.btn);
      qb.appendChild(toolsGrp);

      qbRefs = { dateRef, doneRef, sortRef, groupRef, filterRef, histRef, tplRef, setRef };
    }

    const inSubView = historyOpen || settingsOpen;
    const curDate = dateModes.indexOf(v.dateMode) >= 0 ? v.dateMode : "all";
    const dateIcons = { all: "\uE787", today: "\uE8BF", week: "\uE8C0" };
    if (qbRefs.dateRef.ico) qbRefs.dateRef.ico.textContent = dateIcons[curDate];
    qbRefs.dateRef.lbl.textContent = {
      all: t.modeAll,
      today: pickLang({ en: "Today", "zh-CN": "今天", "zh-TW": "今天" }),
      week: pickLang({ en: "Week", "zh-CN": "本周", "zh-TW": "本週" })
    }[curDate];
    qbRefs.dateRef.btn.classList.toggle("on", curDate !== "all" && !inSubView);
    qbRefs.dateRef.btn.title = pickLang({ en: "Date range (All / Today / Week)", "zh-CN": "时间范围（全部 / 今天 / 本周）", "zh-TW": "時間範圍（全部 / 今天 / 本週）" });

    const curDone = doneModes.indexOf(v.doneMode) >= 0 ? v.doneMode : "all";
    const doneIcons = { all: "\uE8FD", open: "\uE739", done: "\uE73A" };
    if (qbRefs.doneRef.ico) qbRefs.doneRef.ico.textContent = doneIcons[curDone];
    qbRefs.doneRef.lbl.textContent = { all: t.modeAll, open: t.modeOpen, done: t.modeDone }[curDone];
    qbRefs.doneRef.btn.classList.toggle("on", curDone !== "all" && !inSubView);
    qbRefs.doneRef.btn.title = pickLang({ en: "Status (All / Open / Done)", "zh-CN": "完成状态（全部 / 未完成 / 已完成）", "zh-TW": "完成狀態（全部 / 未完成 / 已完成）" });

    const sortIcons = { manual: G.sort, priority: "\uE7C1", due: G.clock, created: G.recent };
    if (qbRefs.sortRef.ico) qbRefs.sortRef.ico.textContent = sortIcons[v.sort] || G.sort;
    qbRefs.sortRef.lbl.textContent = pickLang(SORT_LABEL[v.sort]);
    qbRefs.sortRef.btn.title = t.sort + ": " + qbRefs.sortRef.lbl.textContent;

    const groupIcons = { none: G.group, tag: "\uE8EC", priority: "\uE7C1", due: G.calendar };
    if (qbRefs.groupRef.ico) qbRefs.groupRef.ico.textContent = groupIcons[v.group] || G.group;
    qbRefs.groupRef.lbl.textContent = pickLang(GROUP_LABEL[v.group]);
    qbRefs.groupRef.btn.title = t.group + ": " + qbRefs.groupRef.lbl.textContent;

    const hasActiveFilter = !!(v.text.trim() || v.tagFilter);
    qbRefs.filterRef.lbl.textContent = t.filterBtn;
    qbRefs.filterRef.btn.title = t.filterBtn;
    qbRefs.filterRef.btn.classList.toggle("on", filterOpen);
    qbRefs.filterRef.btn.classList.toggle("has-dot", hasActiveFilter && !filterOpen);

    qbRefs.histRef.lbl.textContent = t.history;
    qbRefs.histRef.btn.title = t.history;
    qbRefs.histRef.btn.classList.toggle("on", historyOpen);

    qbRefs.tplRef.lbl.textContent = pickLang({ en: "Templates", "zh-CN": "模板", "zh-TW": "範本" });
    qbRefs.tplRef.btn.title = qbRefs.tplRef.lbl.textContent;
    qbRefs.tplRef.btn.classList.toggle("on", tplOpen);

    qbRefs.setRef.lbl.textContent = t.settings;
    qbRefs.setRef.btn.title = t.settings + " (,)";
    qbRefs.setRef.btn.classList.toggle("on", settingsOpen);
  }

  const list = $("list");
  const shouldAnimateSwap = animateListSwap;
  animateListSwap = false;
  const wasEmptyKey = prevEmptyKey;
  prevEmptyKey = "";
  list.innerHTML = "";
  const playSwap = () => {
    list.classList.remove("anim-swap");
    void list.offsetWidth;
    list.classList.add("anim-swap");
  };
  const panelWrap = $("panelWrap");
  const panelInner = $("panelInner");
  const panelKind = settingsOpen ? "settings" : (historyOpen ? "hist" : (tagMgrOpen ? "tags" : (tplOpen ? "tpl" : "")));
  const isFullPanel = panelKind === "hist" || panelKind === "settings";

  const setPanelExpanded = (open, full) => {
    if (!panelWrap || !panelInner) return;
    if (panelClearTimer) { clearTimeout(panelClearTimer); panelClearTimer = null; }
    panelWrap.classList.toggle("panel-full", !!full);
    if (open) {
      if (!panelWrap.classList.contains("expanded")) {
        void panelWrap.offsetHeight;
        requestAnimationFrame(() => panelWrap.classList.add("expanded"));
      }
    } else if (panelWrap.classList.contains("expanded")) {
      panelWrap.classList.remove("expanded");
      panelClearTimer = setTimeout(() => {
        panelClearTimer = null;
        if (!panelWrap.classList.contains("expanded")) {
          panelWrap.classList.remove("panel-full");
          panelInner.innerHTML = "";
        }
      }, 240);
    } else {
      panelWrap.classList.remove("panel-full");
      panelInner.innerHTML = "";
    }
  };

  if (panelWrap && panelInner) {
    const prevPanelScroll = panelInner.querySelector(".panel-scroll");
    const prevScrollTop = prevPanelScroll ? prevPanelScroll.scrollTop : 0;
    if (panelKind === "settings") {
      const keepScroll = lastPanelKind === "settings" && lastSettingsTab === settingsTab;
      const tabSwitched = lastPanelKind === "settings" && lastSettingsTab !== settingsTab;
      panelInner.innerHTML = "";
      renderSettingsPanel(panelInner, c);
      if (tabSwitched) {
        const nextBody = panelInner.querySelector(".set-body");
        if (nextBody) nextBody.classList.add("anim-tab");
      } else if (lastPanelKind !== "settings") {
        const card = panelInner.querySelector(".panel-full-card");
        if (card) card.classList.add("anim-panel-in");
      }
      if (keepScroll && prevScrollTop > 0) {
        const nextScroll = panelInner.querySelector(".panel-scroll");
        if (nextScroll) nextScroll.scrollTop = prevScrollTop;
      }
      setPanelExpanded(true, true);
      lastPanelKind = "settings";
      lastSettingsTab = settingsTab;
      list.style.display = "none";
      renderPopover();
      return;
    }
    if (panelKind === "hist") {
      const keepScroll = lastPanelKind === "hist";
      panelInner.innerHTML = "";
      renderHistoryPanel(panelInner, c);
      if (!keepScroll) {
        const card = panelInner.querySelector(".panel-full-card");
        if (card) card.classList.add("anim-panel-in");
      }
      if (keepScroll && prevScrollTop > 0) {
        const nextScroll = panelInner.querySelector(".panel-scroll");
        if (nextScroll) nextScroll.scrollTop = prevScrollTop;
      }
      setPanelExpanded(true, true);
      lastPanelKind = "hist";
      lastSettingsTab = "";
      list.style.display = "none";
      renderPopover();
      return;
    }
    list.style.display = "";
    if (panelKind === "tags") {
      panelInner.innerHTML = "";
      const panel = el("div", "inline-panel compact-panel");
      const head = el("div", "inline-panel-head");
      head.appendChild(el("span", "", pickLang({ en: "Manage tags", "zh-CN": "管理标签", "zh-TW": "管理標籤" })));
      head.appendChild(makeSw("×", false, () => { tagMgrOpen = false; render(); }));
      panel.appendChild(head);
      const scrollBox = el("div", "compact-panel-scroll");
      for (const tag of allTags()) {
        const row = el("div", "inline-panel-row");
        const inp = el("input", "input");
        inp.value = tag;
        inp.maxLength = MAX_TAG;
        row.appendChild(inp);
        row.appendChild(makeSw(pickLang({ en: "Rename", "zh-CN": "改名", "zh-TW": "改名" }), false, () => {
          const next = cleanText(inp.value, MAX_TAG);
          if (!next || next === tag) return;
          for (const it of state.items) {
            const i = it.tags.indexOf(tag);
            if (i >= 0) {
              if (it.tags.indexOf(next) < 0) it.tags[i] = next;
              else it.tags.splice(i, 1);
            }
          }
          if (state.view.tagFilter === tag) state.view.tagFilter = next;
          save(); render();
        }));
        row.appendChild(makeSw(pickLang({ en: "Delete", "zh-CN": "删", "zh-TW": "刪" }), false, () => {
          for (const it of state.items) {
            const i = it.tags.indexOf(tag);
            if (i >= 0) it.tags.splice(i, 1);
          }
          if (state.view.tagFilter === tag) state.view.tagFilter = "";
          save(); render();
        }));
        scrollBox.appendChild(row);
      }
      panel.appendChild(scrollBox);
      panelInner.appendChild(panel);
      setPanelExpanded(true, false);
      lastPanelKind = "tags";
    } else if (panelKind === "tpl") {
      if (!Array.isArray(state.templates)) state.templates = defaultTemplates();
      panelInner.innerHTML = "";
      const panel = el("div", "inline-panel compact-panel");
      const head = el("div", "inline-panel-head");
      head.appendChild(el("span", "", pickLang({ en: "Task templates", "zh-CN": "待办模板", "zh-TW": "待辦範本" })));
      head.appendChild(makeSw("×", false, () => { tplOpen = false; render(); }));
      panel.appendChild(head);
      const scrollBox = el("div", "compact-panel-scroll");
      for (let ti = 0; ti < state.templates.length; ti++) {
        const tp = state.templates[ti];
        const row = el("div", "inline-panel-row");
        const info = el("span", "tpl-name", tp.name + (tp.subs && tp.subs.length ? " (" + tp.subs.length + ")" : ""));
        row.appendChild(info);
        row.appendChild(makeSw(pickLang({ en: "Use", "zh-CN": "应用", "zh-TW": "套用" }), false, () => {
          if (state.items.length >= MAX_ITEMS) { toast(fmt(t.limit, MAX_ITEMS)); return; }
          const parent = newTask({ text: tp.name, priority: tp.priority || "none", tags: (tp.tags || []).slice(), parent: 0 });
          state.items.push(parent);
          for (const sub of (tp.subs || [])) {
            if (state.items.length >= MAX_ITEMS) break;
            state.items.push(newTask({ text: sub, priority: "none", parent: parent.id }));
          }
          lastAddedId = parent.id;
          tplOpen = false;
          save(); render();
          toast(pickLang({ en: "Template created", "zh-CN": "已从模板创建待办", "zh-TW": "已從範本建立待辦" }));
        }));
        row.appendChild(makeSw("×", false, () => {
          state.templates.splice(ti, 1);
          save(); render();
        }));
        scrollBox.appendChild(row);
      }
      panel.appendChild(scrollBox);
      const addRow = el("div", "inline-panel-row");
      const tpName = el("input", "input");
      tpName.placeholder = pickLang({ en: "New template name", "zh-CN": "新模板名称", "zh-TW": "新範本名稱" });
      const tpSubs = el("input", "input");
      tpSubs.placeholder = pickLang({ en: "Subtasks (comma separated)", "zh-CN": "子待办（逗号分隔）", "zh-TW": "子待辦（逗號分隔）" });
      const saveTpl = () => {
        const name = cleanText(tpName.value, MAX_TEXT);
        if (!name) return;
        const subs = String(tpSubs.value || "").split(/[,，]/).map(s => cleanText(s, MAX_TEXT)).filter(Boolean).slice(0, 20);
        state.templates.push({ name, priority: "none", tags: [], subs });
        save(); render();
      };
      tpName.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); saveTpl(); } });
      tpSubs.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); saveTpl(); } });
      addRow.appendChild(tpName);
      addRow.appendChild(tpSubs);
      addRow.appendChild(makeSw(pickLang({ en: "Save", "zh-CN": "保存", "zh-TW": "儲存" }), false, saveTpl));
      panel.appendChild(addRow);
      panelInner.appendChild(panel);
      setPanelExpanded(true, false);
      lastPanelKind = "tpl";
    } else if (lastPanelKind) {
      setPanelExpanded(false, false);
      lastPanelKind = "";
    }
  }

  // Multi-select batch action bar (Ctrl/Cmd + click rows to select multiple).
  if (multiSel.size > 0) {
    const validIds = Array.from(multiSel).filter(id => !!findItem(id));
    multiSel = new Set(validIds);
    if (validIds.length > 0) {
      const bb = el("div", "batch-bar");
      bb.appendChild(el("span", "batch-cnt", pickLang({
        en: validIds.length + " selected",
        "zh-CN": "已选 " + validIds.length + " 项",
        "zh-TW": "已選 " + validIds.length + " 項"
      })));
      bb.appendChild(makeSw(pickLang({ en: "Done", "zh-CN": "完成", "zh-TW": "完成" }), false, () => {
        for (const id of validIds) setDone(id, true, true);
        multiSel.clear(); save(); render();
      }));
      bb.appendChild(makeSw(pickLang({ en: "Undone", "zh-CN": "未完成", "zh-TW": "未完成" }), false, () => {
        for (const id of validIds) setDone(id, false, true);
        multiSel.clear(); save(); render();
      }));
      bb.appendChild(makeSw(pickLang({ en: "Delete", "zh-CN": "删除", "zh-TW": "刪除" }), false, () => {
        const msg = pickLang({
          en: "Deleted " + validIds.length + " task(s)",
          "zh-CN": "已删除 " + validIds.length + " 项任务",
          "zh-TW": "已刪除 " + validIds.length + " 項任務"
        });
        multiSel.clear();
        deleteItemsWithUndo(validIds, msg);
      }));
      bb.appendChild(makeSw(pickLang({ en: "Cancel", "zh-CN": "取消", "zh-TW": "取消" }), false, () => {
        multiSel.clear(); render();
      }));
      list.appendChild(bb);
    }
  }

  // Tree-aware filtering: a root stays visible if it matches OR any of its subtasks match.
  const hasSearch = !!(v.text.trim() || v.tagFilter);
  const childMatchMap = new Map();
  let rootItems = [];
  for (const r of roots()) {
    if (c.hideDone && r.done) continue;
    const rawKids = childrenOf(r.id).filter(k => !(c.hideDone && k.done));
    const rootHit = matchesFilter(r);
    const matchedKids = rawKids.filter(matchesFilter);
    if (rootHit) {
      rootItems.push(r);
      // If the root itself matches, keep all its subtasks (respecting doneMode if set to done/open? keep visible unless hideDone).
      childMatchMap.set(r.id, { kids: rawKids, forceExpand: false });
    } else if (matchedKids.length > 0 && (hasSearch || v.dateMode !== "all")) {
      rootItems.push(r);
      childMatchMap.set(r.id, { kids: matchedKids, forceExpand: true });
    }
  }

  const effectiveGroup = v.dateMode === "week" ? "due" : v.group;
  const effectiveSort = v.dateMode === "week" ? "due" : v.sort;
  const grouped = groupAndSort(rootItems, effectiveGroup, effectiveSort, c);
  let visible = 0;
  let lastGroup = "";
  let shownRoots = 0;
  for (let i = 0; i < grouped.length; i++) {
    const { item, group: gtitle } = grouped[i];
    if (visible >= c.maxVisible || list.children.length > 300) break;
    shownRoots = i + 1;
    if (gtitle && gtitle !== lastGroup) {
      list.appendChild(el("div", "group", gtitle));
      lastGroup = gtitle;
    }
    const entry = childMatchMap.get(item.id) || { kids: [], forceExpand: false };
    const allKids = sortList(entry.kids, v.sort);
    const showSubAdd = inlineSubAddId === item.id;
    const isExpanded = !item.collapsed || entry.forceExpand || showSubAdd;
    if (allKids.length || showSubAdd) {
      const grp = el("div", "task-group" + (isExpanded ? " expanded" : ""));
      if (item.bgColor) grp.dataset.bg = item.bgColor;
      grp.appendChild(taskNode(item, false, c));
      visible++;
      const subWrap = el("div", "sub-wrap");
      const subInner = el("div", "sub-inner");
      for (const kid of allKids) {
        subInner.appendChild(taskNode(kid, true, c));
        if (isExpanded) visible++;
      }
      if (showSubAdd) subInner.appendChild(inlineSubAddNode(item));
      subWrap.appendChild(subInner);
      grp.appendChild(subWrap);
      list.appendChild(grp);
    } else {
      list.appendChild(taskNode(item, false, c));
      visible++;
    }
  }
  if (shownRoots < grouped.length) list.appendChild(el("div", "empty", fmt(t.more, grouped.length - shownRoots)));
  if (!grouped.length) {
    const hasFilter = !!(v.text || v.tagFilter);
    const isEmptyDoneView = v.doneMode === "open" || v.dateMode === "today" || v.dateMode === "week";
    const cheer = (!hasFilter && isEmptyDoneView && st.done > 0)
      ? pickLang({ en: "All clear! Great job.", "zh-CN": "全部搞定了，干得漂亮！", "zh-TW": "全部搞定了，幹得漂亮！" })
      : (hasFilter ? t.emptyFilter : t.empty);
    const emptyKind = hasFilter ? "f" : ((isEmptyDoneView && st.done > 0) ? "d" : "n");
    const curEmptyKey = cheer + "|" + emptyKind;
    prevEmptyKey = curEmptyKey;
    const emptyEl = el("div", "empty", cheer);
    const acts = el("div", "empty-actions");
    if (hasFilter) {
      const clrBtn = el("button", "empty-clear", t.clearFilter);
      clrBtn.type = "button";
      clrBtn.addEventListener("click", () => {
        state.view.text = "";
        state.view.tagFilter = "";
        if ($("filterInput")) $("filterInput").value = "";
        save();
        render();
      });
      acts.appendChild(clrBtn);
    } else if (isEmptyDoneView && st.done > 0) {
      const doneBtn = el("button", "empty-clear", pickLang({ en: "View completed", "zh-CN": "查看已完成", "zh-TW": "檢視已完成" }));
      doneBtn.type = "button";
      doneBtn.addEventListener("click", () => {
        state.view.doneMode = "done";
        animateListSwap = true;
        save();
        render();
      });
      acts.appendChild(doneBtn);
    }
    if (acts.children.length) emptyEl.appendChild(acts);
    list.appendChild(emptyEl);
    if (shouldAnimateSwap && curEmptyKey !== wasEmptyKey) playSwap();
  } else if (shouldAnimateSwap) {
    playSwap();
  }

  if (inlineSubAddId) {
    const inp = $("inlineSubAddInput");
    if (inp && document.activeElement !== inp) inp.focus();
  }
  lastAddedId = 0;
  lastExpandedParentId = 0;
  renderPopover();
  scheduleMarquees();
}

function renderHistoryPanel(container, c) {
  const wrap = el("div", "inline-panel panel-full-card hist-panel");
  const doneItems = state.items
    .filter(x => x.done && !x.parent)
    .sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const today = todayMs();
  const weekStart = addDays(today, -6);
  const todayCount = doneItems.filter(x => x.doneAt >= today).length;
  const weekCount = doneItems.filter(x => x.doneAt >= weekStart).length;

  const head = el("div", "panel-sticky-head");
  const titleBox = el("div", "panel-title-group");
  titleBox.appendChild(icEl(G.history, "panel-title-ico"));
  titleBox.appendChild(el("span", "panel-title-txt", t.history));
  head.appendChild(titleBox);
  const closeBtn = el("button", "panel-close-btn", "×");
  closeBtn.type = "button";
  closeBtn.title = t.historyBack;
  closeBtn.addEventListener("click", () => { historyOpen = false; animateListSwap = true; render(); });
  head.appendChild(closeBtn);
  wrap.appendChild(head);

  const bar = el("div", "hist-bar");
  const topRow = el("div", "hist-row");
  const statsWrap = el("div", "hist-stats-inline");
  const statPairs = [
    [todayCount, t.historyToday],
    [weekCount, t.historyWeek],
    [doneItems.length, t.historyAll]
  ];
  for (const [num, lbl] of statPairs) {
    const pill = el("span", "hist-stat-pill");
    pill.appendChild(el("span", "hist-lbl", lbl));
    pill.appendChild(el("span", "hist-num", String(num)));
    statsWrap.appendChild(pill);
  }
  topRow.appendChild(statsWrap);

  const backupWrap = el("div", "hist-archive-inline");
  if (doneItems.length) {
    backupWrap.appendChild(makeSw(t.clearDone, false, clearCompletedTasks));
  }
  backupWrap.appendChild(makeSw(pickLang({ en: "Export", "zh-CN": "导出", "zh-TW": "匯出" }), false, exportBackup));
  backupWrap.appendChild(makeSw(pickLang({ en: "Import", "zh-CN": "导入", "zh-TW": "匯入" }), false, importBackup));
  topRow.appendChild(backupWrap);
  bar.appendChild(topRow);

  const archRow = el("div", "hist-row");
  const archWrap = el("div", "hist-archive-inline");
  archWrap.appendChild(el("span", "hist-arch-lbl", t.autoArchive));
  for (const days of ARCHIVE_DAYS_OPTS) {
    const lbl = days === 0 ? t.archiveOff : fmt(t.archiveDays, days);
    const btn = makeSw(lbl, (state.autoArchiveDays || 0) === days, () => {
      state.autoArchiveDays = days;
      runAutoArchive(true);
      save();
      render();
    });
    archWrap.appendChild(btn);
  }
  archRow.appendChild(archWrap);
  bar.appendChild(archRow);
  wrap.appendChild(bar);

  const scrollBody = el("div", "panel-scroll hist-list");
  if (!doneItems.length) {
    scrollBody.appendChild(el("div", "empty", t.historyEmpty));
  } else {
    let lastDayKey = "";
    for (const item of doneItems.slice(0, 150)) {
      const dayKey = item.doneAt ? String(dayStart(item.doneAt)) : "none";
      if (dayKey !== lastDayKey) {
        const dLabel = item.doneAt ? dueLabel(item.doneAt, c.dateStyle, today) : t.groupNone;
        scrollBody.appendChild(el("div", "group", dLabel));
        lastDayKey = dayKey;
      }
      const row = el("div", "hist-item");
      row.appendChild(el("span", "hist-item-text", item.text));
      if (item.archived) row.appendChild(el("span", "hist-item-arch", t.archivedTag));
      if (item.doneAt) {
        const d = new Date(item.doneAt);
        row.appendChild(el("span", "hist-item-time", pad2(d.getHours()) + ":" + pad2(d.getMinutes())));
      }
      const rb = el("button", "hist-restore");
      rb.type = "button";
      rb.appendChild(icEl(G.restore));
      rb.appendChild(document.createTextNode(t.restoreTask));
      rb.addEventListener("click", e => { e.stopPropagation(); restoreTask(item.id); });
      row.appendChild(rb);
      scrollBody.appendChild(row);
    }
  }
  wrap.appendChild(scrollBody);
  container.appendChild(wrap);
}

function focusAddInput() {
  closeMenuState();
  closeSidePanels();
  inlineSubAddId = 0;
  render();
  const applyFocus = () => {
    const add = $("addInput");
    if (!add) return;
    add.focus();
    const len = add.value.length;
    try { add.setSelectionRange(len, len); } catch (e) {}
  };
  applyFocus();
  if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(applyFocus);
  setTimeout(applyFocus, 80);
  setTimeout(applyFocus, 180);
}

function visibleTaskIds() {
  const list = $("list");
  if (!list) return [];
  return Array.from(list.querySelectorAll(".task[data-id]")).map(n => Number(n.dataset.id)).filter(Boolean);
}

function selectByDelta(delta) {
  const ids = visibleTaskIds();
  if (!ids.length) { selectedId = 0; return; }
  const idx = ids.indexOf(selectedId);
  const nextIdx = idx < 0 ? (delta > 0 ? 0 : ids.length - 1) : Math.max(0, Math.min(ids.length - 1, idx + delta));
  selectedId = ids[nextIdx];
  render();
  const node = $("list").querySelector('.task[data-id="' + selectedId + '"]');
  if (node && node.scrollIntoView) node.scrollIntoView({ block: "nearest" });
}

let flipMap = null;
function captureFlipPositions() {
  flipMap = new Map();
  const list = $("list");
  if (!list) return;
  for (const node of list.children) {
    const taskEl = node.classList.contains("task-group") ? node.querySelector(".task[data-id]") : node;
    const id = taskEl && taskEl.dataset ? taskEl.dataset.id : "";
    if (id) flipMap.set(id, node.getBoundingClientRect().top);
  }
}

function playFlipPositions() {
  if (!flipMap || !flipMap.size) return;
  const list = $("list");
  if (!list) { flipMap = null; return; }
  const moved = [];
  for (const node of list.children) {
    const taskEl = node.classList.contains("task-group") ? node.querySelector(".task[data-id]") : node;
    const id = taskEl && taskEl.dataset ? taskEl.dataset.id : "";
    if (!id || !flipMap.has(id)) continue;
    const dy = flipMap.get(id) - node.getBoundingClientRect().top;
    if (Math.abs(dy) > 1) {
      node.style.transition = "none";
      node.style.transform = "translateY(" + dy + "px)";
      moved.push(node);
    }
  }
  flipMap = null;
  if (!moved.length) return;
  requestAnimationFrame(() => {
    for (const node of moved) {
      node.style.transition = "transform .26s cubic-bezier(.22, 1, .36, 1)";
      node.style.transform = "translateY(0)";
    }
    setTimeout(() => {
      for (const node of moved) {
        node.style.transition = "";
        node.style.transform = "";
      }
    }, 280);
  });
}

function makeSw(label, on, onClick, glyph) {
  const b = el("button", "sw" + (on ? " on" : ""));
  b.type = "button";
  if (glyph) b.appendChild(icEl(glyph));
  b.appendChild(document.createTextNode(label));
  b.addEventListener("click", onClick);
  return b;
}

// --- events ---
const addInputEl = $("addInput");
const addSubmitEl = $("addSubmit");
const submitAddInput = () => {
  const val = cleanText(addInputEl.value, MAX_TEXT);
  if (!val) return;
  if (historyOpen || settingsOpen) { historyOpen = false; settingsOpen = false; }
  addTask(val, 0);
  addInputEl.value = "";
  if (addSubmitEl) addSubmitEl.hidden = true;
};
addInputEl.addEventListener("input", () => {
  if (addSubmitEl) addSubmitEl.hidden = !addInputEl.value.trim();
});
addInputEl.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    submitAddInput();
  }
});
if (addSubmitEl) {
  addSubmitEl.addEventListener("click", () => {
    submitAddInput();
    addInputEl.focus();
  });
}
addInputEl.addEventListener("paste", e => {
  const text = e.clipboardData && e.clipboardData.getData ? e.clipboardData.getData("text/plain") : "";
  if (!text || text.indexOf("\n") < 0) return;
  const lines = text
    .split(/\r?\n/)
    .map(l => l.replace(/^\s*(?:[-*•]|\d+[.)]|\[[ xX]\])\s+/, "").trim())
    .filter(Boolean);
  if (lines.length < 2) return;
  e.preventDefault();
  if (historyOpen || settingsOpen) { historyOpen = false; settingsOpen = false; }
  let added = 0;
  for (const line of lines) {
    if (state.items.length >= MAX_ITEMS) break;
    if (addTask(line, 0, { silent: true })) added++;
  }
  if (added > 0) {
    addInputEl.value = "";
    if (addSubmitEl) addSubmitEl.hidden = true;
    save();
    render();
    toast(pickLang({
      en: "Added " + added + " tasks",
      "zh-CN": "已批量添加 " + added + " 条待办",
      "zh-TW": "已批次新增 " + added + " 筆待辦"
    }));
  }
});

const progressEl = $("progress");
if (progressEl) {
  progressEl.addEventListener("click", () => {
    const next = !historyOpen;
    closeSidePanels();
    historyOpen = next;
    if (historyOpen) closeMenuState();
    animateListSwap = true;
    render();
  });
}

const filterClearEl = $("filterClear");
if (filterClearEl) {
  filterClearEl.title = t.clearFilter;
  filterClearEl.addEventListener("click", () => {
    state.view.text = "";
    state.view.tagFilter = "";
    filterInputEl.value = "";
    save();
    render();
    filterInputEl.focus();
  });
}

const filterInputEl = $("filterInput");
filterInputEl.maxLength = MAX_FILTER;
filterInputEl.addEventListener("compositionstart", () => { filterComposing = true; });
filterInputEl.addEventListener("compositionend", () => {
  filterComposing = false;
  state.view.text = String(filterInputEl.value || "").slice(0, MAX_FILTER);
  render();
  filterInputEl.focus();
});
filterInputEl.addEventListener("input", () => {
  if (filterComposing) return;
  state.view.text = String(filterInputEl.value || "").slice(0, MAX_FILTER);
  if (filterTimer) clearTimeout(filterTimer);
  filterTimer = setTimeout(() => {
    filterTimer = null;
    render({ skipPost: true });
    if (document.activeElement !== filterInputEl) filterInputEl.focus();
  }, 80);
});

document.addEventListener("click", e => {
  if (!expandedId) return;
  const pop = $("popover");
  if (pop && pop.contains(e.target)) return;
  if (e.target.closest && e.target.closest(".clickable, .more")) return;
  closeMenu();
});
$("list").addEventListener("scroll", () => { hideHoverCard(); if (expandedId) closeMenu(); });
$("list").addEventListener("dragover", e => {
  if (!dragId) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  $("list").classList.add("drag-root-end");
});
$("list").addEventListener("dragleave", e => {
  if (e.relatedTarget && $("list").contains(e.relatedTarget)) return;
  $("list").classList.remove("drag-root-end");
});
$("list").addEventListener("drop", e => {
  $("list").classList.remove("drag-root-end");
  if (!dragId) return;
  const drag = findItem(dragId);
  dragId = 0;
  if (!drag) return;
  e.preventDefault();
  drag.parent = 0;
  const from = state.items.indexOf(drag);
  if (from >= 0) {
    state.items.splice(from, 1);
    state.items.push(drag);
  }
  if (state.view.sort !== "manual") {
    state.view.sort = "manual";
    toast(t.switchedManual);
  }
  save();
  render();
});
const quickBarEl = $("quickBar");
if (quickBarEl) {
  quickBarEl.addEventListener("wheel", e => {
    if (quickBarEl.scrollWidth <= quickBarEl.clientWidth + 1) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      quickBarEl.scrollLeft += e.deltaY;
    }
  }, { passive: false });
}
$("list").addEventListener("wheel", e => {
  const list = $("list");
  if (list.scrollHeight <= list.clientHeight + 1) return;
  e.preventDefault();
  const rowH = list.querySelector(".task") ? list.querySelector(".task").offsetHeight : 32;
  list.scrollTop += e.deltaMode === 1 ? e.deltaY * rowH : e.deltaY;
}, { passive: false });
window.addEventListener("resize", () => {
  if (expandedId) renderPopover();
  scheduleMarquees();
});
window.addEventListener("blur", () => {
  hideHoverCard();
  if (expandedId) closeMenu();
});

// Unified capture-phase Escape handler: closes whichever overlay/panel is topmost.
window.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const active = document.activeElement;
  if (active && active.classList && (active.classList.contains("inline-rename") || active.classList.contains("inline-subadd"))) {
    return;
  }
  const lb = $("lightbox");
  if (lb && !lb.hidden) { e.preventDefault(); e.stopPropagation(); closeLightbox(); return; }
  if (expandedId) { e.preventDefault(); e.stopPropagation(); closeMenu(); return; }
  const hc = $("hoverCard");
  if (hc && !hc.hidden) { e.preventDefault(); e.stopPropagation(); hideHoverCard(); return; }
  if (settingsOpen) { e.preventDefault(); e.stopPropagation(); settingsOpen = false; animateListSwap = true; render(); return; }
  if (historyOpen) { e.preventDefault(); e.stopPropagation(); historyOpen = false; animateListSwap = true; render(); return; }
  if (tplOpen) { e.preventDefault(); e.stopPropagation(); tplOpen = false; render(); return; }
  if (tagMgrOpen) { e.preventDefault(); e.stopPropagation(); tagMgrOpen = false; render(); return; }
  if (inlineSubAddId) { e.preventDefault(); e.stopPropagation(); inlineSubAddId = 0; render(); return; }
  if (multiSel.size > 0) { e.preventDefault(); e.stopPropagation(); multiSel.clear(); render(); return; }
  if (filterOpen || selectedId) {
    e.preventDefault();
    e.stopPropagation();
    filterOpen = false;
    selectedId = 0;
    if (active && active.blur) active.blur();
    render();
  }
}, true);

// Keyboard navigation when focus is outside inputs and no popup/panel is open.
document.addEventListener("keydown", e => {
  const k = e.key;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || expandedId) return;
  if (k === ",") {
    e.preventDefault();
    const next = !settingsOpen;
    closeSidePanels();
    settingsOpen = next;
    if (settingsOpen) closeMenuState();
    animateListSwap = true;
    render();
    return;
  }
  if (historyOpen || settingsOpen || tplOpen || tagMgrOpen) return;
  if (k === "ArrowDown" || k === "j") { e.preventDefault(); selectByDelta(1); }
  else if (k === "ArrowUp" || k === "k") { e.preventDefault(); selectByDelta(-1); }
  else if (k === "/") {
    e.preventDefault();
    filterOpen = true;
    render();
    const fi = $("filterInput");
    if (fi) fi.focus();
  } else if (k === "a" || k === "A") {
    e.preventDefault();
    focusAddInput();
  } else if (selectedId) {
    const item = findItem(selectedId);
    if (!item) { selectedId = 0; return; }
    const anchor = $("list").querySelector('.task[data-id="' + item.id + '"] .more');
    if (k === " ") {
      e.preventDefault();
      animateToggleDone(item.id, !item.done);
    } else if ((k === "+" || (k === "Enter" && e.shiftKey)) && !item.parent) {
      e.preventDefault();
      closeMenuState();
      item.collapsed = false;
      inlineSubAddId = item.id;
      render();
    } else if (k === "e" || k === "E" || k === "Enter") {
      e.preventDefault();
      const row = $("list").querySelector('.task[data-id="' + item.id + '"] .t-text');
      if (row) startInlineRename(item, row);
    } else if (k === "n" || k === "N") {
      e.preventDefault();
      toggleMenu(item.id, "note", anchor, false);
    } else if (k === "s" || k === "S") {
      e.preventDefault();
      const starEl = $("list").querySelector('.task[data-id="' + item.id + '"] .t-star');
      toggleStar(item, starEl);
    } else if (k === "Delete" || k === "Backspace") {
      e.preventDefault();
      removeTask(item.id);
    } else if (k === "ArrowRight" && !item.parent && childrenOf(item.id).length) {
      e.preventDefault();
      if (item.collapsed) { item.collapsed = false; save(); render(); }
    } else if (k === "ArrowLeft" && !item.parent && childrenOf(item.id).length) {
      e.preventDefault();
      if (!item.collapsed) { item.collapsed = true; save(); render(); }
    } else if (k === "d" || k === "D") {
      e.preventDefault();
      toggleMenu(item.id, "due", anchor, false);
    } else if (k === "p" || k === "P") {
      e.preventDefault();
      toggleMenu(item.id, "priority", anchor, false);
    } else if (k === "t" || k === "T") {
      e.preventDefault();
      toggleMenu(item.id, "tags", anchor, false);
    } else if (k === "r" || k === "R") {
      e.preventDefault();
      toggleMenu(item.id, "repeat", anchor, false);
    } else if (k === "c" || k === "C") {
      e.preventDefault();
      toggleMenu(item.id, "color", anchor, false);
    }
  }
});

let themeSyncTimer = null;
let isOccluded = false;
let isHidden = false;
function syncThemeIfChanged(explicitTheme) {
  const mode = resolveTheme(explicitTheme || "");
  if (document.body.dataset.pop !== mode || document.documentElement.dataset.theme !== mode) {
    applyTheme(explicitTheme || "");
    return true;
  }
  return false;
}
function stopThemeSyncTimer() {
  if (themeSyncTimer) {
    clearInterval(themeSyncTimer);
    themeSyncTimer = null;
  }
}
function startThemeSyncTimer() {
  stopThemeSyncTimer();
  themeSyncTimer = setInterval(() => {
    if (!document.hidden && !isHidden && !isOccluded && cfg().popupTheme === "auto") syncThemeIfChanged("");
  }, 3000);
}

if (window.matchMedia) {
  const mqLight = window.matchMedia("(prefers-color-scheme: light)");
  const onScheme = () => {
    if (cfg().popupTheme === "auto") syncThemeIfChanged("");
  };
  if (mqLight.addEventListener) mqLight.addEventListener("change", onScheme);
  else if (mqLight.addListener) mqLight.addListener(onScheme);
}
window.addEventListener("focus", () => syncThemeIfChanged(""));
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) syncThemeIfChanged("");
});

pf.on("show", () => {
  isHidden = false;
  isOccluded = false;
  document.body.classList.remove("is-occluded");
  syncThemeIfChanged("");
  startThemeSyncTimer();
  render();
});
pf.on("occluded", data => {
  const next = !!(data && data.occluded);
  if (next === isOccluded) return;
  isOccluded = next;
  document.body.classList.toggle("is-occluded", isOccluded || isHidden);
  if (isOccluded) stopThemeSyncTimer();
  else if (!isHidden) {
    if (cfg().popupTheme === "auto") syncThemeIfChanged("");
    startThemeSyncTimer();
  }
});
pf.on("hide", () => {
  isHidden = true;
  document.body.classList.add("is-occluded");
  stopThemeSyncTimer();
  flushSave();
  hideHoverCard();
  closeMenuState();
  closeSidePanels();
  filterOpen = false;
  selectedId = 0;
  inlineSubAddId = 0;
  multiSel.clear();
  render();
});
pf.on("theme", next => {
  syncThemeIfChanged(next === "light" || next === "dark" ? next : "");
});
pf.on("lang", () => { t = texts(); render(); });
pf.on("timechange", () => render());
pf.on("command", data => {
  if (!data || typeof data !== "object") return;
  if (data.id === "quick-add") focusAddInput();
});
pf.on("message", data => {
  if (!data || typeof data !== "object") return;
  if (data.type === "flow-todo:focus-add") { focusAddInput(); return; }
  if (data.action === "menu-today") { closeSidePanels(); state.view.dateMode = "today"; save(); render(); }
  else if (data.action === "menu-all") { closeSidePanels(); state.view.dateMode = "all"; state.view.doneMode = "all"; save(); render(); }
  else if (data.action === "menu-snooze") {
    for (const it of state.items) if (!it.done && it.due) snooze(it.id, 10);
  }
});

let fileSeq = 0;
function resolveDropTarget(e) {
  if (e && Number.isFinite(e.x) && Number.isFinite(e.y) && document.elementFromPoint) {
    const elAt = document.elementFromPoint(e.x, e.y);
    if (elAt && elAt.closest) {
      const taskEl = elAt.closest(".task[data-id]");
      if (taskEl) return { kind: "task", id: Number(taskEl.dataset.id) || 0 };
      if (elAt.closest("#entry")) return { kind: "entry", id: 0 };
    }
  }
  if (expandedId) return { kind: "task", id: expandedId };
  return { kind: "new", id: 0 };
}

pf.on("drop", e => {
  if (!e || !e.files) return;
  const files = Array.isArray(e.files) ? e.files : [];
  if (!files.length) return;
  const target = resolveDropTarget(e);
  const entryVal = target.kind === "entry" ? cleanText($("addInput").value, MAX_TEXT) : "";
  if (target.kind === "entry" && entryVal) {
    $("addInput").value = "";
    if ($("addSubmit")) $("addSubmit").hidden = true;
  }

  const canPreviewFiles = !!(pf.data && typeof pf.data.readBytes === "function");
  let pendingBytes = 0;
  files.forEach((file, i) => {
    if (file && file.folder) return;
    const fname = (file && typeof file === "object" && file.name) ? String(file.name) : "";
    if (fname && !isImageFileName(fname)) return;
    const baseName = fname ? fname.replace(/\.[^.]+$/, "") : "";
    const fallbackText = entryVal || baseName || t.image;
    const mime = imageMimeFromName(fname);

    // When the host supports readBytes previews, save straight to disk to keep JSON lean.
    // Otherwise read & compress <=1 MB images inline so thumbnails/lightbox work immediately.
    if (canPreviewFiles && pf.drop && pf.drop.save) {
      saveBig(i, target.id, fallbackText, fname);
      return;
    }
    if (pf.drop && pf.drop.read) {
      pf.drop.read(i).then(b64 => {
        if (!b64) { saveBig(i, target.id, fallbackText, fname); return; }
        const rawUrl = "data:" + mime + ";base64," + b64;
        return compressImageDataUrl(rawUrl, 640, 0.78).then(ref => {
          const size = byteLen(ref) + 256;
          if (byteLen(JSON.stringify(state)) + pendingBytes + size > MAX_SAVE_BYTES) {
            saveBig(i, target.id, fallbackText, fname);
          } else {
            pendingBytes += size;
            attachImage(ref, target.id, fallbackText);
          }
        });
      }).catch(() => saveBig(i, target.id, fallbackText, fname));
    } else if (pf.drop && pf.drop.save) {
      saveBig(i, target.id, fallbackText, fname);
    }
  });
});

function saveBig(i, targetId, fallbackText, fname) {
  if (!pf.drop || !pf.drop.save) { toast(t.imgTooBig); return; }
  fileSeq++;
  const extMatch = /\.([a-z0-9]{2,5})$/i.exec(String(fname || ""));
  const ext = extMatch ? extMatch[1].toLowerCase() : "png";
  const name = "img_" + state.nextId + "_" + i + "_" + fileSeq + "_" + (Date.now() % 100000) + "." + ext;
  pf.drop.save(i, name).then(() => {
    attachImage("file:" + name, targetId, fallbackText);
  }).catch(() => toast(t.imgTooBig));
}

applyTheme("");
load();
if (reminderTimer) clearInterval(reminderTimer);
reminderTimer = setInterval(checkReminders, 30000);
startThemeSyncTimer();
