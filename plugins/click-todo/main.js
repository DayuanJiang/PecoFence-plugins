// Click To-do: derived from DayuanJiang/PecoFence-plugins, plugins/todo at
// a9140b67936fdabef675b5e5b58fd04ecea2f929 (Apache-2.0). Modified 2027-01-02:
// the task row no longer completes on click; its checkbox is a separate target,
// and double-clicking the task opens its editor. Reminders and their form were
// written by @tz1120 in the upstream plugin. See the repository LICENSE and NOTICE.
//
// The top row adds a task. Only the checkbox changes completion. Double-click a
// task, or choose Edit in its right-click menu, to edit its text. The menu also
// sets a reminder or deletes the task. The list is this fence's own data file
// (<fence id>-todo.json), scoped by the plugin id and kept on this PC.
"use strict";
const T = {
  en: { add: "Add a task…", empty: "No tasks yet. Click the line above, type, press Enter.", del: "Delete",
        clear: "Delete the tasks that are done", hidden: "{0} done (hidden)", full: "At most {0} tasks: delete some first.",
        bad: "The saved list could not be read; it was kept as {0}.",
        edit: "Edit", editHint: "Change the task, Enter to save",
        remind: "Set reminder…", typeNone: "Off", typeDaily: "Daily", typeWeek: "Weekly",
        typeMonth: "Monthly", typeOnce: "Once", monthDay: "Day {0}", shortMonth: "In a shorter month: on its last day.",
        weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], weekSep: ", ", save: "Save", cancel: "Cancel",
        dailyLabel: "Daily, {0}", weekLabel: "Weekly {0}, {1}", monthLabel: "Monthly on day {0}, {1}", onceLabel: "{0}, {1}",
        past: "That time is already over.", several: "{0} reminders" },
  "zh-CN": { add: "添加一件事…", empty: "还没有待办。点上面一行，输入后按 Enter。", del: "删除",
             clear: "删除已完成的事项", hidden: "已完成 {0} 项（已隐藏）", full: "最多 {0} 项，请先删掉一些。",
             bad: "保存的清单读不出来，已另存为 {0}。",
             edit: "编辑", editHint: "修改内容，按 Enter 保存",
             remind: "设置提醒…", typeNone: "不提醒", typeDaily: "每天", typeWeek: "每周",
             typeMonth: "每月", typeOnce: "只提醒一次", monthDay: "{0} 日", shortMonth: "没有这一天的月份，在最后一天提醒。",
             weekdays: ["一", "二", "三", "四", "五", "六", "日"], weekSep: "、", save: "保存", cancel: "取消",
             dailyLabel: "每天 {0}", weekLabel: "每周{0} {1}", monthLabel: "每月 {0} 日 {1}", onceLabel: "{0} {1}",
             past: "这个时间已经过去了。", several: "{0} 条提醒" },
  "zh-TW": { add: "新增一件事…", empty: "還沒有待辦。點上面一行，輸入後按 Enter。", del: "刪除",
             clear: "刪除已完成的事項", hidden: "已完成 {0} 項（已隱藏）", full: "最多 {0} 項，請先刪掉一些。",
             bad: "儲存的清單讀不出來，已另存為 {0}。",
             edit: "編輯", editHint: "修改內容，按 Enter 儲存",
             remind: "設定提醒…", typeNone: "不提醒", typeDaily: "每天", typeWeek: "每週",
             typeMonth: "每月", typeOnce: "只提醒一次", monthDay: "{0} 日", shortMonth: "沒有這一天的月份，在最後一天提醒。",
             weekdays: ["一", "二", "三", "四", "五", "六", "日"], weekSep: "、", save: "儲存", cancel: "取消",
             dailyLabel: "每天 {0}", weekLabel: "每週{0} {1}", monthLabel: "每月 {0} 日 {1}", onceLabel: "{0} {1}",
             past: "這個時間已經過去了。", several: "{0} 則提醒" },
  ja: { add: "やることを追加…", empty: "やることはまだありません。上の行をクリックして入力し、Enter を押します。", del: "削除",
        clear: "終わったことを削除", hidden: "終わったこと {0} 件（非表示）", full: "最大 {0} 件です。先にいくつか削除してください。",
        bad: "保存されたリストを読めませんでした。{0} として残しました。",
        edit: "編集", editHint: "内容を直して Enter で保存",
        remind: "リマインダーを設定…", typeNone: "なし", typeDaily: "毎日", typeWeek: "毎週",
        typeMonth: "毎月", typeOnce: "1 回だけ", monthDay: "{0} 日", shortMonth: "その日がない月は、月末に通知します。",
        weekdays: ["月", "火", "水", "木", "金", "土", "日"], weekSep: "・", save: "保存", cancel: "キャンセル",
        dailyLabel: "毎日 {0}", weekLabel: "毎週 {0} {1}", monthLabel: "毎月 {0} 日 {1}", onceLabel: "{0} {1}",
        past: "この時刻はもう過ぎています。", several: "リマインダー {0} 件" },
  ko: { add: "할 일 추가…", empty: "할 일이 아직 없습니다. 위 줄을 클릭해 입력하고 Enter를 누르세요.", del: "삭제",
        clear: "끝난 일 삭제", hidden: "끝난 일 {0}개 (숨김)", full: "최대 {0}개입니다. 먼저 몇 개를 삭제하세요.",
        bad: "저장된 목록을 읽지 못해 {0}(으)로 남겨 두었습니다.",
        edit: "편집", editHint: "내용을 고치고 Enter로 저장",
        remind: "알림 설정…", typeNone: "없음", typeDaily: "매일", typeWeek: "매주",
        typeMonth: "매월", typeOnce: "한 번만", monthDay: "{0}일", shortMonth: "그 날짜가 없는 달에는 마지막 날에 알립니다.",
        weekdays: ["월", "화", "수", "목", "금", "토", "일"], weekSep: ", ", save: "저장", cancel: "취소",
        dailyLabel: "매일 {0}", weekLabel: "매주 {0} {1}", monthLabel: "매월 {0}일 {1}", onceLabel: "{0} {1}",
        past: "이미 지난 시간입니다.", several: "알림 {0}개" },
  de: { add: "Aufgabe hinzufügen…", empty: "Noch keine Aufgaben. Oben klicken, tippen, Eingabe drücken.", del: "Löschen",
        clear: "Erledigte Aufgaben löschen", hidden: "{0} erledigt (ausgeblendet)", full: "Höchstens {0} Aufgaben: zuerst einige löschen.",
        bad: "Die gespeicherte Liste war nicht lesbar; sie liegt jetzt als {0}.",
        edit: "Bearbeiten", editHint: "Aufgabe ändern, Eingabe speichert",
        remind: "Erinnerung setzen…", typeNone: "Aus", typeDaily: "Täglich", typeWeek: "Wöchentlich",
        typeMonth: "Monatlich", typeOnce: "Einmal", monthDay: "am {0}.", shortMonth: "In einem kürzeren Monat: am letzten Tag.",
        weekdays: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], weekSep: ", ", save: "Speichern", cancel: "Abbrechen",
        dailyLabel: "Täglich, {0}", weekLabel: "Wöchentlich {0}, {1}", monthLabel: "Monatlich am {0}., {1}", onceLabel: "{0}, {1}",
        past: "Dieser Zeitpunkt ist schon vorbei.", several: "{0} Erinnerungen" },
  fr: { add: "Ajouter une tâche…", empty: "Pas encore de tâche. Cliquez sur la ligne du haut, tapez, appuyez sur Entrée.", del: "Supprimer",
        clear: "Supprimer les tâches faites", hidden: "{0} faite(s) (masquées)", full: "{0} tâches au plus : supprimez-en d'abord.",
        bad: "La liste enregistrée était illisible ; elle est gardée sous {0}.",
        edit: "Modifier", editHint: "Modifiez la tâche, Entrée pour enregistrer",
        remind: "Définir un rappel…", typeNone: "Aucun", typeDaily: "Chaque jour", typeWeek: "Chaque semaine",
        typeMonth: "Chaque mois", typeOnce: "Une seule fois", monthDay: "le {0}", shortMonth: "Si le mois est plus court : le dernier jour.",
        weekdays: ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"], weekSep: ", ", save: "Enregistrer", cancel: "Annuler",
        dailyLabel: "Chaque jour, {0}", weekLabel: "Chaque semaine {0}, {1}", monthLabel: "Chaque mois le {0}, {1}", onceLabel: "{0}, {1}",
        past: "Ce moment est déjà passé.", several: "{0} rappels" },
  es: { add: "Añadir una tarea…", empty: "Aún no hay tareas. Haz clic en la línea de arriba, escribe y pulsa Intro.", del: "Eliminar",
        clear: "Eliminar las tareas hechas", hidden: "{0} hecha(s) (ocultas)", full: "Como mucho {0} tareas: elimina algunas antes.",
        bad: "No se pudo leer la lista guardada; se guardó como {0}.",
        edit: "Editar", editHint: "Cambia la tarea, Intro para guardar",
        remind: "Poner recordatorio…", typeNone: "Ninguno", typeDaily: "Cada día", typeWeek: "Cada semana",
        typeMonth: "Cada mes", typeOnce: "Una sola vez", monthDay: "día {0}", shortMonth: "En un mes más corto: el último día.",
        weekdays: ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"], weekSep: ", ", save: "Guardar", cancel: "Cancelar",
        dailyLabel: "Cada día, {0}", weekLabel: "Cada semana {0}, {1}", monthLabel: "Cada mes el día {0}, {1}", onceLabel: "{0}, {1}",
        past: "Ese momento ya ha pasado.", several: "{0} recordatorios" },
  "pt-BR": { add: "Adicionar uma tarefa…", empty: "Ainda não há tarefas. Clique na linha de cima, digite e pressione Enter.", del: "Excluir",
             clear: "Excluir as tarefas concluídas", hidden: "{0} concluída(s) (ocultas)", full: "No máximo {0} tarefas: exclua algumas antes.",
             bad: "Não foi possível ler a lista salva; ela foi guardada como {0}.",
             edit: "Editar", editHint: "Altere a tarefa, Enter para salvar",
             remind: "Definir lembrete…", typeNone: "Nenhum", typeDaily: "Todo dia", typeWeek: "Toda semana",
             typeMonth: "Todo mês", typeOnce: "Uma única vez", monthDay: "dia {0}", shortMonth: "Em um mês mais curto: no último dia.",
             weekdays: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"], weekSep: ", ", save: "Salvar", cancel: "Cancelar",
             dailyLabel: "Todo dia, {0}", weekLabel: "Toda semana {0}, {1}", monthLabel: "Todo mês no dia {0}, {1}", onceLabel: "{0}, {1}",
             past: "Esse horário já passou.", several: "{0} lembretes" },
  ru: { add: "Добавить дело…", empty: "Дел пока нет. Щёлкните строку выше, впишите дело и нажмите Enter.", del: "Удалить",
        clear: "Удалить сделанные дела", hidden: "Сделано: {0} (скрыто)", full: "Не больше {0} дел: сначала удалите лишние.",
        bad: "Сохранённый список не прочитался; он сохранён как {0}.",
        edit: "Изменить", editHint: "Измените дело и нажмите Enter",
        remind: "Напомнить…", typeNone: "Нет", typeDaily: "Каждый день", typeWeek: "Каждую неделю",
        typeMonth: "Каждый месяц", typeOnce: "Один раз", monthDay: "{0}-го", shortMonth: "Если в месяце меньше дней: в последний день.",
        weekdays: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"], weekSep: ", ", save: "Сохранить", cancel: "Отмена",
        dailyLabel: "Каждый день, {0}", weekLabel: "Каждую неделю: {0}, {1}", monthLabel: "Каждый месяц {0}-го, {1}", onceLabel: "{0}, {1}",
        past: "Это время уже прошло.", several: "Напоминаний: {0}" },
  it: { add: "Aggiungi un'attività…", empty: "Ancora nessuna attività. Fai clic sulla riga in alto, scrivi e premi Invio.", del: "Elimina",
        clear: "Elimina le attività fatte", hidden: "{0} fatte (nascoste)", full: "Al massimo {0} attività: eliminane prima qualcuna.",
        bad: "Non è stato possibile leggere l'elenco salvato; è stato tenuto come {0}.",
        edit: "Modifica", editHint: "Modifica l'attività, Invio per salvare",
        remind: "Imposta promemoria…", typeNone: "Nessuno", typeDaily: "Ogni giorno", typeWeek: "Ogni settimana",
        typeMonth: "Ogni mese", typeOnce: "Una sola volta", monthDay: "il {0}", shortMonth: "In un mese più corto: l'ultimo giorno.",
        weekdays: ["Lu", "Ma", "Me", "Gi", "Ve", "Sa", "Do"], weekSep: ", ", save: "Salva", cancel: "Annulla",
        dailyLabel: "Ogni giorno, {0}", weekLabel: "Ogni settimana {0}, {1}", monthLabel: "Ogni mese il {0}, {1}", onceLabel: "{0}, {1}",
        past: "Questo momento è già passato.", several: "{0} promemoria" },
};
const texts = () => T[pf.lang] || T[pf.lang.split("-")[0]] || T.en;
let t = texts();
const fill = (text, ...vs) => String(text).replace(/\{(\d)\}/g, (_, i) => String(vs[Number(i)] ?? ""));
const MAX = 200;
// The list of this fence: { next, items: [{ n, text, done, remind }] } in the order they were added.
// remind: { type: "daily" | "week" | "month" | "once", time: "HH:MM", days: [1..7] (1 = Monday),
//   day: 1..31, date: "YYYY-MM-DD",
//   last: "YYYY-MM-DD HH:MM", the newest time that is over: told, or not to be told,
//   rang: the time that was told and is not ticked yet, lastDone: "YYYY-MM-DD", the day of the tick }.
// All of them are what the clock on the wall shows, compared as texts: an hour that a clock change
// skips or repeats leaves no reminder out and tells none twice.
const file = () => pf.fence.id + "-todo.json";
let list = { next: 1, items: [] };
let loaded = false;
let note = null;
let shown = "";
// The task whose row is a text line now (double-click or Edit in its menu), by its number; 0:
// none. A tick, a new task or another menu entry ends it.
let editing = 0;
// The task whose reminder is being set under its row, and what is chosen there; 0: none.
let scheduling = 0;
let draft = null;
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 500);
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const hhmm = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
const now = () => new Date(pf.time.now());
const stamp = (d) => dayKey(d) + " " + hhmm(d);

