// To-do: a list of tasks in this fence. The top row takes a new task (Enter adds it); a click on a
// task ticks it or takes the tick away; tasks that are done go under the others, grey. A task's
// right-click menu edits its text (the row turns into a text line with the caret in it: type, Enter), sets a
// repeating reminder (daily, weekly, monthly or one date, at a time of day) or deletes it; the
// fence menu deletes every task that is done. The list is this fence's own data file
// (<fence id>-todo.json), so it goes with the fence and stays on this PC.
"use strict";
const T = {
  en: { add: "Add a task…", empty: "No tasks yet. Click the line above, type, press Enter.", del: "Delete",
        clear: "Delete the tasks that are done", hidden: "{0} done (hidden)", full: "At most {0} tasks: delete some first.",
        bad: "The saved list could not be read; it was kept as {0}.",
        edit: "Edit", editHint: "Change the task, Enter to save",
        remind: "Set reminder…", schedFor: "Reminder for: {0}", typeNone: "Off", typeDaily: "Daily",
        typeWeek: "Weekly", typeMonth: "Monthly", typeOnce: "One day",
        weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], weekSep: ", ",
        dayHint: "Day of month (1-31)", dateHint: "Date YYYY-MM-DD", timeHint: "Time HH:MM",
        save: "Save", cancel: "Cancel", dailyLabel: "Daily {0}", weekLabel: "Weekly {0} {1}",
        monthLabel: "Monthly {0} {1}", onceLabel: "{0} {1}", remindTip: "Reminder: {0}",
        badTime: "Wrong time: use HH:MM (00:00-23:59).", badDays: "Pick at least one weekday.",
        badDay: "Wrong day: use 1-31.", badDate: "Wrong date: use YYYY-MM-DD." },
  "zh-CN": { add: "添加一件事…", empty: "还没有待办。点上面一行，输入后按 Enter。", del: "删除",
             clear: "删除已完成的事项", hidden: "已完成 {0} 项（已隐藏）", full: "最多 {0} 项，请先删掉一些。",
             bad: "保存的清单读不出来，已另存为 {0}。",
             edit: "编辑", editHint: "修改内容，按 Enter 保存",
             remind: "设置提醒…", schedFor: "设置提醒：{0}", typeNone: "不提醒", typeDaily: "每日",
             typeWeek: "每周", typeMonth: "每月", typeOnce: "指定日",
             weekdays: ["一", "二", "三", "四", "五", "六", "日"], weekSep: "、",
             dayHint: "每月几号（1-31）", dateHint: "日期 YYYY-MM-DD", timeHint: "提醒时间 HH:MM",
             save: "保存", cancel: "取消", dailyLabel: "每日 {0}", weekLabel: "每周{0} {1}",
             monthLabel: "每月{0}日 {1}", onceLabel: "{0} {1}", remindTip: "提醒：{0}",
             badTime: "时间格式不对，请填 HH:MM（00:00-23:59）。", badDays: "请至少选一个星期几。",
             badDay: "日期不对，请填 1-31。", badDate: "日期格式不对，请填 YYYY-MM-DD。" },
  "zh-TW": { add: "新增一件事…", empty: "還沒有待辦。點上面一行，輸入後按 Enter。", del: "刪除",
             clear: "刪除已完成的事項", hidden: "已完成 {0} 項（已隱藏）", full: "最多 {0} 項，請先刪掉一些。",
             bad: "儲存的清單讀不出來，已另存為 {0}。",
             edit: "編輯", editHint: "修改內容，按 Enter 儲存",
             remind: "設定提醒…", schedFor: "設定提醒：{0}", typeNone: "不提醒", typeDaily: "每日",
             typeWeek: "每週", typeMonth: "每月", typeOnce: "指定日",
             weekdays: ["一", "二", "三", "四", "五", "六", "日"], weekSep: "、",
             dayHint: "每月幾號（1-31）", dateHint: "日期 YYYY-MM-DD", timeHint: "提醒時間 HH:MM",
             save: "儲存", cancel: "取消", dailyLabel: "每日 {0}", weekLabel: "每週{0} {1}",
             monthLabel: "每月{0}日 {1}", onceLabel: "{0} {1}", remindTip: "提醒：{0}",
             badTime: "時間格式不對，請填 HH:MM（00:00-23:59）。", badDays: "請至少選一個星期幾。",
             badDay: "日期不對，請填 1-31。", badDate: "日期格式不對，請填 YYYY-MM-DD。" },
  ja: { add: "やることを追加…", empty: "やることはまだありません。上の行をクリックして入力し、Enter を押します。", del: "削除",
        clear: "終わったことを削除", hidden: "終わったこと {0} 件（非表示）", full: "最大 {0} 件です。先にいくつか削除してください。",
        bad: "保存されたリストを読めませんでした。{0} として残しました。",
        edit: "編集", editHint: "内容を直して Enter で保存",
        remind: "リマインダーを設定…", schedFor: "リマインダー：{0}", typeNone: "なし", typeDaily: "毎日",
        typeWeek: "毎週", typeMonth: "毎月", typeOnce: "指定日",
        weekdays: ["月", "火", "水", "木", "金", "土", "日"], weekSep: "・",
        dayHint: "毎月何日（1-31）", dateHint: "日付 YYYY-MM-DD", timeHint: "時刻 HH:MM",
        save: "保存", cancel: "キャンセル", dailyLabel: "毎日 {0}", weekLabel: "毎週{0} {1}",
        monthLabel: "毎月{0}日 {1}", onceLabel: "{0} {1}", remindTip: "リマインダー：{0}",
        badTime: "時刻が違います。HH:MM（00:00-23:59）で入力してください。", badDays: "曜日を1つ以上選んでください。",
        badDay: "日付が違います。1-31 で入力してください。", badDate: "日付が違います。YYYY-MM-DD で入力してください。" },
  ko: { add: "할 일 추가…", empty: "할 일이 아직 없습니다. 위 줄을 클릭해 입력하고 Enter를 누르세요.", del: "삭제",
        clear: "끝난 일 삭제", hidden: "끝난 일 {0}개 (숨김)", full: "최대 {0}개입니다. 먼저 몇 개를 삭제하세요.",
        bad: "저장된 목록을 읽지 못해 {0}(으)로 남겨 두었습니다.",
        edit: "편집", editHint: "내용을 고치고 Enter로 저장",
        remind: "알림 설정…", schedFor: "알림 대상: {0}", typeNone: "없음", typeDaily: "매일",
        typeWeek: "매주", typeMonth: "매월", typeOnce: "지정일",
        weekdays: ["월", "화", "수", "목", "금", "토", "일"], weekSep: ", ",
        dayHint: "매월 몇 일 (1-31)", dateHint: "날짜 YYYY-MM-DD", timeHint: "시간 HH:MM",
        save: "저장", cancel: "취소", dailyLabel: "매일 {0}", weekLabel: "매주 {0} {1}",
        monthLabel: "매월 {0}일 {1}", onceLabel: "{0} {1}", remindTip: "알림: {0}",
        badTime: "시간이 올바르지 않습니다. HH:MM(00:00-23:59)으로 입력하세요.", badDays: "요일을 하나 이상 선택하세요.",
        badDay: "날짜가 올바르지 않습니다. 1-31로 입력하세요.", badDate: "날짜가 올바르지 않습니다. YYYY-MM-DD로 입력하세요." },
  de: { add: "Aufgabe hinzufügen…", empty: "Noch keine Aufgaben. Oben klicken, tippen, Eingabe drücken.", del: "Löschen",
        clear: "Erledigte Aufgaben löschen", hidden: "{0} erledigt (ausgeblendet)", full: "Höchstens {0} Aufgaben: zuerst einige löschen.",
        bad: "Die gespeicherte Liste war nicht lesbar; sie liegt jetzt als {0}.",
        edit: "Bearbeiten", editHint: "Aufgabe ändern, Eingabe speichert",
        remind: "Erinnerung setzen…", schedFor: "Erinnerung für: {0}", typeNone: "Aus", typeDaily: "Täglich",
        typeWeek: "Wöchentlich", typeMonth: "Monatlich", typeOnce: "Ein Tag",
        weekdays: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], weekSep: ", ",
        dayHint: "Tag im Monat (1-31)", dateHint: "Datum YYYY-MM-DD", timeHint: "Uhrzeit HH:MM",
        save: "Speichern", cancel: "Abbrechen", dailyLabel: "Täglich {0}", weekLabel: "Wöchentlich {0} {1}",
        monthLabel: "Monatlich {0}. {1}", onceLabel: "{0} {1}", remindTip: "Erinnerung: {0}",
        badTime: "Falsche Uhrzeit: HH:MM (00:00-23:59).", badDays: "Mindestens einen Wochentag wählen.",
        badDay: "Falscher Tag: 1-31.", badDate: "Falsches Datum: YYYY-MM-DD." },
  fr: { add: "Ajouter une tâche…", empty: "Pas encore de tâche. Cliquez sur la ligne du haut, tapez, appuyez sur Entrée.", del: "Supprimer",
        clear: "Supprimer les tâches faites", hidden: "{0} faite(s) (masquées)", full: "{0} tâches au plus : supprimez-en d'abord.",
        bad: "La liste enregistrée était illisible ; elle est gardée sous {0}.",
        edit: "Modifier", editHint: "Modifiez la tâche, Entrée pour enregistrer",
        remind: "Définir un rappel…", schedFor: "Rappel pour : {0}", typeNone: "Aucun", typeDaily: "Chaque jour",
        typeWeek: "Chaque semaine", typeMonth: "Chaque mois", typeOnce: "Un jour",
        weekdays: ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"], weekSep: ", ",
        dayHint: "Jour du mois (1-31)", dateHint: "Date YYYY-MM-DD", timeHint: "Heure HH:MM",
        save: "Enregistrer", cancel: "Annuler", dailyLabel: "Chaque jour {0}", weekLabel: "Chaque semaine {0} {1}",
        monthLabel: "Chaque mois le {0} {1}", onceLabel: "{0} {1}", remindTip: "Rappel : {0}",
        badTime: "Heure incorrecte : HH:MM (00:00-23:59).", badDays: "Choisissez au moins un jour de la semaine.",
        badDay: "Jour incorrect : 1-31.", badDate: "Date incorrecte : YYYY-MM-DD." },
  es: { add: "Añadir una tarea…", empty: "Aún no hay tareas. Haz clic en la línea de arriba, escribe y pulsa Intro.", del: "Eliminar",
        clear: "Eliminar las tareas hechas", hidden: "{0} hecha(s) (ocultas)", full: "Como mucho {0} tareas: elimina algunas antes.",
        bad: "No se pudo leer la lista guardada; se guardó como {0}.",
        edit: "Editar", editHint: "Cambia la tarea, Intro para guardar",
        remind: "Poner recordatorio…", schedFor: "Recordatorio para: {0}", typeNone: "No", typeDaily: "Cada día",
        typeWeek: "Cada semana", typeMonth: "Cada mes", typeOnce: "Un día",
        weekdays: ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"], weekSep: ", ",
        dayHint: "Día del mes (1-31)", dateHint: "Fecha YYYY-MM-DD", timeHint: "Hora HH:MM",
        save: "Guardar", cancel: "Cancelar", dailyLabel: "Cada día {0}", weekLabel: "Cada semana {0} {1}",
        monthLabel: "Cada mes día {0} {1}", onceLabel: "{0} {1}", remindTip: "Recordatorio: {0}",
        badTime: "Hora incorrecta: HH:MM (00:00-23:59).", badDays: "Elige al menos un día de la semana.",
        badDay: "Día incorrecto: 1-31.", badDate: "Fecha incorrecta: YYYY-MM-DD." },
  "pt-BR": { add: "Adicionar uma tarefa…", empty: "Ainda não há tarefas. Clique na linha de cima, digite e pressione Enter.", del: "Excluir",
             clear: "Excluir as tarefas concluídas", hidden: "{0} concluída(s) (ocultas)", full: "No máximo {0} tarefas: exclua algumas antes.",
             bad: "Não foi possível ler a lista salva; ela foi guardada como {0}.",
             edit: "Editar", editHint: "Altere a tarefa, Enter para salvar",
             remind: "Definir lembrete…", schedFor: "Lembrete para: {0}", typeNone: "Desligado", typeDaily: "Diário",
             typeWeek: "Semanal", typeMonth: "Mensal", typeOnce: "Um dia",
             weekdays: ["Se", "Te", "Qu", "Qu", "Se", "Sá", "Do"], weekSep: ", ",
             dayHint: "Dia do mês (1-31)", dateHint: "Data YYYY-MM-DD", timeHint: "Hora HH:MM",
             save: "Salvar", cancel: "Cancelar", dailyLabel: "Diário {0}", weekLabel: "Semanal {0} {1}",
             monthLabel: "Mensal dia {0} {1}", onceLabel: "{0} {1}", remindTip: "Lembrete: {0}",
             badTime: "Hora inválida: HH:MM (00:00-23:59).", badDays: "Escolha pelo menos um dia da semana.",
             badDay: "Dia inválido: 1-31.", badDate: "Data inválida: YYYY-MM-DD." },
  ru: { add: "Добавить дело…", empty: "Дел пока нет. Щёлкните строку выше, впишите дело и нажмите Enter.", del: "Удалить",
        clear: "Удалить сделанные дела", hidden: "Сделано: {0} (скрыто)", full: "Не больше {0} дел: сначала удалите лишние.",
        bad: "Сохранённый список не прочитался; он сохранён как {0}.",
        edit: "Изменить", editHint: "Измените дело и нажмите Enter",
        remind: "Напомнить…", schedFor: "Напоминание для: {0}", typeNone: "Выкл", typeDaily: "Каждый день",
        typeWeek: "Каждую неделю", typeMonth: "Каждый месяц", typeOnce: "Один день",
        weekdays: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"], weekSep: ", ",
        dayHint: "Число месяца (1-31)", dateHint: "Дата YYYY-MM-DD", timeHint: "Время HH:MM",
        save: "Сохранить", cancel: "Отмена", dailyLabel: "Каждый день {0}", weekLabel: "Каждую неделю {0} {1}",
        monthLabel: "Каждый месяц {0} {1}", onceLabel: "{0} {1}", remindTip: "Напоминание: {0}",
        badTime: "Неверное время: HH:MM (00:00-23:59).", badDays: "Выберите хотя бы один день недели.",
        badDay: "Неверное число: 1-31.", badDate: "Неверная дата: YYYY-MM-DD." },
  it: { add: "Aggiungi un'attività…", empty: "Ancora nessuna attività. Fai clic sulla riga in alto, scrivi e premi Invio.", del: "Elimina",
        clear: "Elimina le attività fatte", hidden: "{0} fatte (nascoste)", full: "Al massimo {0} attività: eliminane prima qualcuna.",
        bad: "Non è stato possibile leggere l'elenco salvato; è stato tenuto come {0}.",
        edit: "Modifica", editHint: "Modifica l'attività, Invio per salvare",
        remind: "Imposta promemoria…", schedFor: "Promemoria per: {0}", typeNone: "No", typeDaily: "Ogni giorno",
        typeWeek: "Ogni settimana", typeMonth: "Ogni mese", typeOnce: "Un giorno",
        weekdays: ["Lu", "Ma", "Me", "Gi", "Ve", "Sa", "Do"], weekSep: ", ",
        dayHint: "Giorno del mese (1-31)", dateHint: "Data YYYY-MM-DD", timeHint: "Ora HH:MM",
        save: "Salva", cancel: "Annulla", dailyLabel: "Ogni giorno {0}", weekLabel: "Ogni settimana {0} {1}",
        monthLabel: "Ogni mese il {0} {1}", onceLabel: "{0} {1}", remindTip: "Promemoria: {0}",
        badTime: "Ora errata: HH:MM (00:00-23:59).", badDays: "Scegli almeno un giorno della settimana.",
        badDay: "Giorno errato: 1-31.", badDate: "Data errata: YYYY-MM-DD." },
};
const texts = () => T[pf.lang] || T[pf.lang.split("-")[0]] || T.en;
let t = texts();
const fill = (text, ...vs) => String(text).replace(/\{(\d)\}/g, (_, i) => String(vs[Number(i)] ?? ""));
const MAX = 200;
// The list of this fence: { next, items: [{ n, text, done, remind }] } in the order they were added.
// remind: { type: "daily" | "week" | "month" | "once", time: "HH:MM", days: [1..7], day: 1..31,
//          date: "YYYY-MM-DD", last: "YYYY-MM-DD HH:MM", lastDone: "YYYY-MM-DD" }.
const file = () => pf.fence.id + "-todo.json";
let list = { next: 1, items: [] };
let loaded = false;
let note = "";
let shown = "";
// The task whose row is a text line now (Edit in its menu), by its number; 0: none. A tick, a
// new task or another menu entry ends it.
let editing = 0;
// The task whose reminder is being edited; 0: none.
let scheduling = 0;
let draft = { type: "none", days: [], day: "1", date: "", time: "09:00" };
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 500);
const pad = (n) => (n < 10 ? "0" : "") + n;
const dayKey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const hhmm = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
const weekday = (d) => d.getDay() || 7; // 1 = Monday, 7 = Sunday
const now = () => new Date(pf.time.now());

