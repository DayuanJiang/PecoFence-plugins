// Weather: the weather now, today and tomorrow from wttr.in, for the city in this fence's setting
// "city" (empty: the place wttr.in finds from the network address). The place and the weather
// are the headline, with the time of the answer and a refresh button at its right end; under it
// the sign (a line icon the plugin draws) and the temperature, large, beside what it feels like; then today and tomorrow in one
// line, or, in a fence tall enough, three days as columns. It asks every 30 minutes while the
// fence shows, at once when the city changes, and when the user clicks the button (not within a
// minute of the last request). When wttr.in says to wait (Retry-After), nothing
// asks before then. wttr.in writes the description of the weather in the display language; where
// it leaves one in English, the plugin's own name of that kind of weather is shown (KINDS).

const TEXTS = {
  en: { today: "Today", tomorrow: "Tomorrow", rain: "Rain",
        feels: "Feels like {0}°C, humidity {1}%, wind {2} km/h",
        days: "Today {0} to {1}°C, tomorrow {2} to {3}°C, rain {4}%",
        updated: "Updated at {0}, click to refresh", loading: "Getting the weather from wttr.in…",
        failed: "No weather from wttr.in right now, trying again at {0}",
        unknown: "wttr.in does not know \"{0}\". Change the city in the fence menu, Plugin settings." },
  "zh-CN": { today: "今天", tomorrow: "明天", rain: "降雨",
             feels: "体感 {0}°C，湿度 {1}%，风 {2} km/h",
             days: "今天 {0} 到 {1}°C，明天 {2} 到 {3}°C，降雨概率 {4}%",
             updated: "{0} 更新，点一下刷新", loading: "正在从 wttr.in 获取天气…",
             failed: "暂时拿不到 wttr.in 的天气，{0} 再试",
             unknown: "wttr.in 找不到「{0}」，请在栅栏菜单的「插件设置」里改一下城市" },
  "zh-TW": { today: "今天", tomorrow: "明天", rain: "降雨",
             feels: "體感 {0}°C，濕度 {1}%，風 {2} km/h",
             days: "今天 {0} 到 {1}°C，明天 {2} 到 {3}°C，降雨機率 {4}%",
             updated: "{0} 更新，點一下重新整理", loading: "正在從 wttr.in 取得天氣…",
             failed: "暫時拿不到 wttr.in 的天氣，{0} 再試",
             unknown: "wttr.in 找不到「{0}」，請在圍欄選單的「外掛設定」裡改一下城市" },
  ja: { today: "今日", tomorrow: "明日", rain: "降水",
        feels: "体感 {0}°C、湿度 {1}%、風 {2} km/h",
        days: "今日 {0}～{1}°C、明日 {2}～{3}°C、降水確率 {4}%",
        updated: "{0} に更新、クリックで再取得", loading: "wttr.in から天気を取得しています…",
        failed: "wttr.in から天気を取得できません。{0} にもう一度試します",
        unknown: "wttr.in に「{0}」が見つかりません。フェンスのメニューの「プラグインの設定」で都市を変えてください" },
  ko: { today: "오늘", tomorrow: "내일", rain: "강수",
        feels: "체감 {0}°C, 습도 {1}%, 바람 {2}km/h",
        days: "오늘 {0}~{1}°C, 내일 {2}~{3}°C, 강수 확률 {4}%",
        updated: "{0} 업데이트, 클릭하면 새로 고침", loading: "wttr.in에서 날씨를 가져오는 중…",
        failed: "지금은 wttr.in에서 날씨를 가져올 수 없습니다. {0}에 다시 시도합니다",
        unknown: "wttr.in에서 '{0}'을(를) 찾을 수 없습니다. 펜스 메뉴의 '플러그인 설정'에서 도시를 바꾸세요" },
  de: { today: "Heute", tomorrow: "Morgen", rain: "Regen",
        feels: "Gefühlt {0} °C, Luftfeuchte {1} %, Wind {2} km/h",
        days: "Heute {0} bis {1} °C, morgen {2} bis {3} °C, Regen {4} %",
        updated: "Stand {0}, zum Aktualisieren klicken", loading: "Das Wetter wird von wttr.in geholt…",
        failed: "Gerade kein Wetter von wttr.in, neuer Versuch um {0}",
        unknown: "wttr.in kennt „{0}“ nicht. Ändern Sie die Stadt im Bereichsmenü unter Plugin-Einstellungen." },
  fr: { today: "Aujourd'hui", tomorrow: "Demain", rain: "Pluie",
        feels: "Ressenti {0} °C, humidité {1} %, vent {2} km/h",
        days: "Aujourd'hui {0} à {1} °C, demain {2} à {3} °C, pluie {4} %",
        updated: "Mis à jour à {0}, cliquez pour actualiser", loading: "Chargement de la météo depuis wttr.in…",
        failed: "Pas de météo de wttr.in pour l'instant, nouvel essai à {0}",
        unknown: "wttr.in ne connaît pas « {0} ». Changez la ville dans le menu du groupe, Réglages du plugin." },
  es: { today: "Hoy", tomorrow: "Mañana", rain: "Lluvia",
        feels: "Sensación {0} °C, humedad {1} %, viento {2} km/h",
        days: "Hoy {0} a {1} °C, mañana {2} a {3} °C, lluvia {4} %",
        updated: "Actualizado a las {0}, haga clic para actualizar", loading: "Obteniendo el tiempo de wttr.in…",
        failed: "Ahora no llega el tiempo de wttr.in, se vuelve a intentar a las {0}",
        unknown: "wttr.in no conoce «{0}». Cambie la ciudad en el menú del grupo, Ajustes del plugin." },
  "pt-BR": { today: "Hoje", tomorrow: "Amanhã", rain: "Chuva",
             feels: "Sensação {0} °C, umidade {1}%, vento {2} km/h",
             days: "Hoje {0} a {1} °C, amanhã {2} a {3} °C, chuva {4}%",
             updated: "Atualizado às {0}, clique para atualizar", loading: "Buscando o tempo no wttr.in…",
             failed: "Sem previsão do wttr.in agora, nova tentativa às {0}",
             unknown: "O wttr.in não conhece \"{0}\". Mude a cidade no menu do grupo, Configurações do plugin." },
  ru: { today: "Сегодня", tomorrow: "Завтра", rain: "Дождь",
        feels: "Ощущается как {0} °C, влажность {1}%, ветер {2} км/ч",
        days: "Сегодня от {0} до {1} °C, завтра от {2} до {3} °C, дождь {4}%",
        updated: "Обновлено в {0}, щёлкните, чтобы обновить", loading: "Получаю погоду с wttr.in…",
        failed: "Сейчас нет данных с wttr.in, новая попытка в {0}",
        unknown: "wttr.in не знает «{0}». Измените город в меню области, Настройки плагина." },
  it: { today: "Oggi", tomorrow: "Domani", rain: "Pioggia",
        feels: "Percepita {0} °C, umidità {1}%, vento {2} km/h",
        days: "Oggi da {0} a {1} °C, domani da {2} a {3} °C, pioggia {4}%",
        updated: "Aggiornato alle {0}, clicca per aggiornare", loading: "Recupero del meteo da wttr.in…",
        failed: "Al momento niente meteo da wttr.in, nuovo tentativo alle {0}",
        unknown: "wttr.in non conosce «{0}». Cambia la città nel menu del riquadro, Impostazioni del plugin." },
};
let t = TEXTS[pf.lang] || TEXTS.en;
const fill = (text, ...values) => text.replace(/\{(\d)\}/g, (_, i) => String(values[i]));
// wttr.in's names of the display languages (English needs none).
const LANG = { en: "", "zh-CN": "zh-cn", "zh-TW": "zh-tw", "pt-BR": "pt-br" };
const MINUTE = 60 * 1000;

