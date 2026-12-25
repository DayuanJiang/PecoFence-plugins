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
let hoverOpaque = false;     // 悬浮显示开关：指针停在栅栏上时按悬停三值显示
let wallpaperDeniedIdx = []; // 被宿主拒绝的来源下标（管理页标 ⚠）
let wallpaperCounts = [];    // 每个来源的图片数（-1=未知）
let currentSource = -1;      // 当前显示的壁纸来自哪个来源（-1=未知）
let currentSub = "";         // 当前图片在来源根目录下的子目录（多级用 › 连接，根目录时为空）
let wallpaperOrder = "random"; // 壁纸切换顺序：random / sequence
let shadow = "3";            // 文字阴影：0 无 / 1 柔和 / 2 明显 / 3 描边
let orderDir = -1;           // 排序页方向：-1 上移 / +1 下移
let menuPage = "normal";     // 菜单页：normal 正常 / manage 壁纸文件夹管理 / remove 移除文件夹 / order 排序
let wallpaperDenied = 0;     // 手填的壁纸目录未被授权（宿主拒绝读取）

// 管理 / 移除 / 排序页的条目：⚠ 未授权 + 序号 + 名称 +（N 张，未知时不显示）。
// sub：当前图片所在的子目录（如「风景」），并进标题显示为「来源 › 子目录」。
// withIndex=false 时不带序号（顶级菜单只看当前来源，序号没有意义）。
const sourceTitle = (i, name, sub, withIndex) => {
  const warn = wallpaperDeniedIdx.indexOf(i) >= 0 ? "⚠ " : "";
  const c = wallpaperCounts[i];
  const cnt = Number.isFinite(c) && c >= 0 ? "（" + c + " 张）" : "";
  const tail = sub ? " › " + sub : "";
  const idx = withIndex === false ? "" : (i + 1) + ". ";
  return warn + idx + name + tail + cnt;
};

// 「全部来源」条目：追加合并后的总张数，避免用户把某一来源的计数当成总数。
const allSourcesTitle = () => {
  const total = activeSource === -1 && wallpaperTotal > 0 ? " · " + wallpaperTotal + " 张" : "";
  return "全部来源（" + wallpaperSources.length + " 组" + total + "）";
};

// 子页第一项：显示当前层级，点一下回顶级菜单。
const pageHeader = (label) => ({ id: "menuHome", title: label + "（点此回顶级）" });

// 末尾固定的控制项：悬浮显示、暂停/继续、顺序切换、壁纸文件夹管理。
const controlItems = () => {
  const controls = [
    {
      id: "toggleHoverOpaque",
      title: hoverOpaque ? "悬浮显示：开" : "悬浮显示：关",
      checked: hoverOpaque,
    },
    {
      id: "toggleAutoRotate",
      title: rotatePaused ? "▶ 继续自动轮播" : "⏸ 暂停自动轮播",
      checked: rotatePaused,
    },
    {
      // 「下一张」已移到双击（文件夹模式下双击切图）；这一项改为常驻的顺序切换。
      id: "orderToggle",
      title: "轮播顺序：" + (wallpaperOrder === "sequence" ? "顺序（点击切换）" : "随机（点击切换）"),
    },
  ];
  if (wallpaperName || wallpaperTotal > 0) {
    // 「显示当前壁纸」：菜单标题里带上当前图片名与序号（长名字会被网页层截断）。
    const cur = wallpaperCurrent
      ? "（当前 " + wallpaperCurrent + (wallpaperTotal ? " " + wallpaperIndex + "/" + wallpaperTotal : "") + "）"
      : "";
    controls.push({ id: "openManage", title: "壁纸文件夹管理…" + cur });
  }
  return controls;
};