function parseTime(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "").trim());
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return pad(h) + ":" + m[2];
}
function parseDate(s) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || "").trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return pad(y) + "-" + pad(mo) + "-" + pad(d); // years are four digits here
}
function parseAt(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(String(s || ""));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])).getTime();
}
// Only keep schedules a reminder can actually fire on.
function normRemind(r) {
  if (!r || typeof r !== "object") return undefined;
  const type = ["daily", "week", "month", "once"].includes(r.type) ? r.type : "";
  const time = parseTime(r.time);
  if (!type || !time) return undefined;
  const out = { type, time, last: typeof r.last === "string" ? r.last : "",
                lastDone: typeof r.lastDone === "string" ? r.lastDone : "" };
  if (type === "week") {
    out.days = Array.isArray(r.days) ? [...new Set(r.days.map(Number).filter((d) => d >= 1 && d <= 7))].sort((a, b) => a - b) : [];
    if (!out.days.length) return undefined;
  }
  if (type === "month") {
    const d = Number(r.day);
    if (!Number.isInteger(d) || d < 1 || d > 31) return undefined;
    out.day = d;
  }
  if (type === "once") {
    const date = parseDate(r.date);
    if (!date) return undefined;
    out.date = date;
  }
  return out;
}
function label(r) {
  if (!r) return "";
  if (r.type === "daily") return fill(t.dailyLabel, r.time);
  if (r.type === "week") return fill(t.weekLabel, (r.days || []).map((d) => t.weekdays[d - 1]).join(t.weekSep), r.time);
  if (r.type === "month") return fill(t.monthLabel, r.day, r.time);
  if (r.type === "once") return fill(t.onceLabel, r.date, r.time);
  return "";
}
function draftFrom(r) {
  if (!r) return { type: "none", days: [], day: "1", date: dayKey(now()), time: "09:00" };
  return { type: r.type, days: (r.days || []).slice(), day: String(r.day || 1),
           date: r.date || dayKey(now()), time: r.time || "09:00" };
}
function matches(r, d) {
  if (r.type === "daily") return true;
  if (r.type === "week") return (r.days || []).includes(weekday(d));
  if (r.type === "month") return r.day === d.getDate();
  if (r.type === "once") return r.date === dayKey(d);
  return false;
}

