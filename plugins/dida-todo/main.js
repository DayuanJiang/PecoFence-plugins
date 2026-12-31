// Dida To-do: shows the undone tasks of Dida365 / TickTick in a fence.
// Reads through the official Open API (GET /project, GET /project/{id}/data)
// and completes a task with POST /project/{id}/task/{taskId}/complete.

var MAX_LISTS = 50;
var MAX_TASKS = 120;
var CACHE_NAME = "cache.json";

var state = {
  tasks: [],
  loadedAt: 0,
  loading: false,
  lastTry: 0,
  problems: [],
  key: ""
};

// ---------- language and texts ----------

function zh() {
  return String(pf.lang || "zh-CN").toLowerCase().indexOf("zh") === 0;
}

function serviceName() {
  if (server() === "intl") return "TickTick";
  return zh() ? "滴答清单" : "Dida365";
}

function strings() {
  if (zh()) {
    return {
      refresh: "刷新",
      loading: "正在读取…",
      refreshing: "正在刷新…",
      empty: "没有未完成的任务 🎉",
      emptyToday: "今天没有待办 🎉",
      emptyWeek: "最近 7 天没有待办 🎉",
      emptyInbox: "收集箱是空的 🎉",
      scopeAll: "全部未完成",
      scopeToday: "今天",
      scopeWeek: "最近 7 天",
      scopeInbox: "收集箱",
      today: "今天",
      tomorrow: "明天",
      yesterday: "昨天",
      overdue: function (n) { return "逾期 " + n + " 天"; },
      weekdays: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"],
      months: ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月", "7 月", "8 月", "9 月", "10 月", "11 月", "12 月"],
      dateText: function (y, m, d) { return (y ? y + " 年 " : "") + m + " 月 " + d + " 日"; },
      count: function (n) { return n + " 项"; },
      updated: function (t) { return "更新于 " + t; },
      subtasks: function (d, n) { return "子任务 " + d + "/" + n; },
      openTip: function () { return "在" + serviceName() + "中打开"; },
      priorityHigh: "高优先级",
      priorityMedium: "中优先级",
      errAuth: "API 口令无效或已过期，请在插件设置里检查。",
      errForbidden: "没有权限读取清单（403）。",
      errRate: "请求太频繁，被滴答限流了，请稍后再试。",
      errNetwork: "网络请求失败",
      errShape: "服务返回了无法识别的内容。",
      errServer: "服务器返回错误",
      errPartial: function (n) { return n + " 个清单读取失败"; },
      errMore: "清单超过 50 个，只读取了前 50 个。",
      errNoInbox: "没有在这个账号里找到收集箱清单。",
      helpTitle: "连接滴答清单",
      helpBody: "在栅栏上点右键 →「插件设置」，选择服务并填入 API 口令。",
      helpToken: "口令在滴答清单网页版「头像 → 设置 → 账户与安全 → API 口令」里创建并复制；直接粘贴即可，带 Bearer 前缀也能识别。",
      helpLink: "打开滴答清单网页版"
    };
  }
  return {
    refresh: "Refresh",
    loading: "Loading…",
    refreshing: "Refreshing…",
    empty: "Nothing left to do 🎉",
    emptyToday: "Nothing due today 🎉",
    emptyWeek: "Nothing due in the next 7 days 🎉",
    emptyInbox: "Your Inbox is empty 🎉",
    scopeAll: "All undone",
    scopeToday: "Today",
    scopeWeek: "Next 7 days",
    scopeInbox: "Inbox",
    today: "Today",
    tomorrow: "Tomorrow",
    yesterday: "Yesterday",
    overdue: function (n) { return "Overdue " + n + "d"; },
    weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    dateText: function (y, m, d) { return this.months[m - 1] + " " + d + (y ? ", " + y : ""); },
    count: function (n) { return n + (n === 1 ? " task" : " tasks"); },
    updated: function (t) { return "Updated " + t; },
    subtasks: function (d, n) { return d + "/" + n + " subtasks"; },
    openTip: function () { return "Open in " + serviceName(); },
    priorityHigh: "High priority",
    priorityMedium: "Medium priority",
    errAuth: "The API token is missing, wrong or expired. Check it in the plugin settings.",
    errForbidden: "No permission to read the lists (403).",
    errRate: "Rate limited by the service. Try again in a minute.",
    errNetwork: "Network request failed",
    errShape: "The service returned something unexpected.",
    errServer: "The server answered with an error",
    errPartial: function (n) { return n + (n === 1 ? " list failed to load" : " lists failed to load"); },
    errMore: "More than 50 lists: only the first 50 were read.",
    errNoInbox: "No Inbox list was found in this account.",
    helpTitle: "Connect TickTick / Dida365",
    helpBody: "Right-click the fence → Plugin settings, pick the service and paste your API token.",
    helpToken: "Create and copy the token in the web app under Avatar → Settings → Account & Security → API password. Paste it as it is; a leading \"Bearer \" is fine too.",
    helpLink: "Open the web app"
  };
}