const menu = () => {
  // 移除文件夹页：全部清除 + 逐个移除 + 返回管理页。
  if (menuPage === "remove") {
    const list = wallpaperSources.slice(0, MAX_MENU - 2);
    const items = [pageHeader("移除文件夹"), { id: "clearWallpaper", title: "全部清除" }];
    for (let i = 0; i < list.length; i++) {
      items.push({ id: "removeSource:" + i, title: sourceTitle(i, list[i]) + "（点击移除）" });
    }
    items.push({ id: "manageBack", title: "返回操作" });
    return items.slice(0, MAX_MENU);
  }
  // 壁纸文件夹管理页：全部/各文件夹（点击切换轮换来源）+ 添加 + 移除 + 排序 + 返回。
  if (menuPage === "manage") {
    const list = wallpaperSources.slice(0, MAX_MENU - 5);
    const items = [pageHeader("壁纸文件夹管理"), {
      id: "source:-1",
      title: allSourcesTitle(),
      checked: activeSource === -1,
    }];
    for (let i = 0; i < list.length; i++) {
      items.push({ id: "source:" + i, title: sourceTitle(i, list[i]), checked: activeSource === i });
    }
    items.push({
      id: "addWallpaperFolder",
      title: wallpaperDenied > 0 ? "⚠ 壁纸未授权，点此选择…" : "＋ 添加壁纸文件夹…",
    });
    items.push({ id: "opsPage", title: "文件夹操作…" });
    items.push({ id: "shadowPage", title: "阴影…" });
    return items.slice(0, MAX_MENU);
  }
  // 文件夹操作页：移除 / 排序 / 顺序切换。
  if (menuPage === "ops") {
    return [
      pageHeader("文件夹操作"),
      { id: "removePage", title: "移除文件夹…" },
      { id: "orderPage", title: "排序…" },
      {
        id: "orderToggle",
        title: "轮播顺序：" + (wallpaperOrder === "sequence" ? "顺序（点击切换）" : "随机（点击切换）"),
      },
      { id: "opsBack", title: "返回管理" },
    ];
  }
  // 阴影页：无 / 柔和 / 明显 / 描边。
  if (menuPage === "shadow") {
    const opts = [["0", "无"], ["1", "柔和"], ["2", "明显"], ["3", "描边"]];
    const items = [pageHeader("阴影")].concat(opts.map(function (o) {
      return { id: "shadowPick:" + o[0], title: "阴影：" + o[1], checked: shadow === o[0] };
    }));
    items.push({ id: "shadowBack", title: "返回管理" });
    return items;
  }
  // 排序页：切换上移/下移方向，点文件夹移动一位。
  if (menuPage === "order") {
    const list = wallpaperSources.slice(0, MAX_MENU - 3);
    const items = [pageHeader("排序"), {
      id: "orderDir",
      title: "方向：" + (orderDir < 0 ? "上移（点击切换）" : "下移（点击切换）"),
    }];
    for (let i = 0; i < list.length; i++) {
      items.push({
        id: "moveSource:" + i,
        title: sourceTitle(i, list[i]) + (orderDir < 0 ? " ↑" : " ↓"),
      });
    }
    items.push({ id: "orderBack", title: "返回操作" });
    return items;
  }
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
      title: allSourcesTitle(),
      checked: activeSource === -1,
    });
    // 顶级只留 1 个文件夹位：显示「当前壁纸所在文件夹」（全部来源轮播时随之变化）。
    const slots = Math.max(0, budget - 1);
    const picked = [];
    let focus = activeSource >= 0 ? activeSource : (currentSource >= 0 ? currentSource : 0);
    if (focus < 0 || focus >= wallpaperSources.length) focus = 0;
    picked.push(focus);
    for (let i = 0; i < wallpaperSources.length && picked.length < slots; i++) {
      if (picked.indexOf(i) < 0) picked.push(i);
    }
    for (const i of picked) {
      // 只有「当前壁纸所在来源」才带子目录：明确告诉用户这张图实际在哪个子文件夹。
      // 顶级菜单不显示序号：这里通常只有当前来源一项，序号对用户没有信息量。
      const sub = i === currentSource ? currentSub : "";
      items.push({ id: "source:" + i, title: sourceTitle(i, wallpaperSources[i], sub, false), checked: activeSource === i });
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
  const deniedIdx = Array.isArray(m.deniedIndices) ? m.deniedIndices.filter((n) => Number.isFinite(n)) : [];
  const counts = Array.isArray(m.counts) ? m.counts.map((n) => Number(n)) : [];
  const denied = Number(m.denied) || 0;
  const orderNext = m.order === "sequence" ? "sequence" : "random";
  const shadowNext = ["0", "1", "2", "3"].includes(String(m.shadow)) ? String(m.shadow) : "3";
  const curSrcRaw = Number(m.currentSource);
  const curSrc = Number.isFinite(curSrcRaw) ? curSrcRaw : -1;
  const subNext = typeof m.currentSub === "string" ? m.currentSub : "";
  if (name === wallpaperName && current === wallpaperCurrent && index === wallpaperIndex
      && total === wallpaperTotal && folder === wallpaperFolder
      && paused === rotatePaused && hidden === noWallpaper && hoverFull === hoverOpaque
      && orderNext === wallpaperOrder && shadowNext === shadow
      && curSrc === currentSource && subNext === currentSub
      && deniedIdx.join(",") === wallpaperDeniedIdx.join(",")
      && counts.join(",") === wallpaperCounts.join(",")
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
  wallpaperOrder = orderNext;
  shadow = shadowNext;
  currentSource = curSrc;
  currentSub = subNext;
  wallpaperDeniedIdx = deniedIdx;
  wallpaperCounts = counts;
  wallpaperDenied = denied;
  draw();
});