function draw() {
  if (!loaded) return;
  const rows = [{ input: { type: "line", id: "add", value: "", placeholder: t.add } }];
  if (note) rows.push({ text: note, color: "orange", size: "small" });
  const schedItem = scheduling ? list.items.find((i) => i.n === scheduling) : null;
  if (schedItem) {
    rows.push({ text: fill(t.schedFor, schedItem.text.slice(0, 40)), color: "gray", size: "small" });
    rows.push({ cells: [
      { id: "st:none", text: t.typeNone, checked: draft.type === "none" },
      { id: "st:daily", text: t.typeDaily, checked: draft.type === "daily" },
      { id: "st:week", text: t.typeWeek, checked: draft.type === "week" },
      { id: "st:month", text: t.typeMonth, checked: draft.type === "month" },
      { id: "st:once", text: t.typeOnce, checked: draft.type === "once" }
    ] });
    if (draft.type === "week") {
      rows.push({ cells: t.weekdays.map((w, idx) => ({ id: "wd:" + (idx + 1), text: w, checked: draft.days.includes(idx + 1) })) });
    } else if (draft.type === "month") {
      rows.push({ input: { type: "line", id: "s:day", value: draft.day, placeholder: t.dayHint } });
    } else if (draft.type === "once") {
      rows.push({ input: { type: "line", id: "s:date", value: draft.date, placeholder: t.dateHint } });
    }
    if (draft.type !== "none") {
      rows.push({ input: { type: "line", id: "s:time", value: draft.time, placeholder: t.timeHint } });
    }
    rows.push({ cells: [{ id: "s:save", text: t.save, bold: true }, { id: "s:cancel", text: t.cancel }] });
    rows.push({ separator: true });
  }
  const open = list.items.filter((i) => !i.done);
  const done = list.items.filter((i) => i.done);
  const row = (i) => {
    const lbl = label(i.remind);
    const text = lbl ? i.text + " · " + lbl : i.text;
    const tip = lbl ? fill(t.remindTip, lbl) : undefined;
    const menu = [{ id: "edit", title: t.edit }, { id: "remind", title: t.remind }, { id: "delete", title: t.del }];
    return i.n === editing
      ? { input: { type: "line", id: "e:" + i.n, value: i.text, placeholder: t.editHint, autofocus: true } }
      : { id: "i:" + i.n, text, tip, todo: i.done, color: i.done ? "gray" : undefined, menu };
  };
  for (const i of open) rows.push(row(i));
  if (pf.settings.hideDone) {
    if (done.length) rows.push({ text: fill(t.hidden, done.length), color: "gray", size: "small" });
  } else {
    for (const i of done) rows.push(row(i));
  }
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
        list = { next: 0, items: items.map((i) => {
          const item = { n: Number.isInteger(i.n) ? i.n : next++, text: i.text, done: i.done === true };
          const r = normRemind(i.remind);
          if (r) item.remind = r;
          return item;
        }) };
        list.next = next;
      }
    } catch (e) {
      // Kept beside it instead of being overwritten by the next change.
      const kept = pf.fence.id + "-todo.bad.json";
      await pf.data.write(kept, text).catch(() => {});
      note = fill(t.bad, kept);
    }
  }
  loaded = true;
  checkReminders();
  draw();
}

