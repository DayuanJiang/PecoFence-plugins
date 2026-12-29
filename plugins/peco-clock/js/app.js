"use strict";
// Peco Clock 主程序：渲染、自适应缩放与宿主通信。
// 所有设置来自宿主的「插件设置」（pf.settings / settings 事件）；页面内无点击交互，固定 24 小时制。
(function () {
  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const card = $("card");
  const content = $("content");
  const bgLayer = $("bgLayer");
  const wallpaper = $("wallpaper");
  const info = $("info");
  const dial = $("dial");
  const bar = $("bar");
  const timeEl = $("time");
  const dateEl = $("date");
  const weekdayEl = $("weekday");
  const lunarEl = $("lunar");
  const periodEl = $("period");
  const weatherEl = $("weather");
  const wxIcon = $("wxIcon");
  const wxTemp = $("wxTemp");
  const wxStale = $("wxStale");
  const wxCond = $("wxCond");
  const wxFeels = $("wxFeels");
  const wxHumid = $("wxHumid");
  const wxRange = $("wxRange");
  const wxCity = $("wxCity");
  const breaks = Array.prototype.slice.call(document.querySelectorAll(".br"));

  const WEEK = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const WEEK_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // 信息排版：解析综合规格 + 判定实际语言。auto 跟随宿主 pf.lang，中英可强制。
  // 语言作用于全部信息文案：日期/星期/时段、农历/节气、天气现象与数值前缀、城市名；中文模式保持原样。
  const parseInfo = () => (window.PecoStore && window.PecoStore.parseInfoLayout
    ? window.PecoStore.parseInfoLayout(cfg ? cfg.infoLayout : "")
    : { lang: "auto", rows: 2, date: true, wx: true, side: 1, order: 1, badge: false });
  function activeLang() {
    const spec = parseInfo();
    if (spec.lang === "zh" || spec.lang === "en") return spec.lang;
    const sys = String((pf && pf.lang) || "").toLowerCase();
    return sys === "zh-cn" || sys === "zh-tw" || sys === "zh" || sys.indexOf("zh") === 0 ? "zh" : "en";
  }
  const MOTIONS = ["fade", "pop", "roll", "slide", "blur", "glitch", "wave", "elastic", "dissolve", "tumble", "ripple", "swing", "flip3d", "bounce", "squash", "spiral", "sheen", "magnet", "focus", "glyphmorph"];
  // 翻页钟（flipTo）与流体形变（morphTo）自带结构级跳字动画，
  // 「跟随样式」时不再叠加外层 slot-auto；其余样式统一由 slot-auto 驱动，避免覆盖内层色彩动效。
  const STYLE_OWN_ANIM = ["flip", "morph"];
  // 鼠标中键：单击切无壁纸模式，长按切悬浮显示，双击切暂停/继续自动轮播。
  // 长按阈值 600ms，避免误触；双击窗口 320ms，单击延迟这么久再执行以区分双击。
  const MIDDLE_HOLD_MS = 600;
  const MIDDLE_DOUBLE_MS = 320;
  const pad2 = (n) => (n < 10 ? "0" + n : String(n));
  const pf = window.pf;

  // 5 × 7 点阵字模：字符 0/1 从左上到右下，1 为点亮。
  const DOT = {
    "0": "01110100011001110101110011000101110",
    "1": "00100011000010000100001000010001110",
    "2": "01110100010000100010001000100011111",
    "3": "11111000100010000010000011000101110",
    "4": "00010001100101010010111110001000010",
    "5": "11111100001111000001000011000101110",
    "6": "00110010001000011110100011000101110",
    "7": "11111000010001000100010000100001000",
    "8": "01110100011000101110100011000101110",
    "9": "01110100011000101111000010001001100",
  };

  // 七段数码管：abcdefg，1 为点亮
  const SEG = {
    "0": "1111110", "1": "0110000", "2": "1101101", "3": "1111001", "4": "0110011",
    "5": "1011011", "6": "1011111", "7": "1110000", "8": "1111111", "9": "1111011",
  };

  // —— 流体形变字形：每个数字 = 最多 2 条笔画的折线，坐标系 100×160 ——
  // 所有字形都会被重采样成「2 条 × 16 点」= 32 点，因此任意两个数字之间可以逐点插值，
  // 用 requestAnimationFrame 补间就能得到“2 平滑变成 3”的连续形变，而不是翻页或淡入淡出。
  const MORPH_GLYPHS = {
    "0": [[[50,16],[74,24],[84,52],[84,108],[74,140],[50,148],[26,140],[16,108],[16,52],[26,24],[50,16]]],
    "1": [[[30,46],[52,20],[52,144]], [[24,144],[82,144]]],
    "2": [[[20,52],[28,26],[70,26],[80,50],[70,76],[22,144],[86,144]]],
    "3": [[[24,36],[70,26],[70,74],[46,84],[76,84],[80,118],[54,144],[24,140]]],
    "4": [[[72,144],[72,18],[20,102],[86,102]]],
    "5": [[[80,24],[30,24],[26,80],[64,74],[80,94],[78,128],[50,144],[22,138]]],
    "6": [[[72,28],[46,20],[26,54],[22,118],[46,144],[72,130],[80,102],[56,80],[30,90]]],
    "7": [[[18,24],[84,24],[44,144]]],
    "8": [[[50,80],[28,62],[30,30],[50,18],[72,30],[70,62],[50,80]], [[50,80],[26,100],[28,136],[50,148],[74,136],[74,100],[50,80]]],
    "9": [[[74,96],[48,86],[26,68],[28,40],[50,22],[76,36],[78,76],[60,128],[34,144]]],
  };
  const MORPH_STROKES = 2;
  const MORPH_PER = 16;
  const MORPH_N = MORPH_STROKES * MORPH_PER;

  // 按弧长把一条折线均匀重采样成 n 个点。
  function resample(points, n) {
    if (!points || points.length < 2) return Array.from({ length: n }, () => [points[0] ? points[0][0] : 50, points[0] ? points[0][1] : 80]);
    const segLen = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const dx = points[i + 1][0] - points[i][0];
      const dy = points[i + 1][1] - points[i][1];
      const l = Math.sqrt(dx * dx + dy * dy);
      segLen.push(l);
      total += l;
    }
    if (total <= 0) return Array.from({ length: n }, () => [points[0][0], points[0][1]]);
    const out = [];
    let acc = 0;
    let seg = 0;
    for (let k = 0; k < n; k++) {
      const target = (total * k) / (n - 1);
      while (seg < segLen.length - 1 && acc + segLen[seg] < target) {
        acc += segLen[seg];
        seg++;
      }
      const t = segLen[seg] > 0 ? Math.min(1, (target - acc) / segLen[seg]) : 0;
      out.push([
        points[seg][0] + (points[seg + 1][0] - points[seg][0]) * t,
        points[seg][1] + (points[seg + 1][1] - points[seg][1]) * t,
      ]);
    }
    return out;
  }

  // 把一个数字展平成固定 MORPH_N 个点（不足的笔画折叠成一个点）。
  const MORPH_PTS = (function () {
    const map = {};
    for (const ch of Object.keys(MORPH_GLYPHS)) {
      const strokes = MORPH_GLYPHS[ch];
      const first = strokes[0] && strokes[0].length ? strokes[0] : [[50, 80]];
      // 缺失的笔画折叠到第一条笔画的末端，空笔画的 16 个点重合在端点，
      // 不会在字形中央留下一个孤立的小圆点。
      const foldAt = first[first.length - 1];
      const pts = [];
      for (let s = 0; s < MORPH_STROKES; s++) {
        const stroke = strokes[s];
        const src = stroke && stroke.length >= 2 ? stroke : [foldAt, foldAt];
        const sampled = resample(src, MORPH_PER);
        for (const p of sampled) pts.push(p);
      }
      map[ch] = pts;
    }
    return map;
  })();

  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // 用 Catmull-Rom 转三次贝塞尔，把重采样后的折线画成平滑曲线。
  // 旧版直接 L 连 16 个点，圆字形会显出多边形棱角（用户说的「像八边形」）。
  // 折叠成一点的第二笔不输出，避免圆头描边在字形末端留下孤立圆点。
  function morphPath(pts) {
    const f = (n) => Number(n).toFixed(1);
    let d = "";
    for (let s = 0; s < MORPH_STROKES; s++) {
      const base = s * MORPH_PER;
      let span = 0;
      const head = pts[base];
      for (let i = 1; i < MORPH_PER; i++) {
        const dx = pts[base + i][0] - head[0];
        const dy = pts[base + i][1] - head[1];
        span = Math.max(span, Math.sqrt(dx * dx + dy * dy));
      }
      if (span < 2) continue;
      d += "M " + f(head[0]) + " " + f(head[1]);
      for (let i = 0; i < MORPH_PER - 1; i++) {
        const p0 = pts[base + Math.max(0, i - 1)];
        const p1 = pts[base + i];
        const p2 = pts[base + i + 1];
        const p3 = pts[base + Math.min(MORPH_PER - 1, i + 2)];
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += " C " + f(c1x) + " " + f(c1y) + " " + f(c2x) + " " + f(c2y) + " " + f(p2[0]) + " " + f(p2[1]);
      }
    }
    return d;
  }

  let cfg = null;
  let cache = null;
  let weather = null;
  let hostTheme = "dark";
  // 鼠标停在栅栏内时，悬浮透明度变化会让宿主重算明暗并补发 theme 事件。
  // 这类瞬时翻转不该和悬浮过渡抢第一帧（颜色会从默认亮色起步，看起来像闪一下），
  // 先只记下值，等指针离开再按真实 theme 落位。
  let pointerInsideStage = false;
  // 宿主可能在 pointerenter 之前先投递 theme；延后一帧再决定是否淡入淡出，
  // 让 pointerenter/:hover 有机会表明这是悬浮中间态，而不是一次真实主题切换。
  let pendingThemeVisual = null;
  let themeFadeTimer = null;
  let themeFadeArmedAt = 0;
  // 壁纸取色探针：同一张图只发一次探针，避免 applyLook()/复核反复重入时堆积 Image 对象。
  let probeSrc = "";
  let probeOk = false;
  let probeTimer = null;
  // 支持 @property 时让子元素继承逐帧插值的变量；老 WebView 才用直接属性过渡兜底。
  if (!(typeof CSS !== "undefined" && typeof CSS.registerProperty === "function")) {
    document.body.classList.add("no-registered-props");
  }
  let builtKey = "";
  let digitSlots = [];
  let motionStamp = null; // 上次应用过的「动效 + 数字样式」，用于设置变更时立即重放
  let fxTimer = null; // 「随机换色」每 2.2 秒小步移一次色相；其它动效是纯 CSS，不占定时器
  let fxHue = 0;

  // —— 配置读写 ——
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), cfg);
  const set = (path, value) => {
    const keys = path.split(".");
    let o = cfg;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
    o[keys[keys.length - 1]] = value;
  };
  const save = () => window.PecoStore.save(cfg);

  // 解析字符串配置「显示内容」，支持：显示秒=0/1; 时段=0/1/2/3; 年份=0/1; 月日=0/1; 星期=0/1; 农历=0/1; 节气=0/1; 天气=0/1; 温度=0/1; 高低温=0/1; 城市=0/1; 体感=0/1; 湿度空气=0/1
  const SPEC_ALIASES = {
    "显示秒": "seconds", "是否显示秒": "seconds", "秒": "seconds", "seconds": "seconds", "sec": "seconds",
    "时段": "period", "时段显示样式": "period", "时段样式": "period", "period": "period",
    "年份": "year", "年": "year", "year": "year",
    "月日": "date", "日期": "date", "date": "date",
    "星期": "weekday", "周几": "weekday", "weekday": "weekday",
    "农历": "lunar", "lunar": "lunar",
    "节气": "terms", "terms": "terms",
    "天气": "cond", "天气状况": "cond", "weather": "cond", "cond": "cond",
    "温度": "temp", "temp": "temp",
    "高低温": "range", "温度范围": "range", "range": "range",
    "城市": "city", "city": "city",
    "体感": "feels", "feels": "feels",
    "湿度空气": "humid", "湿度": "humid", "空气": "humid", "humid": "humid", "aqi": "humid",
  };

  // 显示内容只认 displaySpec（宿主面板唯一来源）；未列出的项保持默认「开」。
  // 旧 levels / show.* / wx.* 配置已在 store 加载时折算成 displaySpec，这里不再兜旧逻辑。
  function levels() {
    const out = {
      seconds: true,
      period: 2,
      year: true,
      date: true,
      weekday: true,
      lunar: true,
      terms: true,
      cond: true,
      temp: true,
      range: true,
      city: true,
      feels: true,
      humid: true,
      style: cfg.style || "flip",
    };
    const raw = typeof cfg.displaySpec === "string" ? cfg.displaySpec.trim() : "";
    let wxMasterOff = false;
    if (raw) {
      const pairs = raw.split(/[;；]/);
      for (const pair of pairs) {
        const idx = pair.search(/[=＝]/);
        if (idx < 0) continue;
        const k = pair.slice(0, idx).trim().toLowerCase();
        const v = Number(pair.slice(idx + 1).trim());
        const key = SPEC_ALIASES[k];
        if (!key || !Number.isFinite(v)) continue;
        if (key === "period") out.period = Math.max(0, Math.min(3, Math.round(v)));
        else {
          out[key] = v > 0;
          // 「天气=0」作为总开关一并关闭整行天气，不受后续子项顺序覆盖；
          // 若只想隐藏天气现象文字请用「天气状况=0」。
          if ((k === "天气" || k === "weather") && v <= 0) wxMasterOff = true;
        }
      }
    }
    if (wxMasterOff) {
      out.cond = out.temp = out.range = out.city = out.feels = out.humid = false;
    }
    out.showDate = out.date || out.year || out.weekday || out.lunar || out.terms;
    out.showWx = out.cond || out.temp || out.range || out.city || out.feels || out.humid;
    // 「信息排版」的总开关：这里覆盖 displaySpec 的细分，关掉就整块不显示。
    const spec = parseInfo();
    if (!spec.date) {
      out.date = out.year = out.weekday = out.lunar = out.terms = false;
      out.showDate = false;
    }
    if (!spec.wx) {
      out.cond = out.temp = out.range = out.city = out.feels = out.humid = false;
      out.showWx = false;
    }
    return out;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hslToRgb(h, s, l) {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [
      Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
      Math.round(hue2rgb(p, q, h) * 255),
      Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
    ];
  }

  // 解析「采色微调」参数：色相偏移(0~180)、饱和度(0~100)、亮度(15~90)、融合度(0~100)
  function parseToneSpec() {
    const out = { hueShift: 45, sat: 55, lum: 64, mix: 65, plateTone: "auto" };
    const raw = cfg && cfg.look && typeof cfg.look.toneSpec === "string" ? cfg.look.toneSpec.trim() : "";
    if (!raw) return out;
    const aliases = {
      "色相偏移": "hueShift", "色相": "hueShift", "hueshift": "hueShift", "hue": "hueShift",
      "饱和度": "sat", "sat": "sat",
      "亮度": "lum", "明度": "lum", "lum": "lum",
      "融合度": "mix", "融合": "mix", "mix": "mix",
    };
    // 材质取色写在同一个 text 设置里（宿主最多 20 项，不能再加独立设置项）：
    // auto 有壁纸取壁纸主色否则取主题色 / wallpaper 始终取壁纸 / theme 始终取主题。
    const toneChoices = {
      "自动": "auto", "auto": "auto",
      "壁纸": "wallpaper", "wallpaper": "wallpaper",
      "主题": "theme", "theme": "theme",
    };
    for (const pair of raw.split(/[;；,，]/)) {
      const idx = pair.search(/[=＝:：]/);
      if (idx < 0) continue;
      const k = pair.slice(0, idx).trim().toLowerCase();
      const valText = pair.slice(idx + 1).trim().toLowerCase();
      if (k === "材质取色" || k === "platetone") {
        out.plateTone = toneChoices[valText] || "auto";
        continue;
      }
      const v = Number(valText);
      const key = aliases[k];
      if (!key || !Number.isFinite(v)) continue;
      if (key === "hueShift") out.hueShift = Math.max(0, Math.min(180, v));
      else if (key === "lum") out.lum = Math.max(15, Math.min(90, v));
      else out[key] = Math.max(0, Math.min(100, v));
    }
    return out;
  }

  // 文字色固定自动跟随宿主；有插件壁纸时，按壁纸采样亮度与宿主桌面壁纸的叠加结果共同判定亮/暗，
  // 并提取壁纸中色彩最重/最鲜艳的颜色作为时间主色调，同时联动全部色彩动效。
  let sampleCanvas = null;
  function sampleImageProfile(img) {
    try {
      const size = 24;
      if (!sampleCanvas) {
        sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = size;
        sampleCanvas.height = size;
      }
      const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(2, 2, 20, 20).data;
      let lumSum = 0;
      const count = data.length / 4;
      let bestScore = 0;
      let peakR = 0, peakG = 0, peakB = 0;
      const pixels = [];
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        lumSum += lum;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const d = max - min;
        if (d < 20 || lum < 0.08 || lum > 0.94) continue;
        const sat = d / max;
        const score = d * (0.35 + 0.65 * sat);
        pixels.push({ r, g, b, score });
        if (score > bestScore) {
          bestScore = score;
          peakR = r;
          peakG = g;
          peakB = b;
        }
      }
      if (bestScore > 24 && pixels.length > 0) {
        let sr = 0, sg = 0, sb = 0, sw = 0;
        for (const p of pixels) {
          const dist = Math.abs(p.r - peakR) + Math.abs(p.g - peakG) + Math.abs(p.b - peakB);
          if (dist <= 72) {
            sr += p.r * p.score;
            sg += p.g * p.score;
            sb += p.b * p.score;
            sw += p.score;
          }
        }
        const [h, s, l] = rgbToHsl(Math.round(sr / sw), Math.round(sg / sw), Math.round(sb / sw));
        return { lum: count > 0 ? lumSum / count : null, hsl: [h, s, l] };
      }
      return { lum: count > 0 ? lumSum / count : null, hsl: null };
    } catch (e) {
      return null;
    }
  }

  function effectiveTheme() {
    if (!cfg || !cfg.wallpaper || cfg.noWallpaper) return hostTheme;
    const L = cfg.look || {};
    const overallPct = Math.max(0, Math.min(100, Math.round(Number(L.widgetAlpha === undefined ? 100 : L.widgetAlpha) || 0)));
    const wallpaperPct = Math.max(0, Math.min(100, Math.round(Number(L.wallpaperAlpha === undefined ? 100 : L.wallpaperAlpha) || 0)));
    const wpAlpha = (overallPct / 100) * (wallpaperPct / 100);
    // 插件壁纸可见时，明暗只由插件自己的壁纸决定。宿主在动态壁纸下会把「静止透明」
    // 的栅栏当成桌面图标来采样，用它采样到的桌面亮度翻转插件主题；但这里实际画的是
    // 插件自己的壁纸与 blend 底板，跟着宿主翻就会出现亮底暗字的白雾，悬浮又翻回去。
    // 壁纸完全不可见时才回退到宿主主题（无壁纸模式 / 壁纸透明度 0）。
    if (wpAlpha <= 0.02) return hostTheme;
    // 取色失败也保持自身壁纸的判定：用上次成功值，从未成功过就冻结在当前判定上。
    // 只有真正没有壁纸时上面才回退宿主，绝不让宿主的 theme 在采样空窗期翻白底板。
    const lum = wpLuminance !== null ? wpLuminance : lastWpLuminance;
    const eff = lum !== null ? (lum > 0.58 ? "light" : "dark") : (lastWpTheme || "dark");
    lastWpTheme = eff;
    return eff;
  }

  function targetFg() {
    return effectiveTheme() === "dark" ? "#ffffff" : "#0e1014";
  }

  function luminanceOfHex(value) {
    let hex = String(value || "").replace("#", "");
    if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
    if (!/^[0-9a-f]{6}$/i.test(hex)) return 1;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  // 只在宿主壁纸判定真的翻转时挂上过渡类。先加类、强制在旧颜色上完成一次样式计算，
  // 再让 applyLook() 改 data-host/data-fg，浏览器才会从旧色插值到新色。
  function armThemeFade() {
    const body = document.body;
    body.classList.add("theme-transition");
    void body.offsetWidth;
    themeFadeArmedAt = Date.now();
    if (themeFadeTimer) clearTimeout(themeFadeTimer);
    themeFadeTimer = setTimeout(() => {
      body.classList.remove("theme-transition");
      themeFadeTimer = null;
      themeFadeArmedAt = 0;
    }, 720);
  }

  // 过渡类不该长期挂着：窗口被遮挡/最小化时 WebView 可能不产生帧，
  // CSS transition 会停在起点值上，颜色就一直停在旧色；等鼠标移上去重新出帧才「突然变色」。
  // 720ms 的 setTimeout 在被节流时也会迟到，所以这里用时间戳独立判断，超时直接摘类落位。
  function disarmThemeFadeIfStuck() {
    const body = document.body;
    if (!body.classList.contains("theme-transition")) {
      themeFadeArmedAt = 0;
      return false;
    }
    // armedAt 为 0 说明这个类不是 armThemeFade() 挂的（定时器已正常收尾过一轮）。
    // 无论如何，长期挂着的过渡类都只会让颜色停在旧值，摘掉是安全的。
    if (themeFadeArmedAt && Date.now() - themeFadeArmedAt < 1400) return false;
    body.classList.remove("theme-transition");
    if (themeFadeTimer) {
      clearTimeout(themeFadeTimer);
      themeFadeTimer = null;
    }
    themeFadeArmedAt = 0;
    return true;
  }

  // 宿主给的是「这个栅栏该画亮字还是暗字」：dark=亮字，light=暗字。
  // 双显示器时每个栅栏各自算自己的颜色；页面侧除 pf.theme 事件外，
  // 再监听 WebView2 profile 的 color-scheme 变化，避免事件早于页面就绪而漏掉。
  function syncHostTheme() {
    const prev = hostTheme;
    const fromPf = pf && typeof pf.theme === "string" ? (pf.theme === "dark" ? "dark" : "light") : null;
    const fromScheme = window.matchMedia
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : null;
    // 宿主侧 web_plugin.rs::set_theme 已同步更新注入的初始 pf.theme，
    // 因此 pf.theme 始终是该栅栏的权威明暗判定；仅当 pf.theme 缺失时才回退到 prefers-color-scheme。
    hostTheme = fromPf || fromScheme || hostTheme;
    return hostTheme !== prev;
  }

  // —— 外观 ——
  // 只写颜色相关的 dataset 与 CSS 变量。不碰壁纸（applyWallpaper 会推进解码纪元并重新 decode）、
  // 不碰 fit()、不重启色彩动效定时器 —— 因此可以被周期性复核安全地高频调用。
  function applyColors() {
    const L = cfg.look;
    const body = document.body;
    const effTheme = effectiveTheme();
    body.dataset.theme = "host"; // 配色方案已删除：永远走宿主的明暗语义
    body.dataset.host = effTheme;
    // 文字色结合壁纸与宿主桌面叠加亮度自动判定：dark = 亮字，light = 暗字。
    body.dataset.fg = effTheme === "dark" ? "light" : "dark";
    const tone = L.textTone || "vivid";
    body.dataset.texttone = tone;
    const vivid = tone === "vivid";
    // 文字主色调（textTone）只作用于文字主色（--fg）与色彩动效基底，不篡改数字样式自身的 --accent 与信息辅色 --fg-dim，
    // 确保切换主色调时不会改变时钟样式原本的风格与配色层次。
    if (cfg.wallpaper && wpHsl && vivid) {
      const ts = parseToneSpec();
      const [h] = wpHsl;
      const popH = (h + ts.hueShift / 360) % 1;
      const popS = Math.max(0, Math.min(1, ts.sat / 100));
      const popL = effTheme === "dark" ? ts.lum / 100 : Math.max(0.18, Math.min(0.48, 1 - ts.lum / 100));
      const c1 = hslToRgb(popH, popS, popL);
      const h1 = hslToRgb(
        (popH + 0.08) % 1,
        Math.max(0.68, Math.min(1, popS + 0.28)),
        effTheme === "dark" ? Math.min(0.80, Math.max(0.60, popL + 0.10)) : Math.max(0.32, Math.min(0.52, popL - 0.06))
      );
      const h2 = hslToRgb(
        (popH + 0.42) % 1,
        Math.max(0.70, Math.min(1, popS + 0.25)),
        effTheme === "dark" ? 0.68 : 0.42
      );
      const rgb1 = `rgb(${c1[0]}, ${c1[1]}, ${c1[2]})`;
      const hiRgb1 = `rgb(${h1[0]}, ${h1[1]}, ${h1[2]})`;
      const hiRgb2 = `rgb(${h2[0]}, ${h2[1]}, ${h2[2]})`;
      const baseNeutral = effTheme === "dark" ? "#ffffff" : "#0e1014";
      const toneFg = `color-mix(in srgb, ${rgb1} ${ts.mix}%, ${baseNeutral})`;
      body.style.removeProperty("--accent-base");
      body.style.removeProperty("--accent");
      body.style.removeProperty("--fg-dim");
      body.style.setProperty("--fg", toneFg);
      body.style.setProperty("--fx-base", toneFg);
      body.style.setProperty("--fx-hi", hiRgb1);
      body.style.setProperty("--fx-hi-2", hiRgb2);
    }
    // 壁纸融合渐变专用：直接取壁纸主色（不受 textTone / hueShift 影响），
    // 没壁纸或壁纸是灰阶时写入 0 标记，CSS 回退到 --fx-hi，保持可读。
    if (cfg.wallpaper && wpHsl) {
      const [wh, ws] = wpHsl;
      const wall1 = hslToRgb(wh, Math.max(0.5, Math.min(1, ws)), 0.62);
      const wall2 = hslToRgb((wh + 0.5) % 1, Math.max(0.5, Math.min(1, ws)), 0.62);
      body.style.setProperty("--wall-h", String(Math.round(wh * 360)));
      body.style.setProperty("--wall-1", `rgb(${wall1[0]}, ${wall1[1]}, ${wall1[2]})`);
      body.style.setProperty("--wall-2", `rgb(${wall2[0]}, ${wall2[1]}, ${wall2[2]})`);
    } else {
      body.style.removeProperty("--wall-h");
      body.style.removeProperty("--wall-1");
      body.style.removeProperty("--wall-2");
    }
    if (!cfg.wallpaper || !wpHsl || !vivid) {
      body.style.removeProperty("--accent-base");
      body.style.removeProperty("--accent");
      body.style.removeProperty("--fg");
      body.style.removeProperty("--fg-dim");
      body.style.removeProperty("--fx-base");
      body.style.removeProperty("--fx-hi");
      body.style.removeProperty("--fx-hi-2");
    }
    body.dataset.lum = luminanceOfHex(targetFg()) > 0.55 ? "light" : "dark";
    body.dataset.uitheme = (cfg && ["auto", "light", "dark"].includes(cfg.uiTheme)) ? cfg.uiTheme : "auto";
    return effTheme;
  }

  // 周期性颜色一致性复核（每秒一次，零成本比对，不一致才写）。
  //
  // 为什么必须有：pf.theme 是宿主注入的 live getter，读一次就能拿到该栅栏当前真实的明暗判定；
  // 但宿主 web_plugin.rs::set_theme 在「值没变」时会提前 return 不发事件，event() 在 live 为 None 时
  // 也会静默丢弃。两者叠加会让页面永久错过一次主题变化 —— 颜色于是停在旧值上，
  // 直到 focus / visibilitychange / show 触发 applyLook() 才被救回来，
  // 观感正是「时间颜色一直不变，鼠标移上去或点一下才突然变色」。
  //
  // 这里只走 applyColors()：不推进壁纸解码纪元、不重启色彩动效定时器、不重排，
  // 所以即使每秒调用也不会打断壁纸切换动画或让「随机换色」加速。
  function reconcileLook() {
    if (!cfg) return false;
    const body = document.body;
    // 先处理「过渡类卡住」：摘类后颜色会直接落位，不需要重写任何变量。
    const unstuck = disarmThemeFadeIfStuck();
    // 同时收尾早已到时却没 painted 的壁纸切换，避免下一次出帧时先露出旧图切片。
    const wallpaperUnstuck = finishStaleWallpaperFx();
    // 悬浮期间宿主因底板透明度变化补发的 theme 是中间态：只更新权威值，不改画面。
    // 否则 pointerenter 时这里会把亮色底板直接写进去，悬浮第一帧就是一片白。
    if (pointerInsideStage || stage.matches(":hover")) {
      syncHostTheme();
      return unstuck || wallpaperUnstuck;
    }
    const themeChanged = syncHostTheme();
    const eff = effectiveTheme();
    const stale =
      body.dataset.theme !== "host" ||
      body.dataset.host !== eff ||
      body.dataset.fg !== (eff === "dark" ? "light" : "dark") ||
      body.dataset.lum !== (luminanceOfHex(targetFg()) > 0.55 ? "light" : "dark");
    if (!themeChanged && !stale) return unstuck || wallpaperUnstuck;
    if (themeChanged) {
      armThemeFade();
    } else {
      // 本来就该是这个颜色：不要再多插值一次，直接落位。
      body.classList.remove("theme-transition");
      if (themeFadeTimer) {
        clearTimeout(themeFadeTimer);
        themeFadeTimer = null;
      }
    }
    applyColors();
    return true;
  }

  function applyLook(skipFit) {
    const L = cfg.look;
    const body = document.body;
    const hasPlate = ["glass", "liquid", "blend", "obsidian", "aurora", "porcelain", "metal", "fabric", "neon"].includes(L.background);
    const lv = levels();
    body.dataset.colorfx = L.colorFx || "static";
    applyColors();
    body.dataset.font = L.font;
    body.dataset.bg = L.background;
    // 材质取色源：auto = 有壁纸时跟壁纸主色，否则跟主题强调色；
    // 可在「采色微调」里追加 `材质取色=壁纸|主题|自动` 覆盖。
    body.dataset.platetone = parseToneSpec().plateTone || "auto";
    body.dataset.timesize = String(cfg.timeSize == null ? 100 : cfg.timeSize);
    const platePct = Math.max(0, Math.min(100, Math.round(Number(L.plateAlpha) || 0)));
    const plateK = platePct / 100;
    const wpPct = Math.max(0, Math.min(100, Math.round(Number(L.wallpaperAlpha === undefined ? 100 : L.wallpaperAlpha) || 0)));
    const bgPct = Math.max(0, Math.min(100, Math.round(Number(L.widgetAlpha === undefined ? 100 : L.widgetAlpha) || 0)));
    // 三层各自独立、逐层相乘：
    //   --bg-alpha      整体，作用于壁纸与材质共同的父层 .bg-layer
    //   --wp-opacity    壁纸自身，作用于 .wallpaper（含换图动画层）
    //   --plate-opacity 材质自身，作用于盖在壁纸上的 .plate
    // 只淡出文字背后的背景，时间与文字始终保持 100% 不透明。
    stage.style.removeProperty("opacity");
    body.style.setProperty("--bg-alpha", String(bgPct / 100));
    body.style.setProperty("--wp-opacity", String(wpPct / 100));
    body.style.setProperty("--plate-opacity", String(plateK));
    body.style.setProperty("--plate-k", String(plateK));
    // 液态玻璃的边缘折射强度跟随材质浓度：0 = 完全不折射，也无需创建滤镜。
    if (L.background === "liquid") syncLiquidRefract(plateK);
    // --plate-alpha / --plate-pct 仍表示材质浓度（百分比），供各材质的 color-mix 用。
    body.style.setProperty("--plate-pct", platePct + "%");
    body.style.setProperty("--plate-alpha", platePct + "%");
    // 悬浮过渡时长（毫秒）：0 = 即时。CSS 用它做 .bg-layer / .wallpaper / .plate 的 opacity 过渡。
    const hoverMs = Math.max(0, Math.min(2000, Math.round(Number(cfg.hoverMs) || 0)));
    body.style.setProperty("--hover-ms", hoverMs + "ms");
    // 悬停时的三组透明度（材质2 / 壁纸2 / 整体2），由设置页「背景透明度」的 7 个参数提供。
    const hPlate = Math.max(0, Math.min(100, Math.round(Number(cfg.hoverPlate === undefined ? 100 : cfg.hoverPlate) || 0)));
    const hWp = Math.max(0, Math.min(100, Math.round(Number(cfg.hoverWallpaper === undefined ? 100 : cfg.hoverWallpaper) || 0)));
    const hOverall = Math.max(0, Math.min(100, Math.round(Number(cfg.hoverOverall === undefined ? 100 : cfg.hoverOverall) || 0)));
    body.style.setProperty("--hover-plate-opacity", String(hPlate / 100));
    body.style.setProperty("--hover-wp-opacity", String(hWp / 100));
    body.style.setProperty("--hover-bg-alpha", String(hOverall / 100));
    // 只有悬停值真的不同于常态的层，才参与悬停过渡（避免无变化的层也被提升为合成层重绘）。
    body.dataset.hoverplate = hPlate !== platePct ? "1" : "0";
    body.dataset.hoverwp = hWp !== wpPct ? "1" : "0";
    body.dataset.hoverbg = hOverall !== bgPct ? "1" : "0";
    stage.style.setProperty("--plate-pct", platePct + "%");
    body.dataset.plate = platePct === 0 ? "0" : "on";
    // 圆角同时写到 body，保证设置页/日历/天气弹窗与底板圆角保持完全一致。
    const radiusVal = (L.cornerRadius || "8") + "px";
    body.style.setProperty("--plugin-radius", radiusVal);
    stage.style.setProperty("--plugin-radius", radiusVal);
    // 内容边距：像素值，四边同值，不随字号缩放。默认 0 —— 组件里的空白完全由用户自己留。
    const padPx = Math.max(0, Math.min(400, Math.round(Number(L.pad) || 0)));
    stage.style.setProperty("--pad-x", padPx + "px");
    stage.style.setProperty("--pad-y", padPx + "px");
    // 悬浮/主题事件会重入 applyLook。若上一轮切换早已到时却因不出帧仍留着切片，
    // 先固化到目标图，避免在这一帧看到旧图切片、再闪到新图。
    finishStaleWallpaperFx();
    applyWallpaper(false);
    // 填充方式立即生效：动画播放期间不改写全局 wpfit，等固化到新图时再切换，避免半途跳比例。
    if (!wpFxWrap) {
      body.dataset.wpfit = L.wallpaperFit && L.wallpaperFit !== "auto" ? L.wallpaperFit : "cover";
      updateWallpaperFit();
    }
    body.dataset.style = lv.style;
    // 信息排版综合规格 → dataset，CSS 按这些属性组合出行数/整体布局/顺序/徽章/语言。
    const il = parseInfo();
    body.dataset.lang = activeLang();
    body.dataset.inforows = String(il.rows);
    body.dataset.infopos = String(il.side);
    body.dataset.infoorder = String(il.order);
    body.dataset.infobadge = il.badge ? "1" : "0";
    body.dataset.infolayout = "custom";
    body.classList.toggle("nobg", !hasPlate);
    body.dataset.shadow = String(L.shadow);
    const calTip = activeLang() === "en" ? "Click to open calendar" : "点击打开日历";
    [dateEl, weekdayEl, lunarEl, periodEl].forEach((el) => { if (el) el.title = calTip; });
    if (weatherEl) weatherEl.title = activeLang() === "en" ? "Click to open weather" : "点击打开天气详情";
    syncHoverOpaque();
    syncColorFx();
    if (skipFit !== true) fit();
  }

  // 仅「随机换色」需要 JS 定时写 --fx-hue；其它 11 种色彩动效都是纯 CSS。
  // 渐变本体以不透明的宿主前景色为底（见 CSS），换的只是叠加的强调色相，
  // 不会把字擦透明，也不会出现呼吸渐隐。
  function syncColorFx() {
    if (fxTimer) {
      clearInterval(fxTimer);
      fxTimer = null;
    }
    // 扫光类要重新量一次整行几何：从 static/其它动效切过来时还没有 --fx-span。
    syncFxGeometry();
    const kind = cfg && cfg.look && cfg.look.colorFx;
    if (kind !== "random") {
      stage.style.removeProperty("--fx-hue");
      return;
    }
    // 相邻两次色相只差 35°~95°，配合 CSS 里 --fx-hue 的 1.8s 过渡：
    // 看起来是在缓慢换色，而不是整块字突然跳到另一个颜色。
    const step = () => {
      const delta = 35 + Math.floor(Math.random() * 61);
      fxHue += Math.random() < 0.5 ? -delta : delta;
      stage.style.setProperty("--fx-hue", fxHue + "deg");
    };
    step();
    fxTimer = setInterval(step, 2200);
  }

  // 扫光类动效必须按「整行时间」一条色带流动，而不是每个小点/每个字各自扫一遍。
  // CSS 无法让子元素的 background-size 参考父元素，这里把整行宽度与每个画字元素的
  // 横向偏移写成 CSS 变量：所有元素共用同一条 2×行宽的渐变，公用同一个 --fx-shift 时间轴。
  const FX_SWEEP_KINDS = ["flow", "aurora", "metallic", "rainbowwave", "rgbwave", "wallblend"];
  const FX_GLYPH_SEL = [
    ".fx-text-overlay", ".flip-text", ".plain-colon",
    // 给所有点/段都写偏移，而不只是当前亮起的：数字变化后新亮起的单元不必等下一次几何同步。
    ".dot-digit i", ".dot-colon i", ".seg-digit i", ".seg-colon i",
    ".flip-colon i", ".morph-colon i",
  ].join(",");
  function fxOffsetX(el) {
    let target = el;
    if (el.classList.contains("flip-text")) {
      const tile = el.closest(".flip-tile");
      if (tile) target = tile;
    }
    let x = 0;
    let cur = target;
    while (cur && cur !== timeEl) {
      x += cur.offsetLeft;
      cur = cur.offsetParent;
    }
    if (cur === timeEl) return x;
    const base = timeEl.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    return r.left - base.left;
  }
  function syncFxGeometry() {
    const kind = cfg && cfg.look && cfg.look.colorFx;
    if (!FX_SWEEP_KINDS.includes(kind)) return;
    const bw = timeEl.offsetWidth || timeEl.getBoundingClientRect().width;
    if (!bw) return;
    timeEl.style.setProperty("--fx-span", Math.round(bw * 2) + "px");
    timeEl.querySelectorAll(FX_GLYPH_SEL).forEach((el) => {
      // 翻页钟的隐藏半页（flip-top-old / flip-bottom-new）在空闲时 display:none，
      // 必须按所属 .flip-tile 的布局偏移预先写入 --fx-x，否则翻页瞬间会闪左侧颜色。
      if (!el.classList.contains("flip-text") && !el.offsetWidth && !el.offsetHeight) return;
      el.style.setProperty("--fx-x", Math.round(-fxOffsetX(el)) + "px");
    });
  }

  // —— iOS 26 液态玻璃光学折射：用圆角矩形 SDF 法线贴图驱动 SVG feDisplacementMap ——
  // 中心零畸变（水晶般通透），边缘按透镜曲面折射弯曲背后的壁纸/桌面像素。
  let lgDispNode = null;
  function buildLiquidMapUrl() {
    try {
      const w = 160, h = 80;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return "";
      const img = ctx.createImageData(w, h);
      const d = img.data;
      const rx = 20, ry = 20;
      const bw = w * 0.5 - rx, bh = h * 0.5 - ry;
      const bevel = 18;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const px = x + 0.5 - w * 0.5;
          const py = y + 0.5 - h * 0.5;
          const ax = Math.abs(px) - bw;
          const ay = Math.abs(py) - bh;
          const qx = Math.max(ax, 0);
          const qy = Math.max(ay, 0);
          const qLen = Math.hypot(qx, qy);
          // 距圆角矩形内边界的距离（越靠近边缘越接近 0）
          const sdf = qLen + Math.min(Math.max(ax, ay), 0) - rx;
          const distIn = Math.max(0, -sdf);
          // 中心区做轻微透视放大（凸透镜感），边缘做柔和曲面折射扭曲（避免尖角聚光点）
          let nx = (px / (w * 0.5)) * 0.12;
          let ny = (py / (h * 0.5)) * 0.12;
          let mag = 1;
          if (distIn < bevel) {
            const t = 1 - distIn / bevel;
            const curve = t * t * (3 - 2 * t);
            let ex = 0, ey = 0;
            if (qLen > 0.001) {
              ex = (px >= 0 ? 1 : -1) * (qx / qLen) * 0.72;
              ey = (py >= 0 ? 1 : -1) * (qy / qLen) * 0.72;
            } else if (ax >= ay) {
              ex = px >= 0 ? 1 : -1;
            } else {
              ey = py >= 0 ? 1 : -1;
            }
            nx = nx * (1 - curve) + ex * curve;
            ny = ny * (1 - curve) + ey * curve;
          } else {
            mag = 0.22;
          }
          const idx = (y * w + x) * 4;
          d[idx] = Math.max(0, Math.min(255, Math.round(128 + nx * mag * 127)));
          d[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * mag * 127)));
          d[idx + 2] = 128;
          d[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return c.toDataURL();
    } catch (e) {
      return "";
    }
  }

  function ensureLiquidFilter() {
    if (lgDispNode) return lgDispNode;
    const mapUrl = buildLiquidMapUrl();
    if (!mapUrl) return null;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.id = "peco-lg-svg";
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    const defs = document.createElementNS(SVG_NS, "defs");
    const filter = document.createElementNS(SVG_NS, "filter");
    filter.setAttribute("id", "peco-liquid-refract");
    filter.setAttribute("x", "-10%");
    filter.setAttribute("y", "-10%");
    filter.setAttribute("width", "120%");
    filter.setAttribute("height", "120%");
    filter.setAttribute("color-interpolation-filters", "sRGB");
    const feImg = document.createElementNS(SVG_NS, "feImage");
    feImg.setAttribute("href", mapUrl);
    feImg.setAttribute("preserveAspectRatio", "none");
    feImg.setAttribute("result", "lgMap");
    const disp = document.createElementNS(SVG_NS, "feDisplacementMap");
    disp.setAttribute("in", "SourceGraphic");
    disp.setAttribute("in2", "lgMap");
    disp.setAttribute("scale", "0");
    disp.setAttribute("xChannelSelector", "R");
    disp.setAttribute("yChannelSelector", "G");
    filter.appendChild(feImg);
    filter.appendChild(disp);
    defs.appendChild(filter);
    svg.appendChild(defs);
    document.body.appendChild(svg);
    lgDispNode = disp;
    // CSS 默认指向 index.html 里的静态滤镜作为兜底；动态 SDF 滤镜就绪后改用它。
    stage.style.setProperty("--liquid-filter", "url(#peco-liquid-refract)");
    return lgDispNode;
  }

  function syncLiquidRefract(plateK) {
    if (plateK <= 0 && !lgDispNode) return;
    const disp = ensureLiquidFilter();
    if (disp) disp.setAttribute("scale", (plateK * 42).toFixed(1));
  }

  // 壁纸支持单个图片文件或图片文件夹：文件走 pf.folder.pickFile，文件夹走
  // pf.folder.pick + pf.folder.list；两种选择都会让宿主记住所在目录的读取授权。
  const PIC_EXT = /\.(png|jpe?g|webp)$/i;
  let wallpaperRatio = 0;
  let wpLuminance = null;
  let wpHsl = null;
  // 取色探针失败时保留的上一次成功结果：壁纸存在但暂时取不到色，明暗仍只由自身壁纸决定，
  // 不能回退到宿主主题（Windows 换壁纸/久置后宿主会补发 theme，回退就会把底板翻白）。
  let lastWpLuminance = null;
  let lastWpTheme = null;
  let wallpaperSeq = 0;
  let wallpaperFadeTimer = null;
  // 壁纸预加载：动画层切片必须等图片真正 decode 后再开始播放，
  // 否则 pecofence-plugin:// 从磁盘异步读取时，前几百毫秒切片是空白的，
  // 观感就是「换图直接闪过去、看不到过渡」。
  //
  // 「每次切完自动清缓存」的实现方式：插件没有 API 清浏览器的 HTTP/解码缓存
  // （那属于宿主 WebView2），而且清它只会让加载更慢。真正会导致「没有动效」的
  // 是**插件自己记的「这张图已解码」状态**：长时间闲置后浏览器会回收解码缓存，
  // 记录却还留着，于是 playWallpaperFx 选了一个实际已经空白的切片图。
  // 所以这里用「纪元」管理：每次换图先推进纪元并清掉所有旧记录，切完再清一次，
  // 只有本纪元内真实 load+decode 过的 URL 才被认可，历史状态一律不信任。
  let decodeEpoch = 0;
  // src -> { ok, epoch }
  const decodedState = Object.create(null);
  // src -> { p, epoch }：仅用于同纪元内的并发去重，跨纪元不复用（结果已过期）。
  const pendingDecodes = Object.create(null);
  function pruneDecodedState() {
    for (const k in decodedState) {
      if (decodedState[k].epoch < decodeEpoch) delete decodedState[k];
    }
  }
  // 只有本纪元真实解码成功才算「切片图此刻可用」。
  function isDecodedNow(src) {
    const s = src ? decodedState[src] : null;
    return !!(s && s.epoch === decodeEpoch && s.ok);
  }
  function preloadWallpaperImage(src) {
    if (!src) return Promise.resolve(false);
    const cur = pendingDecodes[src];
    if (cur && cur.epoch === decodeEpoch) return cur.p;
    const epoch = decodeEpoch;
    const p = new Promise((resolve) => {
      let settled = false;
      const done = (ok, ratio) => {
        if (settled) return;
        settled = true;
        // 迟到的旧纪元结果不能覆盖更新的记录。
        const prev = decodedState[src];
        if (!prev || prev.epoch <= epoch) decodedState[src] = { ok: !!ok, epoch, ratio: ratio || 0 };
        const pend = pendingDecodes[src];
        if (pend && pend.p === p) delete pendingDecodes[src];
        resolve(ok);
      };
      const img = new Image();
      img.onload = () => {
        const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
        // decode() 保证像素真正可用；不支持时 onload 已足够。
        if (typeof img.decode === "function") img.decode().then(() => done(true, ratio), () => done(true, ratio));
        else done(true, ratio);
      };
      img.onerror = () => done(false, 0);
      img.src = src;
      // 超时兜底：解码卡住时仍继续换图，避免永久等待。
      setTimeout(() => done(false), 4000);
    });
    pendingDecodes[src] = { p, epoch };
    return p;
  }
  let pickingWallpaper = false;
  let wallpaperUrlPath = "";
  let wallpaperUrl = "";
  let pendingWallpaperPick = false; // 右键菜单点击可能早于配置读取完成
  let pendingFolderPick = false;
  let pendingAddFolder = false;
  let pendingNextWallpaper = false;
  let pendingToggleRotate = false; // 右键「暂停轮播」/「选来源」可能早于配置读取完成
  let pendingToggleNoWallpaper = false; // 右键「无壁纸模式」可能早于配置读取完成
  let pendingToggleHoverOpaque = false; // 右键「悬浮时壁纸不透明」可能早于配置读取完成
  let pendingRemoveSource = null; // 右键「来源管理」移除来源可能早于配置读取完成
  let pendingMoveSource = null; // 右键「排序」可能早于配置读取完成
  let pendingSetOrder = null; // 右键「顺序切换」可能早于配置读取完成
  let pendingSetShadow = null; // 右键「阴影」选择可能早于配置读取完成
  let pendingSelectSource = null;
  let folderImages = []; // 当前文件夹里的图片，按文件名排序
  let wallpaperDenied = []; // 宿主拒绝访问的来源（手填路径未授权），只用于提示用户重新选一次
  let sourceCounts = []; // 每个来源枚举到的图片数（-1=未枚举），右键管理页显示用
  let imageSourceIdx = []; // 每张图来自哪个来源（folderImages 的下标对应），菜单显示当前来源用
  let folderIndex = 0;
  let rotateTimer = null;
  let rotateSec = 0;

  // 插件是否在显示状态：宿主 hide 时停掉所有动画与昂贵的定时器，show 时恢复。
  // AGENTS.md section 5：隐藏/收起的栅栏应停止动画与定时器，避免静止时持续耗电。
  let pluginShown = true;

  // 静默态（occluded）：停掉纯视觉开销，但时钟 tick 照常走、时间始终准确——
  // 所以用户切回来时 display 已是真值，没有任何一位需要「补跳」。
  // 省掉的是纯视觉开销：跳字 rAF、镂空重绘、色相定时器、壁纸轮播、天气轮询。
  //
  // 双重适配：静默态由两个信号源按 OR 合并，任一为真即进入：
  // - hostOccluded：新宿主发来的 occluded 事件，能精确识别「栅栏被最大化窗口盖住」；
  // - localHidden ：页面自身的可见性信号（visibilitychange / pagehide），所有宿主都有。
  // 新宿主两条都生效 → 覆盖更全、更省电；旧宿主没有 occluded 事件，靠 localHidden
  // 兜底，切桌面/最小化/页面隐藏时照样省电，时钟与全部功能始终正常。
  let hostOccluded = false;
  let localHidden = false;
  let occluded = false;

  // ===== 壁纸切换动效引擎 =====
  // 依据 PersonalSlideshow 源码分析：40 种切换归约为 4 类遮罩原语
  // （透明度 / 矩形 / 椭圆 / 网格），差别只在形状、数量、起始尺寸与时序错位。
  // 每格用 element.animate 做 clip-path / opacity 动画，时长 = duration*(ep-sp)，
  // 延迟 = duration*sp（时序公式 timingsFactor=3 来自原版 fromGrid）。
  const WP_FX_EASES = {
    "ease-in-out": "ease-in-out",
    "ease-in": "cubic-bezier(0.5, 0, 1, 0.5)",
    "ease-out": "cubic-bezier(0, 0.5, 0.5, 1)",
    "linear": "linear",
    "bounce": "cubic-bezier(.5, 1.75, .5, -0.75)",
  };
  // 40 种预设：k=原语，gx/gy=网格，p=时序图案，e=椭圆遮罩，f=逐格透明度，a=收拢锚点。
  const WP_FX_PRESETS = [
    { k: "rect", p: "center" },                    // 0 居中方框
    { k: "rect", p: "left" },                      // 1 左右滑入
    { k: "rect", p: "top" },                       // 2 上下滑入
    { k: "grid", gx: 4, gy: 4, p: "row" },         // 3 方格网格
    { k: "grid", gx: 1, gy: 8, p: "row" },         // 4 竖向百叶（横条）
    { k: "grid", gx: 8, gy: 1, p: "row" },         // 5 横向百叶（竖条）
    { k: "ellipse" },                              // 6 居中椭圆
    { k: "grid", gx: 4, gy: 4, p: "row", e: true },// 7 椭圆网格
    { k: "grid", gx: 1, gy: 2, p: "gateX" },       // 8 横门（两端向中间）
    { k: "grid", gx: 2, gy: 1, p: "gateY" },       // 9 竖门
    { k: "grid", gx: 1, gy: 2, p: "doorX" },       // 10 横向对开门（中间向两端）
    { k: "grid", gx: 2, gy: 1, p: "doorY" },       // 11 纵向对开门
    { k: "grid", gx: 4, gy: 4, p: "random" },      // 12 方格随机
    { k: "grid", gx: 4, gy: 4, p: "random", e: true }, // 13 椭圆随机网格
    { k: "grid", gx: 1, gy: 6, p: "row" },         // 14 横条
    { k: "grid", gx: 6, gy: 1, p: "row" },         // 15 竖条
    { k: "opacity" },                              // 16 淡入淡出
    { k: "grid", gx: 3, gy: 3, p: "random", e: true }, // 17 椭圆随机
    { k: "grid", gx: 4, gy: 4, p: "random", f: true }, // 18 淡入方格随机
    { k: "grid", gx: 6, gy: 1, p: "random", f: true }, // 19 淡入竖条随机
    { k: "grid", gx: 6, gy: 1, p: "row", f: true },    // 20 淡入竖条
    { k: "grid", gx: 1, gy: 6, p: "random", f: true }, // 21 淡入横条随机
    { k: "grid", gx: 1, gy: 6, p: "row", f: true },    // 22 淡入横条
    { k: "grid", gx: 4, gy: 4, p: "diagonal", f: true }, // 23 淡入对角网格
    { k: "grid", gx: 1, gy: 6, p: "stack" },        // 24 横条堆叠
    { k: "grid", gx: 6, gy: 1, p: "stack" },        // 25 竖条堆叠
    { k: "grid", gx: 4, gy: 2, p: "stack" },        // 26 横块堆叠
    { k: "grid", gx: 2, gy: 4, p: "stack" },        // 27 竖块堆叠
    { k: "grid", gx: 5, gy: 5, p: "row" },          // 28 网格-方
    { k: "grid", gx: 6, gy: 6, p: "diamond" },      // 29 网格-菱形
    { k: "grid", gx: 6, gy: 6, p: "diagonal" },     // 30 网格-对角
    { k: "grid", gx: 6, gy: 6, p: "cross" },        // 31 网格-对角交叉
    { k: "grid", gx: 8, gy: 8, p: "spiral" },       // 32 网格-外向内螺旋
    { k: "grid", gx: 9, gy: 9, p: "spiralOut" },    // 33 网格-内向外螺旋
    { k: "grid", gx: 8, gy: 1, p: "lines" },        // 34 网格-条纹
    { k: "grid", gx: 6, gy: 6, p: "checkers" },     // 35 网格-棋盘
    { k: "grid", gx: 1, gy: 8, p: "lineAlt" },      // 36 网格-交错线
    { k: "grid", gx: 8, gy: 8, p: "row" },          // 37 网格-方框
    { k: "grid", gx: 6, gy: 6, p: "zigzag" },       // 38 网格-之字
    { k: "grid", gx: 7, gy: 7, p: "plus" },         // 39 网格-加号
  ];
  // 图案 → 每格 order（数值越小越早）。镜像/旋转在 buildFxCells 里随机施加。
  function fxOrder(p, r, c, gx, gy) {
    const cx = (gx - 1) / 2, cy = (gy - 1) / 2;
    switch (p) {
      case "col": return c * gy + r;
      case "diagonal": return (r + c) * 16 + Math.abs(r - c);
      case "diamond": return Math.abs(r - cy) + Math.abs(c - cx);
      case "cross": return Math.min(Math.abs(r - c), Math.abs(r - (gy - 1 - c))) * 16 + r;
      case "spiral": {
        // 连续矩形螺旋（外圈顺时针逐环向内）：0 .. gx*gy-1 唯一无撞车、无环间断层。
        const ring = Math.min(r, c, gy - 1 - r, gx - 1 - c);
        const left = ring, right = gx - 1 - ring, top = ring, bottom = gy - 1 - ring;
        const start = gx * gy - (gx - 2 * ring) * (gy - 2 * ring);
        if (left === right && top === bottom) return start;
        if (r === top && c < right) return start + (c - left);
        if (c === right && r < bottom) return start + (right - left) + (r - top);
        if (r === bottom && c > left) return start + (right - left) + (bottom - top) + (right - c);
        return start + 2 * (right - left) + (bottom - top) + (bottom - r);
      }
      case "spiralOut": {
        // 由中心逆向螺旋展开到外圈，与 #32 明显区分。
        const ring = Math.min(r, c, gy - 1 - r, gx - 1 - c);
        const left = ring, right = gx - 1 - ring, top = ring, bottom = gy - 1 - ring;
        const start = gx * gy - (gx - 2 * ring) * (gy - 2 * ring);
        let idx;
        if (left === right && top === bottom) idx = start;
        else if (r === top && c < right) idx = start + (c - left);
        else if (c === right && r < bottom) idx = start + (right - left) + (r - top);
        else if (r === bottom && c > left) idx = start + (right - left) + (bottom - top) + (right - c);
        else idx = start + 2 * (right - left) + (bottom - top) + (bottom - r);
        return (gx * gy - 1) - idx;
      }
      case "checkers": return ((r + c) % 2) * (gx * gy * 0.6) + (r * gx + c) * 0.4;
      case "zigzag": return r * gx + (r % 2 ? gx - 1 - c : c);
      case "plus": return Math.min(Math.abs(r - cy), Math.abs(c - cx)) * 16 + Math.abs(r - cy) + Math.abs(c - cx);
      case "lines": return c;
      case "lineAlt": return r * gx + (r % 2 ? gx - 1 - c : c);
      case "gateX": return 0;   // 门 / 对开门：两扇必须同时动，不做错峰
      case "gateY": return 0;
      case "doorX": return 0;
      case "doorY": return 0;
      case "random": return Math.random() * 4096;
      case "row":
      case "stack":
      default: return r * gx + c;
    }
  }
  // clip 一律用「组件的实际像素」而不是百分比：百分比在宽扁的小组件上会把正圆拉成椭圆、
  // 把方格拉成长方形（桌面壁纸是近正方形所以看不出来）。这也是原版按宽高比裁剪网格的原因。
  function fxInset(x0, y0, x1, y1, w, h) {
    const v = (n) => Math.max(0, Number(n.toFixed(2)));
    return `inset(${v(y0)}px ${v(w - x1)}px ${v(h - y1)}px ${v(x0)}px)`;
  }
  // 把矩形区域转成 clip-path 起点/终点。start 为收拢态，end 为展开态。
  function fxCellClip(x0, y0, x1, y1, w, h, anchor) {
    const pad = 1; // px 余量，防相邻格之间露白线
    const end = fxInset(x0 - pad, y0 - pad, x1 + pad, y1 + pad, w, h);
    // 起点按锚点收拢：left/right 收成竖线，top/bottom 收成横线，默认收成中心点。
    let sx0 = x0, sx1 = x1, sy0 = y0, sy1 = y1;
    if (anchor === "left") sx1 = x0;
    else if (anchor === "right") sx0 = x1;
    else if (anchor === "top") sy1 = y0;
    else if (anchor === "bottom") sy0 = y1;
    else { sx0 = sx1 = (x0 + x1) / 2; sy0 = sy1 = (y0 + y1) / 2; }
    const start = fxInset(sx0, sy0, sx1, sy1, w, h);
    return { start, end };
  }
  // 用 circle() 保证是正圆；半径按正方形格子的外接圆算，不受组件宽高比拉伸。
  function fxEllipseClip(x0, y0, x1, y1) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const side = Math.min(x1 - x0, y1 - y0);
    const r = side * 0.7072 + 1;
    return {
      start: `circle(0px at ${cx}px ${cy}px)`,
      end: `circle(${Number(r.toFixed(2))}px at ${cx}px ${cy}px)`,
    };
  }
  function buildFxCells(preset, w, h) {
    w = Math.max(1, Number(w) || 1);
    h = Math.max(1, Number(h) || 1);
    if (preset.k === "opacity") return [{ fade: true, sp: 0, ep: 1 }];
    if (preset.k === "rect") {
      const anchor = preset.p === "center" ? null : preset.p;
      return [{ clip: fxCellClip(0, 0, w, h, w, h, anchor), sp: 0, ep: 1 }];
    }
    if (preset.k === "ellipse" && !preset.gx && !preset.gy) {
      // 单个正圆从中心扩散，半径取对角线一半才能盖满整个矩形组件。
      const cx = w / 2, cy = h / 2, r = Math.hypot(w, h) / 2;
      return [{ clip: { start: `circle(0px at ${cx}px ${cy}px)`, end: `circle(${r.toFixed(2)}px at ${cx}px ${cy}px)` }, sp: 0, ep: 1 }];
    }
    // 网格密度策略：
    // - 门/对开门（gate/door）：严格保留预设行列数（1×2 / 2×1），避免宽组件上退化成多列百叶；
    // - 单轴条带/百叶（1×N / N×1）：保留预设条数（最小厚度 16px），避免 8 竖条被拉成 18 条；
    // - 二维网格：按短边排布近似正方形，并限制总格数 ≤ 64，防止小组件上创建上百个整图图层。
    const isGate = preset.p === "gateX" || preset.p === "gateY";
    const isDoor = preset.p === "doorX" || preset.p === "doorY";
    const fixedDir = isGate || isDoor;
    const isLineAlt = preset.p === "lineAlt";
    let gx, gy;
    if (fixedDir) {
      gx = preset.gx || 1;
      gy = preset.gy || 1;
    } else if ((preset.gx || 1) === 1 || (preset.gy || 1) === 1) {
      const wantX = preset.gx || 1, wantY = preset.gy || 1;
      gx = wantX === 1 ? 1 : Math.max(1, Math.min(wantX, Math.floor(w / 16) || 1));
      gy = wantY === 1 ? 1 : Math.max(1, Math.min(wantY, Math.floor(h / 16) || 1));
    } else {
      const MIN_CELL = 34;
      const MAX_CELLS = 64;
      const shortSide = Math.min(w, h);
      const wantLines = Math.max(preset.gx || 1, preset.gy || 1);
      let cell = Math.max(MIN_CELL, shortSide / wantLines);
      gx = Math.max(1, Math.round(w / cell));
      gy = Math.max(1, Math.round(h / cell));
      while (gx * gy > MAX_CELLS && (gx > 2 || gy > 2)) {
        cell *= 1.15;
        gx = Math.max(2, Math.round(w / cell));
        gy = Math.max(2, Math.round(h / cell));
      }
    }
    // 门/对开门与交错线方向是语义的一部分，不做随机镜像/旋转。
    const mirrorX = !fixedDir && !isLineAlt && Math.random() < 0.5;
    const mirrorY = !fixedDir && !isLineAlt && Math.random() < 0.5;
    const rot = !fixedDir && !isLineAlt && gx === gy ? Math.floor(Math.random() * 4) : 0;
    const raw = [];
    for (let r = 0; r < gy; r++) {
      for (let c = 0; c < gx; c++) {
        let tc = c, tr = r, tgx = gx, tgy = gy;
        if (mirrorX) tc = gx - 1 - c;
        if (mirrorY) tr = gy - 1 - r;
        if (rot === 1) {
          const tc0 = tc;
          tc = tgy - 1 - tr;
          tr = tc0;
        } else if (rot === 3) {
          const tc0 = tc;
          tc = tr;
          tr = tgx - 1 - tc0;
        }
        const x0 = tc / tgx * w, x1 = (tc + 1) / tgx * w;
        const y0 = tr / tgy * h, y1 = (tr + 1) / tgy * h;
        let anchor = null;
        if (fixedDir) {
          const vertical = preset.p === "gateX" || preset.p === "doorX";
          const idx = vertical ? tr : tc;
          const n = vertical ? tgy : tgx;
          const firstHalf = idx <= (n - 1) / 2;
          if (vertical) anchor = (isGate ? firstHalf : !firstHalf) ? "top" : "bottom";
          else anchor = (isGate ? firstHalf : !firstHalf) ? "left" : "right";
        } else if (preset.p === "slide" || preset.p === "lines") {
          anchor = "left";
        } else if (preset.p === "stack") {
          // 堆叠预设：沿主轴滑入堆积，与普通居中展开（row）明显区分。
          if (gx === 1) anchor = mirrorY ? "bottom" : "top";
          else if (gy === 1) anchor = mirrorX ? "right" : "left";
          else anchor = gx > gy ? (mirrorX ? "right" : "left") : (mirrorY ? "bottom" : "top");
        } else if (isLineAlt) {
          // 交错线：奇偶行/列反向擦入。
          if (gx === 1) anchor = r % 2 ? "right" : "left";
          else anchor = c % 2 ? "bottom" : "top";
        }
        const clip = preset.e ? fxEllipseClip(x0, y0, x1, y1) : fxCellClip(x0, y0, x1, y1, w, h, anchor);
        raw.push({ clip, order: fxOrder(preset.p, r, c, gx, gy), fade: !!preset.f });
      }
    }
    // 时序：每格动画固定占 55% 总时长，起始延迟分散在前 45%，彼此重叠。
    // 原版按 3/(range+3) 算单格时长，螺旋/棋盘这类大 range 图案会把每格压到十几毫秒，
    // 在时钟小窗上就是几十个小格疯狂乱闪。这里保证每格都有足够的展开时间，整体仍收敛到 duration。
    const orders = raw.map((x) => x.order);
    const min = Math.min.apply(null, orders), max = Math.max.apply(null, orders);
    const range = Math.max(1, max - min);
    const SPREAD = 0.45, CELL = 0.55;
    return raw.map((x) => {
      const sp = Math.min(SPREAD, ((x.order - min) / range) * SPREAD);
      const ep = Math.min(1, sp + CELL);
      return Object.assign({}, x, { sp, ep });
    });
  }
  let wpFxTimer = null;
  // 切换按墙钟时间应结束的时刻。WebView 长时间不出帧时 setTimeout 也会被节流，
  // 单靠定时器清不掉残留的动画切片；用户重新悬浮/聚焦/可见时按这个时刻兜底收尾。
  let wpFxDueAt = 0;
  let wpFxWrap = null;
  let wpFxPendingSrc = "";
  // 正在播放的切换最终要落到哪张图。setWallpaperUrl 必须认得这个目标：
  // 换图后 1~5ms 内 probe.onload → applyLook() → applyWallpaper() 会带着同一个 URL 重入，
  // 「新图展开」分支下此时 --wallpaper-url 还是旧图，旧的判重条件全部落空，
  // 于是 finishWallpaperFx() 把刚开播的动画强行快进成硬切，再拿同一张图对自身重播一次——
  // 视觉上就是完全没有过渡。约一半的切换会撞上这个分支。
  let wpFxTargetSrc = "";
  let wallpaperCurSrc = "";
  // 壁纸层显示/隐藏（无壁纸模式、清空壁纸）的淡入淡出：
  // 以前直接 data-wallpaper 0/1 切 display:none/block，观感是「壁纸瞬间消失/出现」。
  // 现在先通过 --wp-show 过渡 opacity，等淡出结束再真正清 URL 并隐藏。
  const WP_TOGGLE_MS = 420;
  let wpWasHidden = false;
  let wpToggleTimer = null;
  let wpCleanupTimer = null;
  let wpShowSeq = 0;

  function cancelWpTimers() {
    wpShowSeq++;
    if (wpToggleTimer) {
      clearTimeout(wpToggleTimer);
      wpToggleTimer = null;
    }
    if (wpCleanupTimer) {
      clearTimeout(wpCleanupTimer);
      wpCleanupTimer = null;
    }
  }

  function finishWpCleanup(seq) {
    if (seq !== wpShowSeq) return;
    const body = document.body;
    body.classList.remove("wp-toggling");
    body.style.removeProperty("--wp-show");
  }

  // 从显示状态淡出：先保留 URL 与 display，等 opacity 到 0 后再收尾清空。
  function hideWallpaperLayer(clearUrl) {
    const body = document.body;
    if (wpToggleTimer) return; // 淡出已在进行，不重置计时
    if (wallpaperFadeTimer) {
      clearTimeout(wallpaperFadeTimer);
      wallpaperFadeTimer = null;
    }
    finishWallpaperFx();
    wpWasHidden = true;
    const displayed = body.dataset.wallpaper === "1";
    const showVal = body.style.getPropertyValue("--wp-show").trim();
    if (!displayed || showVal === "0") {
      cancelWpTimers();
      stage.style.removeProperty("--wallpaper-url");
      stage.style.removeProperty("--wallpaper-next-url");
      wallpaper.classList.remove("crossfade");
      wallpaperCurSrc = "";
      body.dataset.wallpaper = "0";
      body.classList.remove("wp-toggling");
      body.style.removeProperty("--wp-show");
      if (clearUrl && cfg && cfg.noWallpaper) {
        wallpaperUrlPath = "";
        wallpaperUrl = "";
      }
      return;
    }
    cancelWpTimers();
    const seq = wpShowSeq;
    body.classList.add("wp-toggling");
    body.style.setProperty("--wp-show", "1");
    void wallpaper.offsetWidth;
    body.style.setProperty("--wp-show", "0");
    wpToggleTimer = setTimeout(() => {
      wpToggleTimer = null;
      if (seq !== wpShowSeq) return;
      stage.style.removeProperty("--wallpaper-url");
      stage.style.removeProperty("--wallpaper-next-url");
      wallpaper.classList.remove("crossfade");
      wallpaperCurSrc = "";
      body.dataset.wallpaper = "0";
      body.classList.remove("wp-toggling");
      body.style.removeProperty("--wp-show");
      if (clearUrl && cfg && cfg.noWallpaper) {
        wallpaperUrlPath = "";
        wallpaperUrl = "";
      }
    }, WP_TOGGLE_MS + 60);
  }

  // 从隐藏/淡出状态切回显示：恢复层显示并淡入。
  // 注意：显示中重复调用（applyLook 重入等）不能打断正在进行的淡入。
  function showWallpaperLayer() {
    const body = document.body;
    const withFade = wpWasHidden;
    wpWasHidden = false;
    if (!withFade) {
      body.dataset.wallpaper = "1";
      return;
    }
    const fadingOut = wpToggleTimer !== null;
    cancelWpTimers();
    const seq = wpShowSeq;
    body.dataset.wallpaper = "1";
    if (fadingOut) {
      // 淡出中途切回：保留当前中间值直接反向淡入。
      body.classList.add("wp-toggling");
      body.style.setProperty("--wp-show", "1");
    } else {
      // 已完全隐藏：先以 0 显示并强制一次样式落地，再开启过渡走到 1。
      body.classList.remove("wp-toggling");
      body.style.setProperty("--wp-show", "0");
      void wallpaper.offsetWidth;
      body.classList.add("wp-toggling");
      body.style.setProperty("--wp-show", "1");
    }
    wpCleanupTimer = setTimeout(() => {
      wpCleanupTimer = null;
      finishWpCleanup(seq);
    }, WP_TOGGLE_MS + 80);
  }

  function fxCurrentSpec() {
    const store = typeof window !== "undefined" ? window.PecoStore : null;
    const raw = cfg && cfg.look ? cfg.look.wallpaperFx : "";
    return store && store.parseWallpaperFx ? store.parseWallpaperFx(raw)
      : { fx: "random", ease: "random", duration: 5000 };
  }
  function finishWallpaperFx() {
    if (wpFxTimer) { clearTimeout(wpFxTimer); wpFxTimer = null; }
    wpFxDueAt = 0;
    if (wpFxWrap) {
      // 连击时不能把动画层直接丢掉再硬切 pending 图——那会让画面从中间态瞬间跳到整张图，
      // 看起来就是「闪到下一张」。先把每格动画快进到末态（切片已铺满/已收拢），
      // 此时画面与 pending 图一致，再移除动画层并固化，视觉上完全连续。
      const cells = wpFxWrap.querySelectorAll(".wp-fx-cell, .wp-fx-old");
      for (let i = 0; i < cells.length; i++) {
        const anims = cells[i].getAnimations ? cells[i].getAnimations() : [];
        for (let j = 0; j < anims.length; j++) {
          try { anims[j].finish(); } catch (e) { /* 动画可能已结束 */ }
        }
      }
      wpFxWrap.remove();
      wpFxWrap = null;
    }
    const src = wpFxPendingSrc;
    wpFxPendingSrc = "";
    wpFxTargetSrc = "";
    if (src) commitWallpaper(src);
    // 连击/打断同样算一次切换结束：清掉本轮解码记录，避免下一次误判。
    pruneDecodedState();
    return src;
  }

  // 只有在切换早已到时、却因页面不出帧而仍留着动画切片时才收尾。
  // 正常播放中的切换不动，避免把刚开播的过渡硬切掉。
  function finishStaleWallpaperFx() {
    if (!wpFxWrap || !wpFxDueAt) return false;
    if (performance.now() < wpFxDueAt) return false;
    finishWallpaperFx();
    return true;
  }

  function fxBgCssForFit(fitMode) {
    switch (fitMode) {
      case "contain": return { size: "contain", repeat: "no-repeat" };
      case "stretch": return { size: "100% 100%", repeat: "no-repeat" };
      case "tile": return { size: "auto", repeat: "repeat" };
      case "center": return { size: "auto", repeat: "no-repeat" };
      case "cover":
      default: return { size: "cover", repeat: "no-repeat" };
    }
  }
  function resolveFitForRatio(ratio) {
    const manual = cfg && cfg.look && cfg.look.wallpaperFit;
    if (manual && manual !== "auto") return manual;
    if (!ratio || !stage.clientWidth || !stage.clientHeight) {
      return document.body.dataset.wpfit || "cover";
    }
    const box = stage.clientWidth / stage.clientHeight;
    const gap = Math.max(ratio / box, box / ratio);
    return gap > 1.6 ? "contain" : "cover";
  }

  function playWallpaperFx(oldSrc, newSrc, spec, isPreview) {
    let preset;
    if (spec.fx === "fade") preset = WP_FX_PRESETS[16];
    else if (typeof spec.fx === "number") preset = WP_FX_PRESETS[spec.fx] || WP_FX_PRESETS[0];
    else preset = WP_FX_PRESETS[Math.floor(Math.random() * WP_FX_PRESETS.length)];
    let easeCss = WP_FX_EASES[spec.ease];
    if (!easeCss || spec.ease === "random") {
      const keys = Object.keys(WP_FX_EASES);
      easeCss = WP_FX_EASES[keys[Math.floor(Math.random() * keys.length)]];
    }
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduce ? 1 : spec.duration;
    wpFxDueAt = performance.now() + total + 80;
    const oldReady = isDecodedNow(oldSrc);
    const newReady = isDecodedNow(newSrc);
    const oldRatio = (decodedState[oldSrc] && decodedState[oldSrc].ratio) || wallpaperRatio;
    const newRatio = (decodedState[newSrc] && decodedState[newSrc].ratio) || 0;
    const oldFit = resolveFitForRatio(oldRatio);
    const newFit = resolveFitForRatio(newRatio);
    const samePreview = !!(isPreview && oldSrc && oldSrc === newSrc);
    // 任意一侧为留边模式（contain/center）或两者填充方式不同时，用旧图淡出垫底 + 新图切片展开，
    // 消除横竖图切换时旧图边缘硬留到末尾闪消或新图边缘 t=0 突现的问题。
    const letterboxSwap = samePreview || oldFit === "contain" || oldFit === "center" || newFit === "contain" || newFit === "center" || oldFit !== newFit;
    let dir = letterboxSwap ? 0 : (Math.random() < 0.5 ? 1 : 0);
    if (!letterboxSwap) {
      if (dir === 1 && !oldReady && newReady) dir = 0;
      else if (dir === 0 && !newReady && oldReady) dir = 1;
    }
    const cellSrc = dir ? oldSrc : newSrc;
    const cellBg = fxBgCssForFit(dir ? oldFit : newFit);
    const wrap = document.createElement("div");
    wrap.className = "wp-fx";
    document.body.dataset.wallpaper = "1";
    const cw = wallpaper.clientWidth || stage.clientWidth || wallpaper.getBoundingClientRect().width || 1;
    const ch = wallpaper.clientHeight || stage.clientHeight || wallpaper.getBoundingClientRect().height || 1;
    if (letterboxSwap && oldSrc) {
      const oldBg = fxBgCssForFit(oldFit);
      const oldLayer = document.createElement("div");
      oldLayer.className = "wp-fx-old";
      oldLayer.style.backgroundImage = `url("${oldSrc}")`;
      oldLayer.style.backgroundSize = oldBg.size;
      oldLayer.style.backgroundRepeat = oldBg.repeat;
      if (samePreview) {
        oldLayer.style.filter = "brightness(0.36) saturate(0.55) blur(3px)";
      } else {
        oldLayer.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: Math.max(1, total),
          easing: easeCss,
          fill: "both",
        });
      }
      wrap.appendChild(oldLayer);
    }
    const cells = buildFxCells(preset, cw, ch);
    cells.forEach((cell) => {
      const el = document.createElement("div");
      el.className = "wp-fx-cell";
      el.style.backgroundImage = `url("${cellSrc}")`;
      el.style.backgroundSize = cellBg.size;
      el.style.backgroundRepeat = cellBg.repeat;
      if (cell.fade) el.style.clipPath = cell.clip ? cell.clip.end : "inset(0px 0px 0px 0px)";
      const frames = cell.fade
        ? [{ opacity: dir ? 1 : 0 }, { opacity: dir ? 0 : 1 }]
        : [{ clipPath: dir ? cell.clip.end : cell.clip.start }, { clipPath: dir ? cell.clip.start : cell.clip.end }];
      el.animate(frames, {
        duration: Math.max(1, total * (cell.ep - cell.sp)),
        delay: total * cell.sp,
        easing: easeCss,
        fill: "both",
      });
      wrap.appendChild(el);
    });
    wpFxWrap = wrap;
    wpFxPendingSrc = newSrc;
    wpFxTargetSrc = newSrc;
    wallpaper.insertBefore(wrap, wallpaper.firstChild);
    if (letterboxSwap) stage.style.removeProperty("--wallpaper-url");
    else if (dir) stage.style.setProperty("--wallpaper-url", `url("${newSrc}")`);
    stage.style.removeProperty("--wallpaper-next-url");
    wallpaper.classList.remove("crossfade");
    if (wpFxTimer) clearTimeout(wpFxTimer);
    wpFxTimer = setTimeout(() => {
      wpFxTimer = null;
      wpFxDueAt = 0;
      if (wpFxWrap === wrap) { wpFxWrap = null; wrap.remove(); }
      wpFxPendingSrc = "";
      wpFxTargetSrc = "";
      commitWallpaper(newSrc);
      pruneDecodedState();
    }, total + 80);
  }

  // 淡入结束后把新图固化为主背景，并撤掉淡入层（同时应用目标图的 wpfit）。
  function commitWallpaper(src) {
    wallpaperCurSrc = src;
    if (decodedState[src] && decodedState[src].ratio) wallpaperRatio = decodedState[src].ratio;
    stage.style.setProperty("--wallpaper-url", `url("${src}")`);
    stage.style.removeProperty("--wallpaper-next-url");
    wallpaper.classList.remove("crossfade");
    updateWallpaperFit();
  }

  function setWallpaperUrl(src) {
    const body = document.body;
    if (!src) {
      wallpaperRatio = 0;
      wpLuminance = null;
      wpHsl = null;
      lastWpLuminance = null;
      lastWpTheme = null;
      probeSrc = "";
      probeOk = false;
      if (probeTimer) {
        clearTimeout(probeTimer);
        probeTimer = null;
      }
      if (wallpaperFadeTimer) {
        clearTimeout(wallpaperFadeTimer);
        wallpaperFadeTimer = null;
      }
      // 先淡出，过渡结束后再清 URL 与 data-wallpaper，并立刻同步回宿主明暗文字色。
      hideWallpaperLayer(true);
      if (cfg) {
        armThemeFade();
        applyColors();
      }
      return;
    }
    const next = `url("${src}")`;
    const pending = stage.style.getPropertyValue("--wallpaper-next-url").trim();
    const current = stage.style.getPropertyValue("--wallpaper-url").trim();
    if (!current) {
      // 首次显示：直接铺上，不做过渡。
      if (wallpaperFadeTimer) {
        clearTimeout(wallpaperFadeTimer);
        wallpaperFadeTimer = null;
      }
      commitWallpaper(src);
    } else if (pending === next || current === next || wallpaperCurSrc === src || wpFxTargetSrc === src) {
      // 已经是这张、或正在切换到这张：不改状态、不重置倒计时、不打断正在播放的动画。
      // 改填充方式等设置会重复调用 applyWallpaper()，不能让它再闪一次；
      // 换图后 probe.onload → applyLook() 的重入也必须走这里，否则会把刚开播的动画硬切掉。
    } else if (fxCurrentSpec().fx === "off") {
      // 动效关闭：上一轮若还在过渡先固化，再直接换图。
      finishWallpaperFx();
      commitWallpaper(src);
    } else {
      // 真正换图：若上一次切换还没结束，先把它固化并撤掉动画层，避免中间帧叠加。
      if (wallpaperFadeTimer) { clearTimeout(wallpaperFadeTimer); wallpaperFadeTimer = null; }
      finishWallpaperFx();
      // 兜底：固化后若发现目标其实就是当前图，绝不能再拿同一张图对自身播一遍（等于没有过渡）。
      if (wallpaperCurSrc === src) {
        commitWallpaper(src);
      } else {
        playWallpaperFx(wallpaperCurSrc, src, fxCurrentSpec());
      }
    }
    showWallpaperLayer();
    // 取色探针：onload / onerror / 超时三路必须落到同一个收尾函数上。
    // 旧版只有 onload —— 图片加载失败（或 WebView 既不 load 也不 error）时
    // wpLuminance / wpHsl 永远停在上一张图的旧值，effectiveTheme() 再也不会重新评估，
    // 文字颜色就一直不更新。同一张图只发一次探针（上次失败过的允许重试，
    // 授权/解码可能已经恢复），避免 applyLook()/复核反复重入时堆积 Image 对象。
    if (probeSrc === src && probeOk) return;
    probeSrc = src;
    probeOk = false;
    if (probeTimer) {
      clearTimeout(probeTimer);
      probeTimer = null;
    }
    let settled = false;
    const settle = (ok) => {
      if (settled) return;
      settled = true;
      probeOk = !!ok;
      if (probeTimer) {
        clearTimeout(probeTimer);
        probeTimer = null;
      }
      const prevEff = document.body.dataset.host;
      const prevHsl = wpHsl ? wpHsl.join(",") : "";
      if (ok) {
        wallpaperRatio = probe.naturalWidth / Math.max(1, probe.naturalHeight);
        const prof = sampleImageProfile(probe);
        wpLuminance = prof ? prof.lum : null;
        wpHsl = prof ? prof.hsl : null;
        if (wpLuminance !== null) lastWpLuminance = wpLuminance;
      } else {
        // 取色失败：保留上一次成功的亮度，主题继续由自身壁纸决定。
        // 宿主在 Windows 换壁纸/久置后会补发 theme，此时回退宿主会把底板翻成白色，
        // 悬浮后取色重试成功才翻回暗色。probeOk=false 会让后续 applyWallpaper() 重试。
        wallpaperRatio = 0;
      }
      if (!wpFxWrap) updateWallpaperFit();
      const nextHsl = wpHsl ? wpHsl.join(",") : "";
      if (cfg && (effectiveTheme() !== prevEff || nextHsl !== prevHsl)) {
        // 取色只影响颜色。绝不能走完整 applyLook()：
        // applyLook() 会调 applyWallpaper()，后者每次都 decodeEpoch++ 并 pruneDecodedState()，
        // 把刚为本次换图解码、正要用来做动画切片的记录全部作废。
        // 用户接连切图时，这会让下一轮动画的切片图取自未解码的图，视觉上就是「没有动效」。
        armThemeFade();
        applyColors();
      }
    };
    const probe = new Image();
    probe.onload = () => settle(true);
    probe.onerror = () => settle(false);
    // WebView 偶尔既不 onload 也不 onerror（解码卡死 / URL 被拦），8 秒后按失败收尾。
    probeTimer = setTimeout(() => settle(false), 8000);
    probe.src = src;
  }

  // 当前真正要显示的图片路径：独立于背景材质，只要配置了壁纸路径/文件夹即生效。
  function parseWallpaperEntries(raw) {
    return String(raw || "")
      .split(/[;；]/)
      .map((s) => s.trim().replace(/^["']+|["']+$/g, "").trim())
      .filter(Boolean);
  }

  function currentWallpaperPath() {
    if (!cfg || !cfg.wallpaper) return "";
    if (folderImages.length > 0) return folderImages[folderIndex] || "";
    const entries = parseWallpaperEntries(cfg.wallpaper);
    return entries[0] || "";
  }

  // 把当前壁纸信息告诉轻量层。名称分别截断，计数单独传字段，
  // 避免整串超长截断把「1/12」截成「1/1」这类数量显示错误。
  function clipName(s, max) {
    const v = String(s == null ? "" : s);
    return v.length > max ? v.slice(0, max - 1) + "…" : v;
  }
  let lastWallpaperPost = "";
  // 当前壁纸相对所属来源根目录的子目录（多级用 › 连接；直接位于根目录时为空）。
  // 菜单据此显示「Wallhaven › 风景」：选了父文件夹也能看出图片实际在哪个子文件夹。
  function subDirOf(all, srcIdx) {
    if (!Number.isFinite(srcIdx) || srcIdx < 0 || srcIdx >= all.length) return "";
    const root = all[srcIdx];
    const img = folderImages[folderIndex] || "";
    if (!root || !img) return "";
    // 单图来源没有子目录。
    if (root.startsWith("data:") || PIC_EXT.test(root)) return "";
    const nr = normPath(root);
    const ni = String(img).replace(/\//g, "\\");
    if (!nr || ni.toLowerCase().indexOf(nr + "\\") !== 0) return "";
    const parts = ni.slice(nr.length + 1).split("\\");
    if (parts.length <= 1) return "";
    return clipName(parts.slice(0, parts.length - 1).join(" › "), 18);
  }
  function notifyWallpaper() {
    let name = "", current = "", index = 0, total = 0;
    let sources = [];
    let deniedIndices = [];
    let counts = [];
    let currentSource = -1;
    let currentSub = "";
    if (cfg && cfg.wallpaper) {
      const all = parseWallpaperEntries(cfg.wallpaper);
      const active = get("wallpaperSource");
      const shown = active >= 0 && active < all.length ? [all[active]] : all;
      const first = shown[0] || "";
      const parts = first.split(/[\\/]/);
      name = shown.length > 1 ? (parts[parts.length - 1] || first) + " 等" + shown.length + "项" : (parts[parts.length - 1] || "");
      total = folderImages.length;
      if (total > 0) {
        current = (folderImages[folderIndex] || "").split(/[\\/]/).pop() || "";
        index = folderIndex + 1;
      }
      // 右键菜单「壁纸来源」用的短名：每条路径的末段（文件夹名/文件名）。
      // 菜单宽度足够，保留 24 个字符，避免「wallpaper - nsfw」这类名字被截成「wallpaper - …」。
      sources = all.map((p) => clipName(p.split(/[\\/]/).pop() || p, 24));
      // 管理页用的标记：哪些来源被宿主拒绝（⚠）、每个来源有多少张图。
      const deniedSet = new Set(wallpaperDenied.map(normPath));
      deniedIndices = all
        .map((p, i) => (deniedSet.has(normPath(p)) ? i : -1))
        .filter((i) => i >= 0);
      counts = all.map((p, i) => (Number.isFinite(sourceCounts[i]) ? sourceCounts[i] : -1));
      // 当前显示的图来自哪个来源：菜单用它显示「当前壁纸所在文件夹」。
      currentSource = active >= 0 && active < all.length
        ? active
        : (Number.isFinite(imageSourceIdx[folderIndex]) ? imageSourceIdx[folderIndex] : -1);
      currentSub = subDirOf(all, currentSource);
    }
    const payload = {
      type: "peco-clock:wallpaper",
      name: clipName(name, 18),
      current: clipName(current, 18),
      index: index,
      total: total,
      folder: total > 1 || !!(cfg && cfg.wallpaperKind === "folder"),
      sources: sources,
      active: get("wallpaperSource"),
      paused: get("autoRotatePaused") === true,
      noWallpaper: !!(cfg && cfg.noWallpaper),
      hoverOpaque: !!(cfg && cfg.hoverOpaque),
      order: cfg && cfg.look ? cfg.look.wallpaperOrder : "random",
      shadow: cfg && cfg.look ? String(cfg.look.shadow) : "3",
      deniedIndices: deniedIndices,
      counts: counts,
      currentSource: currentSource,
      currentSub: currentSub,
      // 宿主只允许读「用户为这个插件选过的目录」。手填路径会被拒，
      // 此时必须明确告诉用户去选一次，不能静默当成没有壁纸。
      denied: wallpaperDenied.length,
      deniedNames: wallpaperDenied.map((p) => clipName(p.split(/[\\/]/).pop() || p, 10)),
    };
    const stamp = JSON.stringify(payload);
    if (stamp === lastWallpaperPost) return;
    lastWallpaperPost = stamp;
    if (pf && typeof pf.post === "function") pf.post(payload);
    emitSettingsChange("wallpaper");
  }

  // 路径只用于比较归属，不做磁盘访问；分隔符/大小写统一，避免 D:/ 与 D:\ 判成两个目录。
  const normPath = (p) => String(p || "").replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();

  // 目录穿透的保险丝：链接环、深层目录或超大图库都不能把页面卡死。
  const WP_MAX_DEPTH = 12;
  const WP_MAX_DIRS = 2000;
  const WP_MAX_IMAGES = 20000;

  function addWallpaperPicture(out, seenFiles, path) {
    const key = normPath(path);
    if (!key || seenFiles.has(key)) return;
    seenFiles.add(key);
    out.push(path);
  }

  // 递归列出 root 及所有子目录里的图片，按目录层级顺序展开。
  // 根目录 list 失败照旧抛给外层触发授权引导；子目录失败只跳过该支，不丢已找到的图。
  async function collectWallpaperPictures(root, out, seenFiles) {
    const queue = [{ path: root, depth: 0 }];
    const seenDirs = new Set();
    let dirs = 0;
    for (let qi = 0; qi < queue.length; qi++) {
      if (dirs >= WP_MAX_DIRS || out.length >= WP_MAX_IMAGES) break;
      const cur = queue[qi];
      const dirKey = normPath(cur.path);
      if (!dirKey || seenDirs.has(dirKey)) continue;
      seenDirs.add(dirKey);
      dirs++;
      let listed;
      try {
        listed = await pf.folder.list(cur.path);
      } catch (e) {
        if (qi === 0) throw e;
        continue;
      }
      const items = listed && Array.isArray(listed.items) ? listed.items : [];
      const pics = [];
      const subs = [];
      for (const it of items) {
        if (!it || typeof it.path !== "string" || !it.path) continue;
        if (it.folder === true) {
          if (cur.depth < WP_MAX_DEPTH) subs.push(it.path);
        } else if (it.folder === false && PIC_EXT.test(it.path)) {
          const picKey = normPath(it.path);
          if (!seenFiles.has(picKey)) {
            seenFiles.add(picKey);
            pics.push(it.path);
          }
        }
      }
      pics.sort();
      for (const p of pics) {
        if (out.length >= WP_MAX_IMAGES) break;
        out.push(p);
      }
      subs.sort((a, b) => normPath(a).localeCompare(normPath(b)));
      for (const p of subs) queue.push({ path: p, depth: cur.depth + 1 });
    }
  }

  // 宿主禁止插件自动弹目录框，用户手填的路径又不在「已选目录」里，
  // 所以只能给一条可点击的提示：由用户主动选一次文件夹完成授权。
  function syncAuthHint() {
    let hint = document.getElementById("wp-auth-hint");
    if (!wallpaperDenied.length) {
      if (hint) hint.remove();
      return;
    }
    if (!hint) {
      hint = document.createElement("button");
      hint.id = "wp-auth-hint";
      hint.type = "button";
      hint.addEventListener("click", () => void authorizeNextWallpaperFolder());
      (document.body || document.documentElement).appendChild(hint);
    }
    // 只列出未授权的文件夹名（末段），说明要点几次；宿主按目录授权，一个目录要选一次。
    const names = wallpaperDenied.map((p) => clipName(p.split(/[\\/]/).pop() || p, 12));
    hint.textContent = names.length > 2
      ? names.length + " 个文件夹未授权：" + names.slice(0, 2).join("、") + " 等（点此逐个授权）"
      : names.join("、") + " 未授权（点此逐个授权）";
  }

  // 授权提示专用：选中一个目录完成授权。已配置的来源不改动、不切来源，始终保持「全部来源」，
  // 这样一次授权成功后重新列举，提示就自动指向下一个未授权目录，直到全部授权完。
  async function authorizeNextWallpaperFolder() {
    if (pickingWallpaper || !pf || !pf.folder || typeof pf.folder.pick !== "function") return;
    pickingWallpaper = true;
    try {
      const picked = await pf.folder.pick();
      if (typeof picked !== "string" || !picked) return; // 取消对话框
      const norm = normPath(picked);
      const entries = parseWallpaperEntries(cfg && cfg.wallpaper);
      if (!entries.some((e) => normPath(e) === norm)) {
        cfg.wallpaper = entries.concat(picked).join(";");
        cfg.wallpaperKind = "folder";
        cfg.wallpaperPicked = true;
      }
      set("wallpaperSource", -1);
      wallpaperUrlPath = "";
      wallpaperUrl = "";
      wallpaperRatio = 0;
      save();
      await loadWallpaperList(cfg.wallpaper);
      await applyWallpaper();
      notifyWallpaper();
    } catch (e) {
      // 取消或失败：保留原设置，提示仍在。
    } finally {
      pickingWallpaper = false;
    }
  }

  // 支持多壁纸文件与多文件夹混合（用 ";" 分隔）：逐条解析并递归展开目录，合并进 folderImages。
  // 只读已授权目录：未授权（例如手填路径、换机器后授权失效）就跳过该来源，但必须提示用户，
  // 绝不自动弹系统目录选择框——授权只能由用户在右键菜单里主动选图/选文件夹时发生。
  // 右键可只用其中某一个来源：wallpaperSource>=0 时只展开该条，-1 时展开全部。
  async function loadWallpaperList(raw, randomize) {
    folderImages = [];
    wallpaperDenied = [];
    sourceCounts = [];
    imageSourceIdx = [];
    folderIndex = 0;
    const all = parseWallpaperEntries(raw);
    const active = get("wallpaperSource");
    // 选中索引已越界（例如改过设置）时退回「全部」，避免壁纸列表为空。
    const entries = active >= 0 && active < all.length ? [all[active]] : all;
    if (!entries.length) return;
    const out = [];
    const seenFiles = new Set();
    for (let ei = 0; ei < entries.length; ei++) {
      const entry = entries[ei];
      const srcIdx = active >= 0 && active < all.length ? active : ei;
      const before = out.length;
      if (entry.startsWith("data:") || PIC_EXT.test(entry)) {
        addWallpaperPicture(out, seenFiles, entry);
      } else if (pf && pf.folder && typeof pf.folder.list === "function") {
        try {
          await collectWallpaperPictures(entry, out, seenFiles);
        } catch (e) {
          // 宿主只允许读用户为这个插件选过的目录：手填路径会被拒。
          // 多路径里其它可用来源照常轮播，但必须记下被拒来源并提示用户去授权。
          wallpaperDenied.push(entry);
        }
      }
      // 记下本轮新增的每张图属于哪个来源，菜单据此显示「当前壁纸所在文件夹」。
      for (let k = before; k < out.length; k++) imageSourceIdx[k] = srcIdx;
      // 计数挂在「全部来源」里的索引上；只选中单一来源时，其它条目为 -1（未枚举）。
      sourceCounts[srcIdx] = out.length - before;
    }
    folderImages = out;
    // 插件启动时随机选一张：随机顺序下不要把每次启动都固定在第一张。
    // 其它重载（换来源、改设置等）保持原有索引语义，避免管理壁纸时画面乱跳。
    if (randomize && out.length > 1 && cfg && cfg.look && cfg.look.wallpaperOrder === "random") {
      folderIndex = Math.floor(Math.random() * out.length);
    }
    syncAuthHint();
  }

  // 轮播定时器：只要解析出的图片数量 >= 2 就生效，参数没变不重置倒计时。
  // 右键「暂停自动轮播」只停掉自动定时器；双击 / 右键「下一张」仍可手动切换。
  function syncRotateTimer() {
    // 无壁纸模式：轮播定时器一并停掉，不让后台继续解码看不见的图。
    const hidden = !!(cfg && cfg.noWallpaper);
    const rawSec = cfg && cfg.wallpaper && !hidden ? cfg.look.wallpaperInterval : "off";
    const sec = Number(rawSec);
    const paused = get("autoRotatePaused") === true;
    const want = !paused && Number.isFinite(sec) && sec >= 5 && folderImages.length >= 2 ? sec : 0;
    if (rotateTimer && rotateSec === want) return;
    if (rotateTimer) { clearInterval(rotateTimer); rotateTimer = null; }
    rotateSec = want;
    if (want) rotateTimer = setInterval(() => nextWallpaper(true), want * 1000);
  }

  async function nextWallpaper(auto) {
    if (!cfg || folderImages.length < 2) return;
    // 无壁纸模式：图不可见，切换没有意义；索引保持不动，切回壁纸模式后照常轮播。
    if (cfg.noWallpaper) return;
    if (cfg.look.wallpaperOrder === "random") {
      // 随机模式下尽量不连续抽到同一张；多次抽不中时兜底换成下一张。
      let next = folderIndex;
      for (let i = 0; i < 8 && next === folderIndex; i++) {
        next = Math.floor(Math.random() * folderImages.length);
      }
      folderIndex = next === folderIndex ? (folderIndex + 1) % folderImages.length : next;
    } else {
      folderIndex = (folderIndex + 1) % folderImages.length;
    }
    wallpaperUrlPath = "";
    wallpaperUrl = "";
    wallpaperRatio = 0;
    await applyWallpaper();
    void auto;
  }

  // 右键「来源管理› 移除」：从壁纸来源列表里删掉第 N 条，其余保留；
  // 删的是当前选中的来源时回到「全部」，删除项之后的索引左移一位。
  async function removeWallpaperSource(index) {
    if (!cfg) return;
    const n = Number(index);
    const entries = parseWallpaperEntries(cfg.wallpaper);
    if (!Number.isFinite(n) || n < 0 || n >= entries.length) return;
    entries.splice(n, 1);
    if (!entries.length) {
      // 最后一条被移除：等价于「清除壁纸」。
      await clearWallpaper();
      return;
    }
    cfg.wallpaper = entries.join(";");
    const active = get("wallpaperSource");
    cfg.wallpaperSource = active === n ? -1 : (active > n ? active - 1 : active);
    cfg.wallpaperPicked = true;
    wallpaperUrlPath = "";
    wallpaperUrl = "";
    wallpaperRatio = 0;
    folderIndex = 0;
    save();
    await loadWallpaperList(cfg.wallpaper);
    await applyWallpaper();
    notifyWallpaper();
  }

  // 右键「排序」：把第 N 条来源上移或下移一位，当前选中的来源跟着走。
  async function moveWallpaperSource(index, dir) {
    if (!cfg) return;
    const n = Number(index);
    const step = dir === "down" ? 1 : -1;
    const entries = parseWallpaperEntries(cfg.wallpaper);
    const j = n + step;
    if (!Number.isFinite(n) || n < 0 || n >= entries.length || j < 0 || j >= entries.length) return;
    const tmp = entries[n];
    entries[n] = entries[j];
    entries[j] = tmp;
    cfg.wallpaper = entries.join(";");
    const active = get("wallpaperSource");
    if (active === n) cfg.wallpaperSource = j;
    else if (active === j) cfg.wallpaperSource = n;
    cfg.wallpaperPicked = true;
    wallpaperUrlPath = "";
    wallpaperUrl = "";
    wallpaperRatio = 0;
    folderIndex = 0;
    save();
    await loadWallpaperList(cfg.wallpaper);
    await applyWallpaper();
    notifyWallpaper();
  }

  // 右键「文件夹操作 › 顺序切换」：随机 ↔ 顺序。
  function setWallpaperOrder(value) {
    if (!cfg) return;
    cfg.look.wallpaperOrder = value === "sequence" ? "sequence" : "random";
    save();
    notifyWallpaper();
  }

  // 右键「阴影」页：无 / 柔和 / 明显 / 描边（只改文字阴影，不动其它外观）。
  function setShadow(value) {
    if (!cfg) return;
    const v = ["0", "1", "2", "3"].includes(String(value)) ? String(value) : "3";
    cfg.look.shadow = v;
    save();
    document.body.dataset.shadow = v;
    notifyWallpaper();
  }

  async function clearWallpaper() {
    if (!cfg) return;
    cfg.wallpaper = "";
    cfg.wallpaperKind = "file";
    cfg.wallpaperPicked = false;
    cfg.wallpaperSource = -1;
    folderImages = [];
    wallpaperDenied = [];
    sourceCounts = [];
    imageSourceIdx = [];
    folderIndex = 0;
    syncAuthHint();
    wallpaperUrlPath = "";
    wallpaperUrl = "";
    save();
    await applyWallpaper();
  }

  // —— 中键/右键快捷操作的屏幕提示（toast）——
  // 插件没有窗口外的系统通知，操作后给一条 1.5 秒的胶囊提示，让状态切换可见。
  let mkeyToastEl = null;
  let mkeyToastText = null;
  let mkeyToastBar = null;
  let mkeyToastTimer = null;
  let mkeyHoldShowTimer = null;

  function ensureMkeyToast() {
    if (mkeyToastEl) return;
    const el = document.createElement("div");
    el.id = "mkey-toast";
    el.className = "mkey-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    const bar = document.createElement("i");
    bar.className = "mkey-progress";
    bar.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.className = "mkey-text";
    el.appendChild(bar);
    el.appendChild(text);
    (document.body || document.documentElement).appendChild(el);
    mkeyToastEl = el;
    mkeyToastText = text;
    mkeyToastBar = bar;
  }

  function showMkeyToastMessage(text, hold) {
    ensureMkeyToast();
    if (mkeyToastTimer) {
      clearTimeout(mkeyToastTimer);
      mkeyToastTimer = null;
    }
    if (mkeyHoldShowTimer) {
      clearTimeout(mkeyHoldShowTimer);
      mkeyHoldShowTimer = null;
    }
    mkeyToastEl.classList.remove("show", "is-hold");
    mkeyToastBar.style.transition = "none";
    mkeyToastBar.style.transform = "scaleX(0)";
    mkeyToastText.textContent = text;
    // 强制一次样式计算，让重复提示也能重新播放入场动画。
    void mkeyToastEl.offsetWidth;
    mkeyToastEl.classList.add("show");
    if (hold) {
      mkeyToastEl.classList.add("is-hold");
      mkeyToastBar.style.transition = "transform " + Math.max(80, MIDDLE_HOLD_MS - 160) + "ms linear";
      mkeyToastBar.style.transform = "scaleX(1)";
      return;
    }
    mkeyToastTimer = setTimeout(() => {
      mkeyToastTimer = null;
      mkeyToastEl.classList.remove("show");
    }, 1600);
  }

  function hideMkeyHold() {
    if (mkeyHoldShowTimer) {
      clearTimeout(mkeyHoldShowTimer);
      mkeyHoldShowTimer = null;
    }
    if (!mkeyToastEl || !mkeyToastEl.classList.contains("is-hold")) return;
    mkeyToastEl.classList.remove("show", "is-hold");
    mkeyToastBar.style.transition = "none";
    mkeyToastBar.style.transform = "scaleX(0)";
  }

  function showShortcutResult(kind, on) {
    if (settingsOpen) return;
    const zh = activeLang() === "zh";
    let text;
    if (kind === "noWallpaper") {
      text = zh ? (on ? "无壁纸模式 · 已开启" : "无壁纸模式 · 已关闭")
        : (on ? "Wallpaper · Hidden" : "Wallpaper · Shown");
    } else if (kind === "hover") {
      text = zh ? (on ? "悬浮显示 · 已开启" : "悬浮显示 · 已关闭")
        : (on ? "Hover display · On" : "Hover display · Off");
    } else {
      text = zh ? (on ? "▶ 自动轮播播放中" : "⏸ 自动轮播已暂停")
        : (on ? "▶ Slideshow playing" : "⏸ Slideshow paused");
    }
    showMkeyToastMessage(text, false);
  }

  // 右键「暂停 / 继续自动轮播」：只翻转标志并重排定时器，不动壁纸本身。
  function toggleAutoRotate() {
    if (!cfg) return;
    const paused = get("autoRotatePaused") !== true;
    set("autoRotatePaused", paused);
    save();
    syncRotateTimer();
    notifyWallpaper();
    showShortcutResult("rotate", !paused);
  }

  // 右键「无壁纸模式」：在「壁纸模式 ↔ 无壁纸模式」间快速切换。
  // 只隐藏壁纸层的显示；已选路径、来源选择与轮播索引全部保留，
  // 切回壁纸模式时重新解析同一张图并立即恢复，不需要重新选图。
  async function toggleNoWallpaper() {
    if (!cfg) return;
    cfg.noWallpaper = cfg.noWallpaper !== true;
    // 已经解析好的 URL / 路径先保留：淡出用当前 DOM 图完成，淡出结束后再按 noWallpaper 状态释放；
    // 淡出途中切回也能立即复用，不必重新向宿主解析。
    if (cfg.noWallpaper) finishWallpaperFx();
    save();
    showShortcutResult("noWallpaper", cfg.noWallpaper);
    await applyWallpaper();
  }

  // 「悬浮显示」：把开关写到 body.dataset.hoveropaque，悬停时的三组透明度由 CSS 变量
  // （--hover-plate-opacity / --hover-wp-opacity / --hover-bg-alpha）决定，不改动常态设置。
  let hoverFadeTimer = null;
  function syncHoverOpaque() {
    const body = document.body;
    const on = cfg && cfg.hoverOpaque === true;
    body.dataset.hoveropaque = on ? "1" : "0";
    if (on) {
      if (hoverFadeTimer) {
        clearTimeout(hoverFadeTimer);
        hoverFadeTimer = null;
      }
      // 开启（以及悬停期间）保持过渡能力。
      body.dataset.hoverfade = "1";
      return;
    }
    if (body.dataset.hoverfade !== "1" || hoverFadeTimer) return;
    // 关闭后延迟移除过渡能力：让悬停透明度平滑回到常态，再撤掉 will-change 合成层。
    const ms = Math.max(0, Math.min(2000, Math.round(Number(cfg && cfg.hoverMs) || 0)));
    hoverFadeTimer = setTimeout(() => {
      hoverFadeTimer = null;
      if (cfg && cfg.hoverOpaque === true) return;
      document.body.dataset.hoverfade = "0";
    }, ms + 100);
  }

  // 右键「悬浮显示」：开启后指针停在栅栏上时按悬停三值显示，移开恢复常态三值。
  function toggleHoverOpaque() {
    if (!cfg) return;
    cfg.hoverOpaque = cfg.hoverOpaque !== true;
    save();
    syncHoverOpaque();
    notifyWallpaper();
    showShortcutResult("hover", cfg.hoverOpaque);
  }

  // 右键「壁纸来源」：index=-1 用全部来源；>=0 只用 cfg.wallpaper 里的第 N 条。
  async function selectWallpaperSource(index) {
    if (!cfg) return;
    const n = Number(index);
    const total = parseWallpaperEntries(cfg.wallpaper).length;
    if (!Number.isFinite(n) || (n !== -1 && (n < 0 || n >= total))) return;
    if (get("wallpaperSource") === n) return;
    set("wallpaperSource", n);
    save();
    await loadWallpaperList(cfg.wallpaper);
    await applyWallpaper();
    notifyWallpaper();
  }

  async function applyWallpaper(forceEpoch) {
    const seq = ++wallpaperSeq;
    syncRotateTimer();
    // 无壁纸模式：整层隐藏（data-wallpaper=0），不丢已选路径与轮播索引。
    if (cfg && cfg.noWallpaper) {
      setWallpaperUrl("");
      notifyWallpaper();
      return;
    }
    const path = currentWallpaperPath();
    if (!path) {
      setWallpaperUrl("");
      notifyWallpaper();
      return;
    }
    // 只有真正换图（或显式强刷）才推进解码纪元，避免改字体/阴影/焦点恢复时
    // 把仍在显示的壁纸解码缓存记录作废。
    if (forceEpoch || wallpaperUrlPath !== path) {
      decodeEpoch++;
      pruneDecodedState();
    }
    if (!pf || !pf.folder || typeof pf.folder.url !== "function") {
      // 没有宿主时只能在浏览器里预览 data URL；本地路径无法读。
      setWallpaperUrl(path.startsWith("data:") ? path : "");
      notifyWallpaper();
      return;
    }
    if (wallpaperUrlPath === path && wallpaperUrl) {
      // 同一张图：通常 setWallpaperUrl 会命中空操作、不播动画。
      // 但纪元已经推进、记录已清空，万一这里仍然触发换图动画，
      // 也必须先把当前图重新 decode 一遍，绝不依赖历史状态。
      const jobs = [preloadWallpaperImage(wallpaperUrl)];
      if (wallpaperCurSrc && wallpaperCurSrc !== wallpaperUrl) jobs.push(preloadWallpaperImage(wallpaperCurSrc));
      await Promise.all(jobs);
      if (seq !== wallpaperSeq) return;
      setWallpaperUrl(wallpaperUrl);
      notifyWallpaper();
      return;
    }
    try {
      const url = await pf.folder.url(path);
      if (seq !== wallpaperSeq) return;
      // 换图动画的切片可能用新图（dir=0 新图展开），也可能用旧图（dir=1 旧图收拢），
      // 所以两张都必须真正 decode 完成再开播，否则切片前几百毫秒是空白的，
      // 观感就是「直接闪过去、看不到过渡」。长时间不用后浏览器的解码缓存会被回收，
      // 旧图同样要重新 decode —— 这正是「闲置一段时间后突然换图没有动效」的原因。
      // 预加载失败（超时/错误）时仍照常设置 URL，让浏览器自行尝试，
      // 只是不保证动画第一帧有图——总比把壁纸清空更稳妥。
      if (typeof url === "string") {
        const old = wallpaperCurSrc;
        const jobs = [preloadWallpaperImage(url)];
        if (old && old !== url) jobs.push(preloadWallpaperImage(old));
        await Promise.all(jobs);
      }
      if (seq !== wallpaperSeq) return;
      wallpaperUrlPath = typeof url === "string" ? path : "";
      wallpaperUrl = typeof url === "string" ? url : "";
      setWallpaperUrl(wallpaperUrl);
      notifyWallpaper();
    } catch (e) {
      if (seq !== wallpaperSeq) return;
      // 手动输入未授权路径时不自动弹出系统选图框，避免打断输入；
      // 需授权新目录时可通过右键菜单「选择壁纸图片/文件夹…」完成一次授权。
      setWallpaperUrl("");
      notifyWallpaper();
    }
  }

  async function pickWallpaper(kind) {
    if (pickingWallpaper || !pf || !pf.folder) return;
    kind = kind === "folder" ? "folder" : "file";
    pickingWallpaper = true;
    try {
      let path = "";
      if (kind === "folder") {
        if (typeof pf.folder.pick !== "function") return;
        path = await pf.folder.pick();
      } else {
        if (typeof pf.folder.pickFile !== "function") return;
        // 只能是宿主 web_files::TYPES 认识的扩展名。多传 gif/bmp 会让 pick_kinds()
        // 整体返回 None，宿主直接拒绝调用，文件对话框根本不会打开。
        path = await pf.folder.pickFile(["png", "jpg", "jpeg", "webp"]);
      }
      if (typeof path === "string" && path) {
        cfg.wallpaper = path;
        cfg.wallpaperKind = kind;
        cfg.wallpaperPicked = true;
        cfg.wallpaperSource = -1; // 换了新路径，旧的来源选择作废
        wallpaperUrlPath = "";
        wallpaperUrl = "";
        wallpaperRatio = 0;
        if (kind === "folder") await loadWallpaperList(path);
        else folderImages = [path];
        folderIndex = 0;
        save();
        await applyWallpaper();
      }
    } catch (e) {
      // 取消对话框就保留原设置，不改动壁纸。
    } finally {
      pickingWallpaper = false;
    }
  }

  // 右键「添加壁纸文件夹…」：选一个目录追加到现有来源列表（用 ";" 分隔），
  // 不覆盖已配置的其它来源。选过的目录已获宿主授权，直接记入授权表避免再弹窗。
  // 追加后把来源切到新加的这一条，让新文件夹的壁纸立即显示。
  async function addWallpaperFolder() {
    if (pickingWallpaper || !pf || !pf.folder || typeof pf.folder.pick !== "function") return;
    pickingWallpaper = true;
    try {
      const picked = await pf.folder.pick();
      if (typeof picked !== "string" || !picked) return; // 取消对话框
      const norm = normPath(picked);
      const entries = parseWallpaperEntries(cfg.wallpaper);
      // 已存在（按归一化路径比较）则不重复添加，但仍切到那条来源。
      let idx = entries.findIndex((e) => normPath(e) === norm);
      if (idx < 0) {
        entries.push(picked);
        idx = entries.length - 1;
      }
      cfg.wallpaper = entries.join(";");
      cfg.wallpaperKind = "folder";
      cfg.wallpaperPicked = true;
      cfg.wallpaperSource = idx;
      wallpaperUrlPath = "";
      wallpaperUrl = "";
      wallpaperRatio = 0;
      save();
      await loadWallpaperList(cfg.wallpaper);
      folderIndex = 0;
      await applyWallpaper();
    } catch (e) {
      // 取消或异常：保留原设置。
    } finally {
      pickingWallpaper = false;
    }
  }

  function updateWallpaperFit() {
    const manual = cfg && cfg.look && cfg.look.wallpaperFit;
    // 用户指定了填充方式：直接采用，不再按图片比例改写。
    if (manual && manual !== "auto") {
      document.body.dataset.wpfit = manual;
      return;
    }
    if (!wallpaperRatio || !stage.clientWidth || !stage.clientHeight) return;
    const box = stage.clientWidth / stage.clientHeight;
    const gap = Math.max(wallpaperRatio / box, box / wallpaperRatio);
    // 自动：接近容器比例就铺满，差太多则完整显示，避免把人像/截图裁得没法看。
    document.body.dataset.wpfit = gap > 1.6 ? "contain" : "cover";
  }

  function applyVisibility() {
    const lv = levels();
    dateEl.classList.toggle("off", !lv.date && !lv.year);
    weekdayEl.classList.toggle("off", !lv.weekday);
    lunarEl.classList.toggle("off", !lv.lunar && !lv.terms);
    periodEl.classList.toggle("off", lv.period === 0);
    weatherEl.classList.toggle("off", !lv.showWx);
    wxCond.classList.toggle("off", !lv.cond);
    wxTemp.classList.toggle("off", !lv.temp);
    wxRange.classList.toggle("off", !lv.range);
    wxCity.classList.toggle("off", !lv.city);
    wxFeels.classList.toggle("off", !lv.feels);
    wxHumid.classList.toggle("off", !lv.humid);
    if (breaks[0]) breaks[0].classList.toggle("off", !(lv.showDate || lv.period > 0));
    if (breaks[1]) breaks[1].classList.toggle("off", !lv.showWx);
  }

  function applyAll() {
    cfg.mode = "card"; // 布局模式设置已删除，永远是完整卡片
    stage.dataset.mode = cfg.mode;
    applyVisibility();
    ensureStructure();
    applyLook(true);
    renderTime();
    // 动效/数字样式改动时，当前显示的数字并不会跳变，setDigit 会提前返回；
    // 这里主动重放一次，用户改完设置立刻能看到效果，不用等下一秒。
    const stamp = (cfg.motion || "auto") + "|" + cfg.style;
    if (motionStamp !== null && motionStamp !== stamp) {
      // 离开笔画形变时立刻清掉可能还在扫出的旧字快照，避免残留半张字。
      if (motionStamp.indexOf("glyphmorph") === 0) digitSlots.forEach(clearGlyphMorph);
      replayCurrentMotion();
    }
    motionStamp = stamp;
    renderWeather(true);
    // 设置变更走这里：强制重排一次（清掉 fit 的指纹守卫），保证任何影响布局的设置立即生效。
    lastFitStamp = "";
    fit();
    renderPunchMask();
  }

  // —— 透明镂空遮罩：在 bgLayer（壁纸 + 材质）上挖出 alpha=0 的透明区域，直接透出插件后面的系统桌面 ——
  let punchCanvas = null;
  let punchAnimRAF = null;
  let punchAnimUntil = 0;
  function clearPunchMask() {
    if (punchAnimRAF) {
      cancelAnimationFrame(punchAnimRAF);
      punchAnimRAF = null;
    }
    if (bgLayer) {
      bgLayer.style.removeProperty("-webkit-mask-image");
      bgLayer.style.removeProperty("mask-image");
    }
    for (const slot of digitSlots) {
      slot.style.removeProperty("-webkit-mask-image");
      slot.style.removeProperty("mask-image");
      slot.style.removeProperty("-webkit-mask-size");
      slot.style.removeProperty("mask-size");
      slot.style.removeProperty("-webkit-mask-position");
      slot.style.removeProperty("mask-position");
    }
  }

  function schedulePunchAnim(ms) {
    // 隐藏时不排动画：栅栏收起后没有必要继续逐帧重绘 canvas。
    if (!pluginShown || !cfg || (cfg.look && cfg.look.textTone) !== "transparent") return;
    punchAnimUntil = Math.max(punchAnimUntil, performance.now() + ms);
    if (punchAnimRAF) return;
    const step = (now) => {
      if (!pluginShown) { punchAnimRAF = null; return; }
      renderPunchMask();
      if (now < punchAnimUntil && cfg && cfg.look && cfg.look.textTone === "transparent") {
        punchAnimRAF = requestAnimationFrame(step);
      } else {
        punchAnimRAF = null;
        renderPunchMask();
      }
    };
    punchAnimRAF = requestAnimationFrame(step);
  }

  // 宿主 hide 时停掉所有纯视觉动画（AGENTS.md section 5）：镂空遮罩逐帧重绘、
  // 数字形变/翻牌 rAF、随机换色定时器、主题过渡定时器。CSS 关键帧动画随页面不可见
  // 由浏览器自动节流，这里负责 JS 驱动的那些。show 时由 applyAll/syncColorFx 重建。
  function stopVisualAnimations() {
    if (punchAnimRAF) { cancelAnimationFrame(punchAnimRAF); punchAnimRAF = null; }
    punchAnimUntil = 0;
    for (const slot of digitSlots) {
      if (slot._morphRAF) { cancelAnimationFrame(slot._morphRAF); slot._morphRAF = null; }
      if (slot._glyphRAF) clearGlyphMorph(slot); // 连 SVG 置换滤镜一起摘掉，别把形变冻结在半路
      if (slot._transTimer) clearDigitTrans(slot);
      if (slot._flipTimer) { clearTimeout(slot._flipTimer); slot._flipTimer = null; }
    }
    if (fxTimer) { clearInterval(fxTimer); fxTimer = null; }
    if (themeFadeTimer) { clearTimeout(themeFadeTimer); themeFadeTimer = null; }
    if (document.body) document.body.classList.remove("theme-transition");
    themeFadeArmedAt = 0;
  }

  // 进入遮挡静默态：先把正在跳的每一位收尾到「当前真值」，再停掉纯视觉开销。
  // 注意 tick 不停、时间不停——这与 hide 的整条停掉是两回事。
  function enterOccluded() {
    if (occluded) return;
    occluded = true;
    for (const slot of digitSlots) settleDigit(slot, slot.dataset.value || "0");
    stopVisualAnimations();
    // 壁纸轮播与切换动画、天气轮询也停掉；都是用户在遮挡期间看不到的开销。
    if (rotateTimer) { clearInterval(rotateTimer); rotateTimer = null; }
    // 有正在播放的切换动画时走干净收尾：把切片快进到末态并提交目标图，
    // 不能只 clearTimeout——否则 pending 图不落地，壁纸会停在半途。
    finishWallpaperFx();
    if (weather) weather.stop();
    if (document.body) {
      document.body.classList.remove("pc-hovering");
      document.body.classList.add("is-occluded");
    }
  }

  // 退出遮挡：display 已是真值，renderTime 比对相同直接 return，不会补跳。
  // 只把被停掉的视觉开销恢复，下一次整秒该跳的位照常跳。
  function leaveOccluded() {
    if (!occluded) return;
    occluded = false;
    // 遮挡期间 WebView 可能一直不出帧，theme-transition 会停在旧色上。趁 transition
    // 还被 is-occluded 全局禁用时先摘掉卡住的过渡类，再恢复动画，避免第一帧闪回旧色。
    disarmThemeFadeIfStuck();
    finishStaleWallpaperFx();
    if (document.body) document.body.classList.remove("is-occluded");
    // 遮挡期间宿主可能翻过主题（例如桌面壁纸自动更换）：露出时直接落位当前权威判定，
    // 不挂 theme-transition，避免第一帧从旧色插值到新色。
    syncHostTheme();
    if (cfg) applyColors();
    syncColorFx();
    syncRotateTimer();
    if (weather) weather.start();
    renderTime();
  }

  // 统一静默态同步：两个信号源（宿主 occluded 事件 + 本地页面可见性）按 OR 合并。
  // 幂等：want 与当前一致时不动；force=true 用于 show 之后——show 分支会恢复视觉开销，
  // 若此刻仍应静默，需要 leave→enter 重新套回。leave 用的是已落位真值的 dataset.value，
  // 所以这一进一出不会触发任何跳动。
  function syncQuiet(force) {
    const want = hostOccluded || localHidden;
    if (!want) {
      if (occluded) leaveOccluded();
    } else if (!occluded) {
      enterOccluded();
    } else if (force) {
      leaveOccluded();
      enterOccluded();
    }
  }

  function punchRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
    ctx.fill();
  }

  function renderPunchMask() {
    if (!cfg || !bgLayer || !content) return;
    const tone = (cfg.look && cfg.look.textTone) || "vivid";
    if (tone !== "transparent") {
      clearPunchMask();
      return;
    }
    const cw = content.clientWidth;
    const ch = content.clientHeight;
    if (cw < 4 || ch < 4) return;
    if (!punchCanvas) punchCanvas = document.createElement("canvas");
    if (punchCanvas.width !== cw || punchCanvas.height !== ch) {
      punchCanvas.width = cw;
      punchCanvas.height = ch;
    }
    const ctx = punchCanvas.getContext("2d");
    if (!ctx) return;

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000000";

    const cr = content.getBoundingClientRect();
    const children = timeEl.children;
    const isStrokeOnly = ["outline", "neon", "hollow"].includes(cfg.style);

    for (let i = 0; i < children.length; i++) {
      const el = children[i];
      const er = el.getBoundingClientRect();
      if (er.width <= 0 || er.height <= 0) continue;
      // 「仅数字透明」：只挖空数字笔画本身，翻页/衬线字牌同步套用遮罩以穿透到系统桌面
      if (el.classList.contains("dot-digit") || el.classList.contains("dot-colon") ||
          el.classList.contains("seg-digit") || el.classList.contains("seg-colon") ||
          el.classList.contains("flip-colon") || el.classList.contains("morph-colon")) {
        const list = (el.classList.contains("dot-digit") || el.classList.contains("seg-digit"))
          ? el.querySelectorAll("i.on")
          : el.querySelectorAll("i");
        list.forEach((dot) => {
          const dr = dot.getBoundingClientRect();
          if (dr.width <= 0 || dr.height <= 0) return;
          punchRoundedRect(ctx, dr.left - cr.left, dr.top - cr.top, dr.width, dr.height, Math.min(dr.width, dr.height) / 2);
        });
      } else if (el.classList.contains("morph-digit")) {
        const pathEl = el.querySelector(".morph-path:not(.morph-path-ghost)");
        const svg = el.querySelector("svg");
        if (pathEl && svg && typeof Path2D !== "undefined") {
          const sr = svg.getBoundingClientRect();
          ctx.save();
          ctx.translate(sr.left - cr.left, sr.top - cr.top);
          ctx.scale(sr.width / 100, sr.height / 160);
          ctx.lineWidth = 9;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.strokeStyle = "#000000";
          ctx.stroke(new Path2D(pathEl.getAttribute("d") || ""));
          ctx.restore();
        }
      } else {
        const textNode = el.querySelector(".flip-text") || el.querySelector(":scope > .face-digit:not(.fx-text-overlay)") || el.querySelector(":scope > .face-digit") || el;
        const tr = textNode.getBoundingClientRect();
        const cs = getComputedStyle(textNode);
        const slotCs = getComputedStyle(el);
        ctx.save();
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const tx = tr.left - cr.left + tr.width / 2;
        const ty = tr.top - cr.top + tr.height / 2 + parseFloat(cs.fontSize) * 0.04;
        if (slotCs.transform && slotCs.transform !== "none" && typeof DOMMatrix !== "undefined") {
          const m = new DOMMatrix(slotCs.transform);
          ctx.translate(tx, ty);
          ctx.transform(m.a, m.b, m.c, m.d, 0, 0);
          ctx.translate(-tx, -ty);
        }
        if (isStrokeOnly) {
          ctx.lineWidth = Math.max(1.5, parseFloat(cs.fontSize) * 0.06);
          ctx.strokeStyle = "#000000";
          ctx.strokeText(textNode.textContent || "", tx, ty);
        } else {
          ctx.fillText(textNode.textContent || "", tx, ty);
        }
        ctx.restore();
      }
    }

    const url = `url("${punchCanvas.toDataURL()}")`;
    bgLayer.style.setProperty("-webkit-mask-image", url);
    bgLayer.style.setProperty("mask-image", url);
    for (const slot of digitSlots) {
      if (slot.classList.contains("flip-tile") || slot.classList.contains("serif-tile")) {
        const sr = slot.getBoundingClientRect();
        slot.style.setProperty("-webkit-mask-image", url);
        slot.style.setProperty("mask-image", url);
        slot.style.setProperty("-webkit-mask-size", `${cw}px ${ch}px`);
        slot.style.setProperty("mask-size", `${cw}px ${ch}px`);
        slot.style.setProperty("-webkit-mask-position", `${-(sr.left - cr.left)}px ${-(sr.top - cr.top)}px`);
        slot.style.setProperty("mask-position", `${-(sr.left - cr.left)}px ${-(sr.top - cr.top)}px`);
      } else {
        slot.style.removeProperty("-webkit-mask-image");
        slot.style.removeProperty("mask-image");
      }
    }
  }

  // —— 自适应缩放 ——
  // 留白完全由用户控制：唯一的留白来源是「外观尺寸」里的「边距」（像素，四边同值），
  // 加上用户自己选的「时间大小」百分比。旧版还有三处不受控的隐式留白，已全部移除：
  //   ① .content 的 em 内边距（会随算出来的字号一起变大，1200×400 下左右各 51px）；
  //   ② 收敛系数 * 0.96（再留 4%）；
  //   ③ 信息区 maxWidth 上限 aw * 0.88。
  // 时间永远是主体：只按「时间这一行」的宽高算字号，信息区是独立的小字行，
  // 绝不参与宽度竞争。旧版把整块 content（含一长串天气）算进去，天气一多就把时间压小。
  // 信息区字号 = 时间字号 × INFO_RATIO，全流程只有一个公式（旧版循环内 0.28、收尾又换成
  // 0.22/0.25，两套公式打架，实测绝大多数尺寸下都被钉死在 11.5px 下限）。
  const INFO_RATIO = 0.27;
  const INFO_MIN_PX = 9.5;
  const INFO_MAX_PX = 34;
  const calcInfoPx = (uVal) => Math.min(INFO_MAX_PX, Math.max(INFO_MIN_PX, uVal * INFO_RATIO));

  let lastFitStamp = "";
  function fit() {
    if (!cfg) return;
    if (stage.clientWidth < 4 || stage.clientHeight < 4) return;

    // 指纹守卫：fit() 是一段 16 次迭代读 DOM 的重排，天气每 30 分钟刷新、普通 tick 都会
    // 间接触发它。只要影响排版的输入都没变（容器尺寸、时间字符、信息行文本、字号/排版
    // 设置），就直接跳过，避免静止时反复重排。任何输入变化都会改指纹，正常重排照旧。
    const stamp = [
      stage.clientWidth, stage.clientHeight, timeEl.children.length,
      dateEl.textContent, weekdayEl.textContent,
      wxCond.textContent, wxTemp.textContent, wxCity.textContent,
      wxFeels.textContent, wxHumid.textContent, wxRange.textContent,
      lunarEl.textContent, periodEl.textContent,
      cfg.timeSize, cfg.style, cfg.displaySpec,
      cfg.look.pad, cfg.look.cornerRadius, cfg.look.wallpaperFit, cfg.look.font,
      parseInfo().side, parseInfo().rows, parseInfo().order, parseInfo().badge,
    ].join("|");
    if (stamp === lastFitStamp) return;
    lastFitStamp = stamp;

    const measurePad = () => {
      // 内边距每次都重新读：bar 样式会按字号在底部留进度条的位置，
      // 旧版只在循环前读一次，循环里改了字号后 aw/ah 就成了过期值。
      const cs = window.getComputedStyle(card);
      const ci = window.getComputedStyle(content);
      return {
        px: (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) +
            (parseFloat(ci.paddingLeft) || 0) + (parseFloat(ci.paddingRight) || 0),
        py: (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) +
            (parseFloat(ci.paddingTop) || 0) + (parseFloat(ci.paddingBottom) || 0),
        rowGap: parseFloat(ci.rowGap) || 0,
        colGap: parseFloat(ci.columnGap) || 0,
      };
    };

    // 信息靠右时，信息列会吃掉宽度；小组件上会把时间压到看不见（实测 160×160 字号塌到 1.5px）。
    // 只要靠右排版下时间放不下（宽度被信息列吃光、迭代不收敛、或字号过小），就临时退回单行排版，
    // 只影响渲染，不改用户设置。
    let pos = parseInfo().side; // 1 上/下 | 2 下/上 | 3 左/右 | 4 右/左
    let u = 20;
    for (let pass = 0; pass < 2; pass++) {
      const isSide = pos === 3 || pos === 4; // 时间在左或在右，信息占一列
      // 必须先把排版应用到 DOM 再量：上一轮如果回退成了上下，DOM 上还是横向，
      // 这时不应用就量，量到的是横向几何，side 会被算成整行宽度，于是永远回退。
      document.body.dataset.infopos = String(pos);
      let converged = true;
      u = 20;
      for (let i = 0; i < 16; i++) {
        stage.style.fontSize = u + "px";
        stage.style.setProperty("--info-px", calcInfoPx(u).toFixed(2) + "px");
        const pad = measurePad();
        const aw = stage.clientWidth - pad.px;
        const ah = stage.clientHeight - pad.py;
        if (aw <= 2 || ah <= 2) { converged = false; break; }
        info.style.maxWidth = isSide ? "" : aw + "px";
        const tw = timeEl.offsetWidth;
        const th = timeEl.offsetHeight;
        const ih = info.offsetHeight;
        if (!tw || !th) { converged = false; break; }
        const side = isSide && ih > 0 ? info.offsetWidth + pad.colGap : 0;
        const usedH = isSide ? Math.max(th, ih) : th + (ih > 0 ? ih + pad.rowGap : 0);
        const k = Math.min((aw - side) / tw, ah / usedH);
        if (!Number.isFinite(k) || k <= 0) { converged = false; break; }
        if (Math.abs(k - 1) < 0.002) break;
        u = Math.max(1.5, u * k);
      }
      if (isSide && pass === 0) {
        // 左右排版是用户显式选择，迭代本身已按 isSide 把信息列宽度算进 k，正常会收敛。
        // 只在字号被压到完全看不清（<8px）这种极端小组件下才回退到上下，避免误判：
        // 迭代末轮 info.style.maxWidth 被清成 ""，CSS 44% 窄列要下次重算才生效，
        // 此刻读 offsetWidth 仍是上一轮全宽，用它判断 "放不下" 会几乎必然误回退。
        if (!converged || u < 8) { pos = 1; continue; }
      }
      break;
    }

    document.body.dataset.infopos = String(pos);
    // 「时间大小」= 铺满可用空间后的百分比（20~100）。这是用户显式选择的留白，不再有别的隐式留白。
    const pct = Math.max(20, Math.min(100, Number(cfg.timeSize) || 100)) / 100;
    stage.dataset.density = stage.clientHeight < 210 ? "tight" : "normal";
    let finalU = Math.max(1.5, u * pct);
    stage.style.fontSize = finalU + "px";
    stage.style.setProperty("--info-px", calcInfoPx(finalU).toFixed(2) + "px");
    if (pos === 1 || pos === 2) {
      const pad = measurePad();
      info.style.maxWidth = Math.max(1, stage.clientWidth - pad.px) + "px";
    }
    // 最终防溢出：亚像素取整可能让时间比可用宽度多出零点几像素，这里兜底收一次。
    for (let i = 0; i < 4; i++) {
      const padF = measurePad();
      const awF = stage.clientWidth - padF.px;
      const csF = window.getComputedStyle(content);
      const sideF = (pos === 3 || pos === 4) && info.offsetHeight > 0
        ? info.offsetWidth + (parseFloat(csF.columnGap) || 0)
        : 0;
      const room = awF - sideF;
      const tw = timeEl.offsetWidth;
      if (room <= 2 || !tw || tw <= room + 0.5) break;
      finalU = Math.max(1.5, finalU * (room / tw));
      stage.style.fontSize = finalU + "px";
      stage.style.setProperty("--info-px", calcInfoPx(finalU).toFixed(2) + "px");
    }

    // 环形表盘尺寸随容器最小边自适应，避免在扁平或窄高窗口被裁切。
    const padNow = measurePad();
    const awNow = stage.clientWidth - padNow.px;
    const ahNow = stage.clientHeight - padNow.py;
    stage.dataset.narrow = awNow < 360 || info.scrollWidth > awNow + 2 ? "1" : "0";
    stage.style.setProperty("--dial-size", Math.max(48, Math.min(awNow, ahNow) * 0.88) + "px");

    updateWallpaperFit();
    renderPunchMask();
    syncFxGeometry();
  }

  // —— 四种数字样式：结构只建一次，之后逐位更新，避免整块重建打断动效 ——
  function createSlot(ch) {
    const slot = document.createElement("span");
    slot.dataset.value = ch;
    if (cfg.style === "dot") {
      slot.className = "dot-digit";
      const frag = document.createDocumentFragment();
      for (let i = 0; i < 35; i++) frag.appendChild(document.createElement("i"));
      slot.appendChild(frag);
      setDot(slot, ch);
    } else if (cfg.style === "segment") {
      slot.className = "seg-digit";
      const frag = document.createDocumentFragment();
      for (let i = 0; i < 7; i++) {
        const bar = document.createElement("i");
        bar.className = "seg s" + i;
        frag.appendChild(bar);
      }
      slot.appendChild(frag);
      setSegment(slot, ch);
    } else if (cfg.style === "flip") {
      slot.className = "flip-tile";
      slot.innerHTML =
        '<span class="flip-half flip-top"><span class="flip-text"></span></span>' +
        '<span class="flip-half flip-bottom"><span class="flip-text"></span></span>' +
        '<span class="flip-half flip-top flip-top-old"><span class="flip-text"></span></span>' +
        '<span class="flip-half flip-bottom flip-bottom-new"><span class="flip-text"></span></span>';
      slot.querySelectorAll(".flip-text").forEach((n) => (n.textContent = ch));
    } else if (cfg.style === "morph") {
      slot.className = "morph-digit";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 100 160");
      svg.setAttribute("class", "morph-svg");
      const p1 = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const p2 = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p1.setAttribute("class", "morph-path");
      p2.setAttribute("class", "morph-path morph-path-ghost");
      svg.appendChild(p2);
      svg.appendChild(p1);
      slot.appendChild(svg);
      slot._pts = (MORPH_PTS[ch] || MORPH_PTS["0"]).map((p) => [p[0], p[1]]);
      p1.setAttribute("d", morphPath(slot._pts));
      p2.setAttribute("d", morphPath(slot._pts));
    } else {
      const tileStyles = { serif: "serif-tile", calendar: "calendar-digit" };
      slot.className = tileStyles[cfg.style] || cfg.style + "-digit";
      const d = document.createElement("span");
      d.className = "face-digit";
      d.textContent = ch;
      slot.appendChild(d);
      // 颜色动效的“只染字”叠加层：复制同一套字形样式，绝对定位在原字上，
      // 用 background-clip:text 让渐变只出现在字的笔画里，不碰字牌/底板背景。
      slot.style.position = "relative";
      // 叠加层只和本数字的原字混合，不去和壁纸/底板混合。
      slot.classList.add("fx-slot");
      const fx = d.cloneNode(true);
      fx.classList.add("fx-text-overlay");
      fx.classList.remove("anim");
      for (const name of MOTIONS) fx.classList.remove("anim-" + name);
      fx.setAttribute("aria-hidden", "true");
      slot.appendChild(fx);
    }
    return slot;
  }

  function createColon() {
    const c = document.createElement("span");
    if (cfg.style === "dot") {
      c.className = "dot-colon";
      c.innerHTML = "<i></i><i></i>";
    } else if (cfg.style === "segment") {
      c.className = "seg-colon";
      c.innerHTML = "<i></i><i></i>";
    } else if (cfg.style === "flip") {
      c.className = "flip-colon";
      c.innerHTML = "<i></i><i></i>";
    } else if (cfg.style === "morph") {
      c.className = "morph-colon";
      c.innerHTML = "<i></i><i></i>";
    } else {
      c.className = "plain-colon";
      c.textContent = ":";
    }
    return c;
  }

  // 用「当前真实时间字符」建槽，而不是一律用 0 再靠补间变过去。
  // 流体形变（morph）等基于 rAF 的样式若首帧补间没跑完/被节流，之前会永远停在 0。
  function currentTimeChars() {
    const d = new Date();
    const h = d.getHours();
    const lv = levels();
    return (pad2(h) + pad2(d.getMinutes()) + (lv.seconds ? pad2(d.getSeconds()) : "")).split("");
  }

  function ensureStructure() {
    const lv = levels();
    const key = lv.style + "|" + (lv.seconds ? 1 : 0);
    if (builtKey === key) return;
    builtKey = key;
    for (const oldSlot of digitSlots) {
      clearGlyphMorph(oldSlot);
      clearDigitTrans(oldSlot);
      if (oldSlot._morphRAF) { cancelAnimationFrame(oldSlot._morphRAF); oldSlot._morphRAF = null; }
      if (oldSlot._flipTimer) { clearTimeout(oldSlot._flipTimer); oldSlot._flipTimer = null; }
    }
    const chars = currentTimeChars();
    const frag = document.createDocumentFragment();
    [0, 1].forEach((i) => frag.appendChild(createSlot(chars[i] || "0")));
    frag.appendChild(createColon());
    [2, 3].forEach((i) => frag.appendChild(createSlot(chars[i] || "0")));
    if (lv.seconds) {
      frag.appendChild(createColon());
      [4, 5].forEach((i) => frag.appendChild(createSlot(chars[i] || "0")));
    }
    timeEl.replaceChildren(frag);
    digitSlots = Array.prototype.slice.call(timeEl.querySelectorAll("[data-value]"));
  }

  function setDot(slot, ch) {
    const bits = DOT[ch] || DOT["0"];
    const dots = slot.children;
    for (let i = 0; i < dots.length; i++) dots[i].classList.toggle("on", bits[i] === "1");
  }

  function setSegment(slot, ch) {
    const bits = SEG[ch] || SEG["0"];
    const bars = slot.children;
    for (let i = 0; i < bars.length; i++) bars[i].classList.toggle("on", bits[i] === "1");
  }

  function setFlipInstant(slot, ch) {
    clearTimeout(slot._flipTimer);
    slot._flipTimer = null;
    slot.classList.remove("go");
    slot.querySelectorAll(".flip-text").forEach((n) => (n.textContent = ch));
  }

  function flipTo(slot, ch) {
    const old = slot.dataset.value || ch;
    slot.querySelector(".flip-top .flip-text").textContent = ch;
    slot.querySelector(".flip-bottom-new .flip-text").textContent = ch;
    slot.querySelector(".flip-top-old .flip-text").textContent = old;
    slot.querySelector(".flip-bottom .flip-text").textContent = old;
    slot.classList.remove("go");
    void slot.offsetWidth;
    slot.classList.add("go");
    clearTimeout(slot._flipTimer);
    slot._flipTimer = setTimeout(() => {
      slot._flipTimer = null;
      slot.querySelector(".flip-bottom .flip-text").textContent = ch;
      slot.classList.remove("go");
    }, 560);
  }

  // SVG 逐点补间：从当前点集插值到目标字形，得到连续的笔画形变。
  function morphTo(slot, ch) {
    const target = MORPH_PTS[ch] || MORPH_PTS["0"];
    // 发光副本同时带 .morph-path 与 .morph-path-ghost，且在 DOM 里排在前面；
    // 旧版 querySelector(".morph-path") 命中的是副本，主笔画因此从未更新。
    const path = slot.querySelector(".morph-path:not(.morph-path-ghost)");
    const ghost = slot.querySelector(".morph-path-ghost");
    if (slot._morphRAF) cancelAnimationFrame(slot._morphRAF);
    const from = (slot._pts || target).map((p) => [p[0], p[1]]);
    const start = performance.now();
    const dur = 520;
    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const e = easeInOut(t);
      const cur = [];
      for (let i = 0; i < MORPH_N; i++) {
        cur.push([
          from[i][0] + (target[i][0] - from[i][0]) * e,
          from[i][1] + (target[i][1] - from[i][1]) * e,
        ]);
      }
      slot._pts = cur;
      const d = morphPath(cur);
      path.setAttribute("d", d);
      if (ghost) ghost.setAttribute("d", d);
      if (t < 1) slot._morphRAF = requestAnimationFrame(frame);
      else slot._morphRAF = null;
    }
    slot._morphRAF = requestAnimationFrame(frame);
  }

  // —— 笔画形变：真实字形的几何形变 + 交叉融合 ——
  // 不用 clip-path 遮罩扫出（那只是「擦除露出」，不是形变）；也不换独立 SVG 骨骼
  // （那会让字形与所选字体/样式无关）。做法是：切字前把当前真实字形整块克隆成旧字快照，
  // 新字照常更新在底层；动画期间旧字逐渐挤压扭转淡出、新字从反向姿态舒展淡入，
  // 两者在时间上交叠，看起来是字形本身在流动变形。字体、描边、纹理、渐变、颜色动效全保留。
  // 注意：数字样式本身是「流体形变（morph）」时，morphTo 已在做真正的 32 点骨骼插值，
  // 这里绝不能再叠加形变层，否则会把骨骼插值盖住（用户看到的就是遮罩切换而非骨骼形变）。
  function captureGlyphHTML(slot) {
    clearGlyphMorph(slot);
    clearDigitTrans(slot);
    return slot.innerHTML;
  }

  // 双层退出/进入动效：旧字平滑退出、新字同步入场，避免旧字瞬间消失或与邻字相撞。
  const TRANS_DUR = {
    auto: 360, fade: 340, pop: 380, roll: 440, slide: 360, blur: 380,
    glitch: 300, wave: 440, elastic: 520, dissolve: 420, tumble: 480,
    ripple: 440, swing: 480, flip3d: 460, bounce: 480, squash: 440,
    spiral: 460, sheen: 460, magnet: 420, focus: 420,
  };

  function clearDigitTrans(slot) {
    if (!slot) return;
    if (slot._transTimer) { clearTimeout(slot._transTimer); slot._transTimer = null; }
    const ex = slot.querySelector(".digit-exit");
    if (ex) ex.remove();
    slot.classList.remove("trans-active");
    for (const cls of Array.from(slot.classList)) {
      if (cls.indexOf("trans-") === 0 || cls.indexOf("slot-") === 0) slot.classList.remove(cls);
    }
  }

  function runDigitTrans(slot, exitHtml, motionName) {
    if (occluded || !slot) return;
    clearDigitTrans(slot);
    const eff = motionName === "auto"
      ? ((cfg.style === "dot" || cfg.style === "segment") ? "fade" : "auto")
      : motionName;
    if (exitHtml) {
      const ex = document.createElement("div");
      ex.className = slot.className
        .replace(/\bglyph-(?:morphing|flow)\b/g, "")
        .replace(/\b(?:slot|trans)-[a-z0-9-]+\b/g, "")
        .trim();
      ex.classList.add("digit-exit");
      ex.setAttribute("aria-hidden", "true");
      ex.innerHTML = exitHtml;
      slot.insertBefore(ex, slot.firstChild);
      syncSnapAnimations(slot, ex);
    }
    void slot.offsetWidth;
    slot.classList.add("trans-active", exitHtml ? "trans-dual" : "trans-whole", "trans-" + eff);
    const dur = TRANS_DUR[eff] || 420;
    slot._transTimer = setTimeout(() => {
      slot._transTimer = null;
      clearDigitTrans(slot);
    }, dur + 50);
  }

  // 快照是新插入的 DOM，里面的 CSS 动画会从 0 重播；底层新字的扫光却已跑了一段，
  // 两层颜色不一致，交叉融合时就会看到「颜色突然变一下」。把快照内同名动画的进度
  // 对齐到底层正在运行的动画；老 WebView 没有 getAnimations 时，至少把叠加层的
  // 扫光位置钉在与原字相同处，避免跳色。
  function syncSnapAnimations(slot, snap) {
    const srcFx = slot.querySelector(".fx-text-overlay");
    const snapFx = snap.querySelector(".fx-text-overlay");
    let srcBgPos = "";
    if (srcFx && window.getComputedStyle) {
      try { srcBgPos = getComputedStyle(srcFx).backgroundPosition; } catch (e) { /* ignore */ }
    }
    let synced = false;
    if (slot.getAnimations && snap.getAnimations) {
      try {
        const times = Object.create(null);
        slot.getAnimations({ subtree: true }).forEach(function (a) {
          // 快照已经插入，必须排除它自己的动画，否则会把刚插入的 0 进度当成源。
          const target = a.effect && a.effect.target;
          if (target && target.closest && target.closest(".glyph-morph-snap, .digit-exit")) return;
          const n = a.animationName || "";
          if (n && times[n] === undefined) times[n] = a.currentTime;
        });
        snap.getAnimations({ subtree: true }).forEach(function (a) {
          const n = a.animationName || "";
          if (n && times[n] !== undefined && a.currentTime !== times[n]) {
            a.currentTime = times[n];
          }
        });
        synced = true;
      } catch (e) { synced = false; }
    }
    if (!synced && snapFx && srcBgPos) {
      snapFx.style.animation = "none";
      snapFx.style.backgroundPosition = srcBgPos;
    }
  }

  function insertGlyphSnap(slot, html) {
    // 更新完成后才插入旧字快照：复制 slot 自身的 class，让 .xxx-digit .face-digit
    // 这类后代选择器照常命中，描边/纹理/渐变/字体与真实字形完全一致。
    // 但去掉 slot-* 切换动效类，别让快照把整块动画再播一遍。
    const snap = document.createElement("div");
    snap.className = slot.className
      .replace(/\bglyph-morphing\b/g, "")
      .replace(/\bslot-[a-z0-9-]+\b/g, "")
      .trim();
    snap.classList.add("glyph-morph-snap");
    snap.setAttribute("aria-hidden", "true");
    snap.innerHTML = html;
    slot.insertBefore(snap, slot.firstChild);
    syncSnapAnimations(slot, snap);
  }

  // 逐点扭曲的置换场：给每个 slot 建一个独立的 SVG filter。
  // feTurbulence 生成连续的噪声位移场，feDisplacementMap 按该场对「真实字形渲染结果」
  // 做逐像素位移——每个像素的位移方向和幅度都不一样，这才是逐点扭曲；
  // 旧字快照与新字一起被扭曲并交叉融合，字体/描边/纹理/渐变/颜色动效全部原样保留。
  // feOffset 随时间平移噪声场，让形变像流体一样流动，而不是原地呼吸或整体缩放。
  const SVG_NS = "http://www.w3.org/2000/svg";
  const TS_FILTER_SLOT_SEL = ".gradient-digit, .fire-digit, .ice-digit, .rainbow-digit, .metal-digit, .candy-digit, .sparkle-digit, .terminal-digit, .hologram-digit, .glitchtv-digit";
  const gmPool = [];
  let gmSeq = 0;

  function gmDefs() {
    let svg = document.getElementById("peco-gm-defs");
    if (!svg) {
      svg = document.createElementNS(SVG_NS, "svg");
      svg.id = "peco-gm-defs";
      svg.setAttribute("aria-hidden", "true");
      svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
      const defs = document.createElementNS(SVG_NS, "defs");
      svg.appendChild(defs);
      document.body.appendChild(svg);
    }
    return svg.firstChild;
  }

  function createGMFilter(slot) {
    if (gmPool.length) {
      const reused = gmPool.pop();
      slot._gmFilter = reused;
      return reused;
    }
    const id = "peco-gm-f" + ++gmSeq;
    const filter = document.createElementNS(SVG_NS, "filter");
    filter.setAttribute("id", id);
    filter.setAttribute("x", "-60%");
    filter.setAttribute("y", "-60%");
    filter.setAttribute("width", "220%");
    filter.setAttribute("height", "220%");
    filter.setAttribute("color-interpolation-filters", "sRGB");
    const turb = document.createElementNS(SVG_NS, "feTurbulence");
    // 噪声源区域远大于置换区域，防止 feOffset 平移把透明边界拉入置换图造成竖向撕裂线。
    turb.setAttribute("x", "-100%");
    turb.setAttribute("y", "-100%");
    turb.setAttribute("width", "300%");
    turb.setAttribute("height", "300%");
    turb.setAttribute("type", "fractalNoise");
    turb.setAttribute("baseFrequency", "0.018 0.028");
    turb.setAttribute("numOctaves", "2");
    turb.setAttribute("seed", String(1 + (gmSeq % 9)));
    turb.setAttribute("result", "gmNoise");
    const flow = document.createElementNS(SVG_NS, "feOffset");
    flow.setAttribute("in", "gmNoise");
    flow.setAttribute("dx", "0");
    flow.setAttribute("dy", "0");
    flow.setAttribute("result", "gmFlow");
    const disp = document.createElementNS(SVG_NS, "feDisplacementMap");
    disp.setAttribute("in", "SourceGraphic");
    disp.setAttribute("in2", "gmFlow");
    disp.setAttribute("scale", "0");
    disp.setAttribute("xChannelSelector", "R");
    disp.setAttribute("yChannelSelector", "G");
    filter.appendChild(turb);
    filter.appendChild(flow);
    filter.appendChild(disp);
    gmDefs().appendChild(filter);
    const rec = { id, filter, turb, flow, disp };
    slot._gmFilter = rec;
    return rec;
  }

  function clearGlyphMorph(slot) {
    if (slot._glyphRAF) cancelAnimationFrame(slot._glyphRAF);
    slot._glyphRAF = null;
    const snap = slot.querySelector(".glyph-morph-snap");
    if (snap) snap.remove();
    slot.classList.remove("glyph-morphing", "glyph-flow");
    slot.style.removeProperty("--gm-t");
    const targets = slot._gmTargets || [slot];
    for (let i = 0; i < targets.length; i++) targets[i].style.removeProperty("filter");
    slot._gmTargets = null;
    if (slot._gmFilter) {
      const rec = slot._gmFilter;
      slot._gmFilter = null;
      rec.disp.setAttribute("scale", "0");
      rec.flow.setAttribute("dx", "0");
      rec.flow.setAttribute("dy", "0");
      if (gmPool.length < 12) gmPool.push(rec);
      else rec.filter.remove();
    }
  }

  // 位移场驱动：有旧字快照时做「旧字淡出 / 新字淡入 + 逐点扭曲」；
  // flip 翻页样式只作用于内部 .flip-text 字形，不弯曲实体翻页牌边框/阴影与 3D 透视；
  // 自带 --ts-filter 的 10 种样式串联原阴影，避免形变期间阴影闪断。
  function glyphMorph(slot, amp) {
    const hasSnap = !!slot.querySelector(".glyph-morph-snap");
    slot.classList.add(hasSnap ? "glyph-morphing" : "glyph-flow");
    const f = slot._gmFilter || createGMFilter(slot);
    const isFlip = slot.classList.contains("flip-tile");
    const targets = isFlip ? Array.prototype.slice.call(slot.querySelectorAll(".flip-text")) : [slot];
    slot._gmTargets = targets;
    let baseFilter = "";
    if (!isFlip && slot.matches && slot.matches(TS_FILTER_SLOT_SEL)) {
      const raw = getComputedStyle(slot).getPropertyValue("--ts-filter").trim();
      if (raw && raw !== "none") baseFilter = " " + raw;
    }
    const filterVal = "url(#" + f.id + ")" + baseFilter;
    for (let i = 0; i < targets.length; i++) targets[i].style.setProperty("filter", filterVal);
    const strength = amp || 14;
    const start = performance.now();
    const dur = 500;
    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const e = easeInOut(t);
      slot.style.setProperty("--gm-t", e.toFixed(4));
      // 置换强度走柔和钟形：首尾归零，收尾无残余扭曲。
      f.disp.setAttribute("scale", (Math.sin(Math.PI * e) * strength).toFixed(1));
      f.flow.setAttribute("dx", (-20 * e).toFixed(1));
      f.flow.setAttribute("dy", (8 * e).toFixed(1));
      if (t < 1) {
        slot._glyphRAF = requestAnimationFrame(frame);
      } else {
        clearGlyphMorph(slot);
      }
    }
    slot._glyphRAF = requestAnimationFrame(frame);
  }

  // 切换动效统一加在「整块数字」外层：
  // 内层字形自带的常驻动画（火焰、灯管、彩虹、全息等）照常播放，
  // 用户选的 motion 也不会被样式自己的 animation 覆盖掉。
  function applySlotMotion(slot) {
    if (occluded) return;
    const m = cfg.motion || "auto";
    if (m === "glyphmorph") return;
    if (m === "auto" && STYLE_OWN_ANIM.includes(cfg.style)) return;
    runDigitTrans(slot, null, m);
  }

  function settleDigit(slot, ch) {
    if (!slot) return;
    if (slot._morphRAF) { cancelAnimationFrame(slot._morphRAF); slot._morphRAF = null; }
    if (slot._glyphRAF) clearGlyphMorph(slot);
    clearDigitTrans(slot);
    if (slot._flipTimer) { clearTimeout(slot._flipTimer); slot._flipTimer = null; }
    if (cfg.style === "flip") {
      setFlipInstant(slot, ch);
    } else if (cfg.style === "morph") {
      slot._pts = (MORPH_PTS[ch] || MORPH_PTS["0"]).map((p) => [p[0], p[1]]);
      const d = morphPath(slot._pts);
      const path = slot.querySelector(".morph-path:not(.morph-path-ghost)");
      const ghost = slot.querySelector(".morph-path-ghost");
      if (path) path.setAttribute("d", d);
      if (ghost) ghost.setAttribute("d", d);
    } else if (cfg.style === "dot") {
      setDot(slot, ch);
    } else if (cfg.style === "segment") {
      setSegment(slot, ch);
    } else {
      const d = slot.querySelector(".face-digit");
      const fxText = slot.querySelector(".fx-text-overlay");
      if (fxText) fxText.textContent = ch;
      if (d) d.textContent = ch;
    }
    slot.classList.remove("glyph-morphing", "glyph-flow");
    const fd = slot.querySelector(".face-digit");
    if (fd) fd.classList.remove("anim");
    const fx = slot.querySelector(".fx-text-overlay");
    if (fx) fx.classList.remove("anim");
    slot.dataset.value = ch;
  }

  function setDigit(slot, ch) {
    if (!slot || slot.dataset.value === ch) return;
    if (occluded) { settleDigit(slot, ch); return; }
    const m = cfg.motion || "auto";
    clearDigitTrans(slot);
    if (cfg.style === "flip") {
      clearGlyphMorph(slot);
      if (m === "auto") {
        flipTo(slot, ch);
      } else if (m === "glyphmorph") {
        setFlipInstant(slot, ch);
        glyphMorph(slot, 10);
      } else {
        setFlipInstant(slot, ch);
        runDigitTrans(slot, null, m);
      }
      slot.dataset.value = ch;
      schedulePunchAnim(560);
      return;
    }
    if (cfg.style === "morph") {
      clearGlyphMorph(slot);
      morphTo(slot, ch);
      if (m === "glyphmorph") glyphMorph(slot, 10);
      else if (m !== "auto") runDigitTrans(slot, null, m);
      slot.dataset.value = ch;
      schedulePunchAnim(560);
      return;
    }
    const prevHTML = captureGlyphHTML(slot);
    if (cfg.style === "dot") {
      setDot(slot, ch);
    } else if (cfg.style === "segment") {
      setSegment(slot, ch);
    } else {
      const d = slot.querySelector(".face-digit");
      const fxText = slot.querySelector(".fx-text-overlay");
      if (fxText) fxText.textContent = ch;
      if (d) d.textContent = ch;
    }
    if (m === "glyphmorph") {
      insertGlyphSnap(slot, prevHTML);
      glyphMorph(slot, 14);
    } else {
      const isMatrix = cfg.style === "dot" || cfg.style === "segment";
      const useDual = !isMatrix || m === "auto" || m === "fade";
      runDigitTrans(slot, useDual ? prevHTML : null, m);
    }
    slot.dataset.value = ch;
    schedulePunchAnim(560);
  }

  // —— 时间 ——
  function periodOf(h) {
    if (h < 5) return "凌晨";
    if (h < 9) return "早晨";
    if (h < 12) return "上午";
    if (h < 14) return "中午";
    if (h < 18) return "下午";
    if (h < 21) return "晚上";
    return "深夜";
  }

  let lastDateInfoKey = "";
  function renderTime() {
    if (!cfg) return;
    ensureStructure();
    const d = new Date();
    // 环形表盘 / 进度条样式：秒进度写进 CSS 变量，由 CSS 绘制。
    const h = d.getHours(); // 固定 24 小时制
    const lv = levels();
    const chars = (pad2(h) + pad2(d.getMinutes()) + (lv.seconds ? pad2(d.getSeconds()) : "")).split("");
    digitSlots.forEach((slot, i) => setDigit(slot, chars[i] || "0"));
    // 宿主 PR #336 每秒复核遮挡，露出来一定会发 occluded:false：被盖住时只静默落字，
    // 跳过表盘进度、日期/农历/时段等看不见的视觉写入。leaveOccluded() 会补一次完整渲染。
    if (occluded) return;
    const p = (d.getSeconds() + d.getMilliseconds() / 1000) / 60;
    dial.style.setProperty("--p", String(p));
    bar.style.setProperty("--p", String(p));

    const en = activeLang() === "en";
    const infoKey = [
      d.getFullYear(), d.getMonth(), d.getDate(), h, en ? 1 : 0,
      lv.year ? 1 : 0, lv.date ? 1 : 0, lv.weekday ? 1 : 0,
      lv.lunar ? 1 : 0, lv.terms ? 1 : 0, lv.period,
    ].join("|");
    if (infoKey === lastDateInfoKey) return;
    lastDateInfoKey = infoKey;

    const mdEn = lv.date ? MONTH_EN[d.getMonth()] + " " + d.getDate() : "";
    dateEl.textContent = en
      ? (mdEn && lv.year ? mdEn + ", " + d.getFullYear() : mdEn || (lv.year ? String(d.getFullYear()) : ""))
      : ((lv.year ? d.getFullYear() + "年" : "") + (lv.date ? (d.getMonth() + 1) + "月" + d.getDate() + "日" : ""));
    weekdayEl.textContent = (en ? WEEK_EN : WEEK)[d.getDay()];
    const lu = window.PecoLunar.lunar(d);
    const tm = window.PecoLunar.terms(d);
    let text = lv.lunar && lu ? (en ? lu.textEn : lu.text) : "";
    if (lv.terms) {
      if (tm.today) {
        text += (text ? " · " : "") + (en ? "Today " + tm.today.nameEn : "今日" + tm.today.name);
      } else if (tm.next) {
        const termName = en ? tm.next.nameEn : tm.next.name;
        const termDate = en
          ? MONTH_EN[tm.next.m - 1] + " " + tm.next.d
          : tm.next.m + "月" + tm.next.d + "日";
        text += (text ? " · " : "") + termName + " " + termDate;
      }
    }
    lunarEl.textContent = text;

    if (lv.period === 1 || (en && lv.period > 0)) periodEl.textContent = h < 12 ? "AM" : "PM";
    else if (lv.period === 2) periodEl.textContent = h < 12 ? "上午" : "下午";
    else if (lv.period === 3) periodEl.textContent = periodOf(h);
    else periodEl.textContent = "";
    // 不再每秒重绘镂空遮罩：数字变化由 setDigit → schedulePunchAnim 逐帧处理，
    // 尺寸变化由 fit() 处理，结构/设置变化由 applyAll() 处理。静止时零 canvas 开销。
  }

  // —— 天气 ——
  function renderWeather(skipFit) {
    const lv = levels();
    const en = activeLang() === "en";
    const st = weather ? weather.state : null;
    const d = st && st.data;
    if (!d) {
      wxIcon.innerHTML = "";
      wxTemp.textContent = st && st.loading ? "…" : "";
      if (wxStale) { wxStale.textContent = ""; wxStale.classList.add("off"); }
      wxCond.textContent = "";
      wxFeels.textContent = "";
      wxHumid.textContent = "";
      wxRange.textContent = "";
      wxCity.textContent = "";
    } else {
      const W = window.PecoWeather;
      wxIcon.innerHTML = W.iconSvg(W.kindOf(d.code, d.isDay));
      wxCond.textContent = W.describe(d.code, en);
      wxTemp.textContent = d.temperature === null ? "—" : Math.round(d.temperature) + "°C";
      if (wxStale) {
        wxStale.textContent = st.stale ? (en ? "cached" : "缓存") : "";
        wxStale.classList.toggle("off", !st.stale || !lv.temp);
      }
      wxRange.textContent =
        d.high !== null && d.low !== null ? Math.round(d.high) + "° / " + Math.round(d.low) + "°" : "";
      // 英文模式优先显示地理编码拿到的英文地名，没有则退回用户填的原值。
      wxCity.textContent = (en && st.place && st.place.enLabel) ? st.place.enLabel : (cfg.wx.city || "");
      wxFeels.textContent = d.feels === null ? "" : (en ? "Feels " : "体感 ") + Math.round(d.feels) + "°";
      const parts = [];
      if (d.humidity !== null) parts.push((en ? "Humidity " : "湿度 ") + Math.round(d.humidity) + "%");
      if (d.aqi !== null) parts.push((en ? "AQI " : "空气 ") + W.aqiLabel(d.aqi, en) + " " + Math.round(d.aqi));
      wxHumid.textContent = parts.join(" · ");
    }
    void lv;
    if (skipFit !== true) fit();
    emitSettingsChange("weather");
  }

  function setCity(city) {
    if (!weather) return;
    weather.setCity(city, cfg.places).then(() => {
      save();
      renderWeather();
    });
  }

  let reconcileTick = 0;
  // 秒针调度器：hide 时整条停掉（连 setTimeout 都不再排），show 时重新按整秒对齐。
  // 这样隐藏期间完全没有脚本活动，不会出现「后台每秒空转」的功耗。
  let tickTimer = null;
  function armTick() {
    if (tickTimer || !pluginShown) return;
    tickTimer = setTimeout(tick, 1000 - (Date.now() % 1000) + 8);
  }
  function stopTick() {
    if (tickTimer) { clearTimeout(tickTimer); tickTimer = null; }
  }

  function tick() {
    tickTimer = null;
    if (cfg && pluginShown) {
      renderTime();
      // 颜色复核降为低频兜底（每 6 秒一次）：主题事件、show、visibilitychange、
      // focus、matchMedia 都已直接驱动 applyLook()。这里只防宿主把 theme 事件整条吞掉
      // 的极端情况；6 秒足够让漏掉的颜色自己恢复，又不会每秒做一次比对。
      // 遮挡静默时彻底跳过：宿主每秒复核遮挡并在露出时发事件，leaveOccluded() 会落位颜色。
      if (!occluded && ++reconcileTick % 6 === 0) reconcileLook();
    }
    armTick();
  }

  // —— 插件内置 GUI 设置页状态与桥接 ——
  // 完全取代宿主 pf.settings：配置保存在 <fenceId>-config.json + localStorage，
  // 平时保持零常驻 UI；左键长按 650ms 或鼠标移至右上角点击⚙打开。
  const LONG_PRESS_MS = 650;
  const LONG_PRESS_SHOW_MS = 180;
  let settingsOpen = false;
  let popOpen = false;
  let suppressDblClickUntil = 0;
  const settingsChangeCbs = [];

  function anyOverlayOpen() {
    return settingsOpen || popOpen;
  }
  function isSettingsUiTarget(t) {
    return !!(t && t.closest && t.closest(".pc-set-overlay, .pc-set-gear-zone, .pc-pop-overlay, #wp-auth-hint"));
  }
  function isInfoTriggerTarget(t) {
    return !!(t && t.closest && t.closest("#date, #weekday, #lunar, #period, #weather"));
  }
  function emitSettingsChange(reason) {
    if (!anyOverlayOpen() || !settingsChangeCbs.length) return;
    for (let i = 0; i < settingsChangeCbs.length; i++) {
      try { settingsChangeCbs[i](reason || "update"); } catch (e) { /* 忽略 UI 回调异常 */ }
    }
  }
  function openSettingsUi(tab) {
    if (window.PecoPopViews && typeof window.PecoPopViews.close === "function") {
      window.PecoPopViews.close();
    }
    if (window.PecoSettingsUI && typeof window.PecoSettingsUI.open === "function") {
      window.PecoSettingsUI.open(tab);
    }
  }
  function openPopView(kind) {
    if (window.PecoPopViews && typeof window.PecoPopViews.open === "function") {
      window.PecoPopViews.open(kind);
    }
  }
  function bindInfoViewTriggers() {
    const calEls = [dateEl, weekdayEl, lunarEl, periodEl];
    calEls.forEach((el) => {
      if (!el) return;
      el.classList.add("pc-clickable");
      el.addEventListener("pointerdown", (e) => { if (e && e.button !== 1) e.stopPropagation(); });
      el.addEventListener("dblclick", (e) => e.stopPropagation());
      el.addEventListener("click", (e) => {
        if (anyOverlayOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        openPopView("calendar");
      });
    });
    if (weatherEl) {
      weatherEl.classList.add("pc-clickable");
      weatherEl.addEventListener("pointerdown", (e) => { if (e && e.button !== 1) e.stopPropagation(); });
      weatherEl.addEventListener("dblclick", (e) => e.stopPropagation());
      weatherEl.addEventListener("click", (e) => {
        if (anyOverlayOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        openPopView("weather");
      });
    }
  }

  let holdRingEl = null;
  let holdRingCircle = null;
  function ensureHoldRing() {
    if (holdRingEl) return;
    const el = document.createElement("div");
    el.className = "pc-hold-ring";
    el.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 36 36");
    const bg = document.createElementNS(SVG_NS, "circle");
    bg.setAttribute("class", "pc-hold-bg");
    bg.setAttribute("cx", "18");
    bg.setAttribute("cy", "18");
    bg.setAttribute("r", "14");
    const fg = document.createElementNS(SVG_NS, "circle");
    fg.setAttribute("class", "pc-hold-fg");
    fg.setAttribute("cx", "18");
    fg.setAttribute("cy", "18");
    fg.setAttribute("r", "14");
    svg.appendChild(bg);
    svg.appendChild(fg);
    el.appendChild(svg);
    (document.body || document.documentElement).appendChild(el);
    holdRingEl = el;
    holdRingCircle = fg;
  }
  function showHoldRing(x, y) {
    ensureHoldRing();
    const maxW = Math.max(40, (window.innerWidth || 300) - 22);
    const maxH = Math.max(40, (window.innerHeight || 200) - 22);
    const lx = Math.max(22, Math.min(maxW, x));
    const ly = Math.max(22, Math.min(maxH, y));
    holdRingEl.style.left = lx + "px";
    holdRingEl.style.top = ly + "px";
    holdRingCircle.style.transition = "none";
    holdRingCircle.style.strokeDashoffset = "87.96";
    holdRingEl.classList.add("show");
    void holdRingEl.offsetWidth;
    const dur = Math.max(120, LONG_PRESS_MS - LONG_PRESS_SHOW_MS);
    holdRingCircle.style.transition = "stroke-dashoffset " + dur + "ms linear";
    holdRingCircle.style.strokeDashoffset = "0";
  }
  function hideHoldRing() {
    if (!holdRingEl) return;
    holdRingEl.classList.remove("show");
    if (holdRingCircle) {
      holdRingCircle.style.transition = "none";
      holdRingCircle.style.strokeDashoffset = "87.96";
    }
  }

  function bindLongPressSettings() {
    let pid = null;
    let sx = 0, sy = 0;
    let showTimer = null;
    let fireTimer = null;
    const cancel = () => {
      if (showTimer) { clearTimeout(showTimer); showTimer = null; }
      if (fireTimer) { clearTimeout(fireTimer); fireTimer = null; }
      hideHoldRing();
      pid = null;
    };
    stage.addEventListener("pointerdown", (e) => {
      if (!e || e.button !== 0 || anyOverlayOpen() || occluded) return;
      if (isSettingsUiTarget(e.target) || isInfoTriggerTarget(e.target)) return;
      if (pid !== null) cancel();
      pid = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      showTimer = setTimeout(() => {
        showTimer = null;
        if (pid === null || anyOverlayOpen()) return;
        stage.classList.remove("pressed");
        showHoldRing(sx, sy);
      }, LONG_PRESS_SHOW_MS);
      fireTimer = setTimeout(() => {
        fireTimer = null;
        if (pid === null || anyOverlayOpen()) return;
        cancel();
        suppressDblClickUntil = performance.now() + 450;
        openSettingsUi();
      }, LONG_PRESS_MS);
    });
    window.addEventListener("pointermove", (e) => {
      if (pid === null || !e || e.pointerId !== pid) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) cancel();
    }, true);
    window.addEventListener("pointerup", (e) => {
      if (pid !== null && e && e.pointerId === pid) cancel();
    }, true);
    window.addEventListener("pointercancel", (e) => {
      if (pid !== null && e && e.pointerId === pid) cancel();
    }, true);
    stage.addEventListener("pointerleave", cancel);
    window.addEventListener("blur", cancel);
  }

  // 右上角隐藏式⚙按钮：默认完全透明不占视觉空间，鼠标指向角落区域才淡入。
  function mountSettingsGear() {
    if (document.querySelector(".pc-set-gear-zone")) return;
    const zone = document.createElement("div");
    zone.className = "pc-set-gear-zone";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pc-set-gear";
    btn.setAttribute("aria-label", "打开设置");
    btn.setAttribute("title", "设置（也可左键长按打开）");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.9"/>' +
      '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
      'stroke-linejoin="round" d="M12 2.8v2.1M12 19.1v2.1M4.6 5.6l1.5 1.5M17.9 18.9l1.5 1.5' +
      'M2.8 12h2.1M19.1 12h2.1M4.6 18.4l1.5-1.5M17.9 5.1l1.5-1.5"/>' +
      '</svg>';
    btn.addEventListener("pointerdown", (e) => { if (e && e.button !== 1) e.stopPropagation(); });
    btn.addEventListener("dblclick", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openSettingsUi();
    });
    zone.appendChild(btn);
    (document.body || document.documentElement).appendChild(zone);
  }

  function buildWallpaperMeta() {
    const all = cfg && cfg.wallpaper ? parseWallpaperEntries(cfg.wallpaper) : [];
    const active = cfg ? get("wallpaperSource") : -1;
    const deniedSet = new Set(wallpaperDenied.map(normPath));
    const currentSource = active >= 0 && active < all.length
      ? active
      : (Number.isFinite(imageSourceIdx[folderIndex]) ? imageSourceIdx[folderIndex] : -1);
    return {
      lang: activeLang(),
      theme: hostTheme,
      effTheme: cfg ? effectiveTheme() : hostTheme,
      wpHsl: wpHsl ? wpHsl.slice() : null,
      wpLuminance,
      sources: all,
      sourceNames: all.map((p) => p.split(/[\\/]/).pop() || p),
      deniedIndices: all.map((p, i) => (deniedSet.has(normPath(p)) ? i : -1)).filter((i) => i >= 0),
      deniedCount: wallpaperDenied.length,
      counts: all.map((p, i) => (Number.isFinite(sourceCounts[i]) ? sourceCounts[i] : -1)),
      activeSource: active,
      currentSource,
      currentSub: subDirOf(all, currentSource),
      total: folderImages.length,
      index: folderImages.length ? folderIndex + 1 : 0,
      currentFile: folderImages.length ? ((folderImages[folderIndex] || "").split(/[\\/]/).pop() || "") : "",
      weather: weather ? weather.state : null,
      version: "1.6.0",
    };
  }

  function previewWallpaperFx() {
    if (!cfg || !cfg.wallpaper || cfg.noWallpaper) return false;
    if (folderImages && folderImages.length >= 2) {
      nextWallpaper(false);
      return true;
    }
    const src = wallpaperCurSrc || wallpaperUrl;
    if (!src) return false;
    finishWallpaperFx();
    playWallpaperFx(src, src, fxCurrentSpec(), true);
    return true;
  }

  function replayCurrentMotion() {
    if (!cfg || occluded) return;
    const m = cfg.motion || "auto";
    digitSlots.forEach((slot) => {
      const ch = slot.dataset.value || "0";
      clearGlyphMorph(slot);
      clearDigitTrans(slot);
      if (cfg.style === "flip") {
        if (m === "auto") flipTo(slot, ch);
        else if (m === "glyphmorph") { setFlipInstant(slot, ch); glyphMorph(slot, 10); }
        else { setFlipInstant(slot, ch); runDigitTrans(slot, null, m); }
        return;
      }
      if (cfg.style === "morph") {
        morphTo(slot, ch);
        if (m === "glyphmorph") glyphMorph(slot, 10);
        else if (m !== "auto") runDigitTrans(slot, null, m);
        return;
      }
      const html = captureGlyphHTML(slot);
      if (m === "glyphmorph") {
        insertGlyphSnap(slot, html);
        glyphMorph(slot, 14);
      } else {
        const isMatrix = cfg.style === "dot" || cfg.style === "segment";
        const useDual = !isMatrix || m === "auto" || m === "fade";
        runDigitTrans(slot, useDual ? html : null, m);
      }
    });
  }

  async function importConfigJson(text) {
    let raw;
    try { raw = JSON.parse(String(text || "")); }
    catch (e) { return { ok: false, error: "JSON 格式无效" }; }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, error: "配置必须是 JSON 对象" };
    }
    const prevWp = cfg.wallpaper;
    const nextCfg = window.PecoStore.normalizeConfig(raw);
    cfg = nextCfg;
    window.PecoStore.save(cfg);
    window.PecoStore.flushNow();
    if (cfg.wallpaper !== prevWp) await loadWallpaperList(cfg.wallpaper);
    applyAll();
    if (weather && cfg.wx && cfg.wx.city) setCity(cfg.wx.city);
    emitSettingsChange("import");
    return { ok: true };
  }

  async function resetConfigDefaults(keepWallpaper) {
    const prevWp = cfg.wallpaper;
    cfg = window.PecoStore.cloneDefaults(keepWallpaper ? cfg : null);
    window.PecoStore.save(cfg);
    window.PecoStore.flushNow();
    if (cfg.wallpaper !== prevWp) await loadWallpaperList(cfg.wallpaper);
    applyAll();
    if (weather && cfg.wx && cfg.wx.city) setCity(cfg.wx.city);
    notifyWallpaper();
    emitSettingsChange("reset");
  }

  window.PecoClockBridge = {
    getConfig: () => cfg,
    getState: buildWallpaperMeta,
    isOpen: () => settingsOpen,
    setOpenState(open) {
      settingsOpen = !!open;
      document.body.classList.toggle("pc-set-open", settingsOpen);
      if (!settingsOpen && window.PecoStore) window.PecoStore.flushNow();
      if (settingsOpen) emitSettingsChange("open");
    },
    setPopOpenState(open) {
      popOpen = !!open;
      document.body.classList.toggle("pc-pop-open", popOpen);
      if (popOpen) emitSettingsChange("open");
    },
    openPopView,
    getUiTheme: () => (cfg && ["auto", "light", "dark"].includes(cfg.uiTheme)) ? cfg.uiTheme : "auto",
    setUiTheme(val) {
      if (!cfg) return;
      cfg.uiTheme = ["auto", "light", "dark"].includes(val) ? val : "auto";
      document.body.dataset.uitheme = cfg.uiTheme;
      save();
      emitSettingsChange("theme");
    },
    cycleUiTheme() {
      const order = ["auto", "light", "dark"];
      const cur = (cfg && order.includes(cfg.uiTheme)) ? cfg.uiTheme : "auto";
      const next = order[(order.indexOf(cur) + 1) % order.length];
      this.setUiTheme(next);
      return next;
    },
    closeAnyOverlay() {
      if (window.PecoPopViews && window.PecoPopViews.isOpen()) window.PecoPopViews.close();
      if (window.PecoSettingsUI && window.PecoSettingsUI.isOpen()) window.PecoSettingsUI.close();
    },
    patch(fn, opts) {
      if (!cfg || typeof fn !== "function") return;
      const prevTone = cfg.look && cfg.look.textTone;
      fn(cfg);
      save();
      if (cfg.look && cfg.look.textTone !== prevTone) armThemeFade();
      if (opts && opts.lookOnly) applyLook();
      else applyAll();
      if (!opts || !opts.silentNotify) notifyWallpaper();
      emitSettingsChange("patch");
    },
    replayMotion: replayCurrentMotion,
    previewWallpaperFx,
    pickWallpaper: (kind) => pickWallpaper(kind),
    addWallpaperFolder: () => addWallpaperFolder(),
    authorizeNextFolder: () => authorizeNextWallpaperFolder(),
    removeSource: (i) => removeWallpaperSource(i),
    moveSource: (i, dir) => moveWallpaperSource(i, dir),
    selectSource: (i) => selectWallpaperSource(i),
    clearWallpaper: () => clearWallpaper(),
    nextWallpaper: () => nextWallpaper(false),
    toggleAutoRotate: () => toggleAutoRotate(),
    toggleNoWallpaper: () => toggleNoWallpaper(),
    toggleHoverOpaque: () => toggleHoverOpaque(),
    refreshWeather: (city) => {
      if (!cfg) return;
      if (typeof city === "string" && city.trim()) {
        cfg.wx.city = city.trim();
        save();
        setCity(cfg.wx.city);
      } else if (weather) {
        weather.refresh(true);
      }
    },
    exportConfig: () => JSON.stringify(cfg, null, 2),
    importConfig: importConfigJson,
    resetDefaults: resetConfigDefaults,
    onChange(fn) {
      if (typeof fn === "function") settingsChangeCbs.push(fn);
    },
  };

  // 右键菜单由宿主弹出：Chromium 在右键按下时也可能让 .stage 进入 :active，
  // 从而误触发液态玻璃的按压动画。改为只认左键按下的 .pressed 类。
  function bindPressEffect() {
    stage.addEventListener("pointerdown", (e) => {
      if (e && e.button !== 0) return;
      if (anyOverlayOpen() || isSettingsUiTarget(e && e.target) || isInfoTriggerTarget(e && e.target)) return;
      stage.classList.add("pressed");
    });
    const release = () => stage.classList.remove("pressed");
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);
  }

  // 中键快捷：单击（<600ms）切无壁纸模式，长按（≥600ms）切悬浮显示，双击切暂停/继续轮播。
  // 单击动作延迟 320ms 再执行：窗口内再次按下并抬起则改判为双击，避免先切一次无壁纸。
  // 宿主会把 WM_MBUTTONDOWN/UP 转给网页层并捕获鼠标，因此在 window 上收 pointerup；
  // 同时阻止中键默认的自动滚动（auxclick / mousedown）。
  // 反馈：按住 160ms 后显示长按进度条（短按不闪），每次操作执行后显示结果胶囊提示。
  function bindMiddleShortcuts() {
    let pointerId = null;
    let downAt = 0;
    let timer = null;
    let longFired = false;
    let singleTimer = null;
    let doubleCandidate = false;
    const clearSingle = () => {
      if (singleTimer) clearTimeout(singleTimer);
      singleTimer = null;
    };
    const clearHoldShow = () => {
      if (mkeyHoldShowTimer) {
        clearTimeout(mkeyHoldShowTimer);
        mkeyHoldShowTimer = null;
      }
    };
    const cancel = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      clearHoldShow();
      hideMkeyHold();
      pointerId = null;
      downAt = 0;
      longFired = false;
    };
    // 任意弹窗（日历/天气/设置）打开时，鼠标滚轮单击直接关闭并回到时间视图。
    let overlayMiddlePid = null;
    window.addEventListener("pointerdown", (e) => {
      if (!e || e.button !== 1 || !anyOverlayOpen()) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      overlayMiddlePid = e.pointerId;
    }, true);
    window.addEventListener("pointerup", (e) => {
      if (!e || e.button !== 1 || overlayMiddlePid === null) return;
      if (e.pointerId !== overlayMiddlePid) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      overlayMiddlePid = null;
      if (window.PecoClockBridge && window.PecoClockBridge.closeAnyOverlay) {
        window.PecoClockBridge.closeAnyOverlay();
      }
    }, true);
    window.addEventListener("mousedown", (e) => {
      if (e && e.button === 1 && anyOverlayOpen()) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    window.addEventListener("auxclick", (e) => {
      if (e && e.button === 1 && anyOverlayOpen()) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    window.addEventListener("blur", () => { overlayMiddlePid = null; });
    stage.addEventListener("pointerdown", (e) => {
      if (!e || e.button !== 1 || anyOverlayOpen() || isSettingsUiTarget(e.target)) return;
      if (e.cancelable) e.preventDefault();
      if (pointerId !== null) cancel();
      // 上一次短按的单击动作还没执行：这次若是短按就是双击。
      // 第二次按下立即清除待执行的单击计时器，避免按住超过 320ms 时误触发「切无壁纸」。
      doubleCandidate = singleTimer !== null;
      if (doubleCandidate) clearSingle();
      pointerId = e.pointerId;
      downAt = performance.now();
      longFired = false;
      clearHoldShow();
      mkeyHoldShowTimer = setTimeout(() => {
        mkeyHoldShowTimer = null;
        if (pointerId === null || longFired) return;
        showMkeyToastMessage(activeLang() === "zh" ? "长按 · 悬浮显示" : "Hold · Hover display", true);
      }, 160);
      timer = setTimeout(() => {
        timer = null;
        if (pointerId === null) return;
        clearHoldShow();
        longFired = true;
        doubleCandidate = false;
        toggleHoverOpaque();
      }, MIDDLE_HOLD_MS);
    });
    const finish = (e) => {
      if (!e || e.button !== 1 || e.pointerId !== pointerId) return;
      if (e.cancelable) e.preventDefault();
      const held = performance.now() - downAt;
      const wasLong = longFired;
      const dbl = doubleCandidate;
      cancel();
      doubleCandidate = false;
      if (wasLong || held >= MIDDLE_HOLD_MS) return;
      if (dbl) {
        toggleAutoRotate();
        return;
      }
      if (singleTimer) clearSingle();
      singleTimer = setTimeout(() => {
        singleTimer = null;
        doubleCandidate = false;
        toggleNoWallpaper();
      }, MIDDLE_DOUBLE_MS);
    };
    window.addEventListener("pointerup", finish, true);
    window.addEventListener("pointercancel", (e) => {
      if (e && e.pointerId === pointerId) {
        cancel();
        doubleCandidate = false;
      }
    }, true);
    window.addEventListener("blur", cancel);
    stage.addEventListener("mousedown", (e) => {
      if (e && e.button === 1 && e.cancelable) e.preventDefault();
    });
    stage.addEventListener("auxclick", (e) => {
      if (e && e.button === 1 && e.cancelable) e.preventDefault();
    });
  }

  // —— 布局监听（页面内无点击交互，时间固定 24 小时制）——
  if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
  window.addEventListener("resize", fit);
  bindPressEffect();
  bindMiddleShortcuts();
  bindLongPressSettings();
  bindInfoViewTriggers();
  mountSettingsGear();

  // 多图/文件夹模式下支持双击切换下一张壁纸（单张或无壁纸时不触发）。
  document.addEventListener("dblclick", (e) => {
    if (e && e.button !== 0) return; // 中键双击走暂停轮播，不切壁纸
    if (anyOverlayOpen() || performance.now() < suppressDblClickUntil) return;
    if (isSettingsUiTarget(e && e.target) || isInfoTriggerTarget(e && e.target)) return;
    if (!cfg || !cfg.wallpaper) return;
    if (cfg.noWallpaper) return; // 无壁纸模式：看不到图，不响应双击切图
    if (!folderImages || folderImages.length < 2) return;
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    nextWallpaper(false);
  });

  // —— 启动 ——
  async function start() {
    // 主题事件可能在配置异步读取期间就到：先登记，避免启动期事件丢失。
    // 注意：事件本身不可靠（宿主 set_theme 值未变时提前 return、event() 在 live 为 None 时静默丢弃），
    // 所以真正兜底靠 tick() 里每 6 秒一次的 reconcileLook()，不能只依赖这里。
    if (pf && typeof pf.on === "function") {
      pf.on("theme", (t) => {
        const next = t === "dark" ? "dark" : "light";
        if (next === hostTheme) return;
        const prevEff = cfg ? effectiveTheme() : null;
        hostTheme = next;
        if (pendingThemeVisual) clearTimeout(pendingThemeVisual);
        // 宿主通常是「鼠标进入 → 重绘 → set_theme」，但 WebView 的事件顺序并不保证。
        // 延后一帧，让 pointerenter / :hover 先有机会落地；悬浮中间态不播颜色过渡。
        pendingThemeVisual = setTimeout(() => {
          pendingThemeVisual = null;
          // 遮挡时不做视觉更新：宿主每秒复核遮挡，露出时 leaveOccluded() 会统一落位。
          if (occluded || pointerInsideStage || stage.matches(":hover")) return;
          if (cfg) {
            // 自身壁纸可见时 effectiveTheme 不随 hostTheme 变化，不必重跑 applyLook：
            // 动态壁纸频繁翻转宿主主题时，重跑会让壁纸反复 decode、可能再引入闪帧。
            if (effectiveTheme() === prevEff) return;
            armThemeFade();
            applyLook();
            fit();
          }
        }, 60);
      });
    }
    if (pf && typeof pf.on === "function") {
      pf.on("message", (m) => {
        if (!m) return;
        if (m.type === "peco-clock:pick-wallpaper") {
          if (cfg) pickWallpaper("file");
          else pendingWallpaperPick = true;
        } else if (m.type === "peco-clock:pick-wallpaper-folder") {
          if (cfg) pickWallpaper("folder");
          else pendingFolderPick = true;
        } else if (m.type === "peco-clock:add-wallpaper-folder") {
          if (cfg) addWallpaperFolder();
          else pendingAddFolder = true;
        } else if (m.type === "peco-clock:next-wallpaper") {
          if (cfg) nextWallpaper(false);
          else pendingNextWallpaper = true;
        } else if (m.type === "peco-clock:clear-wallpaper") {
          if (cfg) clearWallpaper();
        } else if (m.type === "peco-clock:remove-source") {
          if (cfg) removeWallpaperSource(m.index);
          else pendingRemoveSource = m.index;
        } else if (m.type === "peco-clock:move-source") {
          if (cfg) moveWallpaperSource(m.index, m.dir);
          else pendingMoveSource = { index: m.index, dir: m.dir };
        } else if (m.type === "peco-clock:set-order") {
          if (cfg) setWallpaperOrder(m.value);
          else pendingSetOrder = m.value;
        } else if (m.type === "peco-clock:set-shadow") {
          if (cfg) setShadow(m.value);
          else pendingSetShadow = m.value;
        } else if (m.type === "peco-clock:toggle-auto-rotate") {
          if (cfg) toggleAutoRotate();
          else pendingToggleRotate = true;
        } else if (m.type === "peco-clock:toggle-no-wallpaper") {
          if (cfg) toggleNoWallpaper();
          else pendingToggleNoWallpaper = true;
        } else if (m.type === "peco-clock:toggle-hover-opaque") {
          if (cfg) toggleHoverOpaque();
          else pendingToggleHoverOpaque = true;
        } else if (m.type === "peco-clock:select-source") {
          if (cfg) selectWallpaperSource(m.index);
          else pendingSelectSource = m.index;
        }
      });
    }
    cfg = await window.PecoStore.load();
    cache = await window.PecoStore.readCache();
    syncHostTheme();

    weather = window.PecoWeather.create({
      readCache: () => cache,
      writeCache: (obj) => {
        cache = obj;
        window.PecoStore.writeCache(obj);
      },
      wantAir: () => levels().humid || popOpen,
      onUpdate: () => renderWeather(),
    });

    if (cfg.wallpaper) await loadWallpaperList(cfg.wallpaper, true);
    applyAll();
    if (pendingWallpaperPick) {
      pendingWallpaperPick = false;
      pickWallpaper("file");
    }
    if (pendingFolderPick) {
      pendingFolderPick = false;
      pickWallpaper("folder");
    }
    if (pendingAddFolder) {
      pendingAddFolder = false;
      addWallpaperFolder();
    }
    if (pendingNextWallpaper) {
      pendingNextWallpaper = false;
      nextWallpaper(false);
    }
    if (pendingToggleRotate) {
      pendingToggleRotate = false;
      toggleAutoRotate();
    }
    if (pendingToggleNoWallpaper) {
      pendingToggleNoWallpaper = false;
      toggleNoWallpaper();
    }
    if (pendingToggleHoverOpaque) {
      pendingToggleHoverOpaque = false;
      toggleHoverOpaque();
    }
    if (pendingRemoveSource !== null) {
      const idx = pendingRemoveSource;
      pendingRemoveSource = null;
      removeWallpaperSource(idx);
    }
    if (pendingMoveSource !== null) {
      const mv = pendingMoveSource;
      pendingMoveSource = null;
      moveWallpaperSource(mv.index, mv.dir);
    }
    if (pendingSetOrder !== null) {
      const v = pendingSetOrder;
      pendingSetOrder = null;
      setWallpaperOrder(v);
    }
    if (pendingSetShadow !== null) {
      const v = pendingSetShadow;
      pendingSetShadow = null;
      setShadow(v);
    }
    if (pendingSelectSource !== null) {
      const idx = pendingSelectSource;
      pendingSelectSource = null;
      selectWallpaperSource(idx);
    }
    const prevPlacesJson = JSON.stringify(cfg.places || {});
    weather.restore(cfg.wx.city, cfg.places).then(() => {
      if (JSON.stringify(cfg.places || {}) !== prevPlacesJson) save();
      renderWeather();
    });
    weather.start();
    tick();

    if (pf && typeof pf.on === "function") {
      pf.on("resize", fit);
      // 新宿主检测到栅栏被别的窗口盖住 / 重新露出来时发来（PR #336 还会每秒复核一次，
      // 覆盖最大化窗口还原、Peek、栅栏移动等不改变前台窗口的情况）。
      // 与页面可见性按 OR 合并——旧宿主不发这个事件，靠 visibilitychange 兜底。
      // 静默期间时钟 tick 继续静默走字，所以恢复瞬间没有积压的时间差、无需补跳。
      pf.on("occluded", (d) => {
        hostOccluded = !!(d && d.occluded === true);
        syncQuiet();
      });
      pf.on("show", () => {
        pluginShown = true;
        // 恢复隐藏期间暂停的 CSS 关键帧，再把秒针调度接回来并立刻补一帧时间。
        if (document.body) document.body.classList.remove("is-hidden");
        disarmThemeFadeIfStuck();
        armTick();
        renderTime();
        const changed = syncHostTheme();
        if (changed) armThemeFade();
        applyLook();
        fit();
        // hide 时停掉了轮播，这里按当前间隔重新起算。
        syncRotateTimer();
        // hide 时停掉了「随机换色」定时器与镂空动画，这里恢复。
        syncColorFx();
        if (cfg && cfg.look && cfg.look.textTone === "transparent" && document.body.clientWidth > 4) {
          renderPunchMask();
        }
        weather.refresh(false);
        syncQuiet(true);
      });
      pf.on("hide", () => {
        pluginShown = false;
        stopTick();
        stopVisualAnimations();
        // 收起期间不轮播：后台换图既浪费解码，也会让展开后的第一帧仍是旧图（视觉上闪一下）。
        // 展开时 show 分支会按当前间隔重新起算，不会漏掉轮播。
        if (rotateTimer) { clearInterval(rotateTimer); rotateTimer = null; }
        // 隐藏会让正在播放的切换动画停在中途（切片停在半截、主背景还是旧图），
        // 直接快进并固化到目标图，保证展开时第一帧就是最终图。
        finishWallpaperFx();
        if (document.body) document.body.classList.add("is-hidden");
      });
    }
    // WebView2 的 profile 色scheme 由宿主按栅栏设置；事件若早于页面就绪，这里还能补上。
    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onScheme = () => {
        const next = mq.matches ? "dark" : "light";
        if (next === hostTheme) return;
        const prevEff = cfg ? effectiveTheme() : null;
        hostTheme = next;
        // 自身壁纸可见时 effectiveTheme 不随 hostTheme 变化，不必重跑 applyLook；
        // 遮挡时留给 leaveOccluded() 落位，避免 WebView 无帧期间挂住过渡类。
        if (cfg && (occluded || effectiveTheme() === prevEff)) return;
        armThemeFade();
        applyLook();
        fit();
      };
      if (mq.addEventListener) mq.addEventListener("change", onScheme);
      else if (mq.addListener) mq.addListener(onScheme);
    }
    window.addEventListener("focus", () => {
      // 长时间没有帧时，theme-transition 可能还挂在旧颜色上；先把卡住的过渡摘掉，
      // 再按当前 host 判定落位，避免鼠标/焦点回来那一帧闪一下再补播颜色过渡。
      reconcileLook();
      const changed = syncHostTheme();
      if (changed) armThemeFade();
      applyLook();
    });
    // 栅栏是 WS_EX_NOACTIVATE，鼠标移进去不会给页面 focus；这是“久置后第一次悬浮”
    // 唯一可靠的进入信号。reconcileLook() 会摘掉卡住的过渡类并校正旧颜色，平时无开销。
    stage.addEventListener("pointerenter", () => {
      pointerInsideStage = true;
      document.body.classList.add("pc-hovering");
      reconcileLook();
    });
    stage.addEventListener("pointerleave", () => {
      pointerInsideStage = false;
      reconcileLook();
    });
    document.documentElement.addEventListener("pointerenter", () => {
      document.body.classList.add("pc-hovering");
    });
    document.documentElement.addEventListener("pointerleave", () => {
      document.body.classList.remove("pc-hovering");
    });
    window.addEventListener("blur", () => {
      document.body.classList.remove("pc-hovering");
    });
    // 本地可见性信号：所有宿主都有，是静默态的第二信号源。
    // 旧宿主不发 occluded 事件，靠这里兜底——页面不可见（切桌面/最小化/标签失焦）时
    // 同样进入静默态省视觉开销，但时钟继续走，切回来是真值、无补跳。
    document.addEventListener("visibilitychange", () => {
      localHidden = !!document.hidden;
      if (!document.hidden) {
        // 页面重新可见 = 用户又能看到这个 fence，自愈式恢复（防止宿主漏发 show 导致时钟冻结）。
        pluginShown = true;
        if (document.body) document.body.classList.remove("is-hidden");
        disarmThemeFadeIfStuck();
        armTick();
        const changed = syncHostTheme();
        if (changed) armThemeFade();
        applyLook();
        fit();
        syncRotateTimer();
        syncColorFx();
        if (cfg && cfg.look && cfg.look.textTone === "transparent" && document.body.clientWidth > 4) {
          renderPunchMask();
        }
        weather.refresh(false);
        syncQuiet(true);
      } else {
        // 不再 stopTick：静默态要求时钟照常走，停的只是视觉开销。
        syncQuiet();
      }
    });
    window.addEventListener("beforeunload", () => window.PecoStore.flushNow());
  }

  start();
})();
