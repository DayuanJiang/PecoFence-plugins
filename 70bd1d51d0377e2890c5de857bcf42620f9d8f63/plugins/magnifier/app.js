// Magnifier: a zoomed view of the screen around the mouse pointer.
//
// The page asks for the screen with getDisplayMedia (PecoFence shows its picker; the user chooses
// a whole screen each time the plugin starts), decodes it in a hidden <video> and draws the part
// around a point into a <canvas>, zoomed. Nothing is saved, sent or kept: the pictures stay in this
// page. pf.pointer and the pointer event say where the pointer is, pf.focus and the focus event
// where the keyboard focus and the text insertion point are, in screen pixels.
//
// Two modes, with the switches in the plugin settings:
//   - Following (the pointer, the keyboard focus or the text insertion point, any of them: the
//     picture goes to whichever moved last). With "Allow locking the picture", a click in the fence
//     (or the Lock command's shortcut) holds the picture as it is, and again lets it follow.
//   - Not following: the picture stays at the place it was taken. A click in the fence (or the
//     Lock command's shortcut) takes it again at the pointer's place, which needs "Allow locking
//     the picture".
// The wheel over the fence changes the zoom (away from you: larger).

"use strict";

const ZOOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];

const TEXTS = {
  en: {
    choose: "Choose the screen to magnify",
    note: "“Share” is Windows' word: the picture is only shown in this fence. Nothing is sent to anyone or saved, and what you type is not read.",
    again: "Choose another screen",
    notScreen: "Choose a whole screen, not a window.",
    cancelled: "No screen was chosen.",
    ended: "The screen is no longer shared.",
    away: "The pointer is on another screen.",
    lock: "Click to hold the picture",
    shot: "Click to take the picture at the pointer",
    unlock: "Click to let the picture follow again",
    hint: "Turn on a Follow option or Allow locking the picture in the plugin settings.",
  },
  "zh-CN": {
    choose: "选择要放大的屏幕",
    note: "“共享”是 Windows 的用词：画面只显示在这个栅栏里。不会发送给任何人，也不会保存，你输入的内容也不会被读取。",
    again: "选择其他屏幕",
    notScreen: "请选择整个屏幕，而不是窗口。",
    cancelled: "没有选择屏幕。",
    ended: "屏幕已不再共享。",
    away: "指针在另一个屏幕上。",
    lock: "点击锁定画面",
    shot: "点击在指针处取景",
    unlock: "点击让画面继续跟随",
    hint: "请在插件设置里打开任一「跟随」选项或「允许锁定画面」。",
  },
  "zh-TW": {
    choose: "選擇要放大的螢幕",
    note: "「分享」是 Windows 的用詞：畫面只顯示在這個圍欄裡。不會傳送給任何人，也不會儲存，你輸入的內容也不會被讀取。",
    again: "選擇其他螢幕",
    notScreen: "請選擇整個螢幕，而不是視窗。",
    cancelled: "沒有選擇螢幕。",
    ended: "螢幕已不再分享。",
    away: "游標在另一個螢幕上。",
    lock: "點擊鎖定畫面",
    shot: "點擊在游標處取景",
    unlock: "點擊讓畫面繼續跟隨",
    hint: "請在外掛設定裡開啟任一「跟隨」選項或「允許鎖定畫面」。",
  },
  ja: {
    choose: "拡大する画面を選ぶ",
    note: "「共有」は Windows の言い回しです。画像はこのフェンスの中にだけ表示されます。誰にも送信されず、保存もされず、入力した内容も読み取られません。",
    again: "別の画面を選ぶ",
    notScreen: "ウィンドウではなく、画面全体を選んでください。",
    cancelled: "画面が選ばれませんでした。",
    ended: "画面の共有が終了しました。",
    away: "ポインターは別の画面にあります。",
    lock: "クリックで画像を固定",
    shot: "クリックでポインターの位置を撮り直す",
    unlock: "クリックで再び追従",
    hint: "プラグイン設定で、「追従」のいずれか、または「画像の固定を許可」をオンにしてください。",
  },
  ko: {
    choose: "확대할 화면 선택",
    note: "'공유'는 Windows의 표현입니다. 화면은 이 펜스 안에만 표시됩니다. 누구에게도 전송되거나 저장되지 않으며, 입력한 내용도 읽지 않습니다.",
    again: "다른 화면 선택",
    notScreen: "창이 아니라 전체 화면을 선택하세요.",
    cancelled: "선택한 화면이 없습니다.",
    ended: "화면 공유가 끝났습니다.",
    away: "포인터가 다른 화면에 있습니다.",
    lock: "클릭하여 화면 고정",
    shot: "클릭하여 포인터 위치에서 다시 촬영",
    unlock: "클릭하여 다시 따라가기",
    hint: "플러그인 설정에서 '따라가기' 옵션 중 하나 또는 '화면 고정 허용'을 켜세요.",
  },
  de: {
    choose: "Bildschirm zum Vergrößern wählen",
    note: "„Teilen“ ist das Wort von Windows: Das Bild wird nur in diesem Bereich angezeigt. Nichts wird an jemanden gesendet oder gespeichert, und Ihre Eingaben werden nicht gelesen.",
    again: "Anderen Bildschirm wählen",
    notScreen: "Wählen Sie einen ganzen Bildschirm, kein Fenster.",
    cancelled: "Es wurde kein Bildschirm gewählt.",
    ended: "Der Bildschirm wird nicht mehr geteilt.",
    away: "Der Zeiger ist auf einem anderen Bildschirm.",
    lock: "Klicken, um das Bild zu halten",
    shot: "Klicken, um das Bild am Zeiger aufzunehmen",
    unlock: "Klicken, damit das Bild wieder folgt",
    hint: "Aktivieren Sie in den Plugin-Einstellungen eine Folgen-Option oder „Fixieren des Bildes erlauben“.",
  },
  fr: {
    choose: "Choisir l'écran à agrandir",
    note: "« Partager » est le mot de Windows : l'image est seulement affichée dans ce groupe. Rien n'est envoyé à qui que ce soit ni enregistré, et ce que vous tapez n'est pas lu.",
    again: "Choisir un autre écran",
    notScreen: "Choisissez un écran entier, pas une fenêtre.",
    cancelled: "Aucun écran n'a été choisi.",
    ended: "L'écran n'est plus partagé.",
    away: "Le curseur est sur un autre écran.",
    lock: "Cliquer pour figer l'image",
    shot: "Cliquer pour prendre l'image au curseur",
    unlock: "Cliquer pour que l'image suive de nouveau",
    hint: "Activez une option « Suivre » ou Autoriser le verrouillage de l'image dans les réglages du plugin.",
  },
  es: {
    choose: "Elegir la pantalla que ampliar",
    note: "«Compartir» es la palabra de Windows: la imagen solo se muestra en este grupo. No se envía nada a nadie ni se guarda, y lo que escribe no se lee.",
    again: "Elegir otra pantalla",
    notScreen: "Elija una pantalla completa, no una ventana.",
    cancelled: "No se eligió ninguna pantalla.",
    ended: "La pantalla ya no se comparte.",
    away: "El puntero está en otra pantalla.",
    lock: "Clic para mantener la imagen",
    shot: "Clic para tomar la imagen en el puntero",
    unlock: "Clic para que la imagen vuelva a seguir",
    hint: "Active una opción «Seguir» o Permitir bloquear la imagen en los ajustes del plugin.",
  },
  "pt-BR": {
    choose: "Escolher a tela a ampliar",
    note: "“Compartilhar” é a palavra do Windows: a imagem só aparece neste grupo. Nada é enviado a ninguém nem salvo, e o que você digita não é lido.",
    again: "Escolher outra tela",
    notScreen: "Escolha uma tela inteira, não uma janela.",
    cancelled: "Nenhuma tela foi escolhida.",
    ended: "A tela não está mais compartilhada.",
    away: "O ponteiro está em outra tela.",
    lock: "Clique para manter a imagem",
    shot: "Clique para capturar a imagem no ponteiro",
    unlock: "Clique para a imagem voltar a seguir",
    hint: "Ative uma opção “Seguir” ou Permitir travar a imagem nas configurações do plugin.",
  },
  ru: {
    choose: "Выберите экран для увеличения",
    note: "«Поделиться» — слово Windows: изображение показывается только в этой области. Ничего никому не отправляется и не сохраняется, а то, что вы печатаете, не читается.",
    again: "Выбрать другой экран",
    notScreen: "Выберите весь экран, а не окно.",
    cancelled: "Экран не выбран.",
    ended: "Экран больше не передаётся.",
    away: "Указатель на другом экране.",
    lock: "Щёлкните, чтобы зафиксировать изображение",
    shot: "Щёлкните, чтобы снять изображение у указателя",
    unlock: "Щёлкните, чтобы изображение снова следовало за указателем",
    hint: "Включите один из параметров «Следовать за…» или «Разрешить фиксацию изображения» в настройках плагина.",
  },
  it: {
    choose: "Scegli lo schermo da ingrandire",
    note: "«Condividi» è la parola di Windows: l'immagine è mostrata solo in questo riquadro. Nulla viene inviato a nessuno né salvato, e ciò che scrivi non viene letto.",
    again: "Scegli un altro schermo",
    notScreen: "Scegli uno schermo intero, non una finestra.",
    cancelled: "Nessuno schermo scelto.",
    ended: "Lo schermo non è più condiviso.",
    away: "Il puntatore è su un altro schermo.",
    lock: "Clic per mantenere l'immagine",
    shot: "Clic per catturare l'immagine al puntatore",
    unlock: "Clic per far seguire di nuovo l'immagine",
    hint: "Attiva un'opzione «Segui» o Consenti il blocco dell'immagine nelle impostazioni del plugin.",
  },
};

