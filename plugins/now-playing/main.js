// 正在播放: the song or video playing now (Windows' media session): its cover beside the title,
// the artist and the album, a bar with the time gone and the whole time at its ends, round
// buttons for previous, play or pause and next in the middle, and a line for each program of
// `apps` that runs. The cover grows with the fence's height (56 to 140 px): beside the texts in
// a low fence, over them, as before, in a fence tall enough. The line under the artist (the
// player's name when it is one of `apps`, and "Paused") is always there, empty while another
// player plays, so the buttons stand where they stood when a click pauses.
"use strict";
const T = {
  en: { none: "Nothing is playing", paused: "Paused", prev: "Previous", play: "Play or pause", next: "Next", runs: "{0} is running" },
  "zh-CN": { none: "现在没有在播放的内容", paused: "已暂停", prev: "上一首", play: "播放或暂停", next: "下一首", runs: "{0} 在运行" },
  "zh-TW": { none: "現在沒有在播放的內容", paused: "已暫停", prev: "上一首", play: "播放或暫停", next: "下一首", runs: "{0} 正在執行" },
  ja: { none: "再生中のものはありません", paused: "一時停止中", prev: "前へ", play: "再生または一時停止", next: "次へ", runs: "{0} が起動しています" },
  ko: { none: "재생 중인 항목이 없습니다", paused: "일시 정지됨", prev: "이전", play: "재생 또는 일시 정지", next: "다음", runs: "{0} 실행 중" },
  de: { none: "Gerade läuft nichts", paused: "Angehalten", prev: "Zurück", play: "Wiedergabe oder Pause", next: "Weiter", runs: "{0} läuft" },
  fr: { none: "Rien en lecture", paused: "En pause", prev: "Précédent", play: "Lecture ou pause", next: "Suivant", runs: "{0} est ouvert" },
  es: { none: "No se reproduce nada", paused: "En pausa", prev: "Anterior", play: "Reproducir o pausar", next: "Siguiente", runs: "{0} está abierto" },
  "pt-BR": { none: "Nada está tocando", paused: "Pausado", prev: "Anterior", play: "Tocar ou pausar", next: "Próxima", runs: "{0} está aberto" },
  ru: { none: "Сейчас ничего не играет", paused: "Пауза", prev: "Назад", play: "Воспроизвести или пауза", next: "Вперёд", runs: "{0} запущен" },
  it: { none: "Non è in riproduzione niente", paused: "In pausa", prev: "Precedente", play: "Riproduci o metti in pausa", next: "Successivo", runs: "{0} è aperto" },
};
const texts = () => T[pf.lang] || T[pf.lang.split("-")[0]] || T.en;
let t = texts();
// Segoe Fluent Icons: previous, play, pause, next.
const [PREV, PLAY, PAUSE, NEXT] = [0xe892, 0xf5b0, 0xf8ae, 0xe893].map((c) => String.fromCharCode(c));
// The cover is a square between these two sizes (DIPs), as large as the fence's height leaves
// room for; from STACKED on it stands over the texts, below that beside them.
const BIG_COVER = 140, SMALL_COVER = 56, STACKED = 84;

let now = null, running = [];
// spotify.exe -> Spotify
const name = (exe) => exe.replace(/\.exe$/i, "").replace(/^./, (c) => c.toUpperCase());
const clock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

// A text that stays on one line and ends with "…".
const ONE_LINE = { minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" };
// A round button of one icon: nothing at rest for previous and next, the accent for play or pause.
const round = (type, id, icon, tip, size) => ({ input: { type, id, value: icon }, tip,
  style: { width: size, height: size, borderRadius: size / 2, fontSize: size / 2,
           ...(type === "button" && { backgroundColor: "transparent" }) } });

// The cover with round corners, in a square of `size`.
const cover = (size) => ({ style: { flex: "none", width: size, height: size, borderRadius: 6, overflow: "hidden",
  alignItems: "center", justifyContent: "center" }, children: [{ image: now.cover, height: size, style: { width: size } }] });

function draw() {
  const rows = [];
  if (now) {
    const by = [now.artist, now.album].filter(Boolean).join(" · ");
    const state = [now.app && name(now.app), now.playing ? "" : t.paused].filter(Boolean).join(" · ");
    // What the fence's height leaves for the cover: the rows under it are the bar (24 with its
    // distance) and the buttons (44); the texts are up to 58 tall.
    const texts = 19 + (by ? 21 : 0) + 18;
    const free = pf.fence.height - (now.duration > 0 ? 24 : 0) - 44 - 16;
    const big = Boolean(now.cover) && free - 8 - texts >= STACKED;
    const size = big ? Math.min(BIG_COVER, free - 8 - texts)
      : Math.max(SMALL_COVER, Math.min(BIG_COVER, Math.floor(pf.fence.width * 0.42), free));
    const center = big ? { textAlign: "center" } : {};
    const words = { style: { flex: 1, minWidth: 0, flexDirection: "column", gap: 2 }, children: [
      { text: now.title || "…", bold: true, style: { ...ONE_LINE, ...center } },
      ...(by ? [{ text: by, color: "gray", style: { ...ONE_LINE, ...center } }] : []),
      // Always there, as tall as its words: "Paused" comes and goes and nothing under it moves.
      { text: state, color: "gray", style: { ...ONE_LINE, ...center, fontSize: 12, minHeight: 16 } },
    ] };
    if (big) rows.push({ style: { flexDirection: "column", alignItems: "center", gap: 8 }, children: [cover(size)] }, words);
    else rows.push({ style: { flexDirection: "row", alignItems: "center", gap: 10 }, children: [...(now.cover ? [cover(size)] : []), words] });
    if (now.duration > 0) {
      const done = Math.max(0, Math.min(1, now.position / now.duration));
      const time = (s) => ({ text: clock(s), color: "gray", style: { flex: "none", fontSize: 12 } });
      rows.push({ style: { flexDirection: "row", alignItems: "center", gap: 8 }, children: [
        time(now.position),
        // (The bar's ground is the system colour for the empty part of a bar. Its fill is `blue`,
        // which goes with the fence's text; PecoFence 0.5.7's AccentColor goes with the colour mode.)
        { style: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "Scrollbar", overflow: "hidden" }, children: [
          { style: { width: (done * 100).toFixed(1) + "%", height: 4, backgroundColor: "blue" }, children: [] },
        ] },
        time(now.duration),
      ] });
    }
    rows.push({ style: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }, children: [
      round("button", "previous", PREV, t.prev, 32),
      round("submit", "playpause", now.playing ? PAUSE : PLAY, t.play, 36),
      round("button", "next", NEXT, t.next, 32),
    ] });
  } else {
    rows.push({ text: t.none, color: "gray" });
    // Which player runs is told only while nothing plays: with a song its name stands under the artist.
    for (const exe of running) rows.push({ text: t.runs.replace("{0}", name(exe)), size: "small", color: "gray" });
  }
  pf.show({ rows });
}

async function read() {
  now = await pf.media.current();
  draw();
}
async function apps() {
  running = await pf.apps.running();
  draw();
}

pf.on("media", read);
// The interface language changed: the texts again.
pf.on("lang", () => { t = texts(); draw(); });
pf.on("show", () => { read(); apps(); });
// The fence's height decides how large the cover is.
pf.on("resize", draw);
pf.on("click", async (e) => {
  if (!now || !["previous", "playpause", "next"].includes(e.id)) return;
  await pf.media.control(e.id).catch(() => false);
  // What the app did with it; a later media event says the rest.
  read();
});
pf.every(5, apps);
draw();
read();
apps();
