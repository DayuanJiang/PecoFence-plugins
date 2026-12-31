pf.on("start", draw);
pf.on("settings", draw);
pf.on("lang", draw);
pf.every(60, draw, {align:"minute"});
function draw() {
  const dayLabel = n => pf.lang === "ko" ? n + "일째" : pf.lang === "zh-CN" || pf.lang === "zh-TW" ? "第" + n + "天" : "Day " + n;
  const prompt = pf.lang === "ko" ? "날짜 설정" : pf.lang === "zh-CN" ? "设置日期" : pf.lang === "zh-TW" ? "設定日期" : "Set date";
  const input = String(pf.settings.start || "").trim();
  const title = String(pf.settings.title || "D-Day");
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  let value = "날짜를 YYYY-MM-DD로 입력하세요";
  if (m) {
    const y = +m[1], month = +m[2], day = +m[3];
    const date = new Date(Date.UTC(y, month - 1, day));
    if (y >= 100 && date.getUTCFullYear() === y && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      const now = new Date(pf.time.now());
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const diff = Math.round((today - date.getTime()) / 86400000);
      value = diff < 0 ? "D-" + (-diff) : diff === 0 ? "D-Day · " + dayLabel(1) : "D+" + diff + " · " + dayLabel(diff + 1);
        }
  }
  const parts = value.startsWith("D") ? value.split(" · ") : [prompt, "YYYY-MM-DD"]; pf.show({rows:[{canvas:{height:180,draw:[{text:"DAY COUNTER",at:[12,10],color:"#c7d4e8",size:10,bold:true},{circle:[190,15,3],fill:"#d8c4ff"},{text:title,at:[12,48],color:"#e4eaf5",size:14},{text:parts[0],at:[12,72],color:"#ffffff",size:38,bold:true},{text:parts[1] || "",at:[12,122],color:"#dde5f2",size:12},{line:[12,159,36,159],color:"#b8c7dc",width:1},{text:input || "YYYY-MM-DD",at:[44,151],color:"#c7d4e8",size:10}]}}]});
}