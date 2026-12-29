"use strict";
// 配置持久化：优先宿主的插件数据目录（pf.data.*，无需任何权限），
// 同时写一份 localStorage 作为兜底。只接受默认值里已有的键，类型不符的值丢弃。
(function (root) {
  const FILE = "peco-clock-config.json";
  const CACHE_FILE = "peco-clock-weather.json";
  const LS_KEY = "peco-clock.config";
  const LS_CACHE = "peco-clock.weather";

  // 按栅栏独立保存配置（官方规范：<fenceId>-config.json，删栅栏后宿主自动清理）。
  // 首次启动若不存在栅栏专属文件，会自动回退读取旧的共享 peco-clock-config.json 实现无损迁移。
  function safeFenceId() {
    const id = root.pf && root.pf.fence && typeof root.pf.fence.id === "string"
      ? root.pf.fence.id.trim()
      : "";
    return id.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 48);
  }
  function configFile() {
    const id = safeFenceId();
    return id ? id + "-config.json" : FILE;
  }
  function configLsKey() {
    const id = safeFenceId();
    return id ? LS_KEY + "." + id : LS_KEY;
  }

  // 这里的每一项都对应 plugin.json 里的一个宿主设置项（宿主「插件设置」页面是唯一的编辑入口）；
  // places / host 是插件自己的缓存。
  const DEFAULTS = {
    style: "flip", // dot/serif/sketch/flip/segment/neon/terminal/ring/bar/gradient/outline/calendar/morph/extrude/glass/fire/ice/rainbow/longshadow/hologram
    motion: "auto", // auto 跟随样式 | fade | pop | roll | slide | blur | glitch | wave | elastic | dissolve | tumble | ripple | swing | flip3d | bounce | squash | spiral | sheen | magnet | focus | glyphmorph（笔画形变）
    // 信息排版综合规格：语言=自动/中文/英文; 行数=1~3; 日期/天气总开关; 整体布局=1~4; 信息顺序=1~2; 徽章=0/1
    infoLayout: "语言=自动; 行数=2; 日期=1; 天气=1; 布局=1; 顺序=1; 徽章=0",
    timeSize: 100, // 时间大小：铺满可用空间后的百分比 20~100。旧版 small/medium/large 迁移为 62/80/100。
    displaySpec: "显示秒=1; 时段=2; 年份=1; 月日=1; 星期=1; 农历=1; 节气=1; 天气=1; 温度=1; 高低温=1; 城市=1; 体感=1; 湿度空气=1",
    alphaSpec: "材质=100; 壁纸=100; 整体=100; 过渡=180; 材质2=100; 壁纸2=100; 整体2=100", // 背景透明度：常态 3 值 + 过渡 + 悬停 3 值
    mode: "card", // 已固定完整卡片；保留字段只为兼容旧配置，不再有设置项
    hour12: false, // 兼容旧配置的历史字段：已固定 24 小时制，渲染时忽略此项
    wallpaper: "", // 壁纸路径：单个图片文件，或右键选中的图片文件夹
    wallpaperKind: "file", // file 单张图片 | folder 图片文件夹（自动轮播）
    wallpaperPicked: false, // true = 当前路径来自右键菜单选择，宿主设置里可能有旧值但不要覆盖
    wallpaperSource: -1, // 右键选中的壁纸来源索引：-1=全部；>=0=cfg.wallpaper 里的第 N 条（文件夹/图片）
    autoRotatePaused: false, // 右键「暂停/继续自动轮播」开关；true=暂停自动轮播（双击/右键下一张仍可用）
    noWallpaper: false, // 右键「无壁纸模式」快速开关；true=隐藏壁纸显示，已选路径/来源/轮播索引全部保留
    hoverOpaque: false, // 右键「悬浮时壁纸不透明」开关；true=指针停在栅栏上时壁纸临时 100% 不透明，移开恢复设置
    hoverMs: 180, // 「悬浮显示」的淡入淡出时长（毫秒，0=即时）
    hoverPlate: 100, // 悬停时材质不透明度（0~100）
    hoverWallpaper: 100, // 悬停时壁纸不透明度（0~100）
    hoverOverall: 100, // 悬停时整体背景不透明度（0~100）
    uiTheme: "auto", // 内置设置/日历/天气页外观：auto 自动跟随壁纸明暗 | light 白天 | dark 黑夜
    wx: { city: "阜阳" },
    look: {
      background: "host", // host 跟随宿主 | glass 磨砂毛玻璃 | liquid 液态玻璃 | blend 壁纸融合 | obsidian 曜石陶瓷 | aurora 极光玻璃 | porcelain 陶瓷釉面 | metal 拉丝金属 | fabric 织物纹理 | neon 霓虹玻璃 | none 纯文字
      plateAlpha: 100, // 材质层不透明度 0~100（盖在壁纸上面）
      wallpaperAlpha: 100, // 壁纸层不透明度 0~100
      widgetAlpha: 100, // 背景整体不透明度 0~100（壁纸与材质一起淡出，文字不受影响）
      wallpaperFit: "cover", // auto 按比例自动 | cover 铺满 | contain 完整 | stretch 拉伸 | tile 平铺 | center 原尺寸
      wallpaperInterval: "900", // off | 300/900/1800/3600/10800/21600/43200/86400 秒；仅文件夹模式生效
      wallpaperOrder: "random", // sequence 顺序 | random 随机；自动轮播/双击/右键下一张都遵循
      cornerRadius: "8", // 插件自绘底板/壁纸的圆角像素；0=直角，默认 8 对齐宿主默认主题
      pad: 0, // 内容边距（像素，四边同值）。默认 0：空白完全由用户自己留，不随字号缩放。
      // 壁纸切换动效：动效=随机/关闭/淡入/0-39；曲线=随机/5 种；时长=1000-15000ms（默认 5000）。
      // 40 种预设归约为 4 类遮罩原语，见 app.js 的 WP_FX_PRESETS。
      wallpaperFx: "动效=随机; 曲线=随机; 时长=5000",
      colorFx: "rainbowwave", // static | breathe | flow | hue | pulse | flicker | shift | random | chromatic | aurora | rainbowwave | metallic | rgbwave | rgbpulse | wallglow | wallblend（16 种，见 plugin.json）
      font: "sans", // 30 种，见 plugin.json
      shadow: "3", // "0" 无 | "1" 柔和 | "2" 强 | "3" 描边
      textTone: "vivid", // vivid 壁纸醒目主色 | auto 跟随明暗 | transparent 数字透明
      toneSpec: "色相偏移=45; 饱和度=55; 亮度=64; 融合度=65; 材质取色=自动",
    },
    places: {}, // 城市名 → { label, latitude, longitude }
    host: {}, // 上次见到的宿主插件设置，用来判断宿主是否改过
  };

  // 壁纸切换动效规格：动效=off/fade/<0-39>/random；曲线=5 种缓动之一或 random；时长=1000-15000ms。
  // 40 种预设归约为 4 类遮罩原语（透明度/矩形/椭圆/网格），见 app.js 的 WP_FX_PRESETS。
  const WP_FX_EASES = ["ease-in-out", "ease-in", "ease-out", "linear", "bounce"];
  function parseWallpaperFx(raw) {
    const out = { fx: "random", ease: "random", duration: 5000 };
    const text = String(raw == null ? "" : raw);
    const pick = (name) => {
      const m = text.match(new RegExp("(?:" + name + ")\\s*=\\s*([^;；]+)"));
      return m ? m[1].trim() : "";
    };
    const fx = pick("动效|fx").toLowerCase();
    if (fx === "off" || fx === "关闭" || fx === "无") out.fx = "off";
    else if (fx === "fade" || fx === "淡入") out.fx = "fade";
    else if (/^\d+$/.test(fx)) {
      const n = parseInt(fx, 10);
      out.fx = n >= 0 && n <= 39 ? n : "random";
    }
    const ease = pick("曲线|缓动|ease");
    if (ease === "random" || ease === "随机") out.ease = "random";
    else if (WP_FX_EASES.includes(ease)) out.ease = ease;
    const dur = parseInt(pick("时长|duration|dur"), 10);
    if (Number.isFinite(dur)) out.duration = Math.max(1000, Math.min(15000, dur));
    return out;
  }

  // 「背景透明度」设置项：一个输入框 4 个参数：材质=100; 壁纸=100; 整体=100; 过渡=180
  // 前三个是 0~100 的百分比；过渡是悬浮时壁纸淡入/淡出的毫秒数 0~2000（0=即时）。
  // 原先这是 3 个独立数字设置 + 悬浮过渡；现在合并成一个输入框，省下的设置名额还给「壁纸切换顺序」。
  function parseAlphaSpec(raw) {
    const out = { plate: 100, wallpaper: 100, overall: 100, fade: 180, plate2: 100, wallpaper2: 100, overall2: 100 };
    const text = String(raw == null ? "" : raw);
    const pick = (name) => {
      const m = text.match(new RegExp("(?:" + name + ")\\s*=\\s*([^;；]+)"));
      return m ? m[1].trim() : "";
    };
    const pct = (v, d) => {
      const n = parseInt(String(v).replace("%", ""), 10);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : d;
    };
    out.plate = pct(pick("材质|plate"), 100);
    out.wallpaper = pct(pick("壁纸|wallpaper|wp"), 100);
    out.overall = pct(pick("整体|overall|widget"), 100);
    const fade = parseInt(String(pick("过渡|hover|fade")).replace(/ms/i, ""), 10);
    out.fade = Number.isFinite(fade) ? Math.max(0, Math.min(2000, fade)) : 180;
    const p2 = pick("材质2|plate2");
    const w2 = pick("壁纸2|wallpaper2|wp2");
    const o2 = pick("整体2|overall2");
    out.plate2 = pct(p2, 100);
    out.wallpaper2 = pct(w2, 100);
    out.overall2 = pct(o2, 100);
    // 旧配置的「模式=0/1/2」迁移成悬停三值：只有在没有任何「2」参数时才迁移。
    if (p2 === "" && w2 === "" && o2 === "") {
      const modeText = pick("模式|mode");
      if (modeText !== "") {
        const modeRaw = parseInt(modeText, 10);
        const mode = Number.isFinite(modeRaw) ? Math.max(0, Math.min(2, modeRaw)) : 0;
        if (mode === 0) { out.plate2 = out.plate; out.wallpaper2 = 100; out.overall2 = out.overall; }
        else if (mode === 1) { out.plate2 = 0; out.wallpaper2 = 100; out.overall2 = out.overall; }
        else { out.plate2 = 0; out.wallpaper2 = 100; out.overall2 = 100; }
      }
    }
    return out;
  }

  // 「外观尺寸」设置项：圆角=8; 边距=0; 时间大小=100
  // 圆角/边距单位是像素（不随字号缩放），时间大小是铺满后的百分比 20~100。
  // 向后兼容：旧版这一项只是「圆角半径」的纯数字（如 8），此时只认圆角，
  // 边距与时间大小沿用配置里已有的值（时间大小由旧的 small/medium/large 迁移）。
  function parseLayoutSpec(raw) {
    const out = { radius: null, pad: null, timePct: null };
    const text = String(raw == null ? "" : raw);
    const pick = (name) => {
      const m = text.match(new RegExp("(?:" + name + ")\\s*=\\s*([^;；]+)"));
      return m ? m[1].trim() : "";
    };
    const r = pick("圆角|radius");
    if (r !== "") {
      const n = parseInt(r, 10);
      if (Number.isFinite(n)) out.radius = n;
    }
    const p = pick("边距|pad|padding");
    if (p !== "") {
      const n = parseFloat(p);
      if (Number.isFinite(n)) out.pad = n;
    }
    const t = pick("时间大小|字号|timeSize|size");
    if (t !== "") {
      const n = parseFloat(t.replace("%", ""));
      if (Number.isFinite(n)) out.timePct = n;
    }
    if (out.radius === null && out.pad === null && out.timePct === null) {
      const n = parseInt(text.trim(), 10);
      if (Number.isFinite(n)) out.radius = n;
    }
    return out;
  }

  // 信息排版综合规格解析：把「语言/行数/日期/天气/布局/顺序/徽章」一次读全。
  // 数字字段越界一律夹到合法区间；旧版 infoLayout 的单值 choice 在这里折算成等价规格。
  function parseInfoLayout(raw) {
    const out = {
      lang: "auto",   // auto 跟随宿主 pf.lang | zh 强制中文 | en 强制英文
      rows: 2,        // 1 一行 | 2 两行 | 3 三行
      date: true,     // 日期总开关（含年月日/星期/农历/时段/徽章）
      wx: true,       // 天气总开关
      side: 1,        // 1 时间上文字下 | 2 时间下文字上 | 3 时间左文字右 | 4 时间右文字左
      order: 1,       // 1 日期上天气下 | 2 天气上日期下
      badge: false,   // 日期徽章
    };
    const text = String(raw == null ? "" : raw).trim();
    const pick = (names) => {
      for (const name of names) {
        const m = text.match(new RegExp("(?:^|[;；])\\s*" + name + "\\s*=\\s*([^;；]+)"));
        if (m) return m[1].trim();
      }
      return "";
    };
    const num = (s, lo, hi, dflt) => {
      const n = parseInt(String(s).replace(/[^\d-]/g, ""), 10);
      return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
    };
    const lang = pick(["语言", "lang", "language"]);
    if (/^(中文|zh|zh-cn|zh-hans|cn)$/i.test(lang)) out.lang = "zh";
    else if (/^(英文|en|english)$/i.test(lang)) out.lang = "en";
    else out.lang = "auto";
    const rows = pick(["行数", "rows", "lines"]);
    if (rows !== "") out.rows = num(rows, 1, 3, 2);
    const date = pick(["日期", "date"]);
    if (date !== "") out.date = num(date, 0, 1, 1) === 1;
    const wx = pick(["天气", "weather", "wx"]);
    if (wx !== "") out.wx = num(wx, 0, 1, 1) === 1;
    const side = pick(["布局", "整体布局", "side", "layout"]);
    if (side !== "") out.side = num(side, 1, 4, 1);
    const order = pick(["顺序", "信息顺序", "order"]);
    if (order !== "") out.order = num(order, 1, 2, 1);
    const badge = pick(["徽章", "badge"]);
    if (badge !== "") out.badge = num(badge, 0, 1, 0) === 1;
    // 旧 choice 值迁移：inline/stacked/badge/minimal/split/right
    if (!/[=＝]/.test(text)) {
      if (text === "inline") { out.rows = 1; }
      else if (text === "stacked") { out.rows = 2; }
      else if (text === "split") { out.rows = 2; out.order = 1; }
      else if (text === "badge") { out.badge = true; }
      else if (text === "minimal") { out.date = false; out.badge = false; }
      else if (text === "right") { out.side = 3; }
    }
    return out;
  }

  // 旧「时间/日期/天气三项等级」→ displaySpec 字符串。转换规则与原 levels() 完全一致，
  // 保证老用户关掉的天气/日期在升级后仍然关着，不会被 displaySpec 默认值重新打开。
  function levelsToSpec(levels) {
    const tl = Number(levels.time) || 0;
    const dl = Number(levels.date) || 0;
    const wl = Number(levels.wx) || 0;
    const period = tl === 3 ? 2 : (tl === 4 ? 1 : (tl >= 5 ? 3 : 0));
    return [
      "显示秒=" + (tl >= 2 ? 1 : 0),
      "时段=" + period,
      "年份=" + (dl >= 2 ? 1 : 0),
      "月日=" + (dl >= 1 ? 1 : 0),
      "星期=" + (dl >= 3 ? 1 : 0),
      "农历=" + (dl >= 4 ? 1 : 0),
      "节气=" + (dl >= 4 ? 1 : 0),
      "天气=" + (wl >= 1 ? 1 : 0),
      "温度=" + (wl >= 2 ? 1 : 0),
      "高低温=" + (wl >= 3 ? 1 : 0),
      "城市=" + (wl >= 4 ? 1 : 0),
      "体感=" + (wl >= 5 ? 1 : 0),
      "湿度空气=" + (wl >= 6 ? 1 : 0),
    ].join("; ");
  }

  // 迁移：1.1.0 之前是 show.* / wx.* 布尔开关；1.2.x 是三项叠加等级。
  // displaySpec 是显示内容的唯一来源，旧配置首次加载时折算成同名字符串写回。
  function migrate(saved) {
    if (!saved || typeof saved !== "object") return {};
    // 已有有效 displaySpec 的新配置直接沿用，不被旧字段覆盖。
    if (typeof saved.displaySpec === "string" && saved.displaySpec.trim()) return {};
    const oldShow = saved.show || {};
    const oldWx = saved.wx || {};
    const hasOldFlags =
      Object.keys(oldShow).length > 0 ||
      ["cond", "range", "feels", "humid"].some((k) => oldWx[k] !== undefined);
    // 空配置 / 只有城市的新配置不能迁出「隐藏日期天气」的默认值。
    if (!saved.levels && !hasOldFlags) return {};
    let levels = saved.levels ? Object.assign({}, saved.levels) : null;
    if (!levels) {
      const sh = oldShow;
      const wx = oldWx;
      let time = "1";
      if (sh.period) time = "5";
      else if (sh.seconds) time = "2";
      let date = "1";
      if (sh.lunar) date = "4";
      else if (sh.weekday) date = "3";
      else if (sh.date) date = "2";
      let wxLevel = "1";
      if (wx.humid) wxLevel = "6";
      else if (wx.feels) wxLevel = "5";
      else if (wx.range) wxLevel = "3";
      else if (wx.cond) wxLevel = "2";
      const anyDate = !!(sh.date || sh.weekday || sh.lunar);
      const anyWx = !!(wx.cond || wx.range || wx.feels || wx.humid);
      let overall = "3";
      if (!anyWx && !anyDate && !sh.seconds) overall = "1";
      else if (!anyWx && !anyDate && sh.seconds) overall = "1.1";
      else if (!anyWx) overall = "2";
      levels = { overall, time, date, wx: wxLevel };
    }
    if (levels.overall === "1" || levels.overall === "1.1") {
      levels.date = "0";
      levels.wx = "0";
    } else if (levels.overall === "2") {
      levels.wx = "0";
    }
    return { displaySpec: levelsToSpec(levels) };
  }

  function merge(base, saved) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    if (!saved || typeof saved !== "object") return out;
    for (const k of Object.keys(base)) {
      const b = base[k];
      const s = saved[k];
      if (s === undefined || s === null) continue;
      if (b && typeof b === "object" && !Array.isArray(b)) {
        out[k] = merge(b, s);
      } else if (typeof b === typeof s) {
        out[k] = s;
      }
    }
    return out;
  }

  const lsGet = (k) => {
    try {
      return root.localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  };
  const lsSet = (k, v) => {
    try {
      root.localStorage.setItem(k, v);
    } catch (e) {
      /* 隐私模式等：忽略 */
    }
  };

  const dataRead = async (name) => {
    const pf = root.pf;
    if (!pf || !pf.data) return null;
    try {
      return await pf.data.read(name);
    } catch (e) {
      return null;
    }
  };
  const dataWrite = async (name, text) => {
    const pf = root.pf;
    if (!pf || !pf.data) return false;
    try {
      await pf.data.write(name, text);
      return true;
    } catch (e) {
      return false;
    }
  };

  const parse = (text) => {
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (e) {
      return null;
    }
  };

  function normalizeConfig(saved) {
    saved = saved && typeof saved === "object" ? saved : {};
    const migrated = migrate(saved);
    const cfg = merge(DEFAULTS, saved);
    // displaySpec 是显示内容的唯一来源：旧字段已在 migrate 里折算，空值回到默认。
    cfg.displaySpec = migrated.displaySpec ||
      (typeof cfg.displaySpec === "string" && cfg.displaySpec.trim()
        ? cfg.displaySpec
        : DEFAULTS.displaySpec);
    cfg.style = saved.style || DEFAULTS.style;
    // 信息排版：旧 choice 值折算成规格串；有效值归一成标准写法，方便宿主面板回显。
    const il = parseInfoLayout(cfg.infoLayout);
    cfg.infoLayout = "语言=" + (il.lang === "zh" ? "中文" : il.lang === "en" ? "英文" : "自动") +
      "; 行数=" + il.rows + "; 日期=" + (il.date ? 1 : 0) + "; 天气=" + (il.wx ? 1 : 0) +
      "; 布局=" + il.side + "; 顺序=" + il.order + "; 徽章=" + (il.badge ? 1 : 0);
    // 已删除的设置项在这里一次性归一：旧配置里的值不再生效，写回时就清掉。
    cfg.mode = "card";
    // 透明度改为 0~100 的数字；旧档位（auto/15/30/50/70/90）迁移到对应数值。
    // merge 只接受与默认值同类型的值，旧配置里的字符串档位要先从 saved 里取出来。
    const plate = saved.look && saved.look.plateAlpha !== undefined
      ? saved.look.plateAlpha
      : cfg.look.plateAlpha;
    const legacyPlate = { auto: 45, "0": 0, "15": 15, "30": 30, "50": 50, "70": 70, "90": 90 };
    cfg.look.plateAlpha = typeof plate === "number" && Number.isFinite(plate)
      ? Math.max(0, Math.min(100, Math.round(plate)))
      : Object.prototype.hasOwnProperty.call(legacyPlate, String(plate))
        ? legacyPlate[String(plate)]
        : DEFAULTS.look.plateAlpha;
    const wpAlphaSaved = saved.look && saved.look.wallpaperAlpha !== undefined
      ? saved.look.wallpaperAlpha
      : cfg.look.wallpaperAlpha;
    cfg.look.wallpaperAlpha = typeof wpAlphaSaved === "number" && Number.isFinite(wpAlphaSaved)
      ? Math.max(0, Math.min(100, Math.round(wpAlphaSaved)))
      : 100;
    const wAlpha = saved.look && saved.look.widgetAlpha !== undefined
      ? saved.look.widgetAlpha
      : cfg.look.widgetAlpha;
    cfg.look.widgetAlpha = typeof wAlpha === "number" && Number.isFinite(wAlpha)
      ? Math.max(0, Math.min(100, Math.round(wAlpha)))
      : 100;
    const fit = cfg.look.wallpaperFit;
    cfg.look.wallpaperFit = ["auto", "cover", "contain", "stretch", "tile", "center"].includes(fit)
      ? fit
      : DEFAULTS.look.wallpaperFit;
    // 圆角只接受 0~120 的整数像素（可带 px）；非法值回到宿主默认的 8px。
    const layoutSpec = parseLayoutSpec(cfg.look.cornerRadius);
    const radiusRaw = layoutSpec.radius !== null
      ? layoutSpec.radius
      : parseInt(String(cfg.look.cornerRadius == null ? "" : cfg.look.cornerRadius).trim(), 10);
    cfg.look.cornerRadius = Number.isFinite(radiusRaw) && radiusRaw >= 0 && radiusRaw <= 120
      ? String(Math.round(radiusRaw))
      : "8";
    // 内容边距 0~400 像素；设置项里写了就以设置项为准，否则沿用已存的值。
    const padRaw = layoutSpec.pad !== null ? layoutSpec.pad : Number(cfg.look.pad);
    cfg.look.pad = Number.isFinite(padRaw) && padRaw >= 0 && padRaw <= 400 ? Math.round(padRaw) : 0;
    // 时间大小：设置项里写了百分比就以它为准；否则把旧的 small/medium/large 折算成百分比。
    const LEGACY_TIME = { small: 62, medium: 80, large: 100 };
    let timePct = layoutSpec.timePct;
    if (timePct === null) {
      const sv = saved.timeSize;
      if (typeof sv === "number") timePct = sv;
      else if (sv && LEGACY_TIME[sv] !== undefined) timePct = LEGACY_TIME[sv];
      else timePct = cfg.timeSize;
    }
    cfg.timeSize = Number.isFinite(timePct) ? Math.max(20, Math.min(100, Math.round(timePct))) : 100;
    // 背景透明度与悬浮过渡：宿主设置页唯一入口是 alphaSpec（4 个参数合并成一个输入框）。
    // 旧配置里是 3 个独立数字设置 + hoverMs：saved 没有 alphaSpec 时从它们迁移一次。
    let alphaRaw = saved.alphaSpec;
    if (typeof alphaRaw !== "string" || !alphaRaw.trim()) {
      const legacyFade = Number(saved.hoverMs);
      alphaRaw = "材质=" + cfg.look.plateAlpha + "; 壁纸=" + cfg.look.wallpaperAlpha +
        "; 整体=" + cfg.look.widgetAlpha + "; 过渡=" + (Number.isFinite(legacyFade) ? legacyFade : 180);
    }
    const alpha = parseAlphaSpec(alphaRaw);
    cfg.look.plateAlpha = alpha.plate;
    cfg.look.wallpaperAlpha = alpha.wallpaper;
    cfg.look.widgetAlpha = alpha.overall;
    cfg.hoverMs = alpha.fade;
    cfg.hoverPlate = alpha.plate2;
    cfg.hoverWallpaper = alpha.wallpaper2;
    cfg.hoverOverall = alpha.overall2;
    cfg.alphaSpec = "材质=" + alpha.plate + "; 壁纸=" + alpha.wallpaper +
      "; 整体=" + alpha.overall + "; 过渡=" + alpha.fade +
      "; 材质2=" + alpha.plate2 + "; 壁纸2=" + alpha.wallpaper2 + "; 整体2=" + alpha.overall2;
    // 色彩动效 16 种全部恢复；非法值回到「不变」。
    const FX_KINDS = ["static", "breathe", "flow", "hue", "pulse", "flicker", "shift", "random", "chromatic", "aurora", "rainbowwave", "metallic", "rgbwave", "rgbpulse", "wallglow", "wallblend"];
    if (!FX_KINDS.includes(cfg.look.colorFx)) cfg.look.colorFx = DEFAULTS.look.colorFx;
    if (!["vivid", "auto", "transparent"].includes(cfg.look.textTone)) cfg.look.textTone = "vivid";
    // timeSize 已改为 20~100 的百分比，上面已归一；旧的档位校验不再需要。
    // 旧版 background="wallpaper" 迁移为 "host"（壁纸已独立为只要有路径即显示）。
    if (cfg.look.background === "wallpaper") cfg.look.background = "host";
    // 必须和 plugin.json 的 background 选项逐项一致，否则新增材质在读取存档时会被重置成 host。
    const BG_KINDS = ["host", "glass", "liquid", "blend", "obsidian", "aurora", "porcelain", "metal", "fabric", "neon", "none"];
    if (!BG_KINDS.includes(cfg.look.background)) cfg.look.background = "host";
    delete cfg.look.theme;
    delete cfg.look.textMode;
    // 壁纸支持多路径/多文件夹用 ";" 分隔，最多 8000 字符。
    cfg.wallpaper =
      typeof saved.wallpaper === "string" && !saved.wallpaper.startsWith("data:")
        ? saved.wallpaper.slice(0, 8000)
        : "";
    cfg.wallpaperPicked = saved.wallpaperPicked === true && !!cfg.wallpaper;
    cfg.wallpaperKind = saved.wallpaperKind === "folder" ? "folder" : "file";
    // 右键壁纸来源索引：-1=全部，其余为非负整数；超界值在运行期按「全部」处理。
    const srcRaw = cfg.wallpaperSource;
    cfg.wallpaperSource = Number.isFinite(srcRaw) && srcRaw >= -1 && Math.floor(srcRaw) === srcRaw
      ? srcRaw
      : -1;
    // 暂停自动轮播开关。
    cfg.autoRotatePaused = cfg.autoRotatePaused === true;
    // 「无壁纸模式」快速开关：只影响显示，壁纸路径与轮播索引保留。
    cfg.noWallpaper = cfg.noWallpaper === true;
    // 「悬浮时壁纸不透明」开关：只影响鼠标悬浮时的显示，不动已保存的透明度设置。
    cfg.hoverOpaque = cfg.hoverOpaque === true;
    if (!["auto", "light", "dark"].includes(cfg.uiTheme)) cfg.uiTheme = "auto";
    // 旧的秒级短档（10/30/60）迁移到新的最小档 5 分钟；非法值回到不自动切换。
    const interval = String(cfg.look.wallpaperInterval == null ? "" : cfg.look.wallpaperInterval);
    cfg.look.wallpaperInterval = ["off", "300", "900", "1800", "3600", "10800", "21600", "43200", "86400"].includes(interval)
      ? interval
      : (["10", "30", "60"].includes(interval) ? "300" : DEFAULTS.look.wallpaperInterval);
    if (!["sequence", "random"].includes(cfg.look.wallpaperOrder)) cfg.look.wallpaperOrder = DEFAULTS.look.wallpaperOrder;
    // 壁纸切换动效：非法值回默认；有效值归一成标准写法，方便宿主面板回显。
    const wfx = parseWallpaperFx(cfg.look.wallpaperFx);
    const fxName = typeof wfx.fx === "number" ? String(wfx.fx) : (wfx.fx === "off" ? "关闭" : wfx.fx === "fade" ? "淡入" : "随机");
    const easeName = wfx.ease === "random" ? "随机" : wfx.ease;
    cfg.look.wallpaperFx = "动效=" + fxName + "; 曲线=" + easeName + "; 时长=" + wfx.duration;
    const savedCity = saved.wx && typeof saved.wx.city === "string" ? saved.wx.city : DEFAULTS.wx.city;
    cfg.wx = Object.assign({}, DEFAULTS.wx, { city: savedCity });
    cfg.places = Object.assign({}, saved.places || {});
    cfg.host = Object.assign({}, saved.host || {});
    return cfg;
  }

  async function load() {
    const fKey = configFile();
    const lKey = configLsKey();
    const fromFenceHost = parse(await dataRead(fKey));
    const fromFenceLocal = parse(lsGet(lKey));
    let saved = fromFenceHost || fromFenceLocal;
    if (!saved && fKey !== FILE) {
      saved = parse(await dataRead(FILE)) || parse(lsGet(LS_KEY));
    }
    return normalizeConfig(saved || {});
  }

  function cloneDefaults(keepWallpaperFrom) {
    const base = JSON.parse(JSON.stringify(DEFAULTS));
    if (keepWallpaperFrom) {
      base.wallpaper = keepWallpaperFrom.wallpaper || "";
      base.wallpaperKind = keepWallpaperFrom.wallpaperKind || "file";
      base.wallpaperPicked = !!keepWallpaperFrom.wallpaperPicked;
      base.wallpaperSource = Number.isFinite(keepWallpaperFrom.wallpaperSource) ? keepWallpaperFrom.wallpaperSource : -1;
      base.autoRotatePaused = keepWallpaperFrom.autoRotatePaused === true;
      base.noWallpaper = keepWallpaperFrom.noWallpaper === true;
      base.hoverOpaque = keepWallpaperFrom.hoverOpaque === true;
      base.places = Object.assign({}, keepWallpaperFrom.places || {});
    }
    return normalizeConfig(base);
  }

  let timer = null;
  let pending = null;
  function flush() {
    const cfg = pending;
    pending = null;
    timer = null;
    if (!cfg) return;
    const text = JSON.stringify(cfg);
    lsSet(configLsKey(), text);
    dataWrite(configFile(), text);
  }
  /** 改动后调用：400 毫秒内的多次改动合成一次写入。 */
  function save(cfg) {
    pending = cfg;
    if (timer) return;
    timer = setTimeout(flush, 400);
  }
  function flushNow() {
    if (timer) clearTimeout(timer);
    flush();
  }

  async function readCache() {
    return parse(await dataRead(CACHE_FILE)) || parse(lsGet(LS_CACHE));
  }
  function writeCache(obj) {
    const text = JSON.stringify(obj);
    lsSet(LS_CACHE, text);
    dataWrite(CACHE_FILE, text);
  }

  const api = {
    DEFAULTS, load, save, flushNow, readCache, writeCache, merge,
    normalizeConfig, cloneDefaults, configFile,
    parseWallpaperFx, parseAlphaSpec, parseLayoutSpec, parseInfoLayout, WP_FX_EASES,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PecoStore = api;
})(typeof window !== "undefined" ? window : globalThis);
