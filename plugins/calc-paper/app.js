"use strict";

/* Calc Paper 计算稿纸 — a PecoFence web plugin: a scratch paper that
   evaluates every line while you type, keeps a running total, copies a
   result when you click it, saves its rows per fence. Offline; it writes
   the clipboard only when you click a result or the total. */

/* ---------- texts ---------- */

var I18N = {
  "zh-CN": {
    placeholder: "输入算式，回车换行…",
    total: "合计",
    items: "项",
    copyTip: "点击复制",
    copyDone: "已复制",
    clear: "清空",
    undo: "撤销",
    cleared: "已清空：",
    removeRow: "删除此行"
  },
  "en": {
    placeholder: "Type an expression, Enter for a new line…",
    total: "Total",
    items: "items",
    copyTip: "Click to copy",
    copyDone: "Copied",
    clear: "Clear",
    undo: "Undo",
    cleared: "Cleared:",
    removeRow: "Remove this line"
  }
};

var T = pickTexts();

function pickTexts() {
  var lang = (typeof pf !== "undefined" && pf && pf.lang) || "zh-CN";
  return I18N[lang] || I18N[String(lang).split("-")[0]] || I18N["zh-CN"];
}

/* ---------- math: normalize, parse, format ---------- */

/* Full-width symbols to ASCII, thousand separators out, x/X between
   digits as multiply. Returns a plain expression string. */
function normalize(raw) {
  var s = String(raw == null ? "" : raw);
  var map = {
    "（": "(", "）": ")", "＋": "+", "－": "-", "—": "-", "–": "-",
    "×": "*", "÷": "/", "／": "/", "．": ".", "％": "%", "，": ",", "，": ",",
    "＝": "=", "。": "."
  };
  for (var k in map) s = s.split(k).join(map[k]);
  s = s.replace(/=+$/, "");
  s = s.replace(/(?<=\d),(?=\d{3})/g, "");
  s = s.replace(/(?<=[\d)])\s*[xX]\s*(?=[\d(])/g, "*");
  s = s.replace(/\s+/g, "");
  return s;
}

/* Recursive-descent parser. A number, + - * / ( ), postfix % = /100.
   Returns the value, or null when it is not a whole, valid expression. */
function parseExpr(s) {
  var i = 0;

  function peek() { return s.charAt(i); }
  function eat(ch) { if (s.charAt(i) === ch) { i++; return true; } return false; }

  function number() {
    var m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    return parseFloat(m[0]);
  }
  function primary() {
    if (peek() === "(") {
      i++;
      var v = expr0();
      if (v === null || !eat(")")) return null;
      return v;
    }
    return number();
  }
  function postfix() {
    var v = primary();
    if (v === null) return null;
    while (peek() === "%") { i++; v = v / 100; }
    return v;
  }
  function unary() {
    if (eat("+")) return unary();
    if (eat("-")) return -unary();
    return postfix();
  }
  function term() {
    var v = unary();
    while (v !== null && (peek() === "*" || peek() === "/")) {
      var op = s.charAt(i++);
      var r = unary();
      if (r === null) return null;
      v = (op === "*") ? v * r : v / r;
    }
    return v;
  }
  function expr0() {
    var v = term();
    while (v !== null && (peek() === "+" || peek() === "-")) {
      var op = s.charAt(i++);
      var r = term();
      if (r === null) return null;
      v = (op === "+") ? v + r : v - r;
    }
    return v;
  }

  var v = expr0();
  if (v === null || i !== s.length || !isFinite(v)) return null;
  return v;
}

function evalLine(raw) {
  var s = normalize(raw);
  if (s === "") return { empty: true, ok: false, value: 0 };
  if (!/^[0-9+\-*/().%]+$/.test(s)) return { empty: false, ok: false, value: 0 };
  var v = parseExpr(s);
  if (v === null) return { empty: false, ok: false, value: 0 };
  return { empty: false, ok: true, value: v };
}

