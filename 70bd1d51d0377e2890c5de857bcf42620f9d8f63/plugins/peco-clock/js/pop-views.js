"use strict";
// 时光壁纸 —— 日历与天气交互页面（零滚屏流体响应式，懒构建 DOM，零定时器、零 rAF）。
// 支持自动/白天/黑夜三态、鼠标滚轮单击或 Esc 退出、同轨对齐 24h 温度曲线与滚轮/拖拽横滑。
(function () {
  const WEEK_ZH_MON = ["一", "二", "三", "四", "五", "六", "日"];
  const WEEK_EN_SUN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const WEEK_FULL_ZH = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const WEEK_FULL_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const SVG_NS = "http://www.w3.org/2000/svg";

  let overlay = null;
  let titleEl = null;
  let bodyEl = null;
  let cityTriggerBtn = null;
  let refreshHeadBtn = null;
  let calBtn = null;
  let wxBtn = null;
  let themeBtn = null;
  let setBtn = null;
  let closeBtn = null;
  let ro = null;
  let isOpen = false;
  let mode = "calendar";
  let wxTab = "hourly"; // "now" | "hourly" | "daily"
  let cityBarOpen = false;
  let viewYear = new Date().getFullYear();
  let viewMonth = new Date().getMonth();
  let selectedDate = new Date();
  let subscribed = false;

  const bridge = () => window.PecoClockBridge;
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

  function makeSvg(d, cls, rot) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    if (cls) svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    if (Number.isFinite(rot)) svg.style.transform = "rotate(" + rot + "deg)";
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

  const ICO_SUN = "M8 4.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM8 1.6v1.4M8 13v1.4M1.6 8H3M13 8h1.4M3.5 3.5l1 1M11.5 11.5l1 1M12.5 3.5l-1 1M4.5 11.5l-1 1";
  const ICO_MOON = "M12.6 9.8A5.2 5.2 0 0 1 6.2 3.4a5.5 5.5 0 1 0 6.4 6.4z";
  const ICO_AUTO = "M8 2.2a5.8 5.8 0 1 0 0 11.6 5.8 5.8 0 0 0 0-11.6zM8 2.2v11.6";
  const ICO_REFRESH = "M13 8a5 5 0 1 1-1.3-3.4M13 2.8v2.4h-2.4";
  const ICO_PIN = "M8 14s4-3.7 4-7a4 4 0 1 0-8 0c0 3.3 4 7 4 7zm0-5.4a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2z";
  const ICO_GEAR = "M8 5.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM8 2v1.3M8 12.7V14M2 8h1.3M12.7 8H14M3.8 3.8l.9.9M11.3 11.3l.9.9M12.2 3.8l-.9.9M4.7 11.3l-.9.9";
  const ICO_CLOSE = "M4 4l8 8M12 4l-8 8";

  function updateThemeBtn() {
    if (!themeBtn) return;
    const b = bridge();
    const t = b && b.getUiTheme ? b.getUiTheme() : "auto";
    const ico = t === "light" ? ICO_SUN : t === "dark" ? ICO_MOON : ICO_AUTO;
    const lbl = t === "light" ? tr("白天", "Light") : t === "dark" ? tr("黑夜", "Dark") : tr("自动", "Auto");
    themeBtn.replaceChildren(makeSvg(ico), h("span", "pc-pop-lbl pc-pop-theme-lbl", lbl));
    themeBtn.title = tr("界面主题：" + lbl + "（点击切换 自动/白天/黑夜）", "Theme: " + lbl);
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function dayDiff(fromDate, toDate) {
    const a = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const b = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.round((b - a) / 86400000);
  }

  function formatRelativeTime(ts) {
    if (!ts) return "";
    const min = Math.floor((Date.now() - ts) / 60000);
    if (min < 1) return tr("刚刚更新", "Just now");
    if (min < 60) return tr(min + " 分钟前", min + "m ago");
    const hr = Math.floor(min / 60);
    return tr(hr + " 小时前", hr + "h ago");
  }

  function shortClock(iso) {
    if (!iso) return "—";
    const m = String(iso).match(/T(\d{2}:\d{2})/);
    return m ? m[1] : String(iso);
  }

  function aqiColor(aqi) {
    if (aqi <= 50) return "#4cc38a";
    if (aqi <= 100) return "#f0c24b";
    if (aqi <= 150) return "#f08c3e";
    if (aqi <= 200) return "#e65b5b";
    return "#b06cd9";
  }

  function layoutMode() {
    const w = window.innerWidth || (overlay && overlay.clientWidth) || 0;
    const ht = window.innerHeight || (overlay && overlay.clientHeight) || 0;
    const tiny = w < 260 || ht < 175;
    const dash = !tiny && w >= 660 && ht >= 430;
    const land = !tiny && !dash && w >= 410 && w >= ht * 1.12;
    const bar = !tiny && w >= 410 && ht < 250;
    const port = !tiny && !dash && !land;
    const tightCells = ht < 255 || w < 290;
    return { w, ht, tiny, dash, land, bar, port, tightCells };
  }

  let lastLayoutKey = "";
  function updateResponsiveClass() {
    if (!overlay) return;
    const m = layoutMode();
    overlay.classList.toggle("is-tiny", m.tiny);
    overlay.classList.toggle("is-dash", m.dash);
    overlay.classList.toggle("is-land", m.land);
    overlay.classList.toggle("is-bar", m.bar);
    overlay.classList.toggle("is-port", m.port);
    overlay.classList.toggle("is-wide", m.dash || (m.land && !m.bar));
    overlay.classList.toggle("is-compact", m.port);
    overlay.classList.toggle("is-tight-cells", m.tightCells);
    const key = (m.dash ? "d" : m.land ? "l" : m.tiny ? "t" : "p");
    if (isOpen && mode === "weather" && lastLayoutKey && lastLayoutKey !== key) {
      lastLayoutKey = key;
      renderBody();
      return;
    }
    lastLayoutKey = key;
  }

  function buildTermMap(years) {
    const map = Object.create(null);
    const L = window.PecoLunar;
    if (!L || !L.termsOfYear) return map;
    years.forEach((y) => {
      L.termsOfYear(y).forEach((t) => {
        map[t.y + "-" + t.m + "-" + t.d] = t;
      });
    });
    return map;
  }

  function renderCalendar() {
    const L = window.PecoLunar;
    const zh = isZh();
    const today = new Date();
    const onToday = viewYear === today.getFullYear() &&
      viewMonth === today.getMonth() &&
      sameDay(selectedDate, today);

    const layout = h("div", "pc-cal-layout");
    const main = h("div", "pc-cal-main");

    // 顶部控制：年/月直选 + 上下月 + 回到今天
    const bar = h("div", "pc-cal-bar");
    const pickers = h("div", "pc-cal-pickers");

    const prevMo = h("button", "pc-pop-btn icon", "‹");
    prevMo.type = "button";
    prevMo.title = tr("上个月 (←)", "Prev month (←)");
    prevMo.addEventListener("click", () => {
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      renderBody();
    });

    const yearSel = document.createElement("select");
    yearSel.className = "pc-pop-select";
    yearSel.setAttribute("aria-label", tr("选择年份", "Select year"));
    const curY = today.getFullYear();
    const minY = Math.min(1920, curY - 60, viewYear);
    const maxY = Math.max(2080, curY + 60, viewYear);
    for (let y = minY; y <= maxY; y++) {
      const opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = zh ? (y + "年") : String(y);
      if (y === viewYear) opt.selected = true;
      yearSel.appendChild(opt);
    }
    yearSel.addEventListener("change", () => {
      viewYear = Number(yearSel.value);
      renderBody();
    });

    const monthSel = document.createElement("select");
    monthSel.className = "pc-pop-select";
    monthSel.setAttribute("aria-label", tr("选择月份", "Select month"));
    for (let m = 0; m < 12; m++) {
      const opt = document.createElement("option");
      opt.value = String(m);
      opt.textContent = zh ? ((m + 1) + "月") : MONTH_EN[m];
      if (m === viewMonth) opt.selected = true;
      monthSel.appendChild(opt);
    }
    monthSel.addEventListener("change", () => {
      viewMonth = Number(monthSel.value);
      renderBody();
    });

    const nextMo = h("button", "pc-pop-btn icon", "›");
    nextMo.type = "button";
    nextMo.title = tr("下个月 (→)", "Next month (→)");
    nextMo.addEventListener("click", () => {
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      renderBody();
    });
    pickers.append(prevMo, yearSel, monthSel, nextMo);

    const todayBtn = h("button", "pc-pop-btn" + (onToday ? "" : " accent"), tr("回到今天", "Today"));
    todayBtn.type = "button";
    todayBtn.addEventListener("click", () => {
      const n = new Date();
      viewYear = n.getFullYear();
      viewMonth = n.getMonth();
      selectedDate = n;
      renderBody();
    });
    bar.append(pickers, todayBtn);
    main.appendChild(bar);

    // 星期表头
    const weekRow = h("div", "pc-cal-week");
    const wkLabels = zh ? WEEK_ZH_MON : WEEK_EN_SUN;
    wkLabels.forEach((lbl, idx) => {
      const isWknd = zh ? (idx >= 5) : (idx === 0 || idx === 6);
      weekRow.appendChild(h("span", isWknd ? "wknd" : "", lbl));
    });
    main.appendChild(weekRow);

    // 42 格流体月历（grid-template-rows: repeat(6, 1fr) 永远完整铺满、零滚动）
    const first = new Date(viewYear, viewMonth, 1);
    const offset = zh ? ((first.getDay() + 6) % 7) : first.getDay();
    const grid = h("div", "pc-cal-grid");
    const years = [viewYear];
    if (viewMonth === 0) years.push(viewYear - 1);
    if (viewMonth === 11) years.push(viewYear + 1);
    const termMap = buildTermMap(years);

    for (let i = 0; i < 42; i++) {
      const d = new Date(viewYear, viewMonth, 1 - offset + i);
      const other = d.getMonth() !== viewMonth;
      const dow = d.getDay();
      const wknd = dow === 0 || dow === 6;
      const cell = h("button", "pc-cal-cell");
      cell.type = "button";
      if (other) cell.classList.add("other");
      if (wknd) cell.classList.add("wknd");
      if (sameDay(d, today)) cell.classList.add("today");
      if (sameDay(d, selectedDate)) cell.classList.add("selected");
      cell.appendChild(h("span", "pc-cal-day", String(d.getDate())));

      const lu = L && L.lunar ? L.lunar(d) : null;
      const fest = L && L.festival ? L.festival(d, lu) : null;
      const tm = termMap[d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate()] || null;
      let subText = "";
      let subCls = "pc-cal-sub";
      if (fest) {
        subText = zh ? fest.name : fest.nameEn;
        subCls += " fest";
      } else if (tm) {
        subText = zh ? tm.name : tm.nameEn;
        subCls += " term";
      } else if (lu) {
        subText = lu.day === 1 ? (zh ? lu.month : ("L" + lu.monthNum + "/1")) : (zh ? lu.dayName : String(lu.day));
      }
      if (subText) cell.appendChild(h("span", subCls, subText));
      if (fest || tm) cell.appendChild(h("i", "pc-cal-dot" + (fest ? " fest" : "")));
      cell.addEventListener("click", () => {
        selectedDate = d;
        if (d.getMonth() !== viewMonth || d.getFullYear() !== viewYear) {
          viewYear = d.getFullYear();
          viewMonth = d.getMonth();
        }
        renderBody();
      });
      grid.appendChild(cell);
    }
    main.appendChild(grid);
    layout.appendChild(main);

    // 选中日期详情（干支生肖、ISO 周数、星座、全部重叠节日、节气倒计时、距今天数）
    const detail = h("div", "pc-cal-detail pc-pop-scroll");
    const selLu = L && L.lunar ? L.lunar(selectedDate) : null;
    const selTerms = L && L.terms ? L.terms(selectedDate) : null;
    const selFests = L && L.festivals ? L.festivals(selectedDate, selLu) : [];
    const zod = L && L.zodiac && selLu ? L.zodiac(selLu.yearName) : null;
    const star = L && L.constellation ? L.constellation(selectedDate) : null;
    const wkNum = L && L.isoWeek ? L.isoWeek(selectedDate) : null;
    const diff = dayDiff(today, selectedDate);
    const diffLabel = diff === 0 ? tr("今天", "Today")
      : diff > 0 ? tr("距今还有 " + diff + " 天", "In " + diff + " days")
      : tr("距今已过 " + Math.abs(diff) + " 天", Math.abs(diff) + " days ago");

    const dTop = h("div", "pc-cal-d-top");
    const big = zh
      ? ((selectedDate.getMonth() + 1) + "月" + selectedDate.getDate() + "日")
      : (MONTH_EN[selectedDate.getMonth()] + " " + selectedDate.getDate());
    const bigEl = h("div", "pc-cal-d-big", big);
    bigEl.title = tr("点击定位到该月", "Jump to selected month");
    bigEl.addEventListener("click", () => {
      if (viewYear !== selectedDate.getFullYear() || viewMonth !== selectedDate.getMonth()) {
        viewYear = selectedDate.getFullYear();
        viewMonth = selectedDate.getMonth();
        renderBody();
      }
    });
    dTop.append(bigEl, h("span", "pc-cal-diff-pill", diffLabel));
    detail.appendChild(dTop);

    const wk = zh ? WEEK_FULL_ZH[selectedDate.getDay()] : WEEK_FULL_EN[selectedDate.getDay()];
    const wkText = selectedDate.getFullYear() + " · " + wk +
      (wkNum ? (zh ? (" · 第" + wkNum + "周") : (" · W" + wkNum)) : "");
    detail.appendChild(h("div", "pc-cal-d-line pc-cal-d-extra", wkText));

    if (selLu) {
      const yrPart = selLu.yearName
        ? (selLu.yearName + (zod ? zod.zh : "") + "年 ")
        : "";
      const luLine = zh ? (yrPart + selLu.month + selLu.dayName) : selLu.textEn;
      const line = h("div", "pc-cal-d-line pc-cal-d-extra");
      line.appendChild(h("strong", "", luLine));
      detail.appendChild(line);
    }

    if (selTerms && selTerms.next) {
      const nt = selTerms.next;
      const nextText = zh
        ? ("距 " + nt.name + "（" + nt.m + "月" + nt.d + "日）还有 " + selTerms.days + " 天")
        : (nt.nameEn + " in " + selTerms.days + "d");
      detail.appendChild(h("div", "pc-cal-d-line pc-cal-d-extra", nextText));
    }

    const badges = h("div", "pc-cal-badges pc-cal-d-extra");
    selFests.forEach((f) => badges.appendChild(h("span", "pc-cal-badge fest", zh ? f.name : f.nameEn)));
    if (selTerms && selTerms.today) {
      badges.appendChild(h("span", "pc-cal-badge", zh ? ("今日" + selTerms.today.name) : selTerms.today.nameEn));
    }
    if (star) badges.appendChild(h("span", "pc-cal-badge muted", zh ? star.zh : star.en));
    if (badges.children.length) detail.appendChild(badges);

    layout.appendChild(detail);
    return layout;
  }

  function buildAlignedSparkSvg(hourly, colPitch) {
    const temps = hourly.map((x) => x.temp).filter((v) => v !== null);
    if (temps.length < 2) return null;
    const min = Math.min.apply(null, temps);
    const max = Math.max.apply(null, temps);
    const span = Math.max(1, max - min);
    const n = hourly.length;
    const W = Math.max(100, n * colPitch - 2);
    const H = 36;
    const padY = 7;
    const pts = hourly.map((hr, i) => {
      const x = i * colPitch + (colPitch - 2) / 2;
      const t = hr.temp === null ? min : hr.temp;
      const y = padY + (1 - (t - min) / span) * (H - padY * 2);
      return [x, y];
    });
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("class", "pc-wx-spark");
    svg.setAttribute("aria-hidden", "true");

    let lineD = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
    for (let i = 1; i < pts.length; i++) {
      const mx = ((pts[i - 1][0] + pts[i][0]) / 2).toFixed(1);
      lineD += " Q" + pts[i - 1][0].toFixed(1) + "," + pts[i - 1][1].toFixed(1) + " " + mx + "," + ((pts[i - 1][1] + pts[i][1]) / 2).toFixed(1);
    }
    const last = pts[pts.length - 1];
    lineD += " L" + last[0].toFixed(1) + "," + last[1].toFixed(1);
    const areaD = lineD + " L" + last[0].toFixed(1) + "," + H + " L" + pts[0][0].toFixed(1) + "," + H + " Z";

    const defs = document.createElementNS(SVG_NS, "defs");
    const grad = document.createElementNS(SVG_NS, "linearGradient");
    grad.setAttribute("id", "pcWxSparkGrad");
    grad.setAttribute("x1", "0"); grad.setAttribute("y1", "0");
    grad.setAttribute("x2", "0"); grad.setAttribute("y2", "1");
    const s1 = document.createElementNS(SVG_NS, "stop");
    s1.setAttribute("offset", "0%"); s1.setAttribute("stop-color", "#f5b85d"); s1.setAttribute("stop-opacity", "0.34");
    const s2 = document.createElementNS(SVG_NS, "stop");
    s2.setAttribute("offset", "100%"); s2.setAttribute("stop-color", "#f5b85d"); s2.setAttribute("stop-opacity", "0");
    grad.append(s1, s2);
    defs.appendChild(grad);
    svg.appendChild(defs);

    const area = document.createElementNS(SVG_NS, "path");
    area.setAttribute("d", areaD);
    area.setAttribute("fill", "url(#pcWxSparkGrad)");
    const line = document.createElementNS(SVG_NS, "path");
    line.setAttribute("d", lineD);
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", "var(--pp-accent)");
    line.setAttribute("stroke-width", "2");
    line.setAttribute("stroke-linejoin", "round");
    svg.append(area, line);

    pts.forEach((p, idx) => {
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("cx", p[0].toFixed(1));
      c.setAttribute("cy", p[1].toFixed(1));
      c.setAttribute("r", idx === 0 ? "3.2" : "2");
      c.setAttribute("fill", idx === 0 ? "var(--pp-text)" : "var(--pp-accent)");
      svg.appendChild(c);
    });
    return svg;
  }

  function bindHorizontalScroll(el, leftBtn, rightBtn) {
    const syncNav = () => {
      if (!leftBtn || !rightBtn) return;
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      leftBtn.disabled = el.scrollLeft <= 1;
      rightBtn.disabled = max <= 1 || el.scrollLeft >= max - 1;
    };
    el.addEventListener("scroll", syncNav, { passive: true });
    el.addEventListener("wheel", (e) => {
      if (el.scrollWidth <= el.clientWidth) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) return;
      e.preventDefault();
      e.stopPropagation();
      el.scrollLeft += delta;
      syncNav();
    }, { passive: false });

    let dragId = null;
    let startX = 0;
    let startLeft = 0;
    el.addEventListener("pointerdown", (e) => {
      if (!e || e.button !== 0) return;
      dragId = e.pointerId;
      startX = e.clientX;
      startLeft = el.scrollLeft;
      el.classList.add("dragging");
      if (el.setPointerCapture) { try { el.setPointerCapture(dragId); } catch (_) {} }
    });
    el.addEventListener("pointermove", (e) => {
      if (dragId === null || !e || e.pointerId !== dragId) return;
      el.scrollLeft = startLeft - (e.clientX - startX);
      syncNav();
    });
    const endDrag = (e) => {
      if (dragId === null || (e && e.pointerId !== dragId)) return;
      const pid = dragId;
      dragId = null;
      el.classList.remove("dragging");
      if (el.hasPointerCapture && el.releasePointerCapture) {
        try { if (el.hasPointerCapture(pid)) el.releasePointerCapture(pid); } catch (_) {}
      }
    };
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("lostpointercapture", endDrag);
    if (leftBtn) leftBtn.addEventListener("click", () => { el.scrollLeft -= 156; syncNav(); });
    if (rightBtn) rightBtn.addEventListener("click", () => { el.scrollLeft += 156; syncNav(); });
    requestAnimationFrame(syncNav);
  }

  function buildHourlyCard(d, W, m) {
    const hCard = h("div", "pc-wx-card");
    const hHead = h("div", "pc-wx-card-head");
    hHead.appendChild(h("div", "pc-wx-section-title", tr("未来 24 小时（滚轮或拖拽横滑）", "Next 24 hours")));
    const hNav = h("div", "pc-wx-hscroll-nav");
    const leftB = h("button", "pc-pop-btn icon", "‹");
    leftB.type = "button";
    const rightB = h("button", "pc-pop-btn icon", "›");
    rightB.type = "button";
    hNav.append(leftB, rightB);
    hHead.appendChild(hNav);
    hCard.appendChild(hHead);

    const hWrap = h("div", "pc-wx-hours");
    const track = h("div", "pc-wx-hours-track");
    const pitch = (m.bar || m.tiny) ? 46 : 52;
    const spark = buildAlignedSparkSvg(d.hourly, pitch);
    if (spark) track.appendChild(spark);

    const row = h("div", "pc-wx-hours-row");
    d.hourly.forEach((hr, idx) => {
      const card = h("div", "pc-wx-hour" + (idx === 0 ? " now" : ""));
      card.appendChild(h("span", "pc-wx-h-time", idx === 0 ? tr("现在", "Now") : shortClock(hr.time)));
      const ic = h("div", "pc-wx-hour-icon");
      ic.innerHTML = W.iconSvg(W.kindOf(hr.code, hr.isDay));
      card.appendChild(ic);
      card.appendChild(h("span", "pc-wx-h-temp", hr.temp === null ? "—" : Math.round(hr.temp) + "°"));
      card.appendChild(h("span", "pc-wx-h-pop", hr.pop !== null && hr.pop > 0 ? Math.round(hr.pop) + "%" : ""));
      row.appendChild(card);
    });
    track.appendChild(row);
    hWrap.appendChild(track);
    bindHorizontalScroll(hWrap, leftB, rightB);
    hCard.appendChild(hWrap);
    return hCard;
  }

  function buildMetricsGrid(d, W, en) {
    const metrics = h("div", "pc-wx-metrics");
    const addM = (label, valNode, iconPath, rot) => {
      const box = h("div", "pc-wx-metric");
      const top = h("div", "pc-wx-m-top");
      top.appendChild(makeSvg(iconPath, "pc-wx-m-ico", rot));
      top.appendChild(h("span", "", label));
      box.appendChild(top);
      if (typeof valNode === "string") box.appendChild(h("div", "pc-wx-m-val", valNode));
      else box.appendChild(valNode);
      metrics.appendChild(box);
    };
    const ICO_DROP = "M8 2.2C5.2 6 3.6 8.3 3.6 10.4a4.4 4.4 0 0 0 8.8 0C12.4 8.3 10.8 6 8 2.2z";
    const ICO_ARROW = "M8 2.4L11.6 13.2 8 10.8 4.4 13.2 8 2.4z";
    const ICO_GAUGE = "M3 11.5a5.5 5.5 0 1 1 10 0M8 10l2.8-3.2";
    const ICO_LEAF = "M3 13c0-5 3.5-9.5 10-9.5 0 6.5-4.5 9.5-10 9.5zm0 0l5.5-5.5";
    const ICO_UV = "M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0-3v1.5M8 12.5V14M2 8h1.5M12.5 8H14";
    const ICO_SR = "M2 11.5h12M4.5 11.5a3.5 3.5 0 0 1 7 0M8 3.5v2M5.5 5.8L6.5 6.8M10.5 5.8L9.5 6.8";

    if (d.humidity !== null) addM(tr("相对湿度", "Humidity"), Math.round(d.humidity) + "%", ICO_DROP);
    if (d.windSpeed !== null && d.windSpeed !== undefined) {
      const wd = W.windDirLabel ? W.windDirLabel(d.windDir, en) : "";
      const lvl = !en && W.windScaleZh ? (" " + W.windScaleZh(d.windSpeed)) : "";
      addM(tr("风速风向", "Wind"), (wd ? wd + lvl + " · " : "") + Math.round(d.windSpeed) + " km/h", ICO_ARROW, (d.windDir || 0) + 180);
    }
    if (d.aqi !== null) {
      const val = h("div", "pc-wx-m-val");
      const dot = h("span", "pc-wx-aqi-dot");
      dot.style.background = aqiColor(d.aqi);
      val.append(dot, document.createTextNode(W.aqiLabel(d.aqi, en) + " " + Math.round(d.aqi)));
      addM("AQI", val, ICO_LEAF);
    }
    if (d.uvMax !== null && d.uvMax !== undefined) {
      const uvTxt = (Math.round(d.uvMax * 10) / 10) + (W.uvLabel ? " · " + W.uvLabel(d.uvMax, en) : "");
      addM(tr("紫外线", "Max UV"), uvTxt, ICO_UV);
    }
    if (d.pressure !== null && d.pressure !== undefined) addM(tr("海平面气压", "Pressure"), Math.round(d.pressure) + " hPa", ICO_GAUGE);
    if (d.pm25 !== null && d.pm25 !== undefined) addM("PM2.5", Math.round(d.pm25) + " µg/m³", ICO_LEAF);
    if (d.pm10 !== null && d.pm10 !== undefined) addM("PM10", Math.round(d.pm10) + " µg/m³", ICO_LEAF);
    if (d.precip !== null && d.precip !== undefined) addM(tr("当前降水", "Precip"), d.precip + " mm", ICO_DROP);
    if (d.sunrise) addM(tr("日出", "Sunrise"), shortClock(d.sunrise), ICO_SR);
    if (d.sunset) addM(tr("日落", "Sunset"), shortClock(d.sunset), ICO_SR);
    return metrics;
  }

  function buildDailyCard(d, W, zh, en) {
    const dCard = h("div", "pc-wx-card");
    dCard.appendChild(h("div", "pc-wx-section-title", tr("未来 7 天", "7-day forecast")));
    const lows = d.daily.map((x) => x.low).filter((v) => v !== null);
    const highs = d.daily.map((x) => x.high).filter((v) => v !== null);
    const minAll = lows.length ? Math.min.apply(null, lows) : 0;
    const maxAll = highs.length ? Math.max.apply(null, highs) : 1;
    const span = Math.max(1, maxAll - minAll);
    const dWrap = h("div", "pc-wx-days");
    d.daily.forEach((day, idx) => {
      const row = h("div", "pc-wx-day");
      let name = "";
      if (idx === 0) name = tr("今天", "Today");
      else if (idx === 1) name = tr("明天", "Tmrw");
      else {
        const p = String(day.date || "").split("-").map(Number);
        const dt = p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : new Date();
        name = zh ? ("周" + ["日", "一", "二", "三", "四", "五", "六"][dt.getDay()]) : WEEK_EN_SUN[dt.getDay()];
      }
      row.appendChild(h("span", "pc-wx-d-name", name));
      const ic = h("div", "pc-wx-day-icon");
      ic.innerHTML = W.iconSvg(W.kindOf(day.code, true));
      row.appendChild(ic);
      row.appendChild(h("span", "pc-wx-d-cond", W.describe(day.code, en)));
      row.appendChild(h("span", "pc-wx-d-pop", day.pop !== null && day.pop > 0 ? Math.round(day.pop) + "%" : ""));
      row.appendChild(h("span", "pc-wx-d-lo", day.low === null ? "—" : Math.round(day.low) + "°"));
      const bar = h("div", "pc-wx-bar");
      if (day.low !== null && day.high !== null) {
        const fill = document.createElement("i");
        fill.style.left = (((day.low - minAll) / span) * 100).toFixed(1) + "%";
        fill.style.width = Math.max(6, (((day.high - day.low) / span) * 100)).toFixed(1) + "%";
        bar.appendChild(fill);
      }
      if (idx === 0 && d.temperature !== null) {
        const dot = h("span", "pc-wx-now-dot");
        const pos = Math.max(0, Math.min(100, ((d.temperature - minAll) / span) * 100));
        dot.style.left = pos.toFixed(1) + "%";
        bar.appendChild(dot);
      }
      row.appendChild(bar);
      row.appendChild(h("span", "pc-wx-d-hi", day.high === null ? "—" : Math.round(day.high) + "°"));
      dWrap.appendChild(row);
    });
    dCard.appendChild(dWrap);
    return dCard;
  }

  function renderWeather() {
    const b = bridge();
    const cfg = b ? b.getConfig() : null;
    const st = b ? b.getState() : null;
    const W = window.PecoWeather;
    const zh = isZh();
    const en = !zh;
    const m = layoutMode();
    const frag = document.createDocumentFragment();
    const wx = st && st.weather;
    const d = wx && wx.data;

    // 折叠式城市切换栏（点击顶栏城市按钮或无数据时展开）
    if (cityBarOpen || !d) {
      const box = h("div", "pc-wx-city-bar");
      const sRow = h("div", "pc-wx-search");
      const input = document.createElement("input");
      input.type = "text";
      input.className = "pc-wx-input";
      input.value = (cfg && cfg.wx && cfg.wx.city) || "";
      input.placeholder = tr("输入城市名或 纬度,经度", "City or lat,lon");
      const applyCity = () => {
        if (!b || !input.value.trim()) return;
        cityBarOpen = false;
        b.refreshWeather(input.value.trim());
        renderBody();
      };
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); applyCity(); }
      });
      const goBtn = h("button", "pc-pop-btn accent", tr("切换", "Go"));
      goBtn.type = "button";
      goBtn.addEventListener("click", applyCity);
      sRow.append(input, goBtn);
      box.appendChild(sRow);

      const savedCities = cfg && cfg.places ? Object.keys(cfg.places).slice(0, 5) : [];
      if (savedCities.length > 1) {
        const rec = h("div", "pc-wx-recents");
        savedCities.forEach((c) => {
          const chip = h("button", "pc-wx-recent-chip", c);
          chip.type = "button";
          chip.addEventListener("click", () => {
            cityBarOpen = false;
            if (b) b.refreshWeather(c);
            renderBody();
          });
          rec.appendChild(chip);
        });
        box.appendChild(rec);
      }
      frag.appendChild(box);
    }

    if (wx && wx.error) {
      const err = h("div", "pc-wx-err");
      err.appendChild(h("span", "", wx.error));
      const retry = h("button", "pc-pop-btn", tr("重试", "Retry"));
      retry.type = "button";
      retry.addEventListener("click", () => { if (b) b.refreshWeather(); });
      err.appendChild(retry);
      frag.appendChild(err);
    }

    if (!d) {
      const msg = wx && wx.loading ? tr("正在获取天气数据…", "Loading weather…")
        : tr("暂无天气数据，请输入城市后点击「切换」", "No weather data yet");
      frag.appendChild(h("div", "pc-wx-empty", msg));
      return frag;
    }

    // 主卡片
    const kind = W.kindOf(d.code, d.isDay);
    const skyCls = kind === "partly" ? "sky-sun" : kind === "partly-night" ? "sky-moon" : "sky-" + kind;
    const hero = h("div", "pc-wx-hero " + skyCls);
    const topRow = h("div", "pc-wx-hero-row");
    const iconWrap = h("div", "pc-wx-hero-icon");
    iconWrap.innerHTML = W.iconSvg(kind);
    topRow.append(iconWrap, h("div", "pc-wx-temp-big", d.temperature === null ? "—" : Math.round(d.temperature) + "°"));
    hero.appendChild(topRow);

    const meta = h("div", "pc-wx-meta");
    const cityLabel = (en && wx.place && wx.place.enLabel)
      ? wx.place.enLabel
      : ((wx.place && wx.place.label) || (cfg && cfg.wx && cfg.wx.city) || "");
    meta.appendChild(h("div", "pc-wx-cond-line", W.describe(d.code, en) + (cityLabel ? " · " + cityLabel : "")));
    const pills = h("div", "pc-wx-pills");
    if (d.high !== null && d.low !== null) {
      pills.appendChild(h("span", "pc-wx-pill", Math.round(d.low) + "° ~ " + Math.round(d.high) + "°"));
    }
    if (d.feels !== null) {
      pills.appendChild(h("span", "pc-wx-pill extra", (en ? "Feels " : "体感 ") + Math.round(d.feels) + "°"));
    }
    if (d.at) {
      pills.appendChild(h("span", "pc-wx-pill muted extra", formatRelativeTime(d.at) + (wx.stale ? (en ? " (cached)" : "（缓存）") : "")));
    }
    meta.appendChild(pills);
    hero.appendChild(meta);

    const shell = h("div", "pc-wx-shell");
    const hasHourly = Array.isArray(d.hourly) && d.hourly.length > 0;
    const hasDaily = Array.isArray(d.daily) && d.daily.length > 0;

    if (m.dash) {
      // 大屏双栏全景看板：左（主卡 + 24h + 指标），右（未来 7 天）
      const left = h("div", "pc-wx-dash-left pc-pop-scroll");
      left.appendChild(hero);
      if (hasHourly) left.appendChild(buildHourlyCard(d, W, m));
      const metrics = buildMetricsGrid(d, W, en);
      if (metrics.children.length) left.appendChild(metrics);
      const right = h("div", "pc-wx-dash-right");
      if (hasDaily) right.appendChild(buildDailyCard(d, W, zh, en));
      else right.appendChild(h("div", "pc-wx-empty", tr("点击顶部刷新获取 7 天预报", "Click refresh for 7-day forecast")));
      shell.append(left, right);
    } else {
      // 常规 / 宽扁 / 竖屏 / 极小：主卡 + 分段视图（24小时 / 实况 / 7天）零滚屏完整展示
      shell.appendChild(hero);
      const pane = h("div", "pc-wx-pane");
      const tabs = h("div", "pc-wx-tabs");
      [
        ["hourly", m.tiny ? "24h" : tr("24 小时", "24h")],
        ["now", m.tiny ? tr("实况", "Now") : tr("实况指标", "Details")],
        ["daily", m.tiny ? tr("7天", "7d") : tr("未来 7 天", "7 Days")],
      ].forEach(([id, label]) => {
        const tb = h("button", "pc-wx-tab" + (wxTab === id ? " active" : ""), label);
        tb.type = "button";
        tb.dataset.wxtab = id;
        tb.addEventListener("click", () => { wxTab = id; renderBody(); });
        tabs.appendChild(tb);
      });
      pane.appendChild(tabs);

      const paneBody = h("div", "pc-wx-pane-body pc-pop-scroll");
      if (wxTab === "hourly") {
        paneBody.appendChild(hasHourly
          ? buildHourlyCard(d, W, m)
          : h("div", "pc-wx-empty", tr("点击顶部刷新获取 24 小时预报", "Click refresh for 24h forecast")));
      } else if (wxTab === "daily") {
        paneBody.appendChild(hasDaily
          ? buildDailyCard(d, W, zh, en)
          : h("div", "pc-wx-empty", tr("点击顶部刷新获取 7 天预报", "Click refresh for 7-day forecast")));
      } else {
        const metrics = buildMetricsGrid(d, W, en);
        paneBody.appendChild(metrics.children.length ? metrics : h("div", "pc-wx-empty", tr("暂无实况指标", "No details")));
      }
      pane.appendChild(paneBody);
      shell.appendChild(pane);
    }

    frag.appendChild(shell);
    return frag;
  }

  function renderBody() {
    if (!bodyEl) return;
    const b = bridge();
    const cfg = b ? b.getConfig() : null;
    const st = b ? b.getState() : null;
    const wx = st && st.weather;
    const isWx = mode === "weather";
    if (overlay) overlay.classList.toggle("mode-weather", isWx);

    if (titleEl) titleEl.textContent = isWx ? tr("天气", "Weather") : tr("万年历", "Calendar");
    if (calBtn) {
      calBtn.textContent = tr("日历", "Cal");
      calBtn.classList.toggle("active", !isWx);
    }
    if (wxBtn) {
      wxBtn.textContent = tr("天气", "Wx");
      wxBtn.classList.toggle("active", isWx);
    }
    if (cityTriggerBtn) {
      cityTriggerBtn.style.display = isWx ? "inline-flex" : "none";
      const city = (cfg && cfg.wx && cfg.wx.city) || tr("城市", "City");
      cityTriggerBtn.replaceChildren(makeSvg(ICO_PIN), h("span", "", city));
      cityTriggerBtn.classList.toggle("active", cityBarOpen);
      cityTriggerBtn.title = tr("切换城市", "Switch city");
    }
    if (refreshHeadBtn) {
      refreshHeadBtn.style.display = isWx ? "inline-flex" : "none";
      refreshHeadBtn.disabled = !!(wx && wx.loading);
      refreshHeadBtn.title = wx && wx.loading ? tr("刷新中…", "Refreshing…") : tr("刷新天气", "Refresh weather");
    }
    updateThemeBtn();
    if (setBtn) setBtn.title = tr("打开设置", "Open settings");
    if (closeBtn) closeBtn.title = tr("关闭（Esc / 滚轮单击）", "Close (Esc / Middle click)");

    bodyEl.replaceChildren();
    bodyEl.appendChild(isWx ? renderWeather() : renderCalendar());
  }

  function ensureOverlay() {
    if (overlay) return;
    overlay = h("div", "pc-pop-overlay");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.addEventListener("pointerdown", (e) => { if (e && e.button !== 1) e.stopPropagation(); });
    overlay.addEventListener("dblclick", (e) => e.stopPropagation());
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (cityBarOpen) { cityBarOpen = false; renderBody(); return; }
        close();
        return;
      }
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") e.stopPropagation();
    });

    const head = h("div", "pc-pop-head");
    titleEl = h("span", "pc-pop-title", tr("万年历", "Calendar"));
    cityTriggerBtn = h("button", "pc-pop-btn city-trigger");
    cityTriggerBtn.type = "button";
    cityTriggerBtn.addEventListener("click", () => {
      cityBarOpen = !cityBarOpen;
      renderBody();
      if (cityBarOpen) {
        const inp = bodyEl && bodyEl.querySelector(".pc-wx-input");
        if (inp) { inp.focus(); inp.select(); }
      }
    });
    const spacer = h("span", "pc-pop-spacer");
    refreshHeadBtn = h("button", "pc-pop-btn icon");
    refreshHeadBtn.type = "button";
    refreshHeadBtn.appendChild(makeSvg(ICO_REFRESH));
    refreshHeadBtn.addEventListener("click", () => {
      const br = bridge();
      if (br) br.refreshWeather();
    });
    themeBtn = h("button", "pc-pop-btn");
    themeBtn.type = "button";
    themeBtn.addEventListener("click", () => {
      const br = bridge();
      if (br && br.cycleUiTheme) br.cycleUiTheme();
      updateThemeBtn();
    });
    calBtn = h("button", "pc-pop-btn", tr("日历", "Cal"));
    calBtn.type = "button";
    calBtn.addEventListener("click", () => { mode = "calendar"; cityBarOpen = false; renderBody(); });
    wxBtn = h("button", "pc-pop-btn", tr("天气", "Wx"));
    wxBtn.type = "button";
    wxBtn.addEventListener("click", () => { mode = "weather"; renderBody(); });
    setBtn = h("button", "pc-pop-btn icon pc-pop-set-jump");
    setBtn.type = "button";
    setBtn.appendChild(makeSvg(ICO_GEAR));
    setBtn.addEventListener("click", () => {
      close();
      if (window.PecoSettingsUI) window.PecoSettingsUI.open();
    });
    closeBtn = h("button", "pc-pop-btn icon");
    closeBtn.type = "button";
    closeBtn.appendChild(makeSvg(ICO_CLOSE));
    closeBtn.setAttribute("aria-label", tr("关闭", "Close"));
    closeBtn.addEventListener("click", close);
    head.append(titleEl, cityTriggerBtn, spacer, refreshHeadBtn, themeBtn, calBtn, wxBtn, setBtn, closeBtn);

    bodyEl = h("div", "pc-pop-body");
    overlay.append(head, bodyEl);
    overlay.style.display = "none";
    (document.body || document.documentElement).appendChild(overlay);

    if (window.ResizeObserver) {
      ro = new ResizeObserver(updateResponsiveClass);
      ro.observe(document.documentElement);
    }
    window.addEventListener("resize", updateResponsiveClass);
  }

  function onGlobalKey(e) {
    if (!isOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (cityBarOpen) { cityBarOpen = false; renderBody(); return; }
      close();
      return;
    }
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (mode === "calendar") {
      if (e.key === "ArrowLeft") {
        if (e.shiftKey) viewYear -= 1;
        else { viewMonth -= 1; if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; } }
        renderBody();
      } else if (e.key === "ArrowRight") {
        if (e.shiftKey) viewYear += 1;
        else { viewMonth += 1; if (viewMonth > 11) { viewMonth = 0; viewYear += 1; } }
        renderBody();
      } else if (e.key === "Home" || e.key === "t" || e.key === "T") {
        const n = new Date();
        viewYear = n.getFullYear();
        viewMonth = n.getMonth();
        selectedDate = n;
        renderBody();
      }
    }
  }

  function open(nextMode) {
    const b = bridge();
    if (!b || !b.getConfig()) return;
    if (window.PecoSettingsUI && window.PecoSettingsUI.isOpen()) window.PecoSettingsUI.close();
    if (!subscribed && b.onChange) {
      subscribed = true;
      b.onChange((reason) => {
        if (!isOpen) return;
        if (reason === "theme") updateThemeBtn();
        if (mode === "weather" && reason === "weather") renderBody();
      });
    }
    mode = nextMode === "weather" ? "weather" : "calendar";
    cityBarOpen = false;
    if (mode === "calendar") {
      const now = new Date();
      viewYear = now.getFullYear();
      viewMonth = now.getMonth();
      selectedDate = now;
    }
    ensureOverlay();
    isOpen = true;
    overlay.style.display = "flex";
    updateResponsiveClass();
    renderBody();
    if (b.setPopOpenState) b.setPopOpenState(true);
    void overlay.offsetWidth;
    overlay.classList.add("open");
    document.addEventListener("keydown", onGlobalKey, true);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    cityBarOpen = false;
    document.removeEventListener("keydown", onGlobalKey, true);
    if (overlay) {
      overlay.classList.remove("open");
      overlay.style.display = "none";
    }
    const b = bridge();
    if (b && b.setPopOpenState) b.setPopOpenState(false);
  }

  window.PecoPopViews = { open, close, isOpen: () => isOpen };
})();