const find = (id) => list.items.find((i) => "i:" + i.n === id);
function commitSchedule() {
  const item = list.items.find((i) => i.n === scheduling);
  if (!item) { scheduling = 0; return; }
  const type = draft.type;
  let r;
  if (type !== "none") {
    const time = parseTime(draft.time);
    if (!time) { note = t.badTime; draw(); return; }
    r = { type, time, last: "", lastDone: "" };
    if (type === "week") {
      r.days = draft.days.slice().sort((a, b) => a - b);
      if (!r.days.length) { note = t.badDays; draw(); return; }
    } else if (type === "month") {
      const d = Number(String(draft.day).trim());
      if (!Number.isInteger(d) || d < 1 || d > 31) { note = t.badDay; draw(); return; }
      r.day = d;
    } else if (type === "once") {
      const date = parseDate(draft.date);
      if (!date) { note = t.badDate; draw(); return; }
      r.date = date;
    }
    if (item.done && type !== "once") r.lastDone = dayKey(now());
  }
  if (r) item.remind = r;
  else delete item.remind;
  scheduling = 0;
  note = "";
  save();
  draw();
}

// Checked once a minute, also while the fence is hidden (background permission).
function checkReminders() {
  if (!loaded) return;
  const d = now();
  const today = dayKey(d);
  const current = d.getTime();
  let changed = false;
  for (const i of list.items) {
    const r = i.remind;
    if (!r) continue;
    // A repeating task ticked off yesterday is open again today.
    if (i.done && r.type !== "once" && r.lastDone && r.lastDone !== today) {
      i.done = false;
      r.lastDone = "";
      changed = true;
    }
    if (i.done || !matches(r, d)) continue;
    const at = today + " " + r.time;
    if (r.last === at) continue;
    const due = parseAt(at);
    if (due === null || current < due || current - due > 10 * 60 * 1000) continue;
    r.last = at;
    changed = true;
    try {
      pf.notify(i.text.slice(0, 100), label(r), { sound: true }).catch(() => {});
    } catch (e) { /* notification unavailable */ }
  }
  if (changed) {
    save();
    draw();
  }
}