// ---------- settings and API addresses ----------

function settings() {
  return pf.settings || {};
}

function server() {
  return settings().server === "intl" ? "intl" : "cn";
}

function scope() {
  var v = String(settings().scope || "all");
  if (v === "today" || v === "week" || v === "inbox") return v;
  return "all";
}

function hideUndated() {
  return !!settings().hideUndated;
}

function token() {
  var t = String(settings().token || "").trim();
  // Accept a pasted "Bearer <token>" as well as the bare token.
  return t.replace(/^bearer[\s\u3000]+/i, "").trim();
}

function refreshMinutes() {
  var v = Number(settings().refresh);
  if (!Number.isFinite(v) || v < 1) return 5;
  return Math.min(60, Math.round(v));
}

function intervalMs() {
  return refreshMinutes() * 60000;
}

function apiBase() {
  return server() === "intl"
    ? "https://api.ticktick.com/open/v1"
    : "https://api.dida365.com/open/v1";
}

function platformUrl() {
  return server() === "intl"
    ? "https://ticktick.com/"
    : "https://dida365.com/";
}

function authHeaders() {
  return { Authorization: "Bearer " + token(), "Content-Type": "application/json" };
}

function identity() {
  var t = token();
  return server() + "|" + (t ? hashText(t) : "");
}

function viewKey() {
  return identity() + "|" + scope() + "|" + (hideUndated() ? "1" : "0");
}

