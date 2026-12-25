// Launcher: the programs, files and folders the user put into this fence; a click opens one.
// It knows each item by its id, name and picture only: PecoFence keeps the paths and opens them
// as a fence icon opens. An item is dragged up or down to another place, and its right-click
// menu moves it up, down or to the top: the order is the list of ids in this fence's own data
// file (<fence id>-order.json). An empty fence offers three buttons that add a program, a file
// or a folder.
"use strict";
const T = {
  en: ["Add a program…", "Add a file…", "Drop programs, files or folders here, or right-click this fence to add one.", "Add a folder…",
    "Move up", "Move down", "Move to the top"],
  "zh-CN": ["添加程序…", "添加文件…", "把程序、文件或文件夹拖到这里，或者右键这个栅栏来添加。", "添加文件夹…",
    "上移", "下移", "移到最前"],
  "zh-TW": ["新增程式…", "新增檔案…", "把程式、檔案或資料夾拖到這裡，或在這個圍欄上按右鍵來新增。", "新增資料夾…",
    "上移", "下移", "移到最前"],
  ja: ["プログラムを追加…", "ファイルを追加…", "プログラム、ファイル、フォルダーをここにドロップするか、このフェンスを右クリックして追加します。", "フォルダーを追加…",
    "上へ移動", "下へ移動", "先頭へ移動"],
  ko: ["프로그램 추가…", "파일 추가…", "프로그램, 파일, 폴더를 여기에 끌어 놓거나 이 펜스를 마우스 오른쪽 단추로 클릭해 추가하세요.", "폴더 추가…",
    "위로 이동", "아래로 이동", "맨 위로 이동"],
  de: ["Programm hinzufügen…", "Datei hinzufügen…", "Ziehen Sie Programme, Dateien oder Ordner hierher, oder fügen Sie sie per Rechtsklick auf diesen Bereich hinzu.", "Ordner hinzufügen…",
    "Nach oben", "Nach unten", "Ganz nach oben"],
  fr: ["Ajouter un programme…", "Ajouter un fichier…", "Déposez ici des programmes, fichiers ou dossiers, ou faites un clic droit sur ce groupe pour en ajouter.", "Ajouter un dossier…",
    "Monter", "Descendre", "Placer en premier"],
  es: ["Añadir un programa…", "Añadir un archivo…", "Suelta aquí programas, archivos o carpetas, o haz clic derecho en este grupo para añadirlos.", "Añadir una carpeta…",
    "Subir", "Bajar", "Mover al principio"],
  "pt-BR": ["Adicionar um programa…", "Adicionar um arquivo…", "Solte aqui programas, arquivos ou pastas, ou clique com o botão direito neste grupo para adicionar.", "Adicionar uma pasta…",
    "Mover para cima", "Mover para baixo", "Mover para o início"],
  ru: ["Добавить программу…", "Добавить файл…", "Перетащите сюда программы, файлы или папки или щёлкните эту область правой кнопкой мыши, чтобы добавить.", "Добавить папку…",
    "Выше", "Ниже", "В начало"],
  it: ["Aggiungi un programma…", "Aggiungi un file…", "Trascina qui programmi, file o cartelle, oppure fai clic destro su questo riquadro per aggiungerli.", "Aggiungi una cartella…",
    "Sposta su", "Sposta giù", "Sposta all'inizio"],
};
const texts = () => T[pf.lang] || T[pf.lang.split("-")[0]] || T.en;
let t = texts();
// Segoe Fluent Icons: a page, for an item whose picture is not ready yet.
const FILE = String.fromCharCode(0xe8a5);
let items = [];
let last = { id: "", at: 0 };
// The order the user gave the items: their ids, read once from this fence's data file. Items
// that are not in it (new ones) come after the others, in the order PecoFence lists them.
const orderFile = () => pf.fence.id + "-order.json";
let order = null;
// One write after another, so that a quick second move is never lost.
let queue = Promise.resolve();

