// PC status: CPU and memory load and each graphics card's load and temperature as lines of a
// name, a bar and the value in three columns, and under them the network's speed (what the
// computer receives and sends a second; on a PecoFence whose pf.sys.network() tells no bytes
// there is no such line); the computer's IP address with a copy button (a
// click on the address copies it too) and a button that opens Task Manager; and the free space
// of each drive: a bar of what is used, and beside it the same number and what is free, so that
// bar and text say one thing. Rules set the address line off from the two groups of bars. A bar
// is blue, orange when the value is high and red when it is very high. It looks every 2 seconds
// while the fence shows (PecoFence holds the timer while the fence is rolled up or hidden) and the address every 30 seconds, as it changes only when the
// network does. All values stay on this computer.

const TEXTS = {
  en: { cpu: "CPU {0}%", memory: "Memory used {0}%", ip: "IP address {0}", ipTip: "Click to copy it",
        copied: "Copied {0}", noIp: "IP address: no network", findingIp: "IP address: looking…",
        taskmgr: "Open Task Manager", drive: "{0}: {1} GB free ({2}%)",
        used: "{0}% used · {1} GB free", gpu: "GPU{0} {1}%", gpuTemp: "GPU{0} {1}%, {2} °C",
        net: "Network", netTip: "Download and upload speed", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "." },
  "zh-CN": { cpu: "CPU {0}%", memory: "内存已用 {0}%", ip: "本机 IP {0}", ipTip: "点一下复制",
             copied: "已复制 {0}", noIp: "本机 IP：没有连接网络", findingIp: "本机 IP：正在查找…",
             taskmgr: "打开任务管理器", drive: "{0} 盘剩余 {1} GB（{2}%）",
             used: "已用 {0}% · 剩余 {1} GB", gpu: "GPU{0} {1}%", gpuTemp: "GPU{0} {1}%，{2} °C",
             net: "网速", netTip: "下载和上传的速度", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "." },
  "zh-TW": { cpu: "CPU {0}%", memory: "記憶體已用 {0}%", ip: "本機 IP {0}", ipTip: "點一下複製",
             copied: "已複製 {0}", noIp: "本機 IP：沒有連線網路", findingIp: "本機 IP：正在尋找…",
             taskmgr: "開啟工作管理員", drive: "{0} 磁碟剩餘 {1} GB（{2}%）",
             used: "已用 {0}% · 剩餘 {1} GB", gpu: "GPU{0} {1}%", gpuTemp: "GPU{0} {1}%，{2} °C",
             net: "網速", netTip: "下載和上傳的速度", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "." },
  ja: { cpu: "CPU {0}%", memory: "メモリ使用率 {0}%", ip: "IP アドレス {0}", ipTip: "クリックでコピー",
        copied: "コピーしました {0}", noIp: "IP アドレス：ネットワーク未接続", findingIp: "IP アドレス：確認中…",
        taskmgr: "タスク マネージャーを開く", drive: "{0} ドライブの空き {1} GB（{2}%）",
        used: "使用 {0}% · 空き {1} GB", gpu: "GPU{0} {1}%", gpuTemp: "GPU{0} {1}%、{2} °C",
        net: "通信速度", netTip: "ダウンロードとアップロードの速度", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "." },
  ko: { cpu: "CPU {0}%", memory: "메모리 사용 {0}%", ip: "IP 주소 {0}", ipTip: "클릭하면 복사합니다",
        copied: "복사함 {0}", noIp: "IP 주소: 네트워크 연결 안 됨", findingIp: "IP 주소: 찾는 중…",
        taskmgr: "작업 관리자 열기", drive: "{0} 드라이브 여유 공간 {1}GB({2}%)",
        used: "사용 {0}% · 여유 {1}GB", gpu: "GPU{0} {1}%", gpuTemp: "GPU{0} {1}%, {2} °C",
        net: "네트워크", netTip: "다운로드 및 업로드 속도", kbs: "{0}KB/s", mbs: "{0}MB/s", point: "." },
  de: { cpu: "CPU {0} %", memory: "Arbeitsspeicher belegt {0} %", ip: "IP-Adresse {0}", ipTip: "Klicken zum Kopieren",
        copied: "Kopiert {0}", noIp: "IP-Adresse: kein Netzwerk", findingIp: "IP-Adresse: wird gesucht…",
        taskmgr: "Task-Manager öffnen", drive: "{0}: {1} GB frei ({2} %)",
        used: "{0} % belegt · {1} GB frei", gpu: "GPU{0} {1} %", gpuTemp: "GPU{0} {1} %, {2} °C",
        net: "Netzwerk", netTip: "Download- und Upload-Geschwindigkeit", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "," },
  fr: { cpu: "Processeur {0} %", memory: "Mémoire utilisée {0} %", ip: "Adresse IP {0}", ipTip: "Cliquez pour la copier",
        copied: "Copiée {0}", noIp: "Adresse IP : pas de réseau", findingIp: "Adresse IP : recherche…",
        taskmgr: "Ouvrir le Gestionnaire des tâches", drive: "{0}: {1} Go libres ({2} %)",
        used: "{0} % utilisés · {1} Go libres", gpu: "GPU{0} {1} %", gpuTemp: "GPU{0} {1} %, {2} °C",
        net: "Réseau", netTip: "Vitesse de téléchargement et d'envoi", kbs: "{0} Ko/s", mbs: "{0} Mo/s", point: "," },
  es: { cpu: "CPU {0} %", memory: "Memoria usada {0} %", ip: "Dirección IP {0}", ipTip: "Haga clic para copiarla",
        copied: "Copiada {0}", noIp: "Dirección IP: sin red", findingIp: "Dirección IP: buscando…",
        taskmgr: "Abrir el Administrador de tareas", drive: "{0}: {1} GB libres ({2} %)",
        used: "{0} % usado · {1} GB libres", gpu: "GPU{0} {1} %", gpuTemp: "GPU{0} {1} %, {2} °C",
        net: "Red", netTip: "Velocidad de descarga y de subida", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "," },
  "pt-BR": { cpu: "CPU {0}%", memory: "Memória usada {0}%", ip: "Endereço IP {0}", ipTip: "Clique para copiar",
             copied: "Copiado {0}", noIp: "Endereço IP: sem rede", findingIp: "Endereço IP: procurando…",
             taskmgr: "Abrir o Gerenciador de Tarefas", drive: "{0}: {1} GB livres ({2}%)",
             used: "{0}% usado · {1} GB livres", gpu: "GPU{0} {1}%", gpuTemp: "GPU{0} {1}%, {2} °C",
             net: "Rede", netTip: "Velocidade de download e de upload", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "," },
  ru: { cpu: "ЦП {0}%", memory: "Память занята на {0}%", ip: "IP-адрес {0}", ipTip: "Щёлкните, чтобы скопировать",
        copied: "Скопировано {0}", noIp: "IP-адрес: нет сети", findingIp: "IP-адрес: поиск…",
        taskmgr: "Открыть диспетчер задач", drive: "{0}: свободно {1} ГБ ({2}%)",
        used: "занято {0}% · свободно {1} ГБ", gpu: "ГП{0} {1}%", gpuTemp: "ГП{0} {1}%, {2} °C",
        net: "Сеть", netTip: "Скорость загрузки и отдачи", kbs: "{0} КБ/с", mbs: "{0} МБ/с", point: "," },
  it: { cpu: "CPU {0}%", memory: "Memoria usata {0}%", ip: "Indirizzo IP {0}", ipTip: "Clicca per copiarlo",
        copied: "Copiato {0}", noIp: "Indirizzo IP: nessuna rete", findingIp: "Indirizzo IP: ricerca…",
        taskmgr: "Apri Gestione attività", drive: "{0}: {1} GB liberi ({2}%)",
        used: "{0}% usato · {1} GB liberi", gpu: "GPU{0} {1}%", gpuTemp: "GPU{0} {1}%, {2} °C",
        net: "Rete", netTip: "Velocità di download e di upload", kbs: "{0} KB/s", mbs: "{0} MB/s", point: "," },
};
let t = TEXTS[pf.lang] || TEXTS.en;
pf.on("lang", () => { t = TEXTS[pf.lang] || TEXTS.en; draw(); });
const fill = (text, ...values) => text.replace(/\{(\d)\}/g, (_, i) => String(values[i]));
const GB = 1024 * 1024 * 1024;