// Days as "YYYY-MM-DD", counted in UTC, where every day has 24 hours.
const utc = (day) => new Date(day + "T00:00:00Z");
const addDays = (day, n) => new Date(utc(day).getTime() + n * 86400000).toISOString().slice(0, 10);
const weekday = (day) => utc(day).getUTCDay() || 7; // 1 = Monday, 7 = Sunday
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(utc(s)) && utc(s).toISOString().slice(0, 10) === s;
const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

// The newest day up to and with `day` on which the reminder is due; "" for none.
function lastDay(r, day) {
  if (r.type === "daily") return day;
  if (r.type === "once") return r.date <= day ? r.date : "";
  if (r.type === "week") {
    for (let k = 0; k < 7; k++) {
      const d = addDays(day, -k);
      if (r.days.includes(weekday(d))) return d;
    }
    return "";
  }
  // Monthly: a month that is too short has it on its last day.
  const inMonth = (first) => {
    const end = addDays(addDays(first, 31).slice(0, 8) + "01", -1);
    return first.slice(0, 8) + pad(Math.min(r.day, Number(end.slice(8))));
  };
  const first = day.slice(0, 8) + "01";
  const here = inMonth(first);
  return here <= day ? here : inMonth(addDays(first, -1).slice(0, 8) + "01");
}
// The newest time up to `at` ("YYYY-MM-DD HH:MM") at which the reminder was due; "" for none.
function lastDue(r, at) {
  const day = at.slice(0, 10);
  const d = lastDay(r, r.time <= at.slice(11) ? day : addDays(day, -1));
  return d && d + " " + r.time;
}
// A reminder as the file has it, or nothing when it could never be due.
function readRemind(r) {
  if (!r || typeof r !== "object" || !isTime(r.time)) return undefined;
  const text = (s) => (typeof s === "string" ? s : "");
  const out = { type: r.type, time: r.time, last: text(r.last), rang: text(r.rang), lastDone: text(r.lastDone) };
  if (r.type === "week") {
    out.days = [1, 2, 3, 4, 5, 6, 7].filter((d) => Array.isArray(r.days) && r.days.includes(d));
    return out.days.length ? out : undefined;
  }
  if (r.type === "month") {
    out.day = r.day;
    return Number.isInteger(r.day) && r.day >= 1 && r.day <= 31 ? out : undefined;
  }
  if (r.type === "once") {
    out.date = r.date;
    return isDay(text(r.date)) ? out : undefined;
  }
  return r.type === "daily" ? out : undefined;
}

// A time of day and a day as Windows' region writes them.
function timeText(time) {
  const d = now();
  d.setHours(Number(time.slice(0, 2)), Number(time.slice(3)), 0, 0);
  return pf.time.format(d.getTime(), "time");
}
function dayText(day) {
  return pf.time.format(new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8)), 12).getTime(), "short");
}
function label(r) {
  const time = timeText(r.time);
  if (r.type === "daily") return fill(t.dailyLabel, time);
  if (r.type === "week") return fill(t.weekLabel, r.days.map((d) => t.weekdays[d - 1]).join(t.weekSep), time);
  if (r.type === "month") return fill(t.monthLabel, r.day, time);
  return fill(t.onceLabel, dayText(r.date), time);
}
// What the reminder's form starts with: the task's reminder, or once, at the next full hour.
function draftFrom(r) {
  const next = new Date(pf.time.now() + 3600000);
  const free = { type: "once", days: [weekday(dayKey(now()))], day: now().getDate(), date: dayKey(next), time: pad(next.getHours()) + ":00" };
  return r ? { ...free, ...r, days: r.days || free.days } : free;
}

function form() {
  const d = draft;
  const field = { flex: "1 1 110px", minWidth: 0 };
  const line = (children) => ({ style: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, children });
  const select = (id, value, options) => ({ input: { type: "select", id, value: String(value), options }, style: field });
  const rows = [line([
    select("r:type", d.type, [["once", t.typeOnce], ["daily", t.typeDaily], ["week", t.typeWeek], ["month", t.typeMonth], ["none", t.typeNone]]
      .map(([value, text]) => ({ value, label: text }))),
    ...(d.type === "once" ? [{ input: { type: "date", id: "r:date", value: d.date, min: dayKey(now()) }, style: field }] : []),
    ...(d.type === "month" ? [select("r:day", d.day, Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: fill(t.monthDay, i + 1) })))] : []),
    ...(d.type === "none" ? [] : [{ input: { type: "time", id: "r:time", value: d.time }, style: field }])
  ])];
  if (d.type === "week") {
    rows.push({ cells: t.weekdays.map((text, i) => ({ id: "r:wd" + (i + 1), text, checked: d.days.includes(i + 1) })), style: { paddingLeft: 6 } });
  }
  if (d.type === "month" && d.day > 28) rows.push({ text: t.shortMonth, style: { color: "GrayText", fontSize: "0.86rem" } });
  if (d.past) rows.push({ text: t.past, style: { color: "orange", fontSize: "0.86rem" } });
  rows.push({ style: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }, children: [
    { input: { type: "button", id: "r:cancel", value: t.cancel } },
    { input: { type: "submit", id: "r:save", value: t.save } }
  ] });
  return { style: { flexDirection: "column", gap: 8, padding: 10, borderRadius: 8, backgroundColor: "ButtonFace", border: "1px solid ButtonBorder" }, children: rows };
}

function draw() {
  if (!loaded) return;
  const rows = [{ input: { type: "line", id: "add", value: "", placeholder: t.add } }];
  if (note) rows.push({ text: fill(t[note.key], ...note.args), color: "orange", size: "small" });
  const open = list.items.filter((i) => !i.done);
  const done = list.items.filter((i) => i.done);
  const add = (i) => {
    if (i.n === editing) {
      rows.push({ input: { type: "line", id: "e:" + i.n, value: i.text, placeholder: t.editHint, autofocus: true } });
    } else {
      // The row and checkbox are separate targets. The text column has no id, so clicking it
      // reaches the row (`task:<n>`); only `done:<n>` is a checkbox `change`.
      const text = [{ text: i.text, style: { color: i.done ? "GrayText" : undefined } }];
      if (i.remind) {
        // Grey, orange from the time it was told until the tick.
        text.push({
          text: label(i.remind),
          style: { color: i.remind.rang && !i.done ? "orange" : "GrayText", fontSize: "0.86em" }
        });
      }
      rows.push({
        id: "task:" + i.n,
        menu: [{ id: "edit", title: t.edit }, { id: "remind", title: t.remind }, { id: "delete", title: t.del }],
        style: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
        children: [
          { input: { type: "checkbox", id: "done:" + i.n, checked: i.done }, style: { alignSelf: "flex-start" } },
          { style: { flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }, children: text }
        ]
      });
    }
    if (i.n === scheduling) rows.push(form());
  };
  open.forEach(add);
  if (!pf.settings.hideDone) done.forEach(add);
  else if (done.length) rows.push({ text: fill(t.hidden, done.length), color: "gray", size: "small" });
  if (!list.items.length) rows.push({ text: t.empty, color: "gray" });
  const view = { rows, menu: [{ id: "clear", title: t.clear, disabled: !done.length }] };
  const json = JSON.stringify(view);
  if (json !== shown) {
    shown = json;
    pf.show(view);
  }
}

// One write after another, each of the whole list, so a quick second change is never lost.
let queue = Promise.resolve();
function save() {
  const text = JSON.stringify(list);
  queue = queue.then(() => pf.data.write(file(), text)).catch(() => {});
}

async function load() {
  const text = await pf.data.read(file()).catch(() => null);
  if (text) {
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data.items)) {
        const items = data.items.filter((i) => i && typeof i.text === "string");
        let next = Math.max(Number(data.next) || 1, ...items.map((i) => (Number.isInteger(i.n) ? i.n + 1 : 1)));
        // A task without a number of its own gets a new one, so no two rows share an id.
        list = { next: 0, items: items.map((i) => ({ n: Number.isInteger(i.n) ? i.n : next++, text: i.text, done: i.done === true, remind: readRemind(i.remind) })) };
        list.next = next;
      }
    } catch (e) {
      // Kept beside it instead of being overwritten by the next change.
      const kept = pf.fence.id + "-todo.bad.json";
      await pf.data.write(kept, text).catch(() => {});
      note = { key: "bad", args: [kept] };
    }
  }
  loaded = true;
  check();
}

const rowNumber = (id) => typeof id === "string" && id.startsWith("task:") ? Number(id.slice(5)) : 0;
const findRow = (id) => {
  const n = rowNumber(id);
  return Number.isInteger(n) ? list.items.find((i) => i.n === n) : undefined;
};
function tick(item, done) {
  item.done = done;
  if (item.remind) Object.assign(item.remind, { rang: "", lastDone: done ? dayKey(now()) : "" });
}

// Every minute, also while the fence is hidden (the permission background), and at the start: tells
// what has become due since the last look. A time that passed while the computer was asleep or off
// is told then, of several only the newest.
function check() {
  if (!loaded) return;
  const at = stamp(now());
  const today = at.slice(0, 10);
  const due = [];
  let changed = false;
  for (const i of list.items) {
    const r = i.remind;
    if (!r) continue;
    // A repeating task that is ticked opens again on the next day it is due.
    if (i.done && r.type !== "once" && r.lastDone < lastDay(r, today)) {
      tick(i, false);
      changed = true;
    }
    const last = lastDue(r, at);
    // (A day that lies ahead: the clock was wrong then.)
    if (last > r.last || r.last.slice(0, 10) > today) {
      if (last > r.last && !i.done) {
        r.rang = last;
        due.push(i);
      }
      r.last = last;
      changed = true;
    }
  }
  if (changed) save();
  // One card for all of them: a second card takes the place of the first.
  if (due.length) {
    const r = due[0].remind;
    const late = r.type !== "once" && r.rang.slice(0, 10) !== today ? " (" + dayText(r.rang.slice(0, 10)) + ")" : "";
    const [title, body] = due.length === 1
      ? [due[0].text, label(r) + late]
      : [fill(t.several, due.length), due.map((i) => i.text).join("\n")];
    pf.notify(title.slice(0, 100), body.slice(0, 300), { sound: true }).catch(() => {});
  }
  draw();
}

function saveReminder() {
  const item = list.items.find((i) => i.n === scheduling);
  const at = stamp(now());
  if (item && draft.type === "none") delete item.remind;
  else if (item) {
    if (draft.type === "once" && !(draft.date + " " + draft.time > at)) {
      draft.past = true;
      draw();
      return;
    }
    const r = readRemind(draft);
    // From now on: the time that is over today is not told.
    item.remind = { ...r, last: lastDue(r, at), rang: "", lastDone: "" };
    item.done = false;
  }
  scheduling = 0;
  save();
  draw();
}
// A click or a choice in the reminder's form.
function choose(id, value) {
  draft.past = false;
  if (id.startsWith("r:wd")) {
    const d = Number(id.slice(4));
    const days = draft.days.includes(d) ? draft.days.filter((x) => x !== d) : [...draft.days, d];
    if (days.length) draft.days = days; // one day stays chosen
  } else if (id === "r:day") draft.day = Number(value);
  else if (value) draft[id.slice(2)] = value;
  draw();
}

let started;
const ready = new Promise((resolve) => { started = resolve; });
pf.on("start", () => load().then(started));
pf.on("show", draw);
pf.on("settings", draw);
pf.on("lang", () => { t = texts(); draw(); });
pf.on("timechange", check);
pf.every(60, check, { align: "minute" });
pf.on("click", (e) => {
  if (!scheduling || !e.id.startsWith("r:")) return;
  if (e.id === "r:save") saveReminder();
  else if (e.id === "r:cancel") {
    scheduling = 0;
    draw();
  } else choose(e.id);
});
pf.on("dblclick", (e) => {
  const item = findRow(e && e.id);
  if (!item) return;
  // A task row has no to-do state of its own: its second press reaches this handler without
  // changing completion. The edit input opens at once through autofocus.
  editing = item.n;
  scheduling = 0;
  draw();
});
pf.on("text", (e) => {
  const text = clean(e.text);
  if (editing && e.id === "e:" + editing) {
    // The edited task's new text; an empty line keeps the old one.
    const item = list.items.find((i) => i.n === editing);
    editing = 0;
    if (item && text && text !== item.text) {
      item.text = text;
      save();
    }
    draw();
    return;
  }
  if (e.id !== "add" || !text) return;
  editing = scheduling = 0;
  if (list.items.length >= MAX) {
    note = { key: "full", args: [MAX] };
  } else {
    note = null;
    list.items.push({ n: list.next++, text, done: false });
    save();
  }
  draw();
});
pf.on("change", (e) => {
  if (scheduling && e.id.startsWith("r:")) return choose(e.id, e.value);
  const item = typeof e.id === "string" && e.id.startsWith("done:")
    ? list.items.find((i) => e.id === "done:" + i.n)
    : undefined;
  if (!item) return;
  editing = scheduling = 0;
  tick(item, e.checked === true || e.value === true);
  save();
  draw();
});
pf.on("command", (c) => {
  const item = findRow(c.row);
  if (c.id === "edit" && item) {
    // The row becomes a text line with the task's text, which opens at once (autofocus).
    scheduling = 0;
    editing = item.n;
    draw();
    return;
  }
  if (c.id === "remind" && item) {
    // The form opens under the task's row.
    editing = 0;
    scheduling = item.n;
    draft = draftFrom(item.remind);
    draw();
    return;
  }
  if (c.id === "delete" && item) {
    list.items = list.items.filter((i) => i !== item);
  } else if (c.id === "clear") {
    list.items = list.items.filter((i) => !i.done);
  } else {
    return;
  }
  editing = scheduling = 0;
  note = null;
  save();
  draw();
});

// For scripts and agents (`pecofence-cli plugin call click-todo add --stdin`), PecoFence 0.5.7 and later.
// Each answers when the list is saved; an open text line stays as the user left it.
if (pf.methods) {
  const task = (i) => ({ id: i.n, text: i.text, done: i.done });
  const refuse = (code, message) => { throw Object.assign(new Error(message), { code }); };
  const changed = async (i) => {
    save();
    draw();
    await queue;
    return task(i);
  };
  pf.methods.handle("list", async () => {
    await ready;
    return [...list.items.filter((i) => !i.done), ...list.items.filter((i) => i.done)].map(task);
  });
  pf.methods.handle("add", async (args) => {
    await ready;
    const text = clean(args.text);
    if (!text) refuse("empty", "The task has no text");
    if (list.items.length >= MAX) refuse("full", `The list has ${MAX} tasks, which is the most: delete some first`);
    const item = { n: list.next++, text, done: false };
    list.items.push(item);
    return changed(item);
  });
  pf.methods.handle("done", async (args) => {
    await ready;
    const item = list.items.find((i) => i.n === args.id);
    if (!item) refuse("not_found", `No task has the id ${args.id}`);
    if (item.n === editing) editing = 0;
    tick(item, args.done !== false);
    return changed(item);
  });
}