let weather = null; // the last answer, as read() gives it
const REFRESH = String.fromCharCode(0xe72c); // Segoe Fluent Icons
const DAYS_FROM = 176; // a fence whose content is this tall shows the days as columns
let fetchedAt = 0;
let nextAt = 0; // when to ask next
let waitUntil = 0; // wttr.in asked to wait until then (Retry-After): no request asks sooner
let askedAt = 0; // when the last request went out
let problem = ""; // why the last request failed
let busy = false;

// wttr.in's weather codes (those of World Weather Online, its source) by kind of weather, and a
// short name of each kind in the display languages but English, in the order of COLUMNS. wttr.in
// has no translation for many descriptions ("Smoky haze" in Chinese, "Patchy rain nearby" in
// Japanese, every one in Korean): read() takes the name from here then.
const COLUMNS = ["zh-CN", "zh-TW", "ja", "ko", "de", "fr", "es", "pt-BR", "ru", "it"];
const KINDS = [
  [[113], "晴", "晴", "晴れ", "맑음", "Klar", "Dégagé", "Despejado", "Céu limpo", "Ясно", "Sereno"],
  [[116], "少云", "晴時多雲", "晴れ時々曇り", "구름 조금", "Leicht bewölkt", "Partiellement nuageux", "Parcialmente nublado", "Parcialmente nublado", "Переменная облачность", "Parzialmente nuvoloso"],
  [[119], "多云", "多雲", "曇り", "구름 많음", "Wolkig", "Nuageux", "Nublado", "Nublado", "Облачно", "Nuvoloso"],
  [[122], "阴", "陰", "曇り", "흐림", "Bedeckt", "Couvert", "Cubierto", "Encoberto", "Пасмурно", "Coperto"],
  [[125, 149], "霾", "霾", "煙霧", "연무", "Dunst", "Brume sèche", "Calima", "Névoa seca", "Мгла", "Caligine"],
  [[128, 131, 158, 161], "沙尘", "沙塵", "砂じん", "먼지", "Staub", "Poussière", "Polvo", "Poeira", "Пыль", "Polvere"],
  [[134, 137, 140], "沙尘暴", "沙塵暴", "砂嵐", "모래폭풍", "Sandsturm", "Tempête de sable", "Tormenta de arena", "Tempestade de areia", "Песчаная буря", "Tempesta di sabbia"],
  [[143], "轻雾", "薄霧", "もや", "박무", "Leichter Nebel", "Brume", "Neblina", "Neblina", "Дымка", "Foschia"],
  [[146], "烟雾", "煙霧", "煙", "연기", "Rauch", "Fumée", "Humo", "Fumaça", "Дым", "Fumo"],
  [[152, 155], "雾霾", "霧霾", "スモッグ", "스모그", "Smog", "Smog", "Esmog", "Smog", "Смог", "Smog"],
  [[248, 260], "雾", "霧", "霧", "안개", "Nebel", "Brouillard", "Niebla", "Nevoeiro", "Туман", "Nebbia"],
  [[263, 266], "毛毛雨", "毛毛雨", "霧雨", "이슬비", "Nieselregen", "Bruine", "Llovizna", "Garoa", "Морось", "Pioviggine"],
  [[176, 293, 296, 353], "小雨", "小雨", "小雨", "약한 비", "Leichter Regen", "Pluie légère", "Lluvia ligera", "Chuva fraca", "Небольшой дождь", "Pioggia leggera"],
  [[299, 302, 356], "中雨", "中雨", "雨", "비", "Regen", "Pluie", "Lluvia", "Chuva", "Дождь", "Pioggia"],
  [[305, 308, 359], "大雨", "大雨", "大雨", "강한 비", "Starker Regen", "Forte pluie", "Lluvia fuerte", "Chuva forte", "Сильный дождь", "Pioggia forte"],
  [[185, 281, 284, 311, 314], "冻雨", "凍雨", "着氷性の雨", "어는 비", "Gefrierender Regen", "Pluie verglaçante", "Lluvia helada", "Chuva congelante", "Ледяной дождь", "Pioggia gelata"],
  [[182, 317, 320, 362, 365], "雨夹雪", "雨夾雪", "みぞれ", "진눈깨비", "Schneeregen", "Neige fondue", "Aguanieve", "Chuva com neve", "Мокрый снег", "Nevischio"],
  [[179, 323, 326, 368], "小雪", "小雪", "小雪", "약한 눈", "Leichter Schneefall", "Neige légère", "Nevada ligera", "Neve fraca", "Небольшой снег", "Neve leggera"],
  [[329, 332, 371], "中雪", "中雪", "雪", "눈", "Schneefall", "Neige", "Nevada", "Neve", "Снег", "Neve"],
  [[335, 338], "大雪", "大雪", "大雪", "많은 눈", "Starker Schneefall", "Fortes chutes de neige", "Nevada fuerte", "Neve forte", "Сильный снег", "Neve forte"],
  [[227, 230], "暴风雪", "暴風雪", "吹雪", "눈보라", "Schneesturm", "Tempête de neige", "Ventisca", "Nevasca", "Метель", "Bufera di neve"],
  [[350, 374, 377], "冰粒", "冰珠", "凍雨", "얼음싸라기", "Eiskörner", "Grésil", "Gránulos de hielo", "Grãos de gelo", "Ледяная крупа", "Granuli di ghiaccio"],
  [[200, 386, 389], "雷阵雨", "雷陣雨", "雷雨", "뇌우", "Gewitter", "Orage", "Tormenta", "Trovoada", "Гроза", "Temporale"],
  [[392, 395], "雷雪", "雷雪", "雷を伴う雪", "천둥을 동반한 눈", "Schneegewitter", "Orage de neige", "Nevada con tormenta", "Neve com trovoada", "Снежная гроза", "Neve con temporale"],
];

// The weather's signs: line icons the plugin draws itself, in the colour of the fence's text, so
// that they read on a light and on a dark fence, at every scale and on every Windows (an emoji
// font's white cloud is lost on a light fence). Each is drawn in a box of 24 and scaled to its size.
const CLOUD = "M 6.5 18 H 17.5 A 4 4 0 0 0 18 10.03 A 6 6 0 0 0 6.6 9.2 A 4.5 4.5 0 0 0 6.5 18 Z";
const SMALL_CLOUD = "M 9 20 H 18 A 3.5 3.5 0 0 0 18.4 13.02 A 5 5 0 0 0 8.9 12.4 A 3.85 3.85 0 0 0 9 20 Z";
// The kind of sign for wttr.in's weather code.
function kindOf(code) {
  const c = Number(code);
  if (c === 113) return "sun";
  if (c === 116) return "partly";
  if (c === 119 || c === 122 || !c) return "cloud";
  if ((c >= 125 && c <= 161) || c === 248 || c === 260) return "fog"; // haze, dust, mist, smoke, smog, fog
  if ([200, 386, 389, 392, 395].includes(c)) return "thunder";
  if ([176, 263, 266, 293, 296, 299, 302, 305, 308, 353, 356, 359].includes(c)) return "rain";
  return "snow";
}
// The steps of a sign in the box of 24.
function shapes(kind, ink) {
  const pen = { stroke: ink, strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" };
  const line = (x1, y1, x2, y2) => ({ line: [x1, y1, x2, y2], ...pen });
  const path = (d) => ({ path: d, fill: "none", ...pen });
  // A cloud that leaves room under it for what falls.
  const raised = { g: [path(CLOUD)], transform: "translate(0 -2.5)" };
  if (kind === "sun") {
    const rays = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i * Math.PI) / 4, x = Math.cos(a), y = Math.sin(a);
      return line(12 + 7.2 * x, 12 + 7.2 * y, 12 + 9.6 * x, 12 + 9.6 * y);
    });
    return [{ circle: [12, 12, 4.2], ...pen }, ...rays];
  }
  if (kind === "partly") {
    return [{ circle: [8, 8, 3], ...pen }, line(8, 3.2, 8, 1.6), line(3.2, 8, 1.6, 8), line(4.6, 4.6, 3.5, 3.5),
      line(11.4, 4.6, 12.5, 3.5), line(4.6, 11.4, 3.5, 12.5), path(SMALL_CLOUD)];
  }
  if (kind === "fog") return [line(4, 8, 20, 8), line(4, 12, 16, 12), line(8, 16, 20, 16)];
  if (kind === "rain") return [raised, line(8.5, 18, 7.5, 21), line(12.5, 18, 11.5, 21), line(16.5, 18, 15.5, 21)];
  if (kind === "snow") return [raised, ...[[8, 19.5], [12, 21], [16, 19.5]].map(([x, y]) => ({ circle: [x, y, 1], fill: ink }))];
  if (kind === "thunder") return [raised, path("M 13 16.5 L 10.5 20 H 13.5 L 11.5 23")];
  return [path(CLOUD)];
}
// A sign as a row: a canvas of `size` px each way.
function icon(code, size) {
  const ink = pf.theme === "dark" ? "#ffffff" : "#000000e4";
  return { canvas: { height: size, draw: [{ g: shapes(kindOf(code), ink), transform: `scale(${size / 24})` }] },
    style: { flex: "none", width: size } };
}