// The last values; null while unknown. `ip` is undefined until the first look, null without a
// network.
let cpu = null;
let memory = null;
// Each graphics card with a load: { name, load, temperature }. None on a computer without one,
// and on a PecoFence before 0.5.2, which has no pf.sys.gpu.
let gpus = [];
let drives = [];
let ip;
let ipAsked = 0;
// The network's speed in bytes a second, { down, up }; null while it is not known (before the
// second look, and for one look after the fence was away). `counted` is the last look at the
// adapters' counters: { at, key, received, sent }. `counters` turns false when PecoFence tells
// no counters (an older PecoFence): the adapters are then not asked again and the line stays away.
let speed = null;
let counted = null;
let counters = true;
let copiedUntil = 0;
let busy = false;
let shown = "";

// Segoe Fluent Icons: copy, done, open in a window of its own.
const COPY = String.fromCharCode(0xe8c8), DONE = String.fromCharCode(0xe73e), OPEN = String.fromCharCode(0xe8a7);
// The level of a value: nothing below `warm`, orange above it, red above `hot`.
const level = (value, warm, hot) => (value > hot ? "red" : value > warm ? "orange" : "");
// The name a text of TEXTS starts with: "CPU" of "CPU {0}%".
const label = (text) => text.replace(/\s*\{.*$/, "").replace(/[:：]$/, "");

// What the computer received and sent so far, from pf.sys.network()'s adapters: the bytes of the
// ones that are up and real hardware (a VPN's adapter counts the same bytes a second time); a
// computer without one, the ones that are up and have a gateway. `key` tells one set of adapters
// from another. null when the adapters carry no counters.
function traffic(adapters) {
  const told = (a) => a && typeof a.bytesReceived === "number" && typeof a.bytesSent === "number";
  if (!Array.isArray(adapters) || !adapters.some(told)) return null;
  const up = adapters.filter((a) => told(a) && a.up);
  const real = up.filter((a) => a.physical);
  const used = real.length ? real : up.filter((a) => a.gateway);
  return {
    key: used.map((a) => (a.addresses || []).join(",")).join(";"),
    received: used.reduce((sum, a) => sum + a.bytesReceived, 0),
    sent: used.reduce((sum, a) => sum + a.bytesSent, 0),
  };
}
// A speed as text: whole KB/s below 1,000, then MB/s with one decimal, whole from 100 on.
function rate(bytes) {
  const kb = bytes / 1024, mb = kb / 1024;
  if (kb < 999.5) return fill(t.kbs, Math.round(kb));
  return fill(t.mbs, mb < 99.95 ? mb.toFixed(1).replace(".", t.point) : Math.round(mb));
}

// A line of the three columns: the name, a bar that is `part` full (0 to 1, null: not known), the value.
function meter(name, part, value, mark, tip) {
  return [
    { text: name, tip },
    // (The bar's ground is the system colour for the empty part of a bar. Its fill is `blue`,
    // which goes with the fence's text; PecoFence 0.5.7's AccentColor goes with the colour mode.)
    { style: { height: 4, borderRadius: 2, backgroundColor: "Scrollbar", overflow: "hidden" }, children: [
      { style: { width: (Math.max(0, Math.min(1, part || 0)) * 100).toFixed(0) + "%", height: 4, backgroundColor: mark || "blue" }, children: [] },
    ] },
    { text: value, color: part == null ? "gray" : mark || undefined, style: { textAlign: "right" } },
  ];
}
const GRID = { display: "grid", gridTemplateColumns: "max-content 1fr max-content", alignItems: "center", columnGap: 10, rowGap: 8 };

function rows() {
  const loads = [
    ...meter(label(t.cpu), cpu == null ? null : cpu / 100, cpu == null ? "…" : cpu + "%", cpu == null ? "" : level(cpu, 50, 80)),
    ...meter(label(t.memory), memory == null ? null : memory / 100, memory == null ? "…" : memory + "%", memory == null ? "" : level(memory, 85, 85)),
  ];
  // One line per card, numbered when there are several; the tooltip names the card. The
  // temperature shows when the driver tells one.
  gpus.forEach((g, i) => {
    const n = gpus.length > 1 ? " " + (i + 1) : "";
    const value = g.load + "%" + (g.temperature == null ? "" : ` · ${g.temperature} °C`);
    loads.push(...meter(label(fill(t.gpu, n, "{")), g.load / 100, value, level(g.load, 50, 80), g.name || undefined));
  });
  // The network's speed, a line of the three columns too: its name, what is received a second
  // where the bars begin, and what is sent a second where the values end. Each number keeps its
  // place when the other gets longer.
  if (counters && counted) {
    loads.push({ text: t.net, tip: t.netTip },
      { text: speed ? "↓ " + rate(speed.down) : "" },
      { text: speed ? "↑ " + rate(speed.up) : "…", color: speed ? undefined : "gray", style: { textAlign: "right" } });
  }
  // The address with its copy button and Task Manager's button at the right end: a line across
  // the three columns between the loads and the drives, with a rule over it and under it.
  const copied = pf.time.now() < copiedUntil;
  const address = ip === undefined ? { text: t.findingIp, color: "gray" } : ip === null ? { text: t.noIp, color: "gray" }
    : { id: "ip", text: fill(copied ? t.copied : t.ip, ip), tip: t.ipTip };
  const tools = { style: { gridColumn: "1 / 4", flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: "4px 8px" }, children: [
    { ...address, style: { flex: "0 1 auto", minWidth: 0 } },
    ...(ip ? [{ input: { type: "button", id: "copy", value: copied ? DONE : COPY }, tip: t.ipTip,
      style: { flex: "none", backgroundColor: "transparent", width: 24, height: 24, fontSize: 12 } }] : []),
    { style: { flex: 1 }, children: [] },
    // A quiet button: its sign and its words, a tile under the pointer.
    { input: { type: "button", id: "taskmgr", value: OPEN + " " + t.taskmgr }, style: { flex: "none", backgroundColor: "transparent" } },
  ] };
  // The drives come last: when the fence is too short for all rows, they are what is cut.
  // A fence too narrow for a drive's text beside its bar has it under the bar.
  const narrow = pf.fence.width < 340;
  const disks = [];
  for (const d of drives) {
    const free = d.size > 0 ? d.free / d.size : 0;
    // The bar and the first number are what is used; what is free follows.
    const text = fill(t.used, Math.round((1 - free) * 100), Math.round(d.free / GB));
    const mark = free < 0.1 ? "red" : "";
    const tip = fill(t.drive, d.letter, Math.round(d.free / GB), Math.round(free * 100));
    if (narrow) {
      disks.push(...meter(d.letter + ":", 1 - free, "", mark, tip),
        { text, color: mark || "gray", style: { gridColumn: "2 / 4", fontSize: 12 } });
    } else {
      disks.push(...meter(d.letter + ":", 1 - free, text, mark, tip));
    }
  }
  // One grid for all lines: one column of names, one of bars and one of values as wide as the
  // longest value, so the five bars begin and end at the same places. A rule is a line across
  // the columns in the colour of PecoFence's own separators.
  const rule = () => ({ style: { gridColumn: "1 / 4", height: 1, backgroundColor: pf.theme === "dark" ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.125)" }, children: [] });
  return [{ style: GRID, children: [...loads, rule(), tools, ...(disks.length ? [rule(), ...disks] : [])] }];
}

// Shows the rows only when they changed.
function draw() {
  const view = { rows: rows() };
  const json = JSON.stringify(view);
  if (json !== shown) {
    shown = json;
    pf.show(view);
  }
}

// The speed from this look at the adapters and the one before: the bytes between them by the
// seconds between them. Not known when the looks are more than 10 seconds apart (the fence was
// rolled up or hidden), when the set of adapters changed, or when a counter began again.
function measure(adapters) {
  if (!counters || !Array.isArray(adapters)) return;
  const seen = traffic(adapters);
  if (!seen) {
    // Adapters without counters: this PecoFence tells none.
    if (adapters.length) counters = false;
    return;
  }
  seen.at = pf.time.now();
  const last = counted;
  const seconds = last ? (seen.at - last.at) / 1000 : 0;
  const follows = last && last.key === seen.key && seconds > 0 && seconds <= 10
    && seen.received >= last.received && seen.sent >= last.sent;
  speed = follows ? { down: (seen.received - last.received) / seconds, up: (seen.sent - last.sent) / seconds } : null;
  counted = seen;
}

// All values at once; a look that is still under way when the next is due is not doubled.
async function refresh() {
  if (busy) return;
  busy = true;
  const now = pf.time.now();
  const askIp = now - ipAsked >= 30000;
  if (askIp) ipAsked = now;
  try {
    const [c, m, g, d, i, n] = await Promise.all([
      pf.sys.cpu().catch(() => null),
      pf.sys.memory().catch(() => null),
      pf.sys.gpu ? pf.sys.gpu().catch(() => gpus) : gpus,
      pf.sys.drives().catch(() => drives),
      askIp ? pf.sys.ip().catch(() => null) : ip,
      counters && pf.sys.network ? pf.sys.network().catch(() => null) : null,
    ]);
    cpu = c;
    memory = m;
    // A card whose load Windows cannot tell (load null) gets no row.
    gpus = Array.isArray(g) ? g.filter((card) => card && typeof card.load === "number") : [];
    drives = Array.isArray(d) ? d : [];
    ip = i;
    measure(n);
  } finally {
    busy = false;
  }
  draw();
}

pf.on("start", () => {
  draw();
  refresh();
});
pf.on("show", refresh);
// The rules' colour goes by the theme, the drives' text by the fence's width.
pf.on("theme", draw);
pf.on("resize", draw);
pf.every(2, refresh);

pf.on("click", (e) => {
  if (e.id === "taskmgr") pf.openSystem("taskmgr").catch(() => {});
  if ((e.id === "ip" || e.id === "copy") && ip) {
    pf.clipboard.setText(ip).then(() => {
      copiedUntil = pf.time.now() + 2000;
      draw();
      pf.after(2, draw);
    }, () => {});
  }
});