/* Round away binary noise, then keep at most 10 decimals. */
function cleaned(v) { return Number(v.toPrecision(12)); }

function fmtDisplay(v) {
  var n = cleaned(v);
  var t;
  if (Math.abs(n) >= 1e15) t = n.toExponential(6);
  else t = n.toFixed(10).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  var neg = t.charAt(0) === "-";
  if (neg) t = t.slice(1);
  if (t.indexOf("e") === -1) {
    var dot = t.indexOf(".");
    var intPart = dot === -1 ? t : t.slice(0, dot);
    var frac = dot === -1 ? "" : t.slice(dot);
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    t = intPart + frac;
  }
  return (neg ? "-" : "") + t;
}

function fmtPlain(v) { return String(cleaned(v)); }

/* ---------- clipboard (write only, on a click) ---------- */

function copyText(text, el) {
  var done = function () {
    if (!el) return;
    el.classList.add("copied");
    var old = el.textContent;
    el.textContent = T.copyDone;
    window.setTimeout(function () {
      el.classList.remove("copied");
      renderTotal();   /* puts the number back, whatever it was */
    }, 700);
  };
  if (typeof pf !== "undefined" && pf && pf.clipboard && pf.clipboard.setText) {
    pf.clipboard.setText(text).then(done, function () {});
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () {});
  }
}

/* ---------- state ---------- */

var rows = null;            /* [{ text: "..." }] */
var clearedRows = null;     /* rows removed by Clear, kept for Undo */
var undoTimer = 0;

var rowsEl = document.getElementById("rows");
var totalEl = document.getElementById("total");
var undoWrap = document.getElementById("undowrap");
var undoneEl = document.getElementById("undone");
var undoEl = document.getElementById("undo");
var clearEl = document.getElementById("clear");

function storageKey() {
  var id = (typeof pf !== "undefined" && pf && pf.fence) ? String(pf.fence.id) : "default";
  return "calc-paper:" + id;
}

function loadState() {
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(storageKey()) || "null"); } catch (e) { saved = null; }
  if (saved && saved.v === 1 && Object.prototype.toString.call(saved.rows) === "[object Array]" && saved.rows.length) {
    rows = saved.rows.map(function (r) { return { text: r ? String(r.text || "") : "" }; });
  }
  if (!rows) rows = [{ text: "" }];
}

function saveState() {
  /* Keep what the user typed; collapse trailing blank lines to one. */
  var toSave = rows.slice();
  while (toSave.length > 1 && toSave[toSave.length - 1].text === "" &&
         toSave[toSave.length - 2].text === "") toSave.pop();
  try { localStorage.setItem(storageKey(), JSON.stringify({ v: 1, rows: toSave })); } catch (e) {}
}

/* ---------- rows ---------- */

function updateResult(resEl, row) {
  var r = evalLine(row.text);
  resEl.className = "res" + (r.ok ? " ok" : (r.empty ? "" : " bad"));
  resEl.textContent = r.ok ? fmtDisplay(r.value) : (r.empty ? "" : "✗");
  resEl.dataset.copyPlain = r.ok ? fmtPlain(r.value) : "";
  resEl.title = r.ok ? T.copyTip : "";
  return r;
}