// FNV-1a, only to tell one saved cache from another account's.
function hashText(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

function errText(e) {
  if (!e) return "";
  return String(e.message || e);
}

// ---------- dates and due labels ----------

function dayNumber(y, m, d) {
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

function parseDate(text) {
  var s = String(text).trim().replace(" ", "T").replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
  var ms = Date.parse(s);
  return Number.isFinite(ms) ? new Date(ms) : null;
}

function dueInfo(task) {
  if (!task.dueDate) return null;
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(task.dueDate);
  if (!m) return null;
  var y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
  var now = new Date();
  var todayNumber = dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
  var diff, minutes = 0, at = 0, timeText = "";
  if (task.isAllDay) {
    diff = dayNumber(y, mo, da) - todayNumber;
    at = new Date(y, mo - 1, da, 0, 0, 0).getTime();
  } else {
    var dt = parseDate(task.dueDate);
    if (!dt) {
      diff = dayNumber(y, mo, da) - todayNumber;
      at = new Date(y, mo - 1, da, 0, 0, 0).getTime();
    } else {
      diff = dayNumber(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()) - todayNumber;
      minutes = dt.getHours() * 60 + dt.getMinutes();
      at = dt.getTime();
      timeText = pf.time.format(at, "time");
    }
  }
  return { diff: diff, minutes: minutes, at: at, timeText: timeText };
}

function dueText(info, L) {
  var time = info.timeText ? " " + info.timeText : "";
  if (info.diff < 0) {
    var head = info.diff === -1 ? L.yesterday : L.overdue(-info.diff);
    return { text: head + time, color: "red", bold: true };
  }
  if (info.diff === 0) return { text: L.today + time, color: "orange", bold: true };
  if (info.diff === 1) return { text: L.tomorrow + time, color: "CanvasText", bold: false };
  if (info.diff < 7) {
    var wd = new Date(info.at);
    return { text: L.weekdays[wd.getDay()] + time, color: "gray", bold: false };
  }
  var d = new Date(info.at);
  var thisYear = d.getFullYear() === new Date().getFullYear();
  var date = L.dateText(thisYear ? 0 : d.getFullYear(), d.getMonth() + 1, d.getDate());
  return { text: date + time, color: "gray", bold: false };
}

// ---------- tasks ----------

// The web app opens a task at /webapp/#p/<projectId>/tasks/<taskId>. The Inbox
// projectId (inbox<account id>) comes from the task itself, so its link works too.
function taskUrl(task) {
  var host = server() === "intl" ? "https://ticktick.com" : "https://dida365.com";
  return host + "/webapp/#p/" + encodeURIComponent(task.projectId) + "/tasks/" + encodeURIComponent(task.id);
}

function normalizeTask(raw, project) {
  var items = Array.isArray(raw.items) ? raw.items : [];
  var done = 0;
  for (var i = 0; i < items.length; i++) {
    if (items[i] && Number(items[i].status) === 2) done++;
  }
  var title = String(raw.title == null ? "" : raw.title).replace(/\s+/g, " ").trim();
  return {
    id: String(raw.id),
    projectId: String(raw.projectId || project.id),
    project: project.name || "",
    title: title || (zh() ? "（无标题）" : "(Untitled)"),
    dueDate: typeof raw.dueDate === "string" ? raw.dueDate : "",
    isAllDay: raw.isAllDay === true,
    priority: Number(raw.priority) || 0,
    itemsTotal: items.length,
    itemsDone: done
  };
}

function bucketOf(info) {
  if (!info) return 3;
  if (info.diff < 0) return 0;
  if (info.diff === 0) return 1;
  return 2;
}

function sortTasks(list) {
  var rows = [];
  for (var i = 0; i < list.length; i++) {
    rows.push({ task: list[i], info: dueInfo(list[i]), index: i });
  }
  rows.sort(function (a, b) {
    var ba = bucketOf(a.info), bb = bucketOf(b.info);
    if (ba !== bb) return ba - bb;
    if (a.info && b.info) {
      if (a.info.diff !== b.info.diff) return a.info.diff - b.info.diff;
      if (a.info.minutes !== b.info.minutes) return a.info.minutes - b.info.minutes;
    }
    var pa = a.task.priority || 0, pb = b.task.priority || 0;
    if (pa !== pb) return pb - pa;
    return a.index - b.index;
  });
  var out = [];
  for (var j = 0; j < rows.length; j++) out.push(rows[j].task);
  return out;
}

function isInboxName(name) {
  var n = String(name || "").trim().replace(/\s+/g, " ").toLowerCase();
  return n === "inbox" || n === "inbox 📥" || n === "收件箱" || n === "收集箱";
}

function isInboxProject(p) {
  return String(p && p.id || "").trim().toLowerCase().indexOf("inbox") === 0 || isInboxName(p && p.name);
}

function inScope(task, sc) {
  if (sc === "inbox") {
    return String(task.projectId || "").toLowerCase().indexOf("inbox") === 0 || isInboxName(task.project);
  }
  if (sc === "today" || sc === "week") {
    var info = dueInfo(task);
    if (!info) return false;
    return sc === "today" ? info.diff <= 0 : info.diff <= 6;
  }
  return true;
}

// The scope and the hide-undated switch are applied when tasks are collected,
// so the 120-task cap is spent on tasks the fence will actually show.
function keepTask(task, sc, hide) {
  if (!inScope(task, sc)) return false;
  if (hide && !task.dueDate) return false;
  return true;
}

function scopeLabel(L) {
  var sc = scope();
  if (sc === "today") return L.scopeToday;
  if (sc === "week") return L.scopeWeek;
  if (sc === "inbox") return L.scopeInbox;
  return L.scopeAll;
}

function emptyText(L) {
  var sc = scope();
  if (sc === "today") return L.emptyToday;
  if (sc === "week") return L.emptyWeek;
  if (sc === "inbox") return L.emptyInbox;
  return L.empty;
}

function visibleTasks() {
  return state.tasks;
}

// ---------- saved cache (shows the last result at once on start) ----------

function saveCache() {
  if (!token()) return Promise.resolve(null);
  var payload = {
    v: 2,
    server: server(),
    token: hashText(token()),
    scope: scope(),
    hide: hideUndated() ? 1 : 0,
    at: state.loadedAt,
    tasks: state.tasks
  };
  return pf.data.write(CACHE_NAME, JSON.stringify(payload)).catch(function () { return null; });
}

function restoreCache() {
  var tok = token();
  if (!tok) return Promise.resolve(null);
  return pf.data.read(CACHE_NAME).then(function (raw) {
    if (!raw) return null;
    var c = parseJson(raw);
    if (!c || c.v !== 2 || c.server !== server() || c.token !== hashText(tok)) return null;
    if (c.scope !== scope() || (c.hide ? 1 : 0) !== (hideUndated() ? 1 : 0) || !Array.isArray(c.tasks)) return null;
    var tasks = [];
    for (var i = 0; i < c.tasks.length; i++) {
      var t = c.tasks[i];
      if (!t || typeof t.id !== "string" || typeof t.projectId !== "string" || typeof t.title !== "string") continue;
      tasks.push({
        id: t.id,
        projectId: t.projectId,
        project: typeof t.project === "string" ? t.project : "",
        title: t.title,
        dueDate: typeof t.dueDate === "string" ? t.dueDate : "",
        isAllDay: t.isAllDay === true,
        priority: Number(t.priority) || 0,
        itemsTotal: Number(t.itemsTotal) || 0,
        itemsDone: Number(t.itemsDone) || 0
      });
    }
    state.tasks = tasks.slice(0, MAX_TASKS);
    state.loadedAt = typeof c.at === "number" ? c.at : 0;
    return null;
  }).catch(function () { return null; });
}

// ---------- reading the Open API ----------

function statusProblem(status, body) {
  if (status === 401) return { kind: "auth" };
  if (status === 403) return { kind: "forbidden" };
  if (status === 429) return { kind: "rate" };
  if (String(body || "").indexOf("exceed_query_limit") >= 0) return { kind: "rate" };
  return { kind: "server", detail: String(status) };
}

function errorText(p, L) {
  if (!p) return "";
  if (p.kind === "auth") return L.errAuth;
  if (p.kind === "forbidden") return L.errForbidden;
  if (p.kind === "rate") return L.errRate;
  if (p.kind === "network") return L.errNetwork + (p.detail ? "：" + p.detail : "");
  if (p.kind === "shape") return L.errShape;
  if (p.kind === "partial") return L.errPartial(p.detail);
  if (p.kind === "more") return L.errMore;
  if (p.kind === "noInbox") return L.errNoInbox;
  return L.errServer + (p.detail ? " " + p.detail : "");
}

function addProblem(list, problem) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].kind === problem.kind && list[i].detail === problem.detail) return;
  }
  list.push(problem);
}