// What the view shows of wttr.in's answer (its format j1).
function read(w, city, lang) {
  const now = w.current_condition[0];
  const tomorrow = w.weather[1];
  const area = w.nearest_area && w.nearest_area[0];
  const place = city || (area ? area.areaName[0].value : "");
  // wttr.in leaves many descriptions in English ("Smoky haze"): its translation of the same
  // weather code elsewhere in the answer is taken then, else the plugin's own name of the kind.
  const own = (e) => (e["lang_" + lang] || e.weatherDesc)[0].value;
  const english = (e) => own(e).trim() === e.weatherDesc[0].value.trim();
  const same = lang && english(now) && w.weather.flatMap((d) => d.hourly).find((h) => h.weatherCode === now.weatherCode && !english(h));
  const kind = lang && english(now) && !same && KINDS.find((k) => k[0].includes(Number(now.weatherCode)));
  const desc = (kind && kind[COLUMNS.indexOf(pf.lang) + 1]) || own(same || now);
  const rainOf = (d) => Math.max(0, ...d.hourly.map((h) => Number(h.chanceofrain) || 0));
  // Each day: its date, the sign of its noon, its lowest and highest temperature, its chance of rain.
  const days = w.weather.slice(0, 3).map((d) => ({ date: d.date, code: (d.hourly[4] || d.hourly[0] || {}).weatherCode,
    min: d.mintempC, max: d.maxtempC, rain: rainOf(d) }));
  return { place, code: now.weatherCode, temp: now.temp_C, desc, feels: now.FeelsLikeC, humidity: now.humidity,
    wind: now.windspeedKmph, days, rain: rainOf(tomorrow) };
}

