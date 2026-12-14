"use strict";
// 轻量层（QuickJS，和页面并行运行）：收起时显示时间；栅栏右键菜单负责壁纸选图/选文件夹/暂停轮播/选来源。
// 这里只负责菜单和消息转发，真正的文件对话框、目录列举与壁纸渲染都在网页层。
// 宿主右键菜单最多 8 项，且不支持子菜单，所以多来源时直接平铺来源项并让位给控制项。
const pad = (n) => (n < 10 ? "0" + n : "" + n);
const caption = () => {
  const d = new Date();
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
};

const MAX_MENU = 8;
let wallpaperName = "";
let wallpaperCurrent = "";
let wallpaperIndex = 0;
let wallpaperTotal = 0;
let wallpaperFolder = false;
let wallpaperSources = [];   // cfg.wallpaper 里每条来源的短名
let activeSource = -1;       // -1=全部；>=0=第 N 条来源
let rotatePaused = false;    // 自动轮播是否暂停
let noWallpaper = false;     // 无壁纸模式：壁纸层隐藏，已选路径与轮播索引保留
let hoverOpaque = false;     // 悬浮时壁纸不透明：指针停在栅栏上时壁纸临时 100%
let wallpaperDenied = 0;     // 手填的壁纸目录未被授权（宿主拒绝读取）

// 文件夹模式显示「文件夹名 · 当前图片 · 第几张/总数」。
// 计数由网页层单独传来、单独渲染，不会被长文件名截断。
const wallpaperLabel = () => {
  if (!wallpaperFolder) return wallpaperName;
  let s = wallpaperName;
  if (wallpaperCurrent) s += (s ? " · " : "") + wallpaperCurrent;
  if (wallpaperTotal > 0) s += " " + wallpaperIndex + "/" + wallpaperTotal;
  return s;
};

// 末尾固定的控制项：暂停/继续、下一张、清除。多来源时优先保证这三项可达。
const controlItems = () => {
  const controls = [
    {
      id: "toggleHoverOpaque",
      title: "悬浮时壁纸不透明",
      checked: hoverOpaque,
    },
    {
      id: "toggleAutoRotate",
      title: rotatePaused ? "▶ 继续自动轮播" : "⏸ 暂停自动轮播",
      checked: rotatePaused,
    },
    {
      id: "nextWallpaper",
      title: wallpaperTotal > 1 && wallpaperName ? "下一张（" + wallpaperLabel() + "）" : "下一张壁纸",
      disabled: wallpaperTotal < 2,
    },
  ];
  if (wallpaperName || wallpaperTotal > 0) {
    controls.push({ id: "clearWallpaper", title: "清除壁纸" });
  }
  return controls;
};

const menu = () => {
  const controls = controlItems();
  // 快速模式开关置顶：一眼可见、随时来回切（勾选 = 无壁纸模式）。
  const items = [
    { id: "toggleNoWallpaper", title: "无壁纸模式", checked: noWallpaper },
  ];
  const multi = wallpaperSources.length > 1;
  // 「添加文件夹…」始终可达：先给它和来源项一起预留槽位，控制项放末尾。
  const addItem = {
    id: "addWallpaperFolder",
    title: wallpaperDenied > 0 ? "⚠ 壁纸未授权，点此选择…" : "＋ 添加壁纸文件夹…",
  };

  if (multi) {
    // 多来源：把「全部 + 各来源 + 添加文件夹」平铺，网页层按选中项只加载该来源。
    // 预算 = 8 - 模式项(1) - 控制项数 - 1(添加文件夹)，其中「全部」再占 1，其余给各来源。
    const budget = MAX_MENU - 1 - controls.length - 1;
    items.push({
      id: "source:-1",
      title: "全部来源（共 " + wallpaperSources.length + " 组）",
      checked: activeSource === -1,
    });
    const show = Math.min(wallpaperSources.length, Math.max(0, budget - 1));
    for (let i = 0; i < show; i++) {
      items.push({
        id: "source:" + i,
        title: (i + 1) + ". " + wallpaperSources[i],
        checked: activeSource === i,
      });
    }
    // 添加入口放在来源列表末尾（相当于「二级菜单最后一项」）。
    items.push(addItem);
  } else {
    // 单来源（或无壁纸）：选图/选文件夹 + 添加文件夹入口。
    items.push({
      id: "pickWallpaperFile",
      title: wallpaperName && !wallpaperFolder
        ? "更换壁纸图片…（当前：" + wallpaperName + "）"
        : "选择壁纸图片…",
    });
    items.push({
      id: "pickWallpaperFolder",
      title: wallpaperDenied > 0
        ? "⚠ 壁纸未授权，点此选择一次…"
        : wallpaperFolder && wallpaperName
          ? "更换壁纸文件夹…（当前：" + wallpaperName + "）"
          : "选择壁纸文件夹…（自动轮播）",
    });
    items.push(addItem);
  }

  return items.concat(controls).slice(0, MAX_MENU);
};
// pf.show 每次都会重置未提供过的字段，所以每次都把菜单一起带上。
const draw = () => pf.show({ caption: caption(), menu: menu() });

draw();
pf.every(60, draw, { align: "minute" });

// 网页层把壁纸信息发过来：名称与计数分字段传递，切一张就重画一次菜单。
// sources/active/paused 用于右键「选来源」「暂停轮播」，变化也要重画。
pf.on("message", (m) => {
  if (!m || m.type !== "peco-clock:wallpaper") return;
  const name = typeof m.name === "string" ? m.name : "";
  const current = typeof m.current === "string" ? m.current : "";
  const index = Number(m.index) || 0;
  const total = Number(m.total) || 0;
  const folder = m.folder === true;
  const sources = Array.isArray(m.sources)
    ? m.sources.filter((s) => typeof s === "string").slice(0, 8)
    : [];
  const active = Number.isFinite(m.active) ? m.active : -1;
  const paused = m.paused === true;
  const hidden = m.noWallpaper === true;
  const hoverFull = m.hoverOpaque === true;
  const denied = Number(m.denied) || 0;
  if (name === wallpaperName && current === wallpaperCurrent && index === wallpaperIndex
      && total === wallpaperTotal && folder === wallpaperFolder
      && paused === rotatePaused && hidden === noWallpaper && hoverFull === hoverOpaque
      && active === activeSource && denied === wallpaperDenied
      && sources.join("\u0001") === wallpaperSources.join("\u0001")) return;
  wallpaperName = name;
  wallpaperCurrent = current;
  wallpaperIndex = index;
  wallpaperTotal = total;
  wallpaperFolder = folder;
  wallpaperSources = sources;
  activeSource = active;
  rotatePaused = paused;
  noWallpaper = hidden;
  hoverOpaque = hoverFull;
  wallpaperDenied = denied;
  draw();
});

// 右键菜单点选后转发给网页层打开文件对话框 / 切换下一张 / 暂停轮播 / 选来源。
pf.on("command", (e) => {
  if (!e) return;
  if (e.id === "pickWallpaperFile") pf.post({ type: "peco-clock:pick-wallpaper" });
  else if (e.id === "pickWallpaperFolder") pf.post({ type: "peco-clock:pick-wallpaper-folder" });
  else if (e.id === "addWallpaperFolder") pf.post({ type: "peco-clock:add-wallpaper-folder" });
  else if (e.id === "nextWallpaper") pf.post({ type: "peco-clock:next-wallpaper" });
  else if (e.id === "clearWallpaper") pf.post({ type: "peco-clock:clear-wallpaper" });
  else if (e.id === "toggleAutoRotate") pf.post({ type: "peco-clock:toggle-auto-rotate" });
  else if (e.id === "toggleNoWallpaper") pf.post({ type: "peco-clock:toggle-no-wallpaper" });
  else if (e.id === "toggleHoverOpaque") pf.post({ type: "peco-clock:toggle-hover-opaque" });
  else if (typeof e.id === "string" && e.id.indexOf("source:") === 0) {
    pf.post({ type: "peco-clock:select-source", index: Number(e.id.slice(7)) });
  }
});
