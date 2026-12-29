"use strict";
// 天气：Open-Meteo 免 Key 接口（地理编码 + 预报 + 空气质量）。
// 请求走宿主的 pf.http.get（不依赖 CORS）；没有宿主时退回 fetch，方便在浏览器里预览。
// 节流：同一地点两次请求至少隔 60 秒；自动每 30 分钟刷新；失败时用缓存并标记为离线。
(function (root) {
  const GEO = "https://geocoding-api.open-meteo.com/v1/search";
  const FORECAST = "https://api.open-meteo.com/v1/forecast";
  const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
  const REFRESH_MS = 30 * 60 * 1000;
  const MIN_GAP_MS = 60 * 1000;
  // 地名解析规则的版本：1=取第一个结果（「阜阳」会错到江苏），2=中文补「市」并按人口择优。
  // 旧缓存里的坐标没有 rev 或 rev 不是这个值，升级后要重新解析一次。
  const GEOCODE_REV = 2;
  const CURRENT = [
    "temperature_2m", "relative_humidity_2m", "apparent_temperature",
    "is_day", "weather_code", "wind_speed_10m", "wind_direction_10m",
    "pressure_msl", "precipitation",
  ];
  const HOURLY = ["temperature_2m", "precipitation_probability", "weather_code", "is_day"];
  const DAILY = [
    "weather_code", "temperature_2m_max", "temperature_2m_min",
    "precipitation_probability_max", "sunrise", "sunset", "uv_index_max",
  ];

  async function getJson(url) {
    const pf = root.pf;
    if (pf && pf.http && typeof pf.http.get === "function") {
      const r = await pf.http.get(url, {});
      if (!r || r.status !== 200) throw new Error("HTTP " + (r ? r.status : "?"));
      return JSON.parse(r.body);
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  }

  /** 城市名 → 坐标。也可直接写 "纬度,经度"。 */
  async function geocode(name) {
    const q = String(name || "").trim();
    if (!q) throw new Error("请先填写城市名称");
    const pair = q.match(/^(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (pair) {
      const latitude = Number(pair[1]);
      const longitude = Number(pair[2]);
      if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) throw new Error("经纬度超出范围");
      return { label: q, enLabel: q, latitude, longitude, rev: GEOCODE_REV };
    }
    // 中文地名常有同名异地：搜「阜阳」只返回江苏的同名县，而安徽的地级市叫「阜阳市」。
    // 对中文名再查一次带「市」的写法，并在所有候选中取人口最多者（通常是用户要找的城市）；
    // 英文地名也从同一批结果里取，不再单独多发一次请求。
    const queries = /[\u4e00-\u9fff]/.test(q) && !/市$/.test(q) ? [q, q + "市"] : [q];
    const tasks = [];
    for (const query of queries) {
      for (const language of ["zh", "en"]) {
        const url = `${GEO}?name=${encodeURIComponent(query)}&count=10&language=${language}&format=json`;
        tasks.push(
          getJson(url)
            .then((j) => ({ language, list: (j && j.results) || [] }))
            .catch(() => ({ language, list: [] }))
        );
      }
    }
    const results = await Promise.all(tasks);
    let bestZh = null;
    let bestEn = null;
    for (const { language, list } of results) {
      if (!list.length) continue;
      for (const r of list) {
        if (typeof r.latitude !== "number" || typeof r.longitude !== "number") continue;
        const cand = {
          label: [r.name, r.admin1, r.country].filter(Boolean).join(" "),
          latitude: r.latitude,
          longitude: r.longitude,
          population: Number(r.population) || 0,
        };
        if (language === "zh") {
          if (!bestZh || cand.population > bestZh.population) bestZh = cand;
        } else if (!bestEn || cand.population > bestEn.population) {
          bestEn = cand;
        }
      }
    }
    const best = bestZh || bestEn;
    if (!best) throw new Error("找不到“" + q + "”，可换个写法或填“纬度,经度”");
    return {
      label: best.label,
      enLabel: bestEn ? bestEn.label : best.label,
      latitude: best.latitude,
      longitude: best.longitude,
      rev: GEOCODE_REV,
    };
  }

  async function fetchWeather(place, wantAir) {
    const base = `latitude=${place.latitude}&longitude=${place.longitude}&timezone=auto`;
    const url = `${FORECAST}?${base}&current=${CURRENT.join(",")}` +
      `&hourly=${HOURLY.join(",")}&daily=${DAILY.join(",")}&forecast_days=7`;
    const j = await getJson(url);
    const c = (j && j.current) || {};
    const daily = (j && j.daily) || {};
    const hourly = (j && j.hourly) || {};
    const dTimes = Array.isArray(daily.time) ? daily.time : [];
    const forecastDays = [];
    for (let i = 0; i < Math.min(7, dTimes.length); i++) {
      forecastDays.push({
        date: dTimes[i],
        code: num(daily.weather_code && daily.weather_code[i]),
        high: num(daily.temperature_2m_max && daily.temperature_2m_max[i]),
        low: num(daily.temperature_2m_min && daily.temperature_2m_min[i]),
        pop: num(daily.precipitation_probability_max && daily.precipitation_probability_max[i]),
        sunrise: daily.sunrise && daily.sunrise[i] ? String(daily.sunrise[i]) : "",
        sunset: daily.sunset && daily.sunset[i] ? String(daily.sunset[i]) : "",
        uv: num(daily.uv_index_max && daily.uv_index_max[i]),
      });
    }
    const hTimes = Array.isArray(hourly.time) ? hourly.time : [];
    const curTime = typeof c.time === "string" ? c.time.slice(0, 13) : "";
    let hStart = 0;
    if (curTime) {
      const idx = hTimes.findIndex((t) => String(t).slice(0, 13) >= curTime);
      if (idx >= 0) hStart = idx;
    }
    const forecastHours = [];
    for (let i = hStart; i < Math.min(hTimes.length, hStart + 24); i++) {
      forecastHours.push({
        time: String(hTimes[i] || ""),
        temp: num(hourly.temperature_2m && hourly.temperature_2m[i]),
        pop: num(hourly.precipitation_probability && hourly.precipitation_probability[i]),
        code: num(hourly.weather_code && hourly.weather_code[i]),
        isDay: hourly.is_day && hourly.is_day[i] !== undefined ? hourly.is_day[i] === 1 : true,
      });
    }
    const out = {
      temperature: num(c.temperature_2m),
      humidity: num(c.relative_humidity_2m),
      feels: num(c.apparent_temperature),
      isDay: c.is_day === undefined ? true : c.is_day === 1,
      code: num(c.weather_code),
      windSpeed: num(c.wind_speed_10m),
      windDir: num(c.wind_direction_10m),
      pressure: num(c.pressure_msl),
      precip: num(c.precipitation),
      high: num(daily.temperature_2m_max && daily.temperature_2m_max[0]),
      low: num(daily.temperature_2m_min && daily.temperature_2m_min[0]),
      sunrise: forecastDays[0] ? forecastDays[0].sunrise : "",
      sunset: forecastDays[0] ? forecastDays[0].sunset : "",
      uvMax: forecastDays[0] ? forecastDays[0].uv : null,
      daily: forecastDays,
      hourly: forecastHours,
      aqi: null,
      pm25: null,
      pm10: null,
      at: Date.now(),
    };
    if (wantAir) {
      try {
        const a = await getJson(`${AIR}?${base}&current=us_aqi,pm2_5,pm10`);
        const cur = (a && a.current) || {};
        out.aqi = num(cur.us_aqi);
        out.pm25 = num(cur.pm2_5);
        out.pm10 = num(cur.pm10);
      } catch (e) {
        // 空气质量拿不到不影响其它项。
      }
    }
    return out;
  }

  function windDirLabel(deg, en) {
    if (deg === null || !isFinite(deg)) return "";
    const zh = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
    const enL = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
    return en ? enL[idx] : zh[idx] + "风";
  }

  function windScaleZh(kmh) {
    if (kmh === null || !isFinite(kmh)) return "";
    const caps = [1, 5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117];
    let lvl = 12;
    for (let i = 0; i < caps.length; i++) {
      if (kmh <= caps[i]) { lvl = i; break; }
    }
    return lvl + "级";
  }

  function uvLabel(uv, en) {
    if (uv === null || !isFinite(uv)) return "";
    if (uv < 3) return en ? "Low" : "低";
    if (uv < 6) return en ? "Moderate" : "中等";
    if (uv < 8) return en ? "High" : "高";
    if (uv < 11) return en ? "Very high" : "很强";
    return en ? "Extreme" : "极强";
  }

  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);

  // WMO 天气代码 → [中文, 图标种类, 英文]。
  const CODES = {
    0: ["晴", "clear", "Clear"],
    1: ["大部晴朗", "clear", "Mostly clear"],
    2: ["多云", "partly", "Partly cloudy"],
    3: ["阴", "cloud", "Overcast"],
    45: ["雾", "fog", "Fog"],
    48: ["雾凇", "fog", "Rime fog"],
    51: ["毛毛雨", "drizzle", "Light drizzle"],
    53: ["毛毛雨", "drizzle", "Drizzle"],
    55: ["密毛毛雨", "drizzle", "Dense drizzle"],
    56: ["冻毛毛雨", "drizzle", "Freezing drizzle"],
    57: ["冻毛毛雨", "drizzle", "Freezing drizzle"],
    61: ["小雨", "rain", "Light rain"],
    63: ["中雨", "rain", "Moderate rain"],
    65: ["大雨", "rain", "Heavy rain"],
    66: ["冻雨", "rain", "Freezing rain"],
    67: ["冻雨", "rain", "Freezing rain"],
    71: ["小雪", "snow", "Light snow"],
    73: ["中雪", "snow", "Moderate snow"],
    75: ["大雪", "snow", "Heavy snow"],
    77: ["米雪", "snow", "Snow grains"],
    80: ["小阵雨", "rain", "Light showers"],
    81: ["阵雨", "rain", "Showers"],
    82: ["强阵雨", "rain", "Heavy showers"],
    85: ["小阵雪", "snow", "Light snow showers"],
    86: ["强阵雪", "snow", "Heavy snow showers"],
    95: ["雷阵雨", "thunder", "Thunderstorm"],
    96: ["雷暴伴冰雹", "thunder", "Thunderstorm with hail"],
    99: ["雷暴伴冰雹", "thunder", "Thunderstorm with hail"],
  };

  /** 天气现象文案：en=true 返回英文，否则中文。 */
  function describe(code, en) {
    const c = CODES[code];
    if (!c) return "—";
    return en ? (c[2] || c[0]) : c[0];
  }

  function kindOf(code, isDay) {
    const c = CODES[code];
    const k = c ? c[1] : "cloud";
    if (k === "clear") return isDay ? "sun" : "moon";
    if (k === "partly") return isDay ? "partly" : "partly-night";
    return k;
  }

  const SVG = {
    sun: '<circle cx="12" cy="12" r="4.6" class="i-accent"/><g class="i-accent s"><path d="M12 2.2v2.6M12 19.2v2.6M2.2 12h2.6M19.2 12h2.6M5.1 5.1l1.8 1.8M17.1 17.1l1.8 1.8M5.1 18.9l1.8-1.8M17.1 6.9l1.8-1.8"/></g>',
    moon: '<path class="i-accent" d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/>',
    cloud: '<path class="i-fg" d="M7 18.5a4.2 4.2 0 0 1-.4-8.4 5.6 5.6 0 0 1 10.8 1.3 3.6 3.6 0 0 1-.6 7.1z"/>',
    partly:
      '<circle cx="8.5" cy="8" r="3.4" class="i-accent"/><path class="i-accent s" d="M8.5 1.8v1.6M2.3 8h1.6M4.1 3.6l1.1 1.1M12.9 3.6l-1.1 1.1"/><path class="i-fg" d="M8 19a4 4 0 0 1-.4-8 5.2 5.2 0 0 1 10 1.2 3.4 3.4 0 0 1-.6 6.8z"/>',
    "partly-night":
      '<path class="i-accent" d="M11.6 9.8A5.2 5.2 0 0 1 6 4.6a5.2 5.2 0 1 0 5.6 5.2z"/><path class="i-fg" d="M8 19a4 4 0 0 1-.4-8 5.2 5.2 0 0 1 10 1.2 3.4 3.4 0 0 1-.6 6.8z"/>',
    fog: '<path class="i-fg" d="M7 13.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.4 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path class="i-dim s" d="M5 17.5h14M7.5 20.5h9"/>',
    drizzle:
      '<path class="i-fg" d="M7 14.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.4 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path class="i-accent s" d="M8.5 17.5v1.8M12 17.5v1.8M15.5 17.5v1.8"/>',
    rain:
      '<path class="i-fg" d="M7 14.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.4 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path class="i-accent s" d="M8.5 17.2l-1 3.4M12.3 17.2l-1 3.4M16.1 17.2l-1 3.4"/>',
    snow:
      '<path class="i-fg" d="M7 14.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.4 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path class="i-accent s" d="M8.5 18.2v2.2M7.4 19.3h2.2M12 18.2v2.2M10.9 19.3h2.2M15.5 18.2v2.2M14.4 19.3h2.2"/>',
    thunder:
      '<path class="i-fg" d="M7 14.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.4 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path class="i-accent" d="M13 15.5l-3.4 4.6h2.6L11 23l3.8-5h-2.6z"/>',
  };

  function iconSvg(kind) {
    const body = SVG[kind] || SVG.cloud;
    return `<svg viewBox="0 0 24 24" class="wx-icon" aria-hidden="true">${body}</svg>`;
  }

  function aqiLabel(aqi, en) {
    if (aqi === null) return "";
    if (aqi <= 50) return en ? "Good" : "优";
    if (aqi <= 100) return en ? "Moderate" : "良";
    if (aqi <= 150) return en ? "Unhealthy for Sensitive" : "轻度污染";
    if (aqi <= 200) return en ? "Unhealthy" : "中度污染";
    if (aqi <= 300) return en ? "Very Unhealthy" : "重度污染";
    return en ? "Hazardous" : "严重污染";
  }

  /**
   * 天气控制器。
   * opts: { readCache(), writeCache(obj), onUpdate(state) }
   * state: { place, data, stale, loading, error, city }
   */
  function create(opts) {
    const state = { place: null, data: null, stale: false, loading: false, error: null, city: "" };
    let inflight = null;
    let inflightKey = "";
    let reqSeq = 0;
    let citySeq = 0;
    let lastAt = 0;
    let timer = null;

    const emit = () => opts.onUpdate(Object.assign({}, state));
    const placeKey = (p) => (p ? (p.latitude + "," + p.longitude + "|" + state.city) : "");

    function applyCache(expectedCity) {
      const cache = opts.readCache();
      if (!cache || !cache.data) return;
      if (expectedCity !== undefined && cache.city && cache.city !== expectedCity) return;
      state.data = cache.data;
      state.place = cache.place || state.place;
      state.stale = true;
    }

    async function run(manual) {
      if (!state.place) return;
      const key = placeKey(state.place);
      if (inflight && inflightKey === key) return inflight;
      if (!manual && Date.now() - lastAt < MIN_GAP_MS) return;
      const mySeq = ++reqSeq;
      const myPlace = state.place;
      const myCity = state.city;
      state.loading = true;
      state.error = null;
      emit();
      inflightKey = key;
      const p = (async () => {
        try {
          const data = await fetchWeather(myPlace, opts.wantAir ? opts.wantAir() : true);
          if (mySeq !== reqSeq) return;
          lastAt = Date.now();
          state.data = data;
          state.stale = false;
          state.error = null;
          opts.writeCache({ city: myCity, place: myPlace, data });
        } catch (e) {
          if (mySeq !== reqSeq) return;
          state.error = (e && e.message) || "天气获取失败";
          applyCache(myCity);
        } finally {
          if (mySeq === reqSeq) {
            state.loading = false;
            inflight = null;
            inflightKey = "";
            emit();
          }
        }
      })();
      inflight = p;
      return p;
    }

    return {
      state,
      /** 换城市：解析坐标后刷新。places 是 { 城市名: 坐标 } 的缓存。 */
      async setCity(city, places) {
        const myCitySeq = ++citySeq;
        const name = String(city || "").trim();
        state.city = name;
        if (!name) {
          reqSeq++;
          inflight = null;
          inflightKey = "";
          state.place = null;
          state.data = null;
          state.loading = false;
          state.error = null;
          emit();
          return null;
        }
        const known = places && places[name];
        // 旧版缓存的坐标可能来自错误的同名城市；解析器规则升级后必须重新解析。
        if (known && known.rev === GEOCODE_REV) {
          state.place = known;
        } else {
          state.loading = true;
          state.error = null;
          emit();
          try {
            const place = await geocode(name);
            if (myCitySeq !== citySeq) return null;
            state.place = place;
            if (places) places[name] = place;
          } catch (e) {
            if (myCitySeq !== citySeq) return null;
            state.loading = false;
            state.error = (e && e.message) || "城市解析失败";
            emit();
            return null;
          }
        }
        lastAt = 0;
        await run(true);
        return myCitySeq === citySeq ? state.place : null;
      },
      refresh: (manual) => run(manual !== false),
      start() {
        if (timer) return;
        timer = setInterval(() => run(false), REFRESH_MS);
      },
      stop() {
        if (timer) clearInterval(timer);
        timer = null;
      },
      restore(city, places) {
        const name = String(city || "").trim();
        applyCache(name);
        emit();
        return this.setCity(name, places);
      },
    };
  }

  const api = {
    create, geocode, fetchWeather, describe, kindOf, iconSvg,
    aqiLabel, windDirLabel, windScaleZh, uvLabel, REFRESH_MS,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PecoWeather = api;
})(typeof window !== "undefined" ? window : globalThis);