// 右键菜单点选后转发给网页层打开文件对话框 / 切换下一张 / 暂停轮播 / 选来源。
pf.on("command", (e) => {
  if (!e) return;
  if (e.id === "pickWallpaperFile") pf.post({ type: "peco-clock:pick-wallpaper" });
  else if (e.id === "pickWallpaperFolder") pf.post({ type: "peco-clock:pick-wallpaper-folder" });
  else if (e.id === "addWallpaperFolder") pf.post({ type: "peco-clock:add-wallpaper-folder" });
  else if (e.id === "toggleAutoRotate") pf.post({ type: "peco-clock:toggle-auto-rotate" });
  else if (e.id === "toggleNoWallpaper") pf.post({ type: "peco-clock:toggle-no-wallpaper" });
  else if (e.id === "toggleHoverOpaque") pf.post({ type: "peco-clock:toggle-hover-opaque" });
  else if (e.id === "openManage") {
    menuPage = "manage";
    draw();
  } else if (e.id === "removePage") {
    menuPage = "remove";
    draw();
  } else if (e.id === "orderPage") {
    menuPage = "order";
    draw();
  } else if (e.id === "opsPage") {
    menuPage = "ops";
    draw();
  } else if (e.id === "opsBack") {
    menuPage = "manage";
    draw();
  } else if (e.id === "shadowPage") {
    menuPage = "shadow";
    draw();
  } else if (e.id === "shadowBack") {
    menuPage = "manage";
    draw();
  } else if (e.id === "orderToggle") {
    pf.post({ type: "peco-clock:set-order", value: wallpaperOrder === "sequence" ? "random" : "sequence" });
    draw();
  } else if (typeof e.id === "string" && e.id.indexOf("shadowPick:") === 0) {
    pf.post({ type: "peco-clock:set-shadow", value: e.id.slice(11) });
    draw();
  } else if (e.id === "orderBack") {
    menuPage = "ops";
    draw();
  } else if (e.id === "orderDir") {
    orderDir = -orderDir;
    draw();
  } else if (e.id === "menuHome") {
    menuPage = "normal";
    draw();
  } else if (e.id === "menuBack") {
    menuPage = "normal";
    draw();
  } else if (e.id === "manageBack") {
    menuPage = "ops";
    draw();
  } else if (e.id === "clearWallpaper") {
    menuPage = "normal";
    pf.post({ type: "peco-clock:clear-wallpaper" });
    draw();
  } else if (typeof e.id === "string" && e.id.indexOf("removeSource:") === 0) {
    // 移除后留在管理页，方便继续删或改选。
    menuPage = "manage";
    pf.post({ type: "peco-clock:remove-source", index: Number(e.id.slice(13)) });
    draw();
  } else if (typeof e.id === "string" && e.id.indexOf("moveSource:") === 0) {
    pf.post({
      type: "peco-clock:move-source",
      index: Number(e.id.slice(11)),
      dir: orderDir < 0 ? "up" : "down",
    });
    draw();
  } else if (typeof e.id === "string" && e.id.indexOf("source:") === 0) {
    pf.post({ type: "peco-clock:select-source", index: Number(e.id.slice(7)) });
  }
});