function makeRow(idx, row) {
  var line = document.createElement("div");
  line.className = "row";

  var no = document.createElement("span");
  no.className = "no";
  no.textContent = String(idx + 1);

  var input = document.createElement("input");
  input.className = "expr";
  input.type = "text";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.value = row.text;
  if (!row.text) input.placeholder = T.placeholder;

  var res = document.createElement("span");
  res.className = "res";

  var del = document.createElement("span");
  del.className = "del";
  del.textContent = "✕";
  del.title = T.removeRow;

  input.addEventListener("input", function () {
    row.text = input.value;
    updateResult(res, row);
    updateTotal();
    saveState();
  });

  input.addEventListener("keydown", function (e) {
    var pos = rowIndex(line);
    if (e.key === "Enter") {
      e.preventDefault();
      if (pos === rows.length - 1) {
        rows.push({ text: "" });
        render();
        focusRow(rows.length - 1);
      } else {
        focusRow(pos + 1);
      }
    } else if (e.key === "ArrowUp" && pos > 0) {
      e.preventDefault(); focusRow(pos - 1);
    } else if (e.key === "ArrowDown" && pos < rows.length - 1) {
      e.preventDefault(); focusRow(pos + 1);
    }
  });

  res.addEventListener("click", function () {
    if (res.dataset.copyPlain) copyText(res.dataset.copyPlain, res);
  });

  del.addEventListener("click", function () {
    var pos = rowIndex(line);
    rows.splice(pos, 1);
    if (!rows.length) rows = [{ text: "" }];
    render();
    focusRow(Math.max(0, pos - 1));
    saveState();
  });

  line.appendChild(no);
  line.appendChild(input);
  line.appendChild(res);
  line.appendChild(del);

  updateResult(res, row);
  return line;
}

function rowIndex(line) {
  var kids = rowsEl.children;
  for (var i = 0; i < kids.length; i++) if (kids[i] === line) return i;
  return 0;
}

function render() {
  while (rowsEl.firstChild) rowsEl.removeChild(rowsEl.firstChild);
  for (var i = 0; i < rows.length; i++) rowsEl.appendChild(makeRow(i, rows[i]));
  updateTotal();
}

function focusRow(idx) {
  var line = rowsEl.children[idx];
  if (!line) return;
  var input = line.querySelector("input.expr");
  input.focus();
  var len = input.value.length;
  try { input.setSelectionRange(len, len); } catch (e) {}
}

/* ---------- total bar ---------- */

function updateTotal() {
  var count = 0, sum = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = evalLine(rows[i].text);
    if (r.ok) { count++; sum += r.value; }
  }
  totalEl.dataset.copyPlain = count ? fmtPlain(sum) : "";
  totalEl.textContent = T.total + " " + count + " " + T.items + " = " + fmtDisplay(sum);
  totalEl.title = count ? T.copyTip : "";
}

totalEl.addEventListener("click", function () {
  if (totalEl.dataset.copyPlain) copyText(totalEl.dataset.copyPlain, totalEl);
});

/* ---------- clear / undo ---------- */

function showUndo(k) {
  undoneEl.textContent = T.cleared + " " + k;
  undoWrap.classList.remove("hide");
  if (undoTimer) window.clearTimeout(undoTimer);
  undoTimer = window.setTimeout(function () { undoWrap.classList.add("hide"); }, 6000);
}

clearEl.addEventListener("click", function () {
  var k = 0;
  for (var i = 0; i < rows.length; i++) if (rows[i].text) k++;
  if (!k) return;
  clearedRows = rows;
  rows = [{ text: "" }];
  render();
  saveState();
  showUndo(k);
  focusRow(0);
});

undoWrap.addEventListener("click", function () {
  if (clearedRows) {
    rows = clearedRows;
    clearedRows = null;
    render();
    saveState();
  }
  undoWrap.classList.add("hide");
  if (undoTimer) window.clearTimeout(undoTimer);
});

/* ---------- theme and language ---------- */

function applyTheme() {
  var t = (typeof pf !== "undefined" && pf && pf.theme) === "dark" ? "dark" : "light";
  document.body.dataset.theme = t;
}

function applyLang() {
  T = pickTexts();
  clearEl.textContent = T.clear;
  undoEl.textContent = T.undo;
  render();
}

/* textContent of the copy flash slot must come back as the number */
function renderTotal() { updateTotal(); }

/* ---------- start ---------- */

if (typeof pf !== "undefined" && pf && typeof pf.on === "function") {
  try {
    pf.on("theme", applyTheme);
    pf.on("lang", function () { applyTheme(); applyLang(); });
  } catch (e) {}
}

applyTheme();
clearEl.textContent = T.clear;
undoEl.textContent = T.undo;
loadState();
render();
focusRow(rows.length - 1);