function draw() {
  const add = [{ id: "program", title: t[0] }, { id: "file", title: t[1] }, { id: "folder", title: t[3] }];
  const rows = items.map((it, i) => ({
    id: it.id,
    // Dragged up or down among the others: the event `reorder` says where it was let go.
    draggable: true,
    style: { flexDirection: "row", alignItems: "center", gap: 8 },
    children: [
      ...(it.icon ? [{ image: it.icon, height: 20, style: { flex: "none", width: 20 } }] : []),
      { text: it.name, ...(!it.icon && { icon: FILE }),
        style: { flex: 1, minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" } },
    ],
    // A row's own menu takes the place of the fence's entries: they follow the three moves.
    menu: [
      { id: "up", title: t[4], disabled: i === 0 },
      { id: "down", title: t[5], disabled: i === items.length - 1 },
      { id: "top", title: t[6], disabled: i === 0 },
      { separator: true },
    ].concat(add),
  }));
  // One column for the items, 6 px apart as the rows of the list were before.
  const list = rows.length ? [{ style: { flexDirection: "column", gap: 6 }, children: rows.splice(0) }] : [];
  rows.push(...list);
  if (!rows.length) {
    rows.push({ text: t[2], color: "gray" });
    rows.push({ style: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, children:
      add.map((a) => ({ input: { type: "button", id: "add:" + a.id, value: a.title } })) });
  }
  pf.show({ rows, menu: add });
}

async function load() {
  const list = await pf.launch.list();
  if (!order) {
    const text = await pf.data.read(orderFile()).catch(() => null);
    try {
      const ids = JSON.parse(text || "[]");
      order = Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
    } catch (e) {
      order = [];
    }
  }
  const place = (it) => (order.includes(it.id) ? order.indexOf(it.id) : order.length);
  items = list.map((it, i) => [place(it), i, it]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  draw();
}

// Item `i` goes to place `to`; the new order is kept.
function move(i, to) {
  if (to < 0 || to >= items.length || to === i) return;
  items.splice(to, 0, items.splice(i, 1)[0]);
  order = items.map((it) => it.id);
  const text = JSON.stringify(order);
  queue = queue.then(() => pf.data.write(orderFile(), text)).catch(() => {});
  draw();
}

pf.on("start", load);
// The interface language changed: the texts and the menu again.
pf.on("lang", () => { t = texts(); draw(); });
// An item removed in the plugin's details, or the picture of a new one is ready.
pf.on("settings", load);
pf.on("command", async (c) => {
  // `show` comes from its shortcut: PecoFence has shown the fence already.
  const i = items.findIndex((it) => it.id === c.row);
  if (i >= 0 && c.id === "up") move(i, i - 1);
  else if (i >= 0 && c.id === "down") move(i, i + 1);
  else if (i >= 0 && c.id === "top") move(i, 0);
  else if (["program", "file", "folder"].includes(c.id) && (await pf.launch.pick(c.id))) load();
});
pf.on("drop", async (d) => {
  // All of the drop in one call, while it is handled: pf.launch.add works only here.
  await pf.launch.add(d.files.map((_, i) => i)).catch(() => {});
  load();
});
// An item was dragged to another place: before the item `before`, or to the end.
pf.on("reorder", (r) => {
  const i = items.findIndex((it) => it.id === r.id);
  const rest = items.filter((it) => it.id !== r.id);
  const to = r.before == null ? rest.length : rest.findIndex((it) => it.id === r.before);
  if (i >= 0 && to >= 0) move(i, to);
});
pf.on("click", async (c) => {
  // A button of the empty fence: the dialog opens while this click is handled.
  if (c.id.startsWith("add:")) {
    if (await pf.launch.pick(c.id.slice(4))) load();
    return;
  }
  const now = pf.time.now();
  // The second click of a double-click opens nothing more.
  if (c.id === last.id && now - last.at < 600) return;
  last = { id: c.id, at: now };
  pf.launch.open(c.id).catch(() => {});
});