function inboxLabel() {
  return zh() ? "收集箱" : "Inbox";
}

function collectTasks(data, proj, sc, hide, out) {
  if (!data || !Array.isArray(data.tasks)) return false;
  for (var n = 0; n < data.tasks.length; n++) {
    var raw = data.tasks[n];
    if (!raw || typeof raw.id !== "string" || !raw.id) continue;
    if (raw.status !== undefined && Number(raw.status) !== 0) continue;
    var task = normalizeTask(raw, proj);
    if (!keepTask(task, sc, hide)) continue;
    out.push(task);
  }
  return true;
}

// Dida365 does not list the Inbox in GET /project, but GET /project/inbox/data reads it.
// Some TickTick accounts know no such alias: those are looked up among the lists instead.
async function loadInbox(loadKey, loadHide, problems) {
  var label = inboxLabel();
  var proj = { id: "inbox", name: label };
  var collected = [];
  var failed = false;
  var r = null;
  try {
    r = await pf.http.get(apiBase() + "/project/inbox/data", { headers: authHeaders() });
  } catch (e) {
    addProblem(problems, { kind: "network", detail: errText(e) });
    failed = true;
  }
  if (r && r.status !== 200 && r.status !== 404 && r.status !== 400) {
    addProblem(problems, statusProblem(r.status, r.body));
    failed = true;
  } else if (r && r.status === 200) {
    if (!collectTasks(parseJson(r.body), proj, "inbox", loadHide, collected)) {
      addProblem(problems, { kind: "shape" });
      failed = true;
    }
  } else if (r) {
    try {
      var lr = await pf.http.get(apiBase() + "/project?limit=200&offset=0", { headers: authHeaders() });
      if (lr.status !== 200) {
        addProblem(problems, statusProblem(lr.status, lr.body));
        failed = true;
      } else {
        var page = parseJson(lr.body);
        if (!Array.isArray(page)) {
          addProblem(problems, { kind: "shape" });
          failed = true;
        } else {
          var inbox = null;
          for (var i = 0; i < page.length; i++) {
            if (page[i] && isInboxProject({ id: page[i].id, name: page[i].name })) { inbox = page[i]; break; }
          }
          if (!inbox) {
            addProblem(problems, { kind: "noInbox" });
            failed = true;
          } else {
            var dr = await pf.http.get(apiBase() + "/project/" + encodeURIComponent(String(inbox.id)) + "/data", { headers: authHeaders() });
            if (dr.status === 200) {
              var dd = parseJson(dr.body);
              var pname = dd && dd.project && dd.project.name ? String(dd.project.name) : label;
              if (!collectTasks(dd, { id: String(inbox.id), name: pname }, "inbox", loadHide, collected)) {
                addProblem(problems, { kind: "shape" });
                failed = true;
              }
            } else {
              addProblem(problems, statusProblem(dr.status, dr.body));
              failed = true;
            }
          }
        }
      }
    } catch (e2) {
      addProblem(problems, { kind: "network", detail: errText(e2) });
      failed = true;
    }
  }

  state.loading = false;
  if (viewKey() !== loadKey) {
    state.tasks = [];
    state.loadedAt = 0;
    state.problems = [];
    load();
    return;
  }
  if (failed && collected.length === 0 && state.tasks.length > 0) {
    state.problems = problems;
    draw();
    return;
  }
  state.tasks = sortTasks(collected).slice(0, MAX_TASKS);
  state.problems = problems;
  if (!failed || collected.length > 0) {
    state.loadedAt = Date.now();
    saveCache();
  }
  draw();
}

async function load() {
  if (state.loading) return;
  state.lastTry = Date.now();
  if (!token()) {
    state.tasks = [];
    state.loadedAt = 0;
    state.problems = [];
    draw();
    return;
  }
  state.loading = true;
  state.problems = [];
  draw();

  var loadKey = viewKey();
  var loadScope = scope();
  var loadHide = hideUndated();
  var problems = [];
  if (loadScope === "inbox") {
    await loadInbox(loadKey, loadHide, problems);
    return;
  }

  // 0. The Inbox is not in GET /project on Dida365: read it on its own so that
  //    All undone, Today and Next 7 days show its tasks too.
  var inboxData = null;
  try {
    var ir = await pf.http.get(apiBase() + "/project/inbox/data", { headers: authHeaders() });
    if (ir.status === 200) {
      var idata = parseJson(ir.body);
      if (idata && Array.isArray(idata.tasks)) inboxData = idata;
      else addProblem(problems, { kind: "shape" });
    } else if (ir.status !== 404 && ir.status !== 400) {
      addProblem(problems, statusProblem(ir.status, ir.body));
    }
  } catch (e0) {
    addProblem(problems, { kind: "network", detail: errText(e0) });
  }
  var projects = null;

  // 1. The lists this account has.
  try {
    var listed = [];
    var offset = 0;
    var pages = 0;
    while (pages < 5) {
      pages++;
      var lr = await pf.http.get(apiBase() + "/project?limit=200&offset=" + offset, { headers: authHeaders() });
      if (lr.status !== 200) {
        addProblem(problems, statusProblem(lr.status, lr.body));
        listed = null;
        break;
      }
      var page = parseJson(lr.body);
      if (!Array.isArray(page)) {
        addProblem(problems, { kind: "shape" });
        listed = null;
        break;
      }
      for (var i = 0; i < page.length; i++) {
        if (page[i] && page[i].id) listed.push(page[i]);
      }
      if (page.length < 200) break;
      offset += 200;
    }
    if (listed) {
      projects = [];
      var seen = {};
      var truncated = false;
      var taskLists = 0;
      for (var j = 0; j < listed.length; j++) {
        var p = listed[j];
        var id = String(p.id);
        if (seen[id]) continue;
        seen[id] = true;
        if (p.closed === true) continue;
        if (p.kind && String(p.kind).toUpperCase() === "NOTE") continue;
        if (taskLists >= MAX_LISTS) {
          truncated = true;
          break;
        }
        taskLists++;
        // Already read above (or the service lists no Inbox): avoid reading it twice.
        if (inboxData && isInboxProject({ id: id, name: p.name })) continue;
        projects.push({ id: id, name: String(p.name || "") });
      }
      if (truncated) addProblem(problems, { kind: "more" });
    }
  } catch (e) {
    addProblem(problems, { kind: "network", detail: errText(e) });
  }

  if (!projects) {
    if (!inboxData) {
      state.loading = false;
      state.problems = problems;
      draw();
      return;
    }
    projects = [];
  }

  // 2. The undone tasks of each list, one request after another.
  var collected = [];
  if (inboxData) {
    collectTasks(inboxData, { id: "inbox", name: inboxLabel() }, loadScope, loadHide, collected);
  }
  var failed = 0;
  var aborted = false;
  for (var k = 0; k < projects.length; k++) {
    var project = projects[k];
    var path = "/project/" + encodeURIComponent(project.id) + "/data";
    var r;
    try {
      r = await pf.http.get(apiBase() + path, { headers: authHeaders() });
    } catch (e2) {
      addProblem(problems, { kind: "network", detail: errText(e2) });
      failed++;
      aborted = true;
      break;
    }
    if (r.status !== 200) {
      var problem = statusProblem(r.status, r.body);
      failed++;
      if (problem.kind === "auth" || problem.kind === "forbidden" || problem.kind === "rate") {
        addProblem(problems, problem);
        aborted = true;
        break;
      }
      continue;
    }
    var data = parseJson(r.body);
    if (!data || !Array.isArray(data.tasks)) {
      failed++;
      continue;
    }
    var name = data.project && data.project.name ? String(data.project.name) : project.name;
    collectTasks(data, { id: project.id, name: name }, loadScope, loadHide, collected);
  }

  state.loading = false;
  if (viewKey() !== loadKey) {
    // The settings changed while the request was running: read again for the new view.
    state.tasks = [];
    state.loadedAt = 0;
    state.problems = [];
    load();
    return;
  }
  if (failed === projects.length && projects.length > 0 && collected.length === 0 && state.tasks.length > 0) {
    // Nothing came back at all: keep what the fence shows and say why.
    if (!aborted) addProblem(problems, { kind: "partial", detail: failed });
    state.problems = problems;
    draw();
    return;
  }
  if (!aborted && failed > 0) {
    addProblem(problems, { kind: "partial", detail: failed });
  }
  state.tasks = sortTasks(collected).slice(0, MAX_TASKS);
  state.problems = problems;
  if (failed === 0 || projects.length === 0) {
    state.loadedAt = Date.now();
    saveCache();
  } else if (collected.length > 0) {
    state.loadedAt = Date.now();
    saveCache();
  }
  draw();
}