let started;
const ready = new Promise((resolve) => { started = resolve; });
pf.on("start", () => load().then(started));
pf.on("show", draw);
pf.on("settings", draw);
pf.on("lang", () => { t = texts(); shown = ""; draw(); });
pf.every(30, checkReminders, { align: "minute" });
pf.on("click", (e) => {
  if (!scheduling) return;
  const id = e.id;
  if (id.startsWith("st:")) {
    draft.type = id.slice(3);
    if (draft.type === "week" && !draft.days.length) draft.days = [weekday(now())];
    draw();
  } else if (id.startsWith("wd:")) {
    const d = Number(id.slice(3));
    draft.days = draft.days.includes(d) ? draft.days.filter((x) => x !== d) : draft.days.concat(d).sort((a, b) => a - b);
    draw();
  } else if (id === "s:cancel") {
    scheduling = 0;
    note = "";
    draw();
  } else if (id === "s:save") {
    commitSchedule();
  }
});
pf.on("text", (e) => {
  const text = clean(e.text);
  if (scheduling && (e.id === "s:time" || e.id === "s:day" || e.id === "s:date")) {
    if (e.id === "s:time") draft.time = text;
    else if (e.id === "s:day") draft.day = text;
    else draft.date = text;
    return;
  }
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
  editing = 0;
  scheduling = 0;
  if (list.items.length >= MAX) {
    note = fill(t.full, MAX);
  } else {
    note = "";
    list.items.push({ n: list.next++, text, done: false });
    save();
  }
  draw();
});
pf.on("change", (e) => {
  const item = find(e.id);
  if (!item) return;
  editing = 0;
  scheduling = 0;
  item.done = e.value === true;
  if (item.remind) {
    item.remind.lastDone = item.done && item.remind.type !== "once" ? dayKey(now()) : "";
  }
  save();
  draw();
});
pf.on("command", (c) => {
  const item = find(c.row);
  if (c.id === "edit" && item) {
    // The row becomes a text line with the task's text, which opens at once (autofocus).
    scheduling = 0;
    editing = item.n;
    draw();
    return;
  }
  if (c.id === "remind" && item) {
    editing = 0;
    scheduling = item.n;
    draft = draftFrom(item.remind);
    note = "";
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
  editing = 0;
  scheduling = 0;
  note = "";
  save();
  draw();
});

// For scripts and agents (`pecofence-cli plugin call todo add --stdin`), PecoFence 0.5.7 and later.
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
    item.done = args.done !== false;
    return changed(item);
  });
}