const text = () => TEXTS[pf.lang] || TEXTS[String(pf.lang).split("-")[0]] || TEXTS.en;

const canvas = document.getElementById("view");
const ctx = canvas.getContext("2d");
const video = document.getElementById("video");
const panel = document.getElementById("panel");
const messageEl = document.getElementById("message");
const noteEl = document.getElementById("note");
const chooseBtn = document.getElementById("choose");
const againBtn = document.getElementById("again");
const badge = document.getElementById("badge");

let settings = pf.settings;
let stream = null;
let track = null;
// Whether the shared picture has no mouse pointer of its own, so that this page draws one.
let ownPointer = false;
// The monitor (a rectangle in screen pixels) the shared picture is of, known from the first
// pointer answer that fits the picture's shape; null until then.
let bound = null;
// Where the picture is centered, in screen pixels; null until something places it.
let center = null;
let pointer = null;
let away = false;
// Held: the picture is a copy of the screen as it was (`frozen`), so that the zoom and the size of
// the fence still change what is shown of it.
let held = false;
let frozen = null;
let zoomChoice = null;
// The focus and the caret as last seen (as text), undefined before the first answer: the first
// answer is where things already are, not a move.
let lastFocus;
let lastCaret;
let lastMessage = "";
let picking = false;
let shown = true;
let dirty = false;
let watching = false;
let frameId = 0;
let badgeTimer = 0;

