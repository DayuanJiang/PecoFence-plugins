"use strict";
// 时光壁纸 —— 分层卡片式内置可视化设置页（懒构建 DOM，关闭时零定时器、零 rAF）。
// 特色：精选搭配一键切换、视觉化样式预览卡、自定义拨动开关与进度滑块、可拖拽分栏预览、
// 原地状态更新不失焦、全屏拖拽滑块自动透视、高级微调折叠收纳。
(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";

  // [id, zh, en, group]
  const STYLES = [
    ["flip", "翻页钟", "Flip", "classic"], ["morph", "流体形变", "Morph", "minimal"],
    ["serif", "衬线字牌", "Serif", "classic"], ["dot", "点阵 LED", "Dot LED", "classic"],
    ["segment", "七段数码", "7-Seg", "classic"], ["neon", "霓虹描边", "Neon", "vivid"],
    ["glass", "毛玻璃", "Glass", "minimal"], ["gradient", "渐变填充", "Gradient", "vivid"],
    ["outline", "镂空描边", "Outline", "minimal"], ["extrude", "立体挤压", "Extrude", "classic"],
    ["fire", "火焰", "Fire", "vivid"], ["ice", "冰霜", "Ice", "vivid"],
    ["rainbow", "彩虹流光", "Rainbow", "vivid"], ["hologram", "全息扫描", "Holo", "vivid"],
    ["terminal", "终端绿字", "Terminal", "classic"], ["sketch", "手绘立体", "Sketch", "classic"],
    ["ring", "环形表盘", "Ring", "minimal"], ["bar", "进度条", "Bar", "minimal"],
    ["calendar", "分格日历", "Calendar", "classic"], ["longshadow", "长投影", "Shadow", "minimal"],
    ["pixel", "像素方块", "Pixel", "classic"], ["metal", "金属浮雕", "Metal", "classic"],
    ["tube", "霓虹灯管", "Tube", "vivid"], ["ink", "水墨笔触", "Ink", "minimal"],
    ["glitchtv", "故障电视", "GlitchTV", "vivid"], ["candy", "糖果渐变", "Candy", "vivid"],
    ["digital", "电子表", "Digital", "classic"], ["hollow", "双层空心", "Hollow", "minimal"],
    ["rotate3d", "立体倾斜", "3D Tilt", "classic"], ["sparkle", "星火闪烁", "Sparkle", "vivid"],
  ];

  const QUICK_PRESETS = [
    { zh: "经典翻页", en: "Classic Flip", descZh: "机械翻页 · 静谧百搭", descEn: "Mechanical flip",
      apply: (c) => { c.style = "flip"; c.motion = "auto"; c.look.colorFx = "static"; c.look.font = "sans"; c.look.background = "host"; } },
    { zh: "极简流体", en: "Fluid Minimal", descZh: "矢量形变 · 极光玻璃", descEn: "Vector morph",
      apply: (c) => { c.style = "morph"; c.motion = "auto"; c.look.colorFx = "aurora"; c.look.background = "glass"; } },
    { zh: "赛博霓虹", en: "Cyber Neon", descZh: "霓虹光谱 · 曜石质感", descEn: "Neon RGB",
      apply: (c) => { c.style = "neon"; c.motion = "glitch"; c.look.colorFx = "rgbwave"; c.look.font = "tech"; c.look.background = "obsidian"; } },
    { zh: "柔和衬线", en: "Soft Serif", descZh: "优雅衬线 · 液态玻璃", descEn: "Editorial serif",
      apply: (c) => { c.style = "serif"; c.motion = "fade"; c.look.colorFx = "flow"; c.look.font = "serif"; c.look.background = "liquid"; } },
    { zh: "点阵复古", en: "Retro LED", descZh: "LED 点阵 · 壁纸融合", descEn: "Matrix LED",
      apply: (c) => { c.style = "dot"; c.motion = "auto"; c.look.colorFx = "wallblend"; c.look.background = "host"; } },
    { zh: "流光立体", en: "3D Rainbow", descZh: "立体挤压 · 3D 滚筒", descEn: "3D extrude",
      apply: (c) => { c.style = "extrude"; c.motion = "roll"; c.look.colorFx = "rainbowwave"; c.look.font = "black"; c.look.background = "aurora"; } },
  ];

  const MOTIONS = [
    ["auto", "跟随样式", "Auto"], ["fade", "渐隐渐显", "Fade"], ["slide", "水平滑入", "Slide"],
    ["roll", "3D 滚筒", "Roll"], ["flip3d", "立体翻牌", "3D Flip"], ["pop", "轻弹入场", "Pop"],
    ["bounce", "弹跳落地", "Bounce"], ["glyphmorph", "液态形变", "Liquid"],
    ["blur", "柔和聚焦", "Blur"], ["glitch", "故障微切", "Glitch"], ["wave", "波浪形变", "Wave"],
    ["elastic", "弹性回弹", "Elastic"], ["dissolve", "幕帘显影", "Curtain"], ["tumble", "翻转坠落", "Tumble"],
    ["ripple", "涟漪扩散", "Ripple"], ["swing", "钟摆轻摇", "Swing"], ["squash", "果冻挤压", "Squash"],
    ["spiral", "旋涡进入", "Spiral"], ["sheen", "光晕呼吸", "Sheen"], ["magnet", "磁吸入场", "Magnet"],
    ["focus", "镜头聚焦", "Focus"],
  ];

  const FONTS = [
    ["sans", "现代黑体", "Sans", '"Segoe UI Variable Display","Segoe UI","Microsoft YaHei UI",sans-serif'],
    ["mono", "等宽数字", "Mono", '"Cascadia Mono",Consolas,monospace'],
    ["serif", "优雅衬线", "Serif", 'Georgia,"Times New Roman",SimSun,serif'],
    ["rounded", "圆润字体", "Rounded", '"Segoe UI Variable Display","Microsoft YaHei UI",sans-serif'],
    ["tech", "科技数字", "Tech", 'Bahnschrift,"DIN Alternate",Consolas,sans-serif'],
    ["thin", "极细线体", "Thin", '"Segoe UI Light","Helvetica Neue Light",sans-serif'],
    ["black", "超粗黑体", "Black", '"Segoe UI Black","Arial Black",sans-serif'],
    ["condensed", "窄体压缩", "Cond", '"Bahnschrift Condensed","Arial Narrow",sans-serif'],
    ["geometric", "几何圆体", "Geom", '"Century Gothic",Bahnschrift,sans-serif'],
    ["kai", "楷体", "Kai", 'STKaiti,KaiTi,FangSong,serif'],
    ["hand", "手写随笔", "Hand", '"Segoe Print","Comic Sans MS",cursive'],
    ["poster", "海报粗体", "Poster", 'Impact,"Arial Black",sans-serif'],
    ["dengxian", "等线", "DengXian", 'DengXian,"Microsoft YaHei UI",sans-serif'],
    ["simhei", "黑体", "SimHei", 'SimHei,"Microsoft YaHei",sans-serif'],
    ["simsun", "宋体", "SimSun", 'SimSun,"Songti SC",serif'],
    ["fangsong", "仿宋", "FangSong", 'FangSong,STFangsong,serif'],
    ["youyuan", "幼圆", "YouYuan", 'YouYuan,"Microsoft YaHei UI",sans-serif'],
    ["stxingkai", "华文行楷", "Xingkai", 'STXingkai,KaiTi,cursive'],
    ["stxinwei", "华文新魏", "Xinwei", 'STXinwei,KaiTi,serif'],
    ["stliti", "华文隶书", "Liti", 'STLiti,LiSu,serif'],
    ["impact", "冲击体", "Impact", 'Impact,"Arial Narrow Bold",sans-serif'],
    ["arialblack", "粗黑体", "ArialBlk", '"Arial Black","Segoe UI Black",sans-serif'],
    ["centurygothic", "世纪圆体", "Century", '"Century Gothic","Tw Cen MT",sans-serif'],
    ["comic", "漫画体", "Comic", '"Comic Sans MS","Segoe Print",cursive'],
    ["segoeprint", "手写打印", "Print", '"Segoe Print","Comic Sans MS",cursive'],
    ["calibri", "卡尔瑞", "Calibri", 'Calibri,Carlito,sans-serif'],
    ["cambria", "卡姆布", "Cambria", 'Cambria,"Times New Roman",serif'],
    ["verdana", "维达纳", "Verdana", 'Verdana,"Segoe UI",sans-serif'],
    ["couriernew", "打字机", "Courier", '"Courier New",Consolas,monospace'],
    ["bahnschrift", "工业数字", "Bahn", 'Bahnschrift,"DIN Alternate",sans-serif'],
  ];

  const COLOR_FX = [
    ["static", "纯色不变", "Static", "linear-gradient(90deg,#aeb6c2,#dce2ea)"],
    ["rainbowwave", "彩虹波纹", "Rainbow", "linear-gradient(90deg,#ff5f6d,#ffc371,#7bed9f,#70a1ff,#c56cf0)"],
    ["flow", "柔和流光", "Flow", "linear-gradient(90deg,#e0c29a,#e8b46a,#7bd8ff,#e0c29a)"],
    ["aurora", "极光流动", "Aurora", "linear-gradient(90deg,#e8b46a,#7bd8ff,#7bed9f)"],
    ["wallblend", "壁纸融合", "WP Blend", "linear-gradient(90deg,var(--wall-1,#e8b46a),var(--wall-2,#7bd8ff),var(--wall-1,#e8b46a))"],
    ["wallglow", "壁纸呼吸", "WP Glow", "linear-gradient(90deg,var(--wall-1,#e8b46a),var(--fg,#fff),var(--wall-2,#7bd8ff))"],
    ["rgbwave", "RGB 光谱", "RGB Wave", "linear-gradient(90deg,#ff4d4d,#ffcc33,#59e05a,#45e0d0,#4d8cff,#b45cf0)"],
    ["rgbpulse", "RGB 呼吸", "RGB Pulse", "linear-gradient(90deg,#ff4d5e,#45e0a0,#4d8cff)"],
    ["breathe", "明暗呼吸", "Breathe", "linear-gradient(90deg,#6e5938,#f2cf94,#6e5938)"],
    ["hue", "色相缓变", "Hue", "linear-gradient(90deg,#ff8c6b,#7be0b4,#7ca8ff,#ff8c6b)"],
    ["pulse", "霓虹脉冲", "Pulse", "linear-gradient(90deg,#b08448,#ffd98a,#7bd8ff,#b08448)"],
    ["metallic", "金属反光", "Metallic", "linear-gradient(90deg,#8c96a2,#ffffff,#d8b67b,#8c96a2)"],
    ["flicker", "烛光摇曳", "Flicker", "linear-gradient(90deg,#a66c36,#ffd280,#c07b38)"],
    ["shift", "昼夜渐变", "Shift", "linear-gradient(90deg,#f59f5b,#6caeff,#f59f5b)"],
    ["chromatic", "色差流动", "Chromatic", "linear-gradient(90deg,#e8b46a,#7bd8ff)"],
    ["random", "随机换色", "Random", "linear-gradient(90deg,#ff6b9d,#ffd166,#4dd0e1,#b388ff)"],
  ];

  const BACKGROUNDS = [
    ["host", "跟随宿主", "Host", "transparent"],
    ["glass", "磨砂玻璃", "Glass", "linear-gradient(145deg,rgba(255,255,255,.26),rgba(120,130,150,.18))"],
    ["liquid", "液态玻璃", "Liquid", "linear-gradient(160deg,rgba(255,255,255,.32),rgba(130,190,255,.12))"],
    ["blend", "壁纸融合", "Blend", "radial-gradient(circle,transparent 25%,rgba(120,140,170,.42))"],
    ["obsidian", "曜石陶瓷", "Obsidian", "linear-gradient(155deg,#2d313b,#14171e)"],
    ["aurora", "极光玻璃", "Aurora", "linear-gradient(135deg,rgba(80,220,180,.38),rgba(130,110,255,.36))"],
    ["porcelain", "陶瓷釉面", "Porcelain", "linear-gradient(150deg,rgba(235,240,248,.65),rgba(180,192,210,.55))"],
    ["metal", "拉丝金属", "Metal", "repeating-linear-gradient(104deg,rgba(255,255,255,.12) 0 1px,#4d5563 1px 4px)"],
    ["fabric", "织物纹理", "Fabric", "linear-gradient(135deg,#4f5666,#383f4d)"],
    ["neon", "霓虹玻璃", "Neon", "linear-gradient(150deg,rgba(0,229,255,.28),rgba(30,22,56,.78))"],
    ["none", "纯文字", "None", "transparent"],
  ];

  const WP_FITS = [
    ["auto", "自动", "Auto"], ["cover", "铺满", "Cover"], ["contain", "完整", "Contain"],
    ["stretch", "拉伸", "Stretch"], ["tile", "平铺", "Tile"], ["center", "原尺寸", "Center"],
  ];

  const WP_INTERVALS = [
    ["off", "不自动切换", "Off"], ["300", "5 分钟", "5 min"], ["900", "15 分钟", "15 min"],
    ["1800", "30 分钟", "30 min"], ["3600", "60 分钟", "60 min"], ["10800", "3 小时", "3 h"],
    ["21600", "6 小时", "6 h"], ["43200", "12 小时", "12 h"], ["86400", "24 小时", "24 h"],
  ];

  const WP_EASES = [
    ["random", "随机", "Random"], ["ease-in-out", "缓进缓出", "In-Out"],
    ["ease-in", "缓进", "In"], ["ease-out", "缓出", "Out"],
    ["linear", "线性", "Linear"], ["bounce", "回弹", "Bounce"],
  ];

  const WP_PRESET_NAMES = [
    "居中方框", "左右滑入", "上下滑入", "4×4 方格", "竖百叶", "横百叶", "居中正圆", "椭圆网格",
    "横门", "竖门", "横对开门", "竖对开门", "方格随机", "椭圆随机格", "6 横条", "6 竖条",
    "淡入淡出", "3×3 椭圆", "淡入方格", "淡入竖随机", "淡入竖条", "淡入横随机", "淡入横条", "淡入对角",
    "横条堆叠", "竖条堆叠", "横块堆叠", "竖块堆叠", "5×5 方格", "菱形网格", "对角网格", "交叉网格",
    "外向内螺旋", "内向外螺旋", "条纹擦入", "棋盘网格", "交错线", "8×8 方框", "之字网格", "加号网格",
  ];

  const TABS = [
    ["style", "外观", "Style", "M8 2.2l1.6 3.5 3.8.5-2.8 2.7.7 3.8L8 10.9l-3.3 1.8.7-3.8-2.8-2.7 3.8-.5z"],
    ["wallpaper", "壁纸", "Wallpaper", "M2.5 3.5h11v9h-11zM5.6 6.8a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM3 11.5l3.2-3 2.3 2 2-1.8 2.5 2.8"],
    ["background", "背景", "Backdrop", "M3 5.5L8 2.5l5 3L8 8.5zM3 8.5l5 3 5-3M3 11.2l5 3 5-3"],
    ["info", "信息", "Info", "M2.5 4h11M2.5 8h7.5M2.5 12h9.5"],
    ["layout", "更多", "More", "M3 4.5h10M6 4.5v0M3 8h10M10 8v0M3 11.5h10M7 11.5v0"],
  ];

  const ICO_SUN = "M8 4.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM8 1.6v1.4M8 13v1.4M1.6 8H3M13 8h1.4";
  const ICO_MOON = "M12.6 9.8A5.2 5.2 0 0 1 6.2 3.4a5.5 5.5 0 1 0 6.4 6.4z";
  const ICO_AUTO = "M8 2.2a5.8 5.8 0 1 0 0 11.6 5.8 5.8 0 0 0 0-11.6zM8 2.2v11.6";
  const ICO_SPLIT_R = "M2.5 3h11v10h-11zM9.2 3v10";
  const ICO_SPLIT_B = "M2.5 3h11v10h-11zM2.5 8.5h11";
  const ICO_FULL = "M2.5 3h11v10h-11z";
  const ICO_EYE = "M1.8 8s2.4-4 6.2-4 6.2 4 6.2 4-2.4 4-6.2 4-6.2-4-6.2-4zm6.2 1.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z";
  const ICO_CAL = "M3 4h10v9.5H3zM5.5 2.4V4M10.5 2.4V4M3 6.8h10";
  const ICO_WX = "M5.5 12.2a2.8 2.8 0 0 1-.2-5.6 3.7 3.7 0 0 1 7.2.9 2.4 2.4 0 0 1-.4 4.7z";
  const ICO_CLOSE = "M4 4l8 8M12 4l-8 8";

  let overlay = null;
  let bodyNav = null;
  let bodyContent = null;
  let titleEl = null;
  let themeBtn = null;
  let dockBtn = null;
  let calJumpBtn = null;
  let wxJumpBtn = null;
  let peekBtn = null;
  let statusEl = null;
  let resizerEl = null;
  let ro = null;
  let isOpen = false;
  let isPeek = false;
  let dockPref = "auto";
  let activeDock = "full";
  let customDockW = null;
  let customDockH = null;
  let tempPeekTimer = null;
  let autoPeekSlider = null;
  let activeTab = "style";
  let faceGroup = "all";
  let styleQuery = "";
  let fxGroup = "all";
  let confirmAction = "";
  let confirmTimer = null;
  let exportText = "";
  let lastStatus = { text: "", err: false };
  let subscribed = false;

  const bridge = () => window.PecoClockBridge;
  const store = () => window.PecoStore;
  const isZh = () => {
    const b = bridge();
    const st = b ? b.getState() : null;
    return !st || st.lang !== "en";
  };
  const tr = (zh, en) => (isZh() ? zh : en);

  function h(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function makeSvg(d) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "1.45");
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    svg.appendChild(p);
    return svg;
  }

  function setStatus(text, err) {
    lastStatus = { text: text || "", err: !!err };
    if (statusEl) {
      statusEl.textContent = lastStatus.text;
      statusEl.classList.toggle("err", lastStatus.err);
    }
  }

  function clearConfirm() {
    if (confirmTimer) { clearTimeout(confirmTimer); confirmTimer = null; }
    confirmAction = "";
  }

  function askConfirm(key, hintText) {
    if (confirmAction === key) { clearConfirm(); return true; }
    clearConfirm();
    confirmAction = key;
    setStatus(hintText, true);
    confirmTimer = setTimeout(() => {
      confirmTimer = null;
      confirmAction = "";
      renderContent();
    }, 3000);
    renderContent();
    return false;
  }

  function parseDisplaySpec(raw) {
    const out = {
      seconds: 1, period: 2, year: 1, date: 1, weekday: 1, lunar: 1, terms: 1,
      weather: 1, cond: 1, temp: 1, range: 1, city: 1, feels: 1, humid: 1,
    };
    const aliases = {
      "显示秒": "seconds", "秒": "seconds", "seconds": "seconds",
      "时段": "period", "period": "period", "年份": "year", "year": "year",
      "月日": "date", "日期": "date", "date": "date",
      "星期": "weekday", "weekday": "weekday", "农历": "lunar", "lunar": "lunar",
      "节气": "terms", "terms": "terms", "天气状况": "cond", "cond": "cond",
      "天气": "weather", "weather": "weather", "温度": "temp", "temp": "temp",
      "高低温": "range", "range": "range", "城市": "city", "city": "city",
      "体感": "feels", "feels": "feels", "湿度空气": "humid", "湿度": "humid", "humid": "humid",
    };
    String(raw || "").split(/[;；]/).forEach((pair) => {
      const idx = pair.search(/[=＝]/);
      if (idx < 0) return;
      const k = pair.slice(0, idx).trim().toLowerCase();
      const v = Number(pair.slice(idx + 1).trim());
      const key = aliases[k];
      if (!key || !Number.isFinite(v)) return;
      if (key === "period") out.period = Math.max(0, Math.min(3, Math.round(v)));
      else out[key] = v > 0 ? 1 : 0;
    });
    return out;
  }

  function buildDisplaySpec(d) {
    return [
      "显示秒=" + (d.seconds ? 1 : 0), "时段=" + d.period,
      "年份=" + (d.year ? 1 : 0), "月日=" + (d.date ? 1 : 0),
      "星期=" + (d.weekday ? 1 : 0), "农历=" + (d.lunar ? 1 : 0), "节气=" + (d.terms ? 1 : 0),
      "天气=" + (d.weather ? 1 : 0), "天气状况=" + (d.cond ? 1 : 0),
      "温度=" + (d.temp ? 1 : 0), "高低温=" + (d.range ? 1 : 0),
      "城市=" + (d.city ? 1 : 0), "体感=" + (d.feels ? 1 : 0), "湿度空气=" + (d.humid ? 1 : 0),
    ].join("; ");
  }

  function parseTone(raw) {
    const out = { hueShift: 45, sat: 55, lum: 64, mix: 65, plateTone: "auto" };
    const choices = { "自动": "auto", "auto": "auto", "壁纸": "wallpaper", "wallpaper": "wallpaper", "主题": "theme", "theme": "theme" };
    const map = { "色相偏移": "hueShift", "色相": "hueShift", "饱和度": "sat", "亮度": "lum", "融合度": "mix" };
    String(raw || "").split(/[;；,，]/).forEach((pair) => {
      const idx = pair.search(/[=＝:：]/);
      if (idx < 0) return;
      const k = pair.slice(0, idx).trim().toLowerCase();
      const v = pair.slice(idx + 1).trim().toLowerCase();
      if (k === "材质取色" || k === "platetone") { out.plateTone = choices[v] || "auto"; return; }
      const n = Number(v);
      const key = map[k];
      if (!key || !Number.isFinite(n)) return;
      out[key] = Math.round(n);
    });
    return out;
  }

  function buildTone(t) {
    const pt = t.plateTone === "wallpaper" ? "壁纸" : t.plateTone === "theme" ? "主题" : "自动";
    return "色相偏移=" + t.hueShift + "; 饱和度=" + t.sat + "; 亮度=" + t.lum +
      "; 融合度=" + t.mix + "; 材质取色=" + pt;
  }

  function buildAlpha(a) {
    return "材质=" + a.plate + "; 壁纸=" + a.wallpaper + "; 整体=" + a.overall +
      "; 过渡=" + a.fade + "; 材质2=" + a.plate2 + "; 壁纸2=" + a.wallpaper2 + "; 整体2=" + a.overall2;
  }

  function buildInfoLayout(il) {
    const lang = il.lang === "zh" ? "中文" : il.lang === "en" ? "英文" : "自动";
    return "语言=" + lang + "; 行数=" + il.rows + "; 日期=" + (il.date ? 1 : 0) +
      "; 天气=" + (il.wx ? 1 : 0) + "; 布局=" + il.side + "; 顺序=" + il.order +
      "; 徽章=" + (il.badge ? 1 : 0);
  }

  function buildFxSpec(fx) {
    const name = typeof fx.fx === "number" ? String(fx.fx)
      : (fx.fx === "off" ? "关闭" : fx.fx === "fade" ? "淡入" : "随机");
    const ease = fx.ease === "random" ? "随机" : fx.ease;
    return "动效=" + name + "; 曲线=" + ease + "; 时长=" + fx.duration;
  }

  function makeSection(title, badgeText, rightNode) {
    const sec = h("div", "pc-set-section");
    const head = h("div", "pc-set-sec-head");
    const left = h("div", "pc-set-sec-left");
    left.appendChild(h("div", "pc-set-sec-title", title));
    let badgeEl = null;
    if (badgeText !== undefined && badgeText !== "") {
      badgeEl = h("span", "pc-set-badge", badgeText);
      left.appendChild(badgeEl);
    }
    head.appendChild(left);
    if (rightNode) head.appendChild(rightNode);
    sec.appendChild(head);
    sec._badge = badgeEl;
    return sec;
  }

  function makeDetails(summaryText, openByDefault) {
    const det = document.createElement("details");
    det.className = "pc-details";
    if (openByDefault) det.open = true;
    const sum = document.createElement("summary");
    sum.textContent = summaryText;
    const body = h("div", "pc-details-body");
    det.append(sum, body);
    det._body = body;
    return det;
  }

  function makeBtn(label, cls, onClick) {
    const btn = h("button", "pc-set-btn" + (cls ? " " + cls : ""), label);
    btn.type = "button";
    btn.addEventListener("click", onClick);
    return btn;
  }

  function makeSegmented(options, current, onPick) {
    const seg = h("div", "pc-set-seg");
    const btns = [];
    options.forEach(([val, zh, en]) => {
      const btn = h("button", current === val ? "active" : "", tr(zh, en));
      btn.type = "button";
      btn.addEventListener("click", () => {
        btns.forEach((x) => x.classList.remove("active"));
        btn.classList.add("active");
        onPick(val);
      });
      btns.push(btn);
      seg.appendChild(btn);
    });
    return seg;
  }

  function makeSwitch(label, checked, onChange) {
    const row = h("label", "pc-sw-row");
    row.appendChild(h("span", "", label));
    const sw = h("span", "pc-sw" + (checked ? " on" : ""));
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = !!checked;
    input.addEventListener("change", () => {
      sw.classList.toggle("on", input.checked);
      onChange(input.checked);
    });
    sw.appendChild(input);
    row.appendChild(sw);
    return row;
  }

  function clearTempPeek() {
    if (tempPeekTimer) { clearTimeout(tempPeekTimer); tempPeekTimer = null; }
  }

  function clearAutoPeek() {
    if (autoPeekSlider) {
      autoPeekSlider.classList.remove("is-active-ctrl");
      autoPeekSlider = null;
    }
    if (overlay) overlay.classList.remove("is-auto-peek");
  }

  function clearBodyDock() {
    document.body.classList.remove("pc-set-dock-right", "pc-set-dock-bottom");
    document.body.style.removeProperty("--pc-dock-w");
    document.body.style.removeProperty("--pc-dock-h");
  }

  function resolveDock() {
    const w = window.innerWidth || 0;
    const ht = window.innerHeight || 0;
    if (w < 260 || ht < 180) return "full";
    if (dockPref !== "auto") return dockPref;
    if (w >= 540) return "right";
    if (ht >= 260 && w >= 260) return "bottom";
    return "full";
  }

  function dockLabel(mode) {
    if (mode === "right") return tr("分栏", "Split");
    if (mode === "bottom") return tr("底栏", "Bottom");
    if (mode === "full") return tr("全屏", "Full");
    return tr("自动", "Auto");
  }

  function setIconBtn(btn, svgPath, label) {
    if (!btn) return;
    btn.replaceChildren(makeSvg(svgPath));
    if (label) btn.appendChild(h("span", "pc-set-btn-lbl", label));
  }

  function updateHeaderButtons() {
    const b = bridge();
    const t = b && b.getUiTheme ? b.getUiTheme() : "auto";
    if (titleEl) titleEl.textContent = tr("设置", "Settings");
    if (themeBtn) {
      const ico = t === "light" ? ICO_SUN : t === "dark" ? ICO_MOON : ICO_AUTO;
      const lbl = t === "light" ? tr("白天", "Light") : t === "dark" ? tr("黑夜", "Dark") : tr("自动", "Auto");
      setIconBtn(themeBtn, ico, lbl);
      themeBtn.title = tr("界面主题：" + lbl + "（自动/白天/黑夜）", "UI theme: " + lbl);
    }
    if (dockBtn) {
      const ico = activeDock === "right" ? ICO_SPLIT_R : activeDock === "bottom" ? ICO_SPLIT_B : ICO_FULL;
      setIconBtn(dockBtn, ico, dockLabel(dockPref));
      dockBtn.title = tr(
        "预览布局：" + dockLabel(dockPref) + "（当前：" + dockLabel(activeDock) + "），可拖动边缘调宽",
        "Layout: " + dockLabel(dockPref) + " (active: " + dockLabel(activeDock) + ")"
      );
    }
    if (calJumpBtn) {
      setIconBtn(calJumpBtn, ICO_CAL, tr("日历", "Cal"));
      calJumpBtn.title = tr("切换到万年历", "Open Calendar");
    }
    if (wxJumpBtn) {
      setIconBtn(wxJumpBtn, ICO_WX, tr("天气", "Wx"));
      wxJumpBtn.title = tr("切换到天气", "Open Weather");
    }
    if (peekBtn) {
      setIconBtn(peekBtn, ICO_EYE, isPeek ? tr("恢复", "Back") : tr("透视", "Peek"));
      peekBtn.title = tr("透视查看完整时钟", "Peek full clock");
    }
  }

  function applyDockLayout() {
    if (!overlay) return;
    const w = window.innerWidth || 0;
    const ht = window.innerHeight || 0;
    const nextDock = isPeek ? "full" : resolveDock();
    activeDock = nextDock;
    overlay.classList.toggle("dock-right", nextDock === "right");
    overlay.classList.toggle("dock-bottom", nextDock === "bottom");
    overlay.classList.toggle("dock-full", nextDock === "full");
    if (!isOpen || isPeek) {
      clearBodyDock();
    } else if (nextDock === "right") {
      const defW = Math.round(w * 0.48);
      const rawW = customDockW !== null ? customDockW : defW;
      const dockW = Math.max(220, Math.min(440, rawW, Math.max(220, w - 120)));
      document.body.style.setProperty("--pc-dock-w", dockW + "px");
      document.body.style.removeProperty("--pc-dock-h");
      document.body.classList.add("pc-set-dock-right");
      document.body.classList.remove("pc-set-dock-bottom");
    } else if (nextDock === "bottom") {
      const defH = Math.round(ht * 0.6);
      const rawH = customDockH !== null ? customDockH : defH;
      const dockH = Math.min(Math.max(140, rawH), Math.max(100, ht - 96));
      document.body.style.setProperty("--pc-dock-h", dockH + "px");
      document.body.style.removeProperty("--pc-dock-w");
      document.body.classList.add("pc-set-dock-bottom");
      document.body.classList.remove("pc-set-dock-right");
    } else {
      clearBodyDock();
    }
    updateHeaderButtons();
  }

  function setPeek(next, isTemp) {
    if (!overlay) return;
    if (!isTemp) clearTempPeek();
    if (next) clearAutoPeek();
    isPeek = !!next;
    overlay.classList.toggle("is-peek", isPeek);
    if (peekBtn) peekBtn.classList.toggle("active", isPeek);
    applyDockLayout();
  }

  function tempPeek(ms) {
    if (!isOpen || isPeek || activeDock !== "full") return false;
    setPeek(true, true);
    clearTempPeek();
    tempPeekTimer = setTimeout(() => {
      tempPeekTimer = null;
      if (isOpen && isPeek) setPeek(false, true);
    }, Math.max(400, ms || 1200));
    return true;
  }

  function makeSlider(label, value, min, max, step, unit, defaultVal, onInput) {
    const row = h("div", "pc-set-slider");
    const lblEl = h("span", "pc-set-slider-label", label);
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step || 1);
    input.value = String(value);
    const valEl = h("span", "pc-set-slider-val", value + (unit || ""));

    const syncPct = (v) => {
      const pct = max > min ? ((v - min) / (max - min)) * 100 : 0;
      input.style.setProperty("--pct", Math.max(0, Math.min(100, pct)).toFixed(1) + "%");
    };
    syncPct(value);

    const resetDefault = () => {
      if (defaultVal === undefined || defaultVal === null) return;
      input.value = String(defaultVal);
      valEl.textContent = defaultVal + (unit || "");
      syncPct(defaultVal);
      onInput(defaultVal);
      setStatus(label + tr(" 已恢复默认 ", " reset to ") + defaultVal + (unit || ""));
    };
    if (defaultVal !== undefined && defaultVal !== null) {
      const tip = tr("双击恢复默认 (" + defaultVal + (unit || "") + ")", "Double-click to reset (" + defaultVal + (unit || "") + ")");
      lblEl.title = tip;
      valEl.title = tip;
      lblEl.addEventListener("dblclick", resetDefault);
      valEl.addEventListener("dblclick", resetDefault);
    }

    input.addEventListener("pointerdown", () => {
      if (!overlay || !isOpen || isPeek || activeDock !== "full") return;
      clearAutoPeek();
      autoPeekSlider = row;
      row.classList.add("is-active-ctrl");
      overlay.classList.add("is-auto-peek");
    });
    const endPeek = () => clearAutoPeek();
    input.addEventListener("pointerup", endPeek);
    input.addEventListener("pointercancel", endPeek);
    input.addEventListener("change", endPeek);
    input.addEventListener("blur", endPeek);
    input.addEventListener("input", () => {
      const v = Number(input.value);
      valEl.textContent = v + (unit || "");
      syncPct(v);
      onInput(v);
    });
    row.append(lblEl, input, valEl);
    return row;
  }

  function updateResponsiveClass() {
    if (!overlay) return;
    const w = window.innerWidth || 0;
    const ht = window.innerHeight || 0;
    const tiny = w < 260 || ht < 180;
    const bar = !tiny && w >= 460 && ht < 280;
    const compact = !tiny && !bar && (w < 520 || ht < 300);
    overlay.classList.toggle("is-tiny", tiny);
    overlay.classList.toggle("is-bar", bar);
    overlay.classList.toggle("is-compact", compact);
    applyDockLayout();
  }

  function renderNav() {
    if (!bodyNav) return;
    bodyNav.replaceChildren();
    TABS.forEach(([id, zh, en, iconPath]) => {
      const btn = h("button", "pc-set-tab" + (activeTab === id ? " active" : ""));
      btn.type = "button";
      btn.dataset.tab = id;
      btn.append(makeSvg(iconPath), h("span", "", tr(zh, en)));
      btn.addEventListener("click", () => {
        activeTab = id;
        clearConfirm();
        if (overlay) overlay.classList.add("in-detail");
        renderNav();
        renderContent();
        if (bodyContent) bodyContent.scrollTop = 0;
      });
      bodyNav.appendChild(btn);
    });
  }

  function lookupLabel(list, val) {
    const f = list.find((x) => x[0] === val);
    return f ? tr(f[1], f[2]) : String(val || "");
  }

  function renderStyleTab(cfg) {
    const b = bridge();
    const frag = document.createDocumentFragment();

    // 1. 精选搭配（一键成型）
    const pSec = makeSection(tr("精选搭配", "Quick Presets"), tr("一键换肤", "1-click"));
    const pGrid = h("div", "pc-preset-grid");
    QUICK_PRESETS.forEach((p) => {
      const card = h("button", "pc-preset-card");
      card.type = "button";
      card.append(h("span", "pc-preset-name", tr(p.zh, p.en)), h("span", "pc-preset-desc", tr(p.descZh, p.descEn)));
      card.addEventListener("click", () => {
        b.patch(p.apply, { silentNotify: true });
        setStatus(tr("已应用搭配：", "Applied: ") + tr(p.zh, p.en));
        renderContent();
      });
      pGrid.appendChild(card);
    });
    pSec.appendChild(pGrid);
    frag.appendChild(pSec);

    // 2. 数字样式（带视觉样本 + 分类筛选 + 原地选中不失焦）
    const search = document.createElement("input");
    search.type = "search";
    search.className = "pc-set-input pc-set-search";
    search.placeholder = tr("搜样式…", "Filter…");
    search.value = styleQuery;
    const styleSec = makeSection(tr("数字样式", "Clock Faces"), lookupLabel(STYLES, cfg.style), search);
    const groupBar = makeSegmented([
      ["all", "全部", "All"], ["classic", "经典", "Classic"], ["vivid", "炫彩", "Vivid"], ["minimal", "极简", "Minimal"],
    ], faceGroup, (g) => {
      faceGroup = g;
      renderStyleGrid(grid, cfg, styleSec);
    });
    styleSec.appendChild(groupBar);
    const grid = h("div", "pc-set-grid faces");
    search.addEventListener("input", () => {
      styleQuery = search.value.trim().toLowerCase();
      renderStyleGrid(grid, cfg, styleSec);
    });
    renderStyleGrid(grid, cfg, styleSec);
    styleSec.appendChild(grid);
    frag.appendChild(styleSec);

    // 3. 跳动动效（常用 8 种直达 + 展开全部 21 种）
    const replayBtn = makeBtn(tr("↻ 重放", "↻ Replay"), "primary", () => {
      b.replayMotion();
      if (!tempPeek(1000)) setStatus(tr("已重放当前数字动效", "Replayed digit motion"));
    });
    const motSec = makeSection(tr("跳动动效", "Digit Motion"), lookupLabel(MOTIONS, cfg.motion), replayBtn);
    const allMotChips = [];
    const makeMotChip = ([val, zh, en]) => {
      const chip = h("button", "pc-set-chip" + (cfg.motion === val ? " active" : ""), tr(zh, en));
      chip.type = "button";
      chip.addEventListener("click", () => {
        b.patch((c) => { c.motion = val; }, { silentNotify: true });
        allMotChips.forEach((x) => x.classList.remove("active"));
        chip.classList.add("active");
        if (motSec._badge) motSec._badge.textContent = tr(zh, en);
      });
      allMotChips.push(chip);
      return chip;
    };
    const primaryMot = h("div", "pc-set-grid");
    MOTIONS.slice(0, 8).forEach((m) => primaryMot.appendChild(makeMotChip(m)));
    motSec.appendChild(primaryMot);
    const moreMot = makeDetails(tr("更多动效（" + (MOTIONS.length - 8) + " 种）", "More motions (" + (MOTIONS.length - 8) + ")"), MOTIONS.slice(8).some((x) => x[0] === cfg.motion));
    const moreMotGrid = h("div", "pc-set-grid");
    MOTIONS.slice(8).forEach((m) => moreMotGrid.appendChild(makeMotChip(m)));
    moreMot._body.appendChild(moreMotGrid);
    motSec.appendChild(moreMot);
    frag.appendChild(motSec);

    // 4. 文字色彩动效与阴影
    const fxSec = makeSection(tr("色彩动效", "Colour FX"), lookupLabel(COLOR_FX, cfg.look.colorFx));
    const fxGrid = h("div", "pc-set-grid");
    const fxChips = [];
    COLOR_FX.forEach(([val, zh, en, grad]) => {
      const chip = h("button", "pc-set-chip" + (cfg.look.colorFx === val ? " active" : ""));
      chip.type = "button";
      const sw = h("span", "pc-set-swatch");
      sw.style.background = grad;
      chip.append(sw, h("span", "", tr(zh, en)));
      chip.addEventListener("click", () => {
        b.patch((c) => { c.look.colorFx = val; }, { lookOnly: true, silentNotify: true });
        fxChips.forEach((x) => x.classList.remove("active"));
        chip.classList.add("active");
        if (fxSec._badge) fxSec._badge.textContent = tr(zh, en);
      });
      fxChips.push(chip);
      fxGrid.appendChild(chip);
    });
    fxSec.appendChild(fxGrid);
    const shRow = h("div", "pc-set-row");
    shRow.appendChild(h("span", "pc-set-hint", tr("文字阴影与描边", "Shadow & outline")));
    shRow.appendChild(makeSegmented([
      ["0", "无", "None"], ["1", "柔和", "Soft"], ["2", "明显", "Strong"], ["3", "描边", "Outline"],
    ], String(cfg.look.shadow), (val) => {
      b.patch((c) => { c.look.shadow = val; }, { lookOnly: true });
    }));
    fxSec.appendChild(shRow);
    frag.appendChild(fxSec);

    // 5. 字体风格（精选 10 种直达 + 展开全部 30 种）
    const fontSec = makeSection(tr("字体风格", "Fonts"), lookupLabel(FONTS, cfg.look.font));
    const fontChips = [];
    const makeFontChip = ([val, zh, en, stack]) => {
      const chip = h("button", "pc-set-chip" + (cfg.look.font === val ? " active" : ""));
      chip.type = "button";
      const sample = h("span", "pc-set-font-sample", "12:34");
      sample.style.fontFamily = stack;
      chip.append(sample, h("span", "pc-set-chip-sub", tr(zh, en)));
      chip.addEventListener("click", () => {
        b.patch((c) => { c.look.font = val; }, { lookOnly: true, silentNotify: true });
        fontChips.forEach((x) => x.classList.remove("active"));
        chip.classList.add("active");
        if (fontSec._badge) fontSec._badge.textContent = tr(zh, en);
      });
      fontChips.push(chip);
      return chip;
    };
    const topFonts = h("div", "pc-set-grid fonts");
    FONTS.slice(0, 10).forEach((f) => topFonts.appendChild(makeFontChip(f)));
    fontSec.appendChild(topFonts);
    const moreFonts = makeDetails(tr("更多字体（" + (FONTS.length - 10) + " 种）", "More fonts (" + (FONTS.length - 10) + ")"), FONTS.slice(10).some((x) => x[0] === cfg.look.font));
    const moreFontGrid = h("div", "pc-set-grid fonts");
    FONTS.slice(10).forEach((f) => moreFontGrid.appendChild(makeFontChip(f)));
    moreFonts._body.appendChild(moreFontGrid);
    fontSec.appendChild(moreFonts);
    frag.appendChild(fontSec);

    return frag;
  }

  function renderStyleGrid(grid, cfg, styleSec) {
    const b = bridge();
    grid.replaceChildren();
    const chips = [];
    STYLES.forEach(([val, zh, en, grp]) => {
      if (faceGroup !== "all" && grp !== faceGroup && !styleQuery) return;
      if (styleQuery) {
        const hay = (val + " " + zh + " " + en).toLowerCase();
        if (hay.indexOf(styleQuery) < 0) return;
      }
      const chip = h("button", "pc-set-chip" + (cfg.style === val ? " active" : ""));
      chip.type = "button";
      const sample = h("span", "pc-face-sample", "12");
      sample.dataset.face = val;
      chip.append(sample, h("span", "pc-set-chip-sub", tr(zh, en)));
      chip.addEventListener("click", () => {
        b.patch((c) => { c.style = val; }, { silentNotify: true });
        chips.forEach((x) => x.classList.remove("active"));
        chip.classList.add("active");
        if (styleSec && styleSec._badge) styleSec._badge.textContent = tr(zh, en);
      });
      chips.push(chip);
      grid.appendChild(chip);
    });
  }

  function renderWallpaperTab(cfg) {
    const b = bridge();
    const st = b.getState();
    const frag = document.createDocumentFragment();

    const curSummary = st.total > 0 ? (st.index + "/" + st.total) : tr("未选壁纸", "None");
    const quickSec = makeSection(tr("壁纸控制", "Wallpaper"), curSummary);
    if (st.currentFile) {
      quickSec.appendChild(h("div", "pc-set-hint", tr("当前：", "Now: ") + st.currentFile + (st.currentSub ? " · " + st.currentSub : "")));
    }
    const actions = h("div", "pc-set-actions");
    actions.appendChild(makeBtn(tr("选单张图片…", "Pick image…"), "primary", () => b.pickWallpaper("file")));
    actions.appendChild(makeBtn(tr("＋ 添加文件夹…", "＋ Add folder…"), "primary", () => b.addWallpaperFolder()));
    actions.appendChild(makeBtn(tr("下一张", "Next"), "", () => b.nextWallpaper()));
    if (st.deniedCount > 0) {
      actions.appendChild(makeBtn(tr("⚠ 授权目录 (" + st.deniedCount + ")", "⚠ Authorize (" + st.deniedCount + ")"), "danger", () => b.authorizeNextFolder()));
    }
    const clearLabel = confirmAction === "clearWp" ? tr("确认清空？", "Confirm?") : tr("清空", "Clear");
    actions.appendChild(makeBtn(clearLabel, confirmAction === "clearWp" ? "confirm" : "danger", () => {
      if (!askConfirm("clearWp", tr("再点一次「确认清空？」移除全部壁纸", "Click again to clear all wallpapers"))) return;
      b.clearWallpaper();
      setStatus(tr("已清空壁纸", "Wallpapers cleared"));
    }));
    quickSec.appendChild(actions);

    const swGrid = h("div", "pc-sw-grid");
    swGrid.appendChild(makeSwitch(tr("无壁纸模式", "Hide wallpaper"), cfg.noWallpaper, () => b.toggleNoWallpaper()));
    swGrid.appendChild(makeSwitch(tr("暂停自动轮播", "Pause slideshow"), cfg.autoRotatePaused, () => b.toggleAutoRotate()));
    swGrid.appendChild(makeSwitch(tr("悬浮透明度", "Hover opacity"), cfg.hoverOpaque, () => b.toggleHoverOpaque()));
    quickSec.appendChild(swGrid);
    frag.appendChild(quickSec);

    // 来源列表
    const srcSec = makeSection(tr("壁纸来源", "Sources"), String(st.sources.length));
    const list = h("div", "pc-set-sources");
    if (!st.sources.length) {
      list.appendChild(h("div", "pc-set-hint", tr("尚未选择壁纸图片或文件夹", "No image or folder selected")));
    } else {
      const allRow = h("div", "pc-set-source" + (st.activeSource === -1 ? " active" : ""));
      const allName = h("span", "pc-set-source-name", tr("全部来源", "All sources") + (st.total > 0 && st.activeSource === -1 ? " · " + st.total + tr(" 张", " imgs") : ""));
      allName.addEventListener("click", () => b.selectSource(-1));
      allRow.appendChild(allName);
      list.appendChild(allRow);
      st.sources.forEach((p, i) => {
        const row = h("div", "pc-set-source" + (st.activeSource === i ? " active" : ""));
        const warn = st.deniedIndices.indexOf(i) >= 0 ? "⚠ " : "";
        const cnt = st.counts[i] >= 0 ? " (" + st.counts[i] + ")" : "";
        const name = h("span", "pc-set-source-name", warn + (i + 1) + ". " + st.sourceNames[i] + cnt);
        name.title = p;
        name.addEventListener("click", () => b.selectSource(i));
        row.appendChild(name);
        if (i > 0) {
          const up = h("button", "pc-set-source-btn", "↑");
          up.type = "button";
          up.addEventListener("click", () => b.moveSource(i, "up"));
          row.appendChild(up);
        }
        if (i < st.sources.length - 1) {
          const dn = h("button", "pc-set-source-btn", "↓");
          dn.type = "button";
          dn.addEventListener("click", () => b.moveSource(i, "down"));
          row.appendChild(dn);
        }
        const rm = h("button", "pc-set-source-btn", "×");
        rm.type = "button";
        rm.addEventListener("click", () => b.removeSource(i));
        row.appendChild(rm);
        list.appendChild(row);
      });
    }
    srcSec.appendChild(list);
    frag.appendChild(srcSec);

    // 轮播与填充
    const rotSec = makeSection(tr("轮播与填充", "Slideshow & Fit"));
    const rotRow = h("div", "pc-set-row");
    rotRow.appendChild(makeSegmented([
      ["random", "随机顺序", "Random"], ["sequence", "顺序轮播", "Sequence"],
    ], cfg.look.wallpaperOrder, (val) => {
      b.patch((c) => { c.look.wallpaperOrder = val; });
    }));
    const sel = document.createElement("select");
    sel.className = "pc-set-select";
    WP_INTERVALS.forEach(([val, zh, en]) => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = tr(zh, en);
      if (String(cfg.look.wallpaperInterval) === val) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => b.patch((c) => { c.look.wallpaperInterval = sel.value; }));
    rotRow.appendChild(sel);
    rotSec.appendChild(rotRow);

    const fitGrid = h("div", "pc-set-grid cols-3");
    const fitChips = [];
    WP_FITS.forEach(([val, zh, en]) => {
      const chip = h("button", "pc-set-chip" + (cfg.look.wallpaperFit === val ? " active" : ""), tr(zh, en));
      chip.type = "button";
      chip.addEventListener("click", () => {
        b.patch((c) => { c.look.wallpaperFit = val; }, { lookOnly: true, silentNotify: true });
        fitChips.forEach((x) => x.classList.remove("active"));
        chip.classList.add("active");
      });
      fitChips.push(chip);
      fitGrid.appendChild(chip);
    });
    rotSec.appendChild(fitGrid);
    frag.appendChild(rotSec);

    // 切换动效 + 折叠 40 预设与曲线
    const fx = store().parseWallpaperFx(cfg.look.wallpaperFx);
    const fxTitle = () => (typeof fx.fx === "number"
      ? (fx.fx + " " + (WP_PRESET_NAMES[fx.fx] || ""))
      : (fx.fx === "off" ? tr("关闭", "Off") : fx.fx === "fade" ? tr("淡入", "Fade") : tr("随机", "Random")));
    const previewBtn = makeBtn(tr("▶ 试播动效", "▶ Preview"), "primary", () => {
      const ok = b.previewWallpaperFx();
      if (ok) tempPeek(Math.min(fx.duration || 3000, 4000));
      setStatus(ok ? tr("正在试播：" + fxTitle(), "Previewing: " + fxTitle()) : tr("请先选择壁纸并关闭无壁纸模式", "Select a visible wallpaper first"), !ok);
    });
    const fxSec = makeSection(tr("壁纸切换动效", "Transition FX"), fxTitle(), previewBtn);
    fxSec.appendChild(makeSegmented([
      ["random", "随机", "Random"], ["fade", "淡入", "Fade"], ["off", "关闭", "Off"],
    ], typeof fx.fx === "number" ? "" : fx.fx, (val) => {
      fx.fx = val;
      b.patch((c) => { c.look.wallpaperFx = buildFxSpec(fx); }, { lookOnly: true, silentNotify: true });
      if (fxSec._badge) fxSec._badge.textContent = fxTitle();
      if (val === "fade" && activeDock !== "full") b.previewWallpaperFx();
    }));
    fxSec.appendChild(makeSlider(tr("切换时长", "Duration"), fx.duration, 1000, 15000, 250, "ms", 5000, (v) => {
      fx.duration = v;
      b.patch((c) => { c.look.wallpaperFx = buildFxSpec(fx); }, { lookOnly: true, silentNotify: true });
    }));

    const advFx = makeDetails(tr("高级：指定 40 种预设与缓动曲线", "Advanced: 40 presets & easing"), typeof fx.fx === "number");
    advFx._body.appendChild(makeSegmented(WP_EASES, fx.ease, (val) => {
      fx.ease = val;
      b.patch((c) => { c.look.wallpaperFx = buildFxSpec(fx); }, { lookOnly: true, silentNotify: true });
    }));
    const FX_GROUPS = {
      all: null,
      slide: [0, 1, 2, 4, 5, 8, 9, 10, 11, 14, 15, 24, 25, 26, 27, 34, 36],
      grid: [3, 7, 12, 13, 17, 28, 29, 30, 31, 35, 37, 38, 39],
      spiral: [6, 7, 13, 17, 29, 31, 32, 33, 39],
      fade: [16, 18, 19, 20, 21, 22, 23],
    };
    const pGrid = h("div", "pc-set-grid fx-presets");
    const renderPresets = () => {
      pGrid.replaceChildren();
      const allow = FX_GROUPS[fxGroup];
      const pChips = [];
      WP_PRESET_NAMES.forEach((label, idx) => {
        if (allow && allow.indexOf(idx) < 0) return;
        const chip = h("button", "pc-set-chip" + (fx.fx === idx ? " active" : ""), idx + " " + label);
        chip.type = "button";
        chip.addEventListener("click", () => {
          fx.fx = idx;
          b.patch((c) => { c.look.wallpaperFx = buildFxSpec(fx); }, { lookOnly: true, silentNotify: true });
          pChips.forEach((x) => x.classList.remove("active"));
          chip.classList.add("active");
          if (fxSec._badge) fxSec._badge.textContent = fxTitle();
          if (activeDock !== "full") b.previewWallpaperFx();
        });
        pChips.push(chip);
        pGrid.appendChild(chip);
      });
    };
    advFx._body.appendChild(makeSegmented([
      ["all", "全部", "All"], ["slide", "滑动/门", "Slide"], ["grid", "网格", "Grid"],
      ["spiral", "螺旋/对称", "Spiral"], ["fade", "淡入类", "Fade FX"],
    ], fxGroup, (val) => { fxGroup = val; renderPresets(); }));
    renderPresets();
    advFx._body.appendChild(pGrid);
    fxSec.appendChild(advFx);
    frag.appendChild(fxSec);

    return frag;
  }

  function renderBackgroundTab(cfg) {
    const b = bridge();
    const st = b.getState();
    const frag = document.createDocumentFragment();

    const bgSec = makeSection(tr("背景材质", "Material"), lookupLabel(BACKGROUNDS, cfg.look.background));
    const bgGrid = h("div", "pc-set-grid");
    const bgChips = [];
    BACKGROUNDS.forEach(([val, zh, en, swatch]) => {
      const chip = h("button", "pc-set-chip" + (cfg.look.background === val ? " active" : ""));
      chip.type = "button";
      const sw = h("span", "pc-set-swatch bg");
      sw.style.background = swatch;
      chip.append(sw, h("span", "", tr(zh, en)));
      chip.addEventListener("click", () => {
        b.patch((c) => { c.look.background = val; }, { lookOnly: true, silentNotify: true });
        bgChips.forEach((x) => x.classList.remove("active"));
        chip.classList.add("active");
        if (bgSec._badge) bgSec._badge.textContent = tr(zh, en);
      });
      bgChips.push(chip);
      bgGrid.appendChild(chip);
    });
    bgSec.appendChild(bgGrid);
    frag.appendChild(bgSec);

    const a = {
      plate: cfg.look.plateAlpha, wallpaper: cfg.look.wallpaperAlpha, overall: cfg.look.widgetAlpha,
      fade: cfg.hoverMs, plate2: cfg.hoverPlate, wallpaper2: cfg.hoverWallpaper, overall2: cfg.hoverOverall,
    };
    const commitAlpha = () => {
      b.patch((c) => {
        c.look.plateAlpha = a.plate; c.look.wallpaperAlpha = a.wallpaper; c.look.widgetAlpha = a.overall;
        c.hoverMs = a.fade; c.hoverPlate = a.plate2; c.hoverWallpaper = a.wallpaper2; c.hoverOverall = a.overall2;
        c.alphaSpec = buildAlpha(a);
      }, { lookOnly: true, silentNotify: true });
    };
    const aSec = makeSection(tr("背景透明度", "Opacity"), tr("双击标签恢复默认", "Dbl-click reset"));
    aSec.appendChild(makeSlider(tr("材质", "Plate"), a.plate, 0, 100, 1, "%", 100, (v) => { a.plate = v; commitAlpha(); }));
    aSec.appendChild(makeSlider(tr("壁纸", "Wallpaper"), a.wallpaper, 0, 100, 1, "%", 100, (v) => { a.wallpaper = v; commitAlpha(); }));
    aSec.appendChild(makeSlider(tr("整体", "Overall"), a.overall, 0, 100, 1, "%", 100, (v) => { a.overall = v; commitAlpha(); }));
    frag.appendChild(aSec);

    const dot = h("span", "pc-set-color-dot");
    dot.style.background = st.wpHsl ? "var(--wall-1, var(--accent))" : "var(--accent)";
    const toneSec = makeSection(tr("文字主色调", "Text Tone"), "", dot);
    toneSec.appendChild(makeSegmented([
      ["vivid", "壁纸主色", "Vivid"], ["auto", "跟随明暗", "Auto"], ["transparent", "数字透明", "Cutout"],
    ], cfg.look.textTone, (val) => {
      b.patch((c) => { c.look.textTone = val; }, { silentNotify: true });
    }));
    frag.appendChild(toneSec);

    // 高级折叠：悬浮透明度 + 采色微调
    const advBg = makeDetails(tr("高级：悬浮透明度与采色微调", "Advanced: Hover opacity & color sampling"), false);
    advBg._body.appendChild(makeSwitch(tr("开启悬浮透明度切换", "Enable hover opacity"), cfg.hoverOpaque, () => b.toggleHoverOpaque()));
    advBg._body.appendChild(makeSlider(tr("悬停材质", "Hover Mat"), a.plate2, 0, 100, 1, "%", 100, (v) => { a.plate2 = v; commitAlpha(); }));
    advBg._body.appendChild(makeSlider(tr("悬停壁纸", "Hover WP"), a.wallpaper2, 0, 100, 1, "%", 100, (v) => { a.wallpaper2 = v; commitAlpha(); }));
    advBg._body.appendChild(makeSlider(tr("悬停整体", "Hover All"), a.overall2, 0, 100, 1, "%", 100, (v) => { a.overall2 = v; commitAlpha(); }));
    advBg._body.appendChild(makeSlider(tr("过渡时长", "Fade"), a.fade, 0, 2000, 20, "ms", 180, (v) => { a.fade = v; commitAlpha(); }));

    const tone = parseTone(cfg.look.toneSpec);
    const commitTone = () => {
      b.patch((c) => { c.look.toneSpec = buildTone(tone); }, { lookOnly: true, silentNotify: true });
    };
    advBg._body.appendChild(makeSegmented([
      ["auto", "材质取色:自动", "Mat: Auto"], ["wallpaper", "材质:壁纸", "Mat: WP"], ["theme", "材质:主题", "Mat: Theme"],
    ], tone.plateTone, (val) => { tone.plateTone = val; commitTone(); }));
    advBg._body.appendChild(makeSlider(tr("色相偏移", "Hue shift"), tone.hueShift, 0, 180, 1, "°", 45, (v) => { tone.hueShift = v; commitTone(); }));
    advBg._body.appendChild(makeSlider(tr("饱和度", "Saturation"), tone.sat, 0, 100, 1, "%", 55, (v) => { tone.sat = v; commitTone(); }));
    advBg._body.appendChild(makeSlider(tr("亮度", "Lightness"), tone.lum, 15, 90, 1, "%", 64, (v) => { tone.lum = v; commitTone(); }));
    advBg._body.appendChild(makeSlider(tr("融合度", "Mix"), tone.mix, 0, 100, 1, "%", 65, (v) => { tone.mix = v; commitTone(); }));
    frag.appendChild(advBg);

    return frag;
  }

  function renderInfoTab(cfg) {
    const b = bridge();
    const st = b.getState();
    const frag = document.createDocumentFragment();
    const d = parseDisplaySpec(cfg.displaySpec);
    const commitDisplay = () => {
      b.patch((c) => { c.displaySpec = buildDisplaySpec(d); }, { silentNotify: true });
    };

    // 天气城市
    const wx = st.weather;
    const wxBadge = wx && wx.loading ? tr("刷新中…", "Loading…")
      : (wx && wx.data ? Math.round(wx.data.temperature) + "°C" : "");
    const wSec = makeSection(tr("天气城市", "Weather City"), wxBadge);
    const wRow = h("div", "pc-set-row");
    const cityInput = document.createElement("input");
    cityInput.type = "text";
    cityInput.className = "pc-set-input";
    cityInput.style.flex = "1 1 110px";
    cityInput.style.minWidth = "0";
    cityInput.value = (cfg.wx && cfg.wx.city) || "";
    cityInput.placeholder = tr("城市名或 纬度,经度", "City or lat,lon");
    const applyCity = () => {
      b.refreshWeather(cityInput.value);
      setStatus(tr("正在刷新天气…", "Refreshing weather…"));
    };
    cityInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); applyCity(); }
    });
    wRow.append(cityInput, makeBtn(tr("应用", "Apply"), "primary", applyCity));
    wSec.appendChild(wRow);
    if (wx && wx.error) wSec.appendChild(h("div", "pc-set-status err", wx.error));
    frag.appendChild(wSec);

    // 时间与日期开关
    const dSec = makeSection(tr("时间与日期显示", "Date & Time Items"));
    const dt = h("div", "pc-sw-grid");
    [
      ["seconds", "显示秒", "Seconds"], ["year", "年份", "Year"], ["date", "月日", "Date"],
      ["weekday", "星期", "Weekday"], ["lunar", "农历", "Lunar"], ["terms", "节气", "Solar term"],
    ].forEach(([k, zh, en]) => {
      dt.appendChild(makeSwitch(tr(zh, en), d[k], (on) => { d[k] = on ? 1 : 0; commitDisplay(); }));
    });
    dSec.appendChild(dt);
    dSec.appendChild(makeSegmented([
      [0, "时段:关", "Period: Off"], [1, "AM/PM", "AM/PM"], [2, "上午/下午", "ZH"], [3, "精准时段", "Detail"],
    ], d.period, (val) => { d.period = val; commitDisplay(); }));
    frag.appendChild(dSec);

    // 天气信息开关（主开关关闭时子项清晰变灰禁用）
    const wtSec = makeSection(tr("首页天气信息", "Home Weather Items"));
    const subWxGrid = h("div", "pc-sw-grid" + (d.weather ? "" : " sub-disabled"));
    wtSec.appendChild(makeSwitch(tr("显示首页天气", "Show weather"), d.weather, (on) => {
      d.weather = on ? 1 : 0;
      subWxGrid.classList.toggle("sub-disabled", !on);
      commitDisplay();
    }));
    [
      ["cond", "天气状况", "Condition"], ["temp", "温度", "Temp"], ["range", "高低温", "High/Low"],
      ["city", "城市名", "City"], ["feels", "体感温度", "Feels like"], ["humid", "湿度与空气", "Humid/AQI"],
    ].forEach(([k, zh, en]) => {
      subWxGrid.appendChild(makeSwitch(tr(zh, en), d[k], (on) => { d[k] = on ? 1 : 0; commitDisplay(); }));
    });
    wtSec.appendChild(subWxGrid);
    frag.appendChild(wtSec);

    // 信息排版
    const il = store().parseInfoLayout(cfg.infoLayout);
    const commitIl = (langChanged) => {
      b.patch((c) => { c.infoLayout = buildInfoLayout(il); }, { silentNotify: true });
      if (langChanged) {
        renderNav();
        updateHeaderButtons();
        renderContent();
      }
    };
    const lSec = makeSection(tr("排版与语言", "Layout & Language"));
    lSec.appendChild(makeSegmented([
      ["auto", "语言:自动", "Lang: Auto"], ["zh", "中文", "ZH"], ["en", "EN", "EN"],
    ], il.lang, (val) => { il.lang = val; commitIl(true); }));
    lSec.appendChild(makeSegmented([
      [1, "1 行", "1 row"], [2, "2 行", "2 rows"], [3, "3 行", "3 rows"],
    ], il.rows, (val) => { il.rows = val; commitIl(false); }));
    lSec.appendChild(makeSegmented([
      [1, "上时下字", "Top/Bot"], [2, "下时上字", "Bot/Top"], [3, "左时右字", "L/R"], [4, "右时左字", "R/L"],
    ], il.side, (val) => { il.side = val; commitIl(false); }));
    lSec.appendChild(makeSegmented([
      [1, "日期在上", "Date 1st"], [2, "天气在上", "Wx 1st"],
    ], il.order, (val) => { il.order = val; commitIl(false); }));
    const ilSw = h("div", "pc-sw-grid");
    ilSw.appendChild(makeSwitch(tr("显示日期区", "Show date"), il.date, (on) => { il.date = on; commitIl(false); }));
    ilSw.appendChild(makeSwitch(tr("显示天气区", "Show weather"), il.wx, (on) => { il.wx = on; commitIl(false); }));
    ilSw.appendChild(makeSwitch(tr("日期胶囊徽章", "Date badge"), il.badge, (on) => { il.badge = on; commitIl(false); }));
    lSec.appendChild(ilSw);
    frag.appendChild(lSec);

    return frag;
  }

  function renderLayoutTab(cfg) {
    const b = bridge();
    const st = b.getState();
    const frag = document.createDocumentFragment();
    let radius = parseInt(cfg.look.cornerRadius, 10);
    if (!Number.isFinite(radius)) radius = 8;
    let pad = Math.round(Number(cfg.look.pad) || 0);
    let size = Math.round(Number(cfg.timeSize) || 100);

    const sSec = makeSection(tr("外观尺寸", "Size & Spacing"), tr("双击标签恢复默认", "Dbl-click reset"));
    sSec.appendChild(makeSlider(tr("圆角半径", "Radius"), radius, 0, 120, 1, "px", 8, (v) => {
      radius = v;
      b.patch((c) => { c.look.cornerRadius = String(v); }, { lookOnly: true, silentNotify: true });
    }));
    sSec.appendChild(makeSlider(tr("内容边距", "Padding"), pad, 0, 400, 2, "px", 0, (v) => {
      pad = v;
      b.patch((c) => { c.look.pad = v; }, { lookOnly: true, silentNotify: true });
    }));
    sSec.appendChild(makeSlider(tr("时间大小", "Time size"), size, 20, 100, 1, "%", 100, (v) => {
      size = v;
      b.patch((c) => { c.timeSize = v; }, { lookOnly: true, silentNotify: true });
    }));
    frag.appendChild(sSec);

    // 界面主题与预览布局
    const uiSec = makeSection(tr("界面与预览", "Panel & Preview"), "v" + st.version);
    const thRow = h("div", "pc-set-row");
    thRow.appendChild(h("span", "pc-set-hint", tr("弹窗明暗主题", "Panel theme")));
    thRow.appendChild(makeSegmented([
      ["auto", "跟随明暗", "Auto"], ["light", "白天", "Light"], ["dark", "黑夜", "Dark"],
    ], b.getUiTheme ? b.getUiTheme() : "auto", (val) => {
      if (b.setUiTheme) b.setUiTheme(val);
    }));
    uiSec.appendChild(thRow);

    const dkRow = h("div", "pc-set-row");
    dkRow.appendChild(h("span", "pc-set-hint", tr("设置页预览方式", "Preview dock")));
    dkRow.appendChild(makeSegmented([
      ["auto", "自动", "Auto"], ["right", "右侧分栏", "Right"], ["bottom", "底部底栏", "Bottom"], ["full", "全屏", "Full"],
    ], dockPref, (val) => {
      dockPref = val;
      customDockW = null;
      customDockH = null;
      if (isPeek) setPeek(false);
      else applyDockLayout();
    }));
    uiSec.appendChild(dkRow);
    frag.appendChild(uiSec);

    // 折叠：备份与重置
    const advIo = makeDetails(tr("高级：配置备份（导入/导出）与重置", "Advanced: Backup & Reset"), confirmAction === "resetKeep" || confirmAction === "resetAll");
    const ta = document.createElement("textarea");
    ta.className = "pc-set-textarea";
    ta.value = exportText;
    ta.placeholder = tr("点击「生成 JSON」导出备份，或粘贴 JSON 后点「导入应用」", "Export JSON or paste backup here");
    ta.addEventListener("input", () => { exportText = ta.value; });
    const ioBtns = h("div", "pc-set-actions");
    ioBtns.appendChild(makeBtn(tr("生成 JSON", "Export"), "primary", () => {
      exportText = b.exportConfig();
      ta.value = exportText;
      setStatus(tr("已生成配置 JSON", "Exported JSON"));
    }));
    ioBtns.appendChild(makeBtn(tr("一键复制", "Copy"), "", async () => {
      const txt = ta.value.trim() || b.exportConfig();
      exportText = txt;
      ta.value = txt;
      try {
        if (window.pf && pf.clipboard && pf.clipboard.setText) {
          await pf.clipboard.setText(txt);
          setStatus(tr("已复制到剪贴板", "Copied to clipboard"));
        } else {
          ta.select();
          setStatus(tr("已全选，请按 Ctrl+C 复制", "Selected — press Ctrl+C"));
        }
      } catch (e) {
        ta.select();
        setStatus(tr("已全选，请按 Ctrl+C 复制", "Selected — press Ctrl+C"));
      }
    }));
    ioBtns.appendChild(makeBtn(tr("导入应用", "Import"), "", async () => {
      const res = await b.importConfig(ta.value);
      if (res && res.ok) {
        setStatus(tr("导入成功", "Imported"));
        renderContent();
      } else {
        setStatus((res && res.error) || tr("导入失败", "Import failed"), true);
      }
    }));
    advIo._body.append(ta, ioBtns);

    const rBtns = h("div", "pc-set-actions");
    rBtns.appendChild(makeBtn(
      confirmAction === "resetKeep" ? tr("确认重置外观？", "Confirm?") : tr("重置外观（保留壁纸）", "Reset look (keep WP)"),
      confirmAction === "resetKeep" ? "confirm" : "danger",
      async () => {
        if (!askConfirm("resetKeep", tr("再点一次确认重置外观", "Click again to reset look"))) return;
        await b.resetDefaults(true);
        setStatus(tr("已恢复默认外观", "Look reset"));
      }
    ));
    rBtns.appendChild(makeBtn(
      confirmAction === "resetAll" ? tr("确认全部重置？", "Confirm all?") : tr("全部恢复默认", "Reset all"),
      confirmAction === "resetAll" ? "confirm" : "danger",
      async () => {
        if (!askConfirm("resetAll", tr("再点一次确认全部恢复默认", "Click again to reset all"))) return;
        await b.resetDefaults(false);
        setStatus(tr("已全部恢复默认", "All reset to defaults"));
      }
    ));
    advIo._body.appendChild(rBtns);
    frag.appendChild(advIo);

    const helpSec = makeSection(tr("快捷手势", "Shortcuts"));
    helpSec.appendChild(h("div", "pc-set-hint", tr(
      "悬停组件右上角 ⚙ 或左键长按打开设置 · 点击日期看日历 · 点击天气看预报 · 双击切换壁纸 · 滚轮单击或 Esc 关闭弹窗 · 首页中键单击无壁纸 / 长按悬浮透明 / 双击暂停轮播。",
      "Hover top-right ⚙ or long-press = Settings · Click date = Calendar · Click weather = Forecast · Dbl-click = Next WP · Middle-click / Esc = Close panel."
    )));
    frag.appendChild(helpSec);

    return frag;
  }

  function renderContent() {
    if (!bodyContent) return;
    const b = bridge();
    const cfg = b ? b.getConfig() : null;
    if (!cfg) return;
    const prevScroll = bodyContent.scrollTop;
    bodyContent.replaceChildren();
    let node;
    if (activeTab === "wallpaper") node = renderWallpaperTab(cfg);
    else if (activeTab === "background") node = renderBackgroundTab(cfg);
    else if (activeTab === "info") node = renderInfoTab(cfg);
    else if (activeTab === "layout") node = renderLayoutTab(cfg);
    else node = renderStyleTab(cfg);
    bodyContent.appendChild(node);
    bodyContent.scrollTop = prevScroll;
    updateHeaderButtons();
  }

  function bindResizer(el) {
    let pid = null;
    el.addEventListener("pointerdown", (e) => {
      if (!e || e.button !== 0 || (activeDock !== "right" && activeDock !== "bottom")) return;
      e.preventDefault();
      e.stopPropagation();
      pid = e.pointerId;
      el.classList.add("dragging");
      if (el.setPointerCapture) { try { el.setPointerCapture(pid); } catch (_) {} }
    });
    el.addEventListener("pointermove", (e) => {
      if (pid === null || !e || e.pointerId !== pid) return;
      const w = window.innerWidth || 0;
      const ht = window.innerHeight || 0;
      if (activeDock === "right") {
        customDockW = Math.max(220, Math.min(440, w - e.clientX, w - 120));
        applyDockLayout();
      } else if (activeDock === "bottom") {
        customDockH = Math.max(140, Math.min(ht - 96, ht - e.clientY));
        applyDockLayout();
      }
    });
    const end = (e) => {
      if (pid === null || (e && e.pointerId !== pid)) return;
      const id = pid;
      pid = null;
      el.classList.remove("dragging");
      if (el.hasPointerCapture && el.releasePointerCapture) {
        try { if (el.hasPointerCapture(id)) el.releasePointerCapture(id); } catch (_) {}
      }
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", end);
    el.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      customDockW = null;
      customDockH = null;
      applyDockLayout();
    });
  }

  function ensureOverlay() {
    if (overlay) return;
    overlay = h("div", "pc-set-overlay");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.addEventListener("pointerdown", (e) => { if (e && e.button !== 1) e.stopPropagation(); });
    overlay.addEventListener("dblclick", (e) => e.stopPropagation());
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") e.stopPropagation();
    });

    resizerEl = h("div", "pc-set-resizer");
    resizerEl.title = tr("拖动调整预览宽度（双击还原）", "Drag to resize (double-click to reset)");
    bindResizer(resizerEl);

    const head = h("div", "pc-set-head");
    const back = h("button", "pc-set-icon-btn pc-set-back", "←");
    back.type = "button";
    back.addEventListener("click", () => overlay.classList.remove("in-detail"));
    titleEl = h("span", "pc-set-title", tr("设置", "Settings"));
    const spacer = h("span", "pc-set-spacer");

    themeBtn = h("button", "pc-set-head-btn");
    themeBtn.type = "button";
    themeBtn.addEventListener("click", () => {
      const br = bridge();
      if (br && br.cycleUiTheme) br.cycleUiTheme();
      updateHeaderButtons();
    });

    dockBtn = h("button", "pc-set-head-btn");
    dockBtn.type = "button";
    dockBtn.addEventListener("click", () => {
      const order = ["auto", "right", "bottom", "full"];
      dockPref = order[(order.indexOf(dockPref) + 1) % order.length];
      customDockW = null;
      customDockH = null;
      if (isPeek) setPeek(false);
      else applyDockLayout();
    });

    calJumpBtn = h("button", "pc-set-head-btn pc-set-jump");
    calJumpBtn.type = "button";
    calJumpBtn.addEventListener("click", () => {
      close();
      const br = bridge();
      if (br && br.openPopView) br.openPopView("calendar");
    });

    wxJumpBtn = h("button", "pc-set-head-btn pc-set-jump");
    wxJumpBtn.type = "button";
    wxJumpBtn.addEventListener("click", () => {
      close();
      const br = bridge();
      if (br && br.openPopView) br.openPopView("weather");
    });

    peekBtn = h("button", "pc-set-head-btn");
    peekBtn.type = "button";
    peekBtn.addEventListener("click", () => setPeek(!isPeek));

    const closeBtn = h("button", "pc-set-icon-btn");
    closeBtn.type = "button";
    closeBtn.appendChild(makeSvg(ICO_CLOSE));
    closeBtn.title = tr("关闭（Esc / 滚轮单击）", "Close (Esc / Middle click)");
    closeBtn.setAttribute("aria-label", tr("关闭设置", "Close settings"));
    closeBtn.addEventListener("click", close);

    head.append(back, titleEl, spacer, themeBtn, dockBtn, calJumpBtn, wxJumpBtn, peekBtn, closeBtn);

    const subbar = h("div", "pc-set-subbar");
    statusEl = h("span", "pc-set-status");
    subbar.appendChild(statusEl);

    const body = h("div", "pc-set-body");
    bodyNav = h("nav", "pc-set-nav");
    bodyContent = h("main", "pc-set-content");
    body.append(bodyNav, bodyContent);

    overlay.append(resizerEl, head, subbar, body);
    overlay.style.display = "none";
    (document.body || document.documentElement).appendChild(overlay);

    if (window.ResizeObserver) {
      ro = new ResizeObserver(updateResponsiveClass);
      ro.observe(document.documentElement);
    }
    window.addEventListener("resize", updateResponsiveClass);
  }

  function onEscGlobal(e) {
    if (isOpen && e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }

  function open(tab) {
    const b = bridge();
    if (!b || !b.getConfig()) return;
    if (tab && TABS.some((t) => t[0] === tab)) activeTab = tab;
    if (!subscribed && b.onChange) {
      subscribed = true;
      b.onChange((reason) => {
        if (!isOpen) return;
        if (reason === "theme") {
          updateHeaderButtons();
          if (activeTab === "layout") renderContent();
          return;
        }
        if (reason === "wallpaper" || reason === "weather" || reason === "import" || reason === "reset") {
          renderContent();
        }
      });
    }
    ensureOverlay();
    isOpen = true;
    clearTempPeek();
    clearAutoPeek();
    isPeek = false;
    clearConfirm();
    setStatus("");
    overlay.classList.remove("is-peek", "is-auto-peek", "in-detail");
    peekBtn.classList.remove("active");
    overlay.style.display = "flex";
    updateResponsiveClass();
    renderNav();
    renderContent();
    b.setOpenState(true);
    void overlay.offsetWidth;
    overlay.classList.add("open");
    document.addEventListener("keydown", onEscGlobal, true);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    isPeek = false;
    clearTempPeek();
    clearAutoPeek();
    clearConfirm();
    clearBodyDock();
    document.removeEventListener("keydown", onEscGlobal, true);
    if (overlay) {
      overlay.classList.remove("open", "is-peek", "is-auto-peek", "dock-right", "dock-bottom", "dock-full");
      overlay.style.display = "none";
    }
    const b = bridge();
    if (b) b.setOpenState(false);
  }

  window.PecoSettingsUI = { open, close, isOpen: () => isOpen };
})();
