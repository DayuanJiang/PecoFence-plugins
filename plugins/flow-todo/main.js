// Light companion for the web plugin: sets the rolled-up fence title (caption),
// which a web page cannot do itself. The page posts {done, total, overdue} here.
// We redraw on a timer like the clock plugin does, so a post that arrives before
// this engine is ready is not lost — the caption is pushed again every second.
"use strict";

let caption = "";
let last = { done: 0, total: 0, overdue: 0, enabled: true };
function buildCaption() {
  if (!last.enabled) return "";
  const lang = String(pf.lang || "en").toLowerCase();
  const tw = lang.indexOf("zh-tw") === 0 || lang.indexOf("zh-hk") === 0;
  const zh = lang.indexOf("zh") === 0;
  const name = tw ? "待辦" : (zh ? "待办" : "Todo");
  const late = tw ? "逾期" : (zh ? "逾期" : "late");
  let s = name + " " + last.done + "/" + last.total;
  if (last.overdue > 0) s += " · " + late + " " + last.overdue;
  return s.slice(0, 24);
}
function draw() {
  const next = buildCaption();
  if (next !== caption) { caption = next; pf.show({ caption: caption }); }
}
pf.on("message", (m) => {
  if (!m || m.type !== "flow-todo:progress") return;
  last = {
    done: Number(m.done) || 0,
    total: Number(m.total) || 0,
    overdue: Number(m.overdue) || 0,
    enabled: m.enabled !== false
  };
  draw();
});
pf.on("command", (m) => {
  if (m && m.id === "quick-add") pf.post({ type: "flow-todo:focus-add" });
});
pf.on("show", draw);
pf.every(1, draw);