// ---------- completing a task ----------

var busy = Object.create(null);

async function completeTask(taskId) {
  if (busy[taskId]) return;
  var task = null;
  var index = -1;
  for (var i = 0; i < state.tasks.length; i++) {
    if (state.tasks[i].id === taskId) {
      task = state.tasks[i];
      index = i;
      break;
    }
  }
  if (!task) return;
  busy[taskId] = true;
  state.tasks.splice(index, 1);
  draw();
  try {
    var url = apiBase() + "/project/" + encodeURIComponent(task.projectId)
      + "/task/" + encodeURIComponent(task.id) + "/complete";
    var r = await pf.http.post(url, { headers: authHeaders(), body: "" });
    if (r.status < 200 || r.status >= 300) {
      throw new Error(String(r.status));
    }
    saveCache();
    state.problems = [];
  } catch (e) {
    var problem = { kind: "network", detail: errText(e) };
    var msg = String(errText(e));
    if (msg === "401") problem = { kind: "auth" };
    else if (msg === "403") problem = { kind: "forbidden" };
    else if (msg === "429") problem = { kind: "rate" };
    else if (/^\d+$/.test(msg)) problem = { kind: "server", detail: msg };
    var still = false;
    for (var j = 0; j < state.tasks.length; j++) {
      if (state.tasks[j].id === taskId) still = true;
    }
    if (!still) state.tasks.push(task);
    state.tasks = sortTasks(state.tasks);
    state.problems = [problem];
  } finally {
    delete busy[taskId];
    draw();
  }
}