const zoomNow = () => zoomChoice ?? (Number(settings.zoom) || 2);
const following = () => !!(settings.follow || settings.focus || settings.caret);
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const sameRect = (a, b) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
const inside = (r, x, y) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;

// ---- drawing ---------------------------------------------------------------------------------

function invalidate() {
  dirty = true;
  if (!frameId && shown) frameId = requestAnimationFrame(frame);
}

function frame() {
  frameId = 0;
  if (dirty && shown) draw();
}

// The canvas' size in device pixels.
function canvasPixels() {
  const ratio = window.devicePixelRatio || 1;
  return [Math.max(1, Math.round(canvas.clientWidth * ratio)), Math.max(1, Math.round(canvas.clientHeight * ratio))];
}

// Holds the picture as it is, or lets it go.
function setHeld(on) {
  if (on === held) return;
  held = on;
  frozen = null;
  if (on && video.videoWidth) {
    frozen = document.createElement("canvas");
    frozen.width = video.videoWidth;
    frozen.height = video.videoHeight;
    frozen.getContext("2d").drawImage(video, 0, 0);
  }
}

function draw() {
  dirty = false;
  if (!track || !bound || !center || video.readyState < 2 || !video.videoWidth) return;
  const [w, h] = canvasPixels();
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const scale = vw / bound.width;
  const zoom = zoomNow();
  // One pixel of the shared picture is `zoom` pixels of the canvas.
  const sw = w / zoom;
  const sh = h / zoom;
  const cx = (center.x - bound.x) * scale;
  const cy = (center.y - bound.y) * scale;
  const sx = sw >= vw ? (vw - sw) / 2 : clamp(cx - sw / 2, 0, vw - sw);
  const sy = sh >= vh ? (vh - sh) / 2 : clamp(cy - sh / 2, 0, vh - sh);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = !!settings.smooth;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(frozen || video, sx, sy, sw, sh, 0, 0, w, h);
  if (ownPointer && settings.pointer && pointer && !away) {
    drawPointer(((pointer.x - bound.x) * scale - sx) * zoom, ((pointer.y - bound.y) * scale - sy) * zoom);
  }
}