// A day as a column: its name, its sign, lowest / highest, the chance of rain.
function column(d, i) {
  const [y, m, day] = d.date.split("-").map(Number);
  const name = i === 0 ? t.today : i === 1 ? t.tomorrow : pf.time.format(new Date(y, m - 1, day).getTime(), "weekday");
  return { style: { flex: 1, minWidth: 0, flexDirection: "column", alignItems: "center", gap: 2 }, children: [
    { text: name, color: "gray", style: { fontSize: 12 } },
    icon(d.code, 22),
    { text: `${d.min}° / ${d.max}°` },
    { text: `${t.rain} ${d.rain}%`, color: "gray", style: { fontSize: 12 } },
  ] };
}

function draw() {
  const v = weather;
  if (!v) {
    // Before the first answer, the row that says what went wrong is the one to click to ask again.
    return pf.show({ rows: [{ text: problem || t.loading, color: "gray", ...(problem && { id: "refresh" }) }] });
  }
  const time = pf.time.format(fetchedAt, "time");
  const rows = [
    // The place and the weather; at the right end the time of the answer and the button that asks again.
    { style: { flexDirection: "row", alignItems: "center", gap: 8 }, children: [
      { text: [v.place, v.desc].filter(Boolean).join(" · "), bold: true,
        style: { flex: 1, minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" } },
      { text: time, color: "gray", style: { flex: "none", fontSize: 12 } },
      { input: { type: "button", id: "refresh", value: REFRESH }, tip: fill(t.updated, time),
        style: { flex: "none", backgroundColor: "transparent", width: 24, height: 24, fontSize: 12 } },
    ] },
    // The sign and the temperature, large; beside them what it feels like, the humidity and the wind.
    { style: { flexDirection: "row", alignItems: "center", gap: 10 }, children: [
      icon(v.code, 32),
      { text: v.temp + "°", style: { flex: "none", fontSize: 28, fontWeight: 600 } },
      { text: fill(t.feels, v.feels, v.humidity, v.wind), color: "gray", style: { flex: 1, minWidth: 0, fontSize: 12 } },
    ] },
  ];
  if (pf.fence.height >= DAYS_FROM && v.days.length > 1) {
    rows.push({ separator: true });
    rows.push({ style: { flexDirection: "row", gap: 8 }, children: v.days.map(column) });
  } else if (v.days.length > 1) {
    rows.push({ text: fill(t.days, v.days[0].min, v.days[0].max, v.days[1].min, v.days[1].max, v.rain) });
  }
  if (problem) rows.push({ text: problem, color: "orange", size: "small" });
  pf.show({ rows });
}

// Retry-After in ms: seconds, or a date.
function retryAfter(answer) {
  const h = answer.headers["retry-after"];
  if (!h) return 0;
  return Number(h) * 1000 || Math.max(0, Date.parse(h) - pf.time.now()) || 0;
}

async function ask() {
  if (busy) return;
  if (pf.time.now() < waitUntil) {
    problem = fill(t.failed, pf.time.format(waitUntil, "time"));
    nextAt = waitUntil;
    return draw();
  }
  busy = true;
  askedAt = pf.time.now();
  const city = String(pf.settings.city || "").trim();
  const lang = LANG[pf.lang] ?? pf.lang;
  const url = `https://wttr.in/${encodeURIComponent(city)}?format=j1` + (lang ? `&lang=${lang}` : "");
  let wait = 30 * MINUTE;
  try {
    const answer = await pf.http.get(url);
    if (answer.status !== 200) {
      // Retry-After holds back every request; without it the next try is in 5 minutes.
      const after = retryAfter(answer);
      if (after) waitUntil = pf.time.now() + after;
      wait = Math.max(5 * MINUTE, after);
      const notFound = city && /not found/i.test(answer.body || "");
      problem = notFound ? fill(t.unknown, city) : fill(t.failed, pf.time.format(pf.time.now() + wait, "time"));
    } else {
      weather = read(JSON.parse(answer.body), city, lang);
      fetchedAt = pf.time.now();
      problem = "";
    }
  } catch (e) {
    wait = 5 * MINUTE;
    problem = fill(t.failed, pf.time.format(pf.time.now() + wait, "time"));
  } finally {
    busy = false;
  }
  nextAt = pf.time.now() + wait;
  // The city changed while the answer was on its way: that answer is for the old one.
  if (String(pf.settings.city || "").trim() !== city) return ask();
  draw();
}

// Asks when it is time; the minute timer waits while the fence is hidden.
function due() {
  if (pf.time.now() >= nextAt) ask();
}

pf.on("start", () => {
  draw();
  ask();
});
// Another display language: the texts at once, wttr.in's descriptions with its next answer.
pf.on("lang", () => {
  t = TEXTS[pf.lang] || TEXTS.en;
  draw();
  ask();
});
pf.on("show", due);
// The fence's height decides between the line of two days and the columns of three.
pf.on("resize", draw);
// The signs are drawn in the text's colour.
pf.on("theme", draw);
pf.every(60, due);
pf.on("settings", () => {
  weather = null;
  problem = "";
  draw();
  ask();
});
pf.on("click", (e) => {
  if (e.id === "refresh" && pf.time.now() - askedAt >= MINUTE) ask();
});