// ---------- the view ----------

function subtitle(L) {
  if (!token()) return "";
  var parts = [scopeLabel(L)];
  if (state.tasks.length || state.loadedAt) parts.push(L.count(visibleTasks().length));
  if (state.loadedAt) parts.push(L.updated(pf.time.format(state.loadedAt, "time")));
  if (state.loading) parts.push(state.tasks.length ? L.refreshing : L.loading);
  return parts.join(" · ");
}

function headerRow(L) {
  var column = [];
  column.push({
    text: serviceName(),
    style: {
      fontWeight: "bold", fontSize: "1.05rem", color: "CanvasText",
      overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis"
    }
  });
  var sub = subtitle(L);
  if (sub) {
    column.push({
      text: sub,
      style: {
        color: "gray", fontSize: "0.8rem",
        overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis"
      }
    });
  }
  return {
    style: { flexDirection: "row", alignItems: "center", gap: 8 },
    children: [
      { style: { flexDirection: "column", gap: 1, flex: 1, minWidth: 0 }, children: column },
      {
        input: { type: "button", id: "refresh", value: "\uE72C" },
        tip: L.refresh,
        style: { width: 32, height: 32, borderRadius: 16, backgroundColor: "transparent", fontSize: 15 }
      }
    ]
  };
}

function helpCard(L) {
  return {
    style: {
      flexDirection: "column", gap: 6, padding: 12,
      borderRadius: 8, backgroundColor: "ButtonFace", border: "1px solid ButtonBorder"
    },
    children: [
      { text: L.helpTitle, style: { fontWeight: "bold", fontSize: "1rem", color: "CanvasText" } },
      { text: L.helpBody, style: { fontSize: "0.9rem", color: "CanvasText" } },
      { text: L.helpToken, style: { fontSize: "0.8rem", color: "gray" } },
      { spans: [{ text: L.helpLink + " \u2197", href: platformUrl() }] }
    ]
  };
}

function banner(text) {
  return {
    style: {
      padding: "8px 10px", borderRadius: 8,
      backgroundColor: "ButtonFace", border: "1px solid ButtonBorder"
    },
    children: [{ text: text, style: { color: "red", fontSize: "0.85rem" } }]
  };
}

function priorityText(priority, L) {
  if (priority >= 5) return { text: L.priorityHigh, color: "red" };
  if (priority === 3) return { text: L.priorityMedium, color: "orange" };
  return null;
}

function taskRow(task, L) {
  var meta = [];
  var info = dueInfo(task);
  if (info) {
    var due = dueText(info, L);
    meta.push({
      text: due.text,
      style: { fontSize: "0.8rem", color: due.color, fontWeight: due.bold ? "bold" : "normal", whiteSpace: "nowrap" }
    });
  }
  if (task.project) {
    meta.push({
      text: task.project,
      style: {
        fontSize: "0.8rem", color: "gray",
        overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", maxWidth: 160
      }
    });
  }
  var pr = priorityText(task.priority, L);
  if (pr) meta.push({ text: pr.text, style: { fontSize: "0.8rem", color: pr.color, whiteSpace: "nowrap" } });
  if (task.itemsTotal > 0) {
    meta.push({ text: L.subtasks(task.itemsDone, task.itemsTotal), style: { fontSize: "0.8rem", color: "gray", whiteSpace: "nowrap" } });
  }

  var column = [{
    text: task.title,
    style: { fontSize: "1rem", color: "CanvasText", fontWeight: task.priority >= 5 ? "bold" : "normal" }
  }];
  if (meta.length) {
    column.push({ style: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }, children: meta });
  }
  return {
    id: "open:" + task.id,
    tip: L.openTip(),
    style: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
    children: [
      { input: { type: "checkbox", id: "done:" + task.id, checked: false }, style: { alignSelf: "flex-start" } },
      { style: { flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }, children: column }
    ]
  };
}

function draw() {
  var L = strings();
  var rows = [];
  rows.push(headerRow(L));
  if (!token()) {
    rows.push(helpCard(L));
    pf.show({ rows: rows });
    return;
  }
  var messages = [];
  for (var i = 0; i < state.problems.length; i++) {
    var text = errorText(state.problems[i], L);
    if (text) messages.push(text);
  }
  if (messages.length) rows.push(banner(messages.join("\n")));
  var list = visibleTasks();
  for (var j = 0; j < list.length; j++) rows.push(taskRow(list[j], L));
  if (!list.length && !state.loading && !messages.length) {
    rows.push({ text: emptyText(L), style: { color: "gray" } });
  }
  if (state.loading && list.length) {
    rows.push({ text: L.refreshing, style: { color: "gray", fontSize: "0.8rem" } });
  }
  if (state.loading && !list.length && messages.length) {
    rows.push({ text: L.loading, style: { color: "gray", fontSize: "0.8rem" } });
  }
  pf.show({ rows: rows });
}

// ---------- events ----------

function maybeRefresh() {
  if (state.loading || !token()) return;
  if (Date.now() - state.lastTry < intervalMs()) return;
  load();
}

function onSettings() {
  var next = viewKey();
  if (next !== state.key) {
    state.key = next;
    state.tasks = [];
    state.loadedAt = 0;
    state.lastTry = 0;
    state.problems = [];
    restoreCache().then(function () {
      draw();
      load();
    });
    return;
  }
  draw();
}

pf.on("start", function () {
  state.key = viewKey();
  restoreCache().then(function () {
    draw();
    load();
  });
  pf.every(30, maybeRefresh);
});

pf.on("settings", onSettings);
pf.on("show", function () {
  maybeRefresh();
});
pf.on("lang", function () {
  draw();
});
pf.on("theme", function () {
  draw();
});

function openTask(taskId) {
  for (var i = 0; i < state.tasks.length; i++) {
    if (state.tasks[i].id === taskId && state.tasks[i].projectId) {
      // pf.open goes in the browser; it must run inside the click handler.
      try {
        pf.open(taskUrl(state.tasks[i]));
      } catch (err) {
        // A refused call only means nothing opened; leave the view as it is.
      }
      return;
    }
  }
}

pf.on("click", function (e) {
  if (!e || typeof e.id !== "string") return;
  if (e.id === "refresh") {
    load();
  } else if (e.id.indexOf("open:") === 0) {
    openTask(e.id.slice(5));
  }
});

pf.on("change", function (e) {
  if (!e || typeof e.id !== "string") return;
  if (e.id.indexOf("done:") !== 0) return;
  if (e.checked === false || e.value === false) return;
  completeTask(e.id.slice(5));
});