// An arrow at (x, y), its tip on the point, the size of a normal pointer on this screen.
function drawPointer(x, y) {
  const u = (window.devicePixelRatio || 1) * 1.1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 17);
  ctx.lineTo(4.5, 13);
  ctx.lineTo(7.5, 20);
  ctx.lineTo(10, 19);
  ctx.lineTo(7, 12);
  ctx.lineTo(12.5, 12);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1.2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---- what the page says ----------------------------------------------------------------------

function render() {
  const t = text();
  chooseBtn.textContent = t.choose;
  againBtn.title = t.again;
  againBtn.setAttribute("aria-label", t.again);
  noteEl.textContent = t.note;
  const live = !!track;
  const useless = live && !following() && !settings.lock;
  canvas.classList.toggle("idle", !live || useless);
  canvas.title = !live || !settings.lock ? "" : following() ? (held ? t.unlock : t.lock) : t.shot;
  panel.hidden = live && !useless;
  chooseBtn.hidden = live;
  noteEl.hidden = live;
  againBtn.hidden = !live;
  messageEl.textContent = useless ? t.hint : lastMessage;
  if (live && !useless && away) showBadge(t.away, 0);
  else if (badge.dataset.kind === "away") hideBadge();
  invalidate();
}

// A small label at the bottom: the zoom after a change (a moment), or a note that stays.
function showBadge(textValue, ms) {
  clearTimeout(badgeTimer);
  badge.textContent = textValue;
  badge.dataset.kind = ms ? "zoom" : "away";
  badge.hidden = false;
  if (ms) badgeTimer = setTimeout(() => { if (away) render(); else hideBadge(); }, ms);
}

function hideBadge() {
  clearTimeout(badgeTimer);
  badge.hidden = true;
  badge.dataset.kind = "";
}

// ---- the shared screen -----------------------------------------------------------------------

async function choose() {
  if (picking) return;
  picking = true;
  chooseBtn.disabled = true;
  againBtn.disabled = true;
  try {
    let next;
    try {
      next = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "monitor", cursor: "never" },
        audio: false,
      });
    } catch (e) {
      // A browser that does not know one of the hints: ask again without them.
      if (!e || (e.name !== "TypeError" && e.name !== "OverconstrainedError")) throw e;
      next = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    }
    attach(next);
  } catch (e) {
    lastMessage = text().cancelled;
  } finally {
    picking = false;
    chooseBtn.disabled = false;
    againBtn.disabled = false;
    render();
    // With a screen still shared the panel is out of sight: the reason shows for a moment.
    if (track && lastMessage) {
      showBadge(lastMessage, 3000);
      lastMessage = "";
    }
  }
}

function attach(next) {
  const nextTrack = next.getVideoTracks()[0];
  const kind = nextTrack ? nextTrack.getSettings().displaySurface : "";
  if (!nextTrack || (kind && kind !== "monitor")) {
    next.getTracks().forEach((t) => t.stop());
    lastMessage = text().notScreen;
    return;
  }
  detach();
  stream = next;
  track = nextTrack;
  const got = track.getSettings();
  // Without the hint "never", the picture holds the system's pointer: do not draw a second one.
  ownPointer = got.cursor === "never";
  lastMessage = "";
  bound = null;
  center = null;
  away = false;
  track.addEventListener("ended", () => {
    if (track !== nextTrack) return;
    detach();
    lastMessage = text().ended;
    render();
  });
  video.srcObject = stream;
  video.addEventListener("loadedmetadata", askPointer, { once: true });
  video.play().catch(() => {});
  watchFrames();
}

function detach() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  track = null;
  video.srcObject = null;
  setHeld(false);
  hideBadge();
}

// A new picture of the screen arrived: draw it. One loop serves every screen chosen in turn: it
// ends when the screen is no longer shared.
function watchFrames() {
  if (watching) return;
  watching = true;
  if (!video.requestVideoFrameCallback) {
    const timer = setInterval(() => {
      if (!track) {
        clearInterval(timer);
        watching = false;
      } else if (!held) invalidate();
    }, 50);
    return;
  }
  const again = () => {
    if (!track) {
      watching = false;
      return;
    }
    if (!held) invalidate();
    video.requestVideoFrameCallback(again);
  };
  video.requestVideoFrameCallback(again);
}

// ---- where to look ---------------------------------------------------------------------------

// Whether this monitor is the shared one. The first monitor whose shape is the picture's is it;
// a computer with two monitors of one size takes the one the pointer was on first (the button in
// the fence's corner chooses again).
function onSharedScreen(monitor) {
  if (bound) return sameRect(bound, monitor);
  if (!video.videoWidth || !monitor.height) return false;
  const shape = monitor.width / monitor.height;
  if (Math.abs(shape - video.videoWidth / video.videoHeight) > 0.02) return false;
  bound = { x: monitor.x, y: monitor.y, width: monitor.width, height: monitor.height };
  return true;
}

function placeAt(x, y) {
  if (held || !bound || !inside(bound, x, y)) return;
  center = { x, y };
  invalidate();
}

function onPointer(p) {
  if (!p || !p.monitor || !track) return;
  pointer = p;
  const was = away;
  away = !onSharedScreen(p.monitor);
  if (!away) {
    if (settings.follow) placeAt(p.x, p.y);
    else if (!center && !held) {
      center = { x: p.x, y: p.y };
      invalidate();
    }
  }
  if (was !== away) render();
  else if (!away) invalidate();
}

function askPointer() {
  pf.pointer().then(onPointer).catch(() => {});
}

function onFocus(state) {
  if (!state) return;
  const focus = JSON.stringify(state.focus);
  const caret = JSON.stringify(state.caret);
  const first = lastFocus === undefined;
  const focusMoved = focus !== lastFocus;
  const caretMoved = caret !== lastCaret;
  lastFocus = focus;
  lastCaret = caret;
  if (first || !track) return;
  // The caret is the more exact of the two.
  if (settings.caret && state.caret && caretMoved) placeAt(state.caret.x, state.caret.y + state.caret.height / 2);
  else if (settings.focus && state.focus && focusMoved) {
    placeAt(state.focus.x + state.focus.width / 2, state.focus.y + state.focus.height / 2);
  } else if (settings.caret && !state.caret && state.focus && focusMoved) {
    // A program that tells no caret (File Explorer's address and search boxes before PecoFence
    // 0.5.6, which reads them through UI Automation): show the start of the field that has the
    // focus, where the typing begins.
    placeAtField(state.focus);
  }
}

// Centers on the field, or, for a field wider than the picture, on its left part.
function placeAtField(field) {
  if (!bound) return;
  const half = canvasPixels()[0] / zoomNow() / (video.videoWidth / bound.width) / 2;
  placeAt(Math.min(field.x + half * 0.8, field.x + field.width / 2), field.y + field.height / 2);
}

// ---- commands and clicks ---------------------------------------------------------------------

function toggleLock() {
  if (!track || !settings.lock) return;
  if (following()) {
    setHeld(!held);
    // Let go: the picture goes to where the pointer is now.
    if (!held && settings.follow && pointer && !away) center = { x: pointer.x, y: pointer.y };
    invalidate();
  } else if (pointer && !away) {
    center = { x: pointer.x, y: pointer.y };
    invalidate();
  }
  render();
}

function changeZoom(steps) {
  let at = ZOOMS.findIndex((z) => z >= zoomNow());
  if (at < 0) at = ZOOMS.length - 1;
  zoomChoice = ZOOMS[clamp(at + steps, 0, ZOOMS.length - 1)];
  showBadge(`${zoomChoice}x`, 1200);
  invalidate();
}

canvas.addEventListener("click", toggleLock);
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  if (e.deltaY) changeZoom(e.deltaY < 0 ? 1 : -1);
}, { passive: false });
chooseBtn.addEventListener("click", choose);
againBtn.addEventListener("click", choose);

// ---- PecoFence -------------------------------------------------------------------------------

pf.on("pointer", onPointer);
pf.on("focus", onFocus);
pf.on("settings", (next) => {
  const zoomChanged = String(next.zoom) !== String(settings.zoom);
  settings = next;
  if (zoomChanged) zoomChoice = null;
  if (!settings.lock) setHeld(false);
  render();
});
pf.on("message", (m) => {
  if (!m) return;
  if (m.command === "lock") toggleLock();
  else if (m.command === "zoomin") changeZoom(1);
  else if (m.command === "zoomout") changeZoom(-1);
});
pf.on("lang", render);
pf.on("theme", (theme) => { document.body.className = theme; });
pf.on("resize", invalidate);
pf.on("show", () => {
  shown = true;
  askPointer();
  invalidate();
});
// No drawing while the fence is hidden.
pf.on("hide", () => {
  shown = false;
  if (frameId) cancelAnimationFrame(frameId);
  frameId = 0;
});

document.body.className = pf.theme;
new ResizeObserver(invalidate).observe(canvas);
render();
