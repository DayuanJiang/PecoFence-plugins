(function () {
  "use strict";

  var BRIDGE_URL = "http://127.0.0.1:18765/fft";
  var COVER_BASE_URL = "http://127.0.0.1:18765/cover/";
  var BRIDGE_REPO_URL = "https://github.com/sxk-sxk/pecofence-audio-visualizer-bridge";
  var BANDS = 32;

  var I18N = {
    en: {
      modes: {
        bars: "Lines",
        lano: "Lano",
        monstercat: "Monstercat",
        cube: "Cube",
        wave: "Wave",
        matrix: "Dots",
        trapnation: "TrapNation",
        frost: "Frost",
        ocean: "Ocean",
        triad: "The Dark Triad"
      },
      auto: "Auto",
      sys: "Sys",
      mic: "Mic",
      live: "LIVE",
      idle: "Idle",
      offline: "Bridge",
      tipLive: "Live audio active",
      tipIdle: "Audio bridge connected, waiting for sound",
      tipOffline: "Click to open optional bridge repo, or use Sys / Mic",
      tipPrev: "Previous style",
      tipNext: "Next style",
      tipGain: "Sensitivity",
      tipSys: "Capture system audio (enable Share system audio)",
      tipMic: "Capture microphone / Stereo Mix"
    },
    ru: {
      modes: {
        bars: "Линии",
        lano: "Lano",
        monstercat: "Monstercat",
        cube: "Cube",
        wave: "Волна",
        matrix: "Точки",
        trapnation: "TrapNation",
        frost: "Frost",
        ocean: "Ocean",
        triad: "The Dark Triad"
      },
      auto: "Авто",
      sys: "Звук",
      mic: "Микр",
      live: "LIVE",
      idle: "Тишина",
      offline: "Мост",
      tipLive: "Захват звука активен",
      tipIdle: "Аудио-мост подключён, ожидание музыки",
      tipOffline: "Нажмите, чтобы скачать мост, или включите Звук / Микр",
      tipPrev: "Предыдущий стиль",
      tipNext: "Следующий стиль",
      tipGain: "Чувствительность",
      tipSys: "Захват системного звука (включите «Поделиться звуком»)",
      tipMic: "Захват микрофона / Стерео микшера"
    },
    "zh-CN": {
      modes: {
        bars: "线条",
        lano: "Lano",
        monstercat: "Monstercat",
        cube: "方块",
        wave: "波浪",
        matrix: "点阵",
        trapnation: "TrapNation",
        frost: "Frost",
        ocean: "Ocean",
        triad: "The Dark Triad"
      },
      auto: "自动",
      sys: "系统",
      mic: "麦",
      live: "实时",
      idle: "静音",
      offline: "桥接",
      tipLive: "实时音频已连接",
      tipIdle: "音频桥已连接，等待音乐",
      tipOffline: "点击打开音频桥仓库，或使用 系统 / 麦 直接捕获",
      tipPrev: "上一个风格",
      tipNext: "下一个风格",
      tipGain: "灵敏度",
      tipSys: "捕获系统音频（请勾选共享音频）",
      tipMic: "捕获麦克风 / 立体声混音"
    }
  };

  var MODE_IDS = [
    "bars", "lano", "monstercat", "cube", "wave",
    "matrix", "trapnation", "frost", "ocean", "triad"
  ];
  var MODE_VALID = {};
  for (var mi = 0; mi < MODE_IDS.length; mi++) MODE_VALID[MODE_IDS[mi]] = true;

  var GAIN_ORDER = ["auto", "low", "medium", "high"];
  var GAIN_MULTIPLIERS = { low: 1.0, medium: 1.7, high: 2.6 };

  var canvas = document.getElementById("viz");
  var ctx = canvas.getContext("2d");
  var stage = document.getElementById("stage");
  var btnPrev = document.getElementById("btn-prev");
  var btnNext = document.getElementById("btn-next");
  var btnMode = document.getElementById("btn-mode");
  var btnGain = document.getElementById("btn-gain");
  var btnSys = document.getElementById("btn-sys");
  var btnMic = document.getElementById("btn-mic");
  var statusBadge = document.getElementById("status-badge");
  var statusLabel = document.getElementById("status-label");
  var trackPill = document.getElementById("track-pill");
  var trackText = document.getElementById("track-text");

  var state = {
    mode: "bars",
    sensitivity: "auto",
    glow: true,
    showTrack: false,
    theme: "dark",
    lang: "en",
    visible: true,
    bridgeState: "offline",
    media: null,
    width: 360,
    height: 200,
    dpr: 1
  };

  var targetBands = new Float32Array(BANDS);
  var smoothBands = new Float32Array(BANDS);
  var velBands = new Float32Array(BANDS);
  var peakBands = new Float32Array(BANDS);
  var peakHold = new Float32Array(BANDS);
  var trapLayers = [
    new Float32Array(BANDS),
    new Float32Array(BANDS),
    new Float32Array(BANDS),
    new Float32Array(BANDS)
  ];

  var autoGain = 1.65;
  var phase = 0;
  var triadAngle = 0;
  var lastFrameMs = 0;
  var rafId = 0;

  var particles = [];
  for (var pi = 0; pi < 56; pi++) {
    particles.push({
      angle: Math.random() * Math.PI * 2,
      dist: Math.random(),
      speed: 0.004 + Math.random() * 0.008,
      size: 0.8 + Math.random() * 1.8
    });
  }

  var pollTimer = 0;
  var pollInFlight = false;
  var offlineFailures = 0;

  // Built-in Web Audio capture ("none" | "sys" | "mic")
  var webAudioKind = "none";
  var webAudioCtx = null;
  var webAudioAnalyser = null;
  var webAudioStream = null;
  var webAudioFreqBuf = null;
  var webAudioBandOut = new Array(BANDS);

  function stopWebAudio() {
    webAudioKind = "none";
    if (webAudioStream) {
      var tracks = webAudioStream.getTracks();
      for (var i = 0; i < tracks.length; i++) {
        try { tracks[i].stop(); } catch (e) {}
      }
      webAudioStream = null;
    }
    if (webAudioCtx) {
      try { webAudioCtx.close(); } catch (e) {}
      webAudioCtx = null;
    }
    webAudioAnalyser = null;
    webAudioFreqBuf = null;
    syncUi();
  }

  function startWebAudio(kind) {
    if (webAudioKind === kind) {
      stopWebAudio();
      return;
    }
    stopWebAudio();
    if (!navigator.mediaDevices) return;

    var promise;
    if (kind === "sys") {
      if (!navigator.mediaDevices.getDisplayMedia) return;
      promise = navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
    } else {
      if (!navigator.mediaDevices.getUserMedia) return;
      promise = navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        },
        video: false
      });
    }

    promise.then(
      function (stream) {
        // For system audio capture, immediately stop video tracks so zero screen frames are processed
        var vTracks = stream.getVideoTracks();
        for (var vi = 0; vi < vTracks.length; vi++) {
          try { vTracks[vi].stop(); stream.removeTrack(vTracks[vi]); } catch (e) {}
        }

        var aTracks = stream.getAudioTracks();
        if (!aTracks || aTracks.length === 0) {
          stopWebAudio();
          return;
        }

        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          stopWebAudio();
          return;
        }

        var ctxAudio = new AudioCtx();
        var src = ctxAudio.createMediaStreamSource(stream);
        var analyser = ctxAudio.createAnalyser();
        analyser.fftSize = 2048;
        analyser.minDecibels = -80;
        analyser.maxDecibels = -10;
        analyser.smoothingTimeConstant = 0.62;
        src.connect(analyser);

        webAudioCtx = ctxAudio;
        webAudioAnalyser = analyser;
        webAudioStream = stream;
        webAudioFreqBuf = new Uint8Array(analyser.frequencyBinCount);
        webAudioKind = kind;

        aTracks[0].addEventListener("ended", function () {
          stopWebAudio();
        });

        setBridgeState("live");
        syncUi();
      },
      function () {
        stopWebAudio();
      }
    );
  }

  function sampleWebAudio() {
    if (webAudioKind === "none" || !webAudioAnalyser || !webAudioFreqBuf || !webAudioCtx) {
      return false;
    }

    webAudioAnalyser.getByteFrequencyData(webAudioFreqBuf);
    var sr = webAudioCtx.sampleRate || 48000;
    var fftSize = webAudioAnalyser.fftSize;
    var maxBin = webAudioFreqBuf.length - 1;
    var minFreq = 45;
    var maxFreq = Math.min(14000, sr * 0.45);
    var logMin = Math.log(minFreq);
    var logMax = Math.log(maxFreq);
    var peakVal = 0;

    for (var b = 0; b < BANDS; b++) {
      var f0 = Math.exp(logMin + ((logMax - logMin) * b) / BANDS);
      var f1 = Math.exp(logMin + ((logMax - logMin) * (b + 1)) / BANDS);
      var bin0 = Math.max(1, Math.floor((f0 * fftSize) / sr));
      var bin1 = Math.min(maxBin, Math.max(bin0, Math.floor((f1 * fftSize) / sr)));

      var sum = 0;
      var cnt = 0;
      for (var k = bin0; k <= bin1; k++) {
        sum += webAudioFreqBuf[k];
        cnt++;
      }
      var avg = cnt > 0 ? sum / cnt : 0;
      if (avg > peakVal) peakVal = avg;
      // Convert Web Audio dB-scaled 0..255 into balanced linear-like 0..255 matching the WASAPI bridge
      var normDb = avg / 255;
      var shaped = Math.pow(normDb, 1.85) * 190;
      webAudioBandOut[b] = Math.min(255, shaped);
    }

    var active = peakVal > 8;
    setBridgeState(active ? "live" : "idle");
    ingestSpectrum(webAudioBandOut, active, true);
    return true;
  }

  var coverNameLoaded = "";
  var coverBitmap = null;
  var coverReady = false;
  var coverFetching = false;
  var lastCoverRetryMs = 0;

  function tr() {
    if (I18N[state.lang]) return I18N[state.lang];
    if (state.lang && state.lang.indexOf("zh") === 0) return I18N["zh-CN"];
    return I18N.en;
  }

  function decodeBase64ToBitmap(b64, mime, expectedKey) {
    try {
      var binStr = atob(b64);
      var len = binStr.length;
      var bytes = new Uint8Array(len);
      for (var i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
      var blob = new Blob([bytes], { type: mime || "image/png" });
      if (typeof createImageBitmap === "function") {
        createImageBitmap(blob).then(
          function (bmp) {
            if (expectedKey === coverNameLoaded) {
              if (coverBitmap && coverBitmap.close) {
                try { coverBitmap.close(); } catch (e) {}
              }
              coverBitmap = bmp;
              coverReady = true;
            } else if (bmp && bmp.close) {
              try { bmp.close(); } catch (e) {}
            }
          },
          function () {}
        );
      }
    } catch (e) {}
  }

  function fetchCoverByName(name) {
    if (coverFetching) return;
    if (typeof window.pf === "undefined" || !window.pf.http || !window.pf.http.get) return;

    var key = name || "latest";
    coverFetching = true;
    coverNameLoaded = key;

    window.pf.http.get(COVER_BASE_URL + encodeURIComponent(key)).then(
      function (res) {
        coverFetching = false;
        if (!res || res.status !== 200 || !res.body) return;
        try {
          var data = JSON.parse(res.body);
          if (data && data.b64) {
            var resolvedName = data.name || key;
            coverNameLoaded = resolvedName;
            decodeBase64ToBitmap(data.b64, data.mime || "image/png", resolvedName);
          }
        } catch (e) {}
      },
      function () {
        coverFetching = false;
        if (coverNameLoaded === key) coverNameLoaded = "";
      }
    );
  }

  function updateMedia(mediaObj) {
    state.media = mediaObj || null;
    syncUi();

    var nextCover = (state.media && state.media.cover) ? String(state.media.cover) : "";
    if (!nextCover) {
      if (!coverReady && !coverFetching) fetchCoverByName("latest");
      return;
    }
    if (nextCover === coverNameLoaded && coverReady) return;
    fetchCoverByName(nextCover);
  }

  function refreshMedia() {
    if (typeof window.pf === "undefined" || !window.pf.media || !window.pf.media.current) return;
    window.pf.media.current().then(
      function (m) { updateMedia(m); },
      function () {}
    );
  }

  function loadLocalPrefs() {
    try {
      var savedMode = localStorage.getItem("av_mode");
      var savedGain = localStorage.getItem("av_gain");
      if (MODE_VALID[savedMode]) state.mode = savedMode;
      if (GAIN_ORDER.indexOf(savedGain) >= 0) state.sensitivity = savedGain;
    } catch (e) {}
  }

  function saveLocalPrefs() {
    try {
      localStorage.setItem("av_mode", state.mode);
      localStorage.setItem("av_gain", state.sensitivity);
    } catch (e) {}
  }

  function applySettings(settings) {
    if (!settings) return;
    if (MODE_VALID[settings.mode]) state.mode = settings.mode;
    if (GAIN_ORDER.indexOf(settings.sensitivity) >= 0) state.sensitivity = settings.sensitivity;
    if (typeof settings.glow === "boolean") state.glow = settings.glow;
    if (typeof settings.showTrack === "boolean") state.showTrack = settings.showTrack;
    syncUi();
  }

  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    if (state.theme === "light") {
      document.documentElement.classList.add("theme-light");
    } else {
      document.documentElement.classList.remove("theme-light");
    }
  }

  function applyLang(lang) {
    state.lang = lang || "en";
    document.documentElement.lang = state.lang;
    syncUi();
  }

  function syncUi() {
    var t = tr();
    btnMode.textContent = t.modes[state.mode] || state.mode;
    btnPrev.title = t.tipPrev;
    btnNext.title = t.tipNext;
    btnMode.title = t.tipNext;
    btnGain.title = t.tipGain;
    btnSys.textContent = t.sys;
    btnSys.title = t.tipSys;
    btnMic.textContent = t.mic;
    btnMic.title = t.tipMic;

    if (webAudioKind === "sys") btnSys.classList.add("active");
    else btnSys.classList.remove("active");

    if (webAudioKind === "mic") btnMic.classList.add("active");
    else btnMic.classList.remove("active");

    if (state.sensitivity === "auto") {
      btnGain.textContent = t.auto;
    } else if (state.sensitivity === "low") {
      btnGain.textContent = "x1.0";
    } else if (state.sensitivity === "medium") {
      btnGain.textContent = "x1.7";
    } else {
      btnGain.textContent = "x2.6";
    }

    statusBadge.classList.remove("live", "idle", "offline");
    statusBadge.classList.add(state.bridgeState);
    if (state.bridgeState === "live") {
      statusLabel.textContent = t.live;
      statusBadge.title = t.tipLive;
    } else if (state.bridgeState === "idle") {
      statusLabel.textContent = t.idle;
      statusBadge.title = t.tipIdle;
    } else {
      statusLabel.textContent = t.offline;
      statusBadge.title = t.tipOffline;
    }

    if (state.showTrack && state.media && state.media.title) {
      var label = state.media.artist
        ? state.media.title + " · " + state.media.artist
        : state.media.title;
      trackText.textContent = label;
      trackPill.classList.remove("hidden");
    } else {
      trackPill.classList.add("hidden");
    }
  }

  function cycleMode(delta) {
    var idx = MODE_IDS.indexOf(state.mode);
    if (idx < 0) idx = 0;
    state.mode = MODE_IDS[(idx + delta + MODE_IDS.length) % MODE_IDS.length];
    saveLocalPrefs();
    syncUi();
  }

  function resizeCanvas() {
    var rect = stage.getBoundingClientRect();
    var w = Math.max(64, Math.round(rect.width));
    var h = Math.max(48, Math.round(rect.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);

    state.width = w;
    state.height = h;
    state.dpr = dpr;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function schedulePoll(delayMs) {
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = 0;
    }
    if (!state.visible) return;
    pollTimer = setTimeout(pollBridge, delayMs);
  }

  function pollBridge() {
    pollTimer = 0;
    if (!state.visible) return;
    if (webAudioKind !== "none") {
      // Built-in Web Audio capture is active; skip loopback polling until stopped
      schedulePoll(1000);
      return;
    }
    if (pollInFlight) {
      schedulePoll(35);
      return;
    }
    if (typeof window.pf === "undefined" || !window.pf.http || !window.pf.http.get) {
      setBridgeState("offline");
      schedulePoll(2000);
      return;
    }

    pollInFlight = true;
    window.pf.http.get(BRIDGE_URL).then(
      function (res) {
        pollInFlight = false;
        if (!res || res.status !== 200 || !res.body) {
          handleBridgeFailure();
          return;
        }
        try {
          var payload = JSON.parse(res.body);
          if (payload && Array.isArray(payload.v) && payload.v.length > 0) {
            offlineFailures = 0;
            var active = payload.s === 1;
            setBridgeState(active ? "live" : "idle");
            ingestSpectrum(payload.v, active);
            if (payload.c && payload.c !== coverNameLoaded && !coverFetching) {
              fetchCoverByName(payload.c);
            }
            schedulePoll(active ? 50 : 250);
            return;
          }
        } catch (e) {}
        handleBridgeFailure();
      },
      function () {
        pollInFlight = false;
        handleBridgeFailure();
      }
    );
  }

  function handleBridgeFailure() {
    offlineFailures++;
    if (offlineFailures >= 2) {
      setBridgeState("offline");
    }
    for (var i = 0; i < BANDS; i++) targetBands[i] = 0;
    schedulePoll(offlineFailures > 4 ? 1500 : 400);
  }

  function setBridgeState(next) {
    if (state.bridgeState !== next) {
      state.bridgeState = next;
      syncUi();
    }
  }

  function ingestSpectrum(values, active, fromWebAudio) {
    var len = values.length;
    var frameMax = 0;
    var raw = new Float32Array(BANDS);

    for (var i = 0; i < BANDS; i++) {
      var srcIdx = Math.min(len - 1, Math.floor((i * len) / BANDS));
      var norm = Math.max(0, Math.min(1, values[srcIdx] / 255));
      // Web Audio AnalyserNode already has strong dB compression; use gentler tilt to prevent clipping
      var eq = fromWebAudio
        ? (0.72 + 0.36 * (i / (BANDS - 1)))
        : (0.88 + 0.92 * (i / (BANDS - 1)));
      var v = Math.min(1, norm * eq);
      raw[i] = v;
      if (v > frameMax) frameMax = v;
    }

    if (state.sensitivity === "auto") {
      if (active && frameMax > 0.02) {
        var ceiling = fromWebAudio ? 0.84 : 0.96;
        var minFloor = fromWebAudio ? 0.28 : 0.14;
        var maxG = fromWebAudio ? 1.65 : 3.6;
        var desired = ceiling / Math.max(minFloor, frameMax);
        desired = Math.max(0.55, Math.min(maxG, desired));
        autoGain = autoGain * 0.88 + desired * 0.12;
      } else {
        autoGain = autoGain * 0.98 + (fromWebAudio ? 0.95 : 1.8) * 0.02;
      }
    }

    var manualScale = fromWebAudio ? 0.65 : 1.0;
    var gain = state.sensitivity === "auto"
      ? autoGain
      : ((GAIN_MULTIPLIERS[state.sensitivity] || 1.7) * manualScale);

    for (var b = 0; b < BANDS; b++) {
      var l = b > 0 ? raw[b - 1] : raw[b];
      var r = b < BANDS - 1 ? raw[b + 1] : raw[b];
      var blended = l * 0.16 + raw[b] * 0.68 + r * 0.16;
      targetBands[b] = active ? Math.min(1, blended * gain) : 0;
    }
  }

  function getBassEnergy() {
    return (smoothBands[0] + smoothBands[1] + smoothBands[2] + smoothBands[3] + smoothBands[4]) * 0.2;
  }

  function stepPhysics(dt) {
    var step = Math.min(2.2, dt / 16.667);
    var isLive = state.bridgeState === "live";
    phase += 0.036 * step;

    for (var i = 0; i < BANDS; i++) {
      var target = targetBands[i];
      if (!isLive) {
        var w1 = Math.sin(phase + i * 0.28) * 0.5 + 0.5;
        var w2 = Math.sin(phase * 0.6 - i * 0.17) * 0.5 + 0.5;
        target = 0.03 + 0.065 * w1 * w2;
      }

      var cur = smoothBands[i];
      if (target > cur) {
        var accel = (target - cur) * 0.48 * step;
        velBands[i] = velBands[i] * Math.pow(0.42, step) + accel;
        cur += velBands[i];
      } else {
        velBands[i] *= Math.pow(0.5, step);
        cur = cur + (target - cur) * Math.min(1, 0.2 * step);
      }

      if (cur < 0.002) cur = 0;
      if (cur > 1) cur = 1;
      smoothBands[i] = cur;

      if (cur >= peakBands[i]) {
        peakBands[i] = cur;
        peakHold[i] = 11;
      } else if (peakHold[i] > 0) {
        peakHold[i] -= step;
      } else {
        peakBands[i] = Math.max(cur, peakBands[i] - 0.017 * step);
      }

      var decays = [0.09, 0.14, 0.22, 0.34];
      for (var tl = 0; tl < trapLayers.length; tl++) {
        var prev = trapLayers[tl][i];
        var rate = cur > prev ? Math.min(1, (0.35 + tl * 0.16) * step) : Math.min(1, decays[tl] * step);
        trapLayers[tl][i] = prev + (cur - prev) * rate;
      }
    }

    var bass = getBassEnergy();
    triadAngle += (0.0085 + bass * 0.022) * step;

    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      pt.dist += (pt.speed + bass * 0.024) * step;
      if (pt.dist > 1.05) {
        pt.dist = 0.05;
        pt.angle = Math.random() * Math.PI * 2;
      }
    }
  }

  function sampleBand(pos) {
    var clamped = Math.max(0, Math.min(BANDS - 1, pos));
    var i0 = Math.floor(clamped);
    var i1 = Math.min(BANDS - 1, i0 + 1);
    var f = clamped - i0;
    return smoothBands[i0] * (1 - f) + smoothBands[i1] * f;
  }

  function drawPillRect(x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function setGlow(color, blur) {
    if (state.glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
    } else {
      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";
    }
  }

  function clearGlow() {
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
  }

  function renderBarsMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(12, w * 0.04);
    var padTop = state.showTrack ? 38 : Math.max(14, h * 0.1);
    var padBottom = Math.max(14, h * 0.1);
    var usableW = Math.max(48, w - padX * 2);
    var usableH = Math.max(32, h - padTop - padBottom);
    var baseY = padTop + usableH;

    var lineCount = Math.max(28, Math.min(72, Math.floor(usableW / 5.5)));
    var stepX = lineCount > 1 ? usableW / (lineCount - 1) : 0;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    ctx.lineTo(padX + usableW, baseY);
    ctx.stroke();

    var lineGrad = ctx.createLinearGradient(0, padTop, 0, baseY);
    lineGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    lineGrad.addColorStop(0.7, "rgba(255, 255, 255, 0.78)");
    lineGrad.addColorStop(1, "rgba(255, 255, 255, 0.28)");

    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    setGlow("rgba(255, 255, 255, 0.45)", 6);

    ctx.beginPath();
    for (var i = 0; i < lineCount; i++) {
      var bandPos = (i / Math.max(1, lineCount - 1)) * (BANDS - 1);
      var lvl = sampleBand(bandPos);
      var x = padX + i * stepX;
      var lineH = Math.max(2, lvl * usableH);
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - lineH);
    }
    ctx.stroke();
    clearGlow();
  }

  function renderLanoMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(12, w * 0.045);
    var padTop = state.showTrack ? 38 : Math.max(14, h * 0.1);
    var padBottom = Math.max(16, h * 0.12);
    var usableW = Math.max(48, w - padX * 2);
    var usableH = Math.max(32, h - padTop - padBottom);
    var baseY = padTop + usableH;

    var barCount = Math.max(28, Math.min(54, Math.floor(usableW / 7)));
    var slotW = usableW / barCount;
    var barW = Math.max(2.6, Math.min(5.2, slotW * 0.58));

    ctx.fillStyle = "#ffffff";
    setGlow("rgba(255, 255, 255, 0.35)", 5);

    for (var i = 0; i < barCount; i++) {
      var bandPos = (i / Math.max(1, barCount - 1)) * (BANDS - 1);
      var lvl = sampleBand(bandPos);
      var shaped = Math.pow(lvl, 1.15);
      var barH = Math.max(barW, shaped * usableH);
      var cx = padX + (i + 0.5) * slotW;
      var x = cx - barW * 0.5;
      var y = baseY - barH;

      drawPillRect(x, y, barW, barH, barW * 0.5);
      ctx.fill();
    }
    clearGlow();
  }

  function renderMonstercatMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(12, w * 0.04);
    var padTop = state.showTrack ? 38 : Math.max(12, h * 0.08);
    var padBottom = Math.max(16, h * 0.12);
    var usableW = Math.max(48, w - padX * 2);
    var usableH = Math.max(32, h - padTop - padBottom);
    var baseY = padTop + usableH;

    var barCount = Math.max(40, Math.min(72, Math.floor(usableW / 5)));
    var slotW = usableW / barCount;
    var barW = Math.max(1.8, Math.min(3.4, slotW * 0.56));
    var minH = Math.max(2, barW);

    ctx.fillStyle = "#ffffff";
    setGlow("rgba(255, 255, 255, 0.48)", 6);

    for (var i = 0; i < barCount; i++) {
      var bandPos = (i / Math.max(1, barCount - 1)) * (BANDS - 1);
      var lvl = sampleBand(bandPos);
      var shaped = Math.pow(lvl, 1.32) * 1.12;
      if (shaped > 1) shaped = 1;
      var barH = Math.max(minH, shaped * usableH);
      var cx = padX + (i + 0.5) * slotW;
      var x = Math.round(cx - barW * 0.5);
      var y = Math.round(baseY - barH);

      ctx.fillRect(x, y, barW, barH);
    }
    clearGlow();
  }

  function renderCubeMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(10, w * 0.035);
    var padTop = state.showTrack ? 38 : Math.max(10, h * 0.08);
    var padBottom = Math.max(12, h * 0.08);
    var usableW = Math.max(48, w - padX * 2);
    var usableH = Math.max(32, h - padTop - padBottom);
    var baseY = padTop + usableH;

    var cols = Math.max(12, Math.min(26, Math.floor(usableW / 14)));
    var rows = Math.max(7, Math.min(14, Math.floor(usableH / 10)));
    var gapX = Math.max(2, Math.min(3.5, usableW * 0.008));
    var gapY = Math.max(2, Math.min(3.2, usableH * 0.016));
    var cellW = (usableW - gapX * (cols - 1)) / cols;
    var cellH = (usableH - gapY * (rows - 1)) / rows;

    for (var c = 0; c < cols; c++) {
      var bandPos = (c / Math.max(1, cols - 1)) * (BANDS - 1);
      var lvl = sampleBand(bandPos);
      var lit = Math.max(1, Math.round(lvl * rows));
      var x = padX + c * (cellW + gapX);

      for (var r = 0; r < lit; r++) {
        var y = baseY - (r + 1) * cellH - r * gapY;
        var alpha = 0.72 + 0.28 * (r / Math.max(1, rows - 1));
        ctx.fillStyle = "rgba(255, 255, 255, " + alpha.toFixed(3) + ")";
        if (state.glow && r === lit - 1) {
          setGlow("rgba(255, 255, 255, 0.55)", 7);
        } else {
          clearGlow();
        }
        ctx.fillRect(Math.round(x), Math.round(y), Math.max(2, Math.floor(cellW)), Math.max(2, Math.floor(cellH)));
      }
    }
    clearGlow();
  }

  function renderWaveMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(10, w * 0.035);
    var padY = Math.max(14, h * 0.1);
    var usableW = Math.max(48, w - padX * 2);
    var centerY = h * 0.5 + (state.showTrack ? 8 : 0);
    var maxHalfH = Math.max(18, (h - padY * 2) * 0.46);

    var pts = [];
    for (var i = 0; i < BANDS; i++) {
      var t = i / (BANDS - 1);
      var x = padX + t * usableW;
      var symIdx = Math.min(BANDS - 1, Math.floor(Math.abs(t - 0.5) * 2 * (BANDS - 1)));
      pts.push({ x: x, amp: smoothBands[symIdx] * maxHalfH });
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, centerY);
    ctx.lineTo(padX + usableW, centerY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pts[0].x, centerY - pts[0].amp);
    for (var k = 0; k < pts.length - 1; k++) {
      var xc = (pts[k].x + pts[k + 1].x) * 0.5;
      var yc = centerY - (pts[k].amp + pts[k + 1].amp) * 0.5;
      ctx.quadraticCurveTo(pts[k].x, centerY - pts[k].amp, xc, yc);
    }
    var last = pts[pts.length - 1];
    ctx.lineTo(last.x, centerY - last.amp);
    ctx.lineTo(last.x, centerY + last.amp);
    for (var j = pts.length - 1; j >= 1; j--) {
      var bxc = (pts[j].x + pts[j - 1].x) * 0.5;
      var byc = centerY + (pts[j].amp + pts[j - 1].amp) * 0.5;
      ctx.quadraticCurveTo(pts[j].x, centerY + pts[j].amp, bxc, byc);
    }
    ctx.lineTo(pts[0].x, centerY + pts[0].amp);
    ctx.closePath();

    var grad = ctx.createLinearGradient(0, centerY - maxHalfH, 0, centerY + maxHalfH);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.34)");
    grad.addColorStop(0.5, "rgba(255, 255, 255, 0.12)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0.34)");
    ctx.fillStyle = grad;
    ctx.fill();

    setGlow("rgba(255, 255, 255, 0.72)", 12);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (var sign = -1; sign <= 1; sign += 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, centerY + sign * pts[0].amp);
      for (var m = 0; m < pts.length - 1; m++) {
        var mxc = (pts[m].x + pts[m + 1].x) * 0.5;
        var myc = centerY + sign * (pts[m].amp + pts[m + 1].amp) * 0.5;
        ctx.quadraticCurveTo(pts[m].x, centerY + sign * pts[m].amp, mxc, myc);
      }
      ctx.lineTo(last.x, centerY + sign * last.amp);
      ctx.stroke();
    }
    clearGlow();
  }

  function renderMatrixMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(12, w * 0.05);
    var padTop = state.showTrack ? 38 : Math.max(14, h * 0.1);
    var padBottom = Math.max(14, h * 0.1);
    var usableW = Math.max(40, w - padX * 2);
    var usableH = Math.max(30, h - padTop - padBottom);

    var pitch = Math.max(9, Math.min(15, w / 26));
    var cols = Math.max(8, Math.min(BANDS, Math.floor(usableW / pitch)));
    var rows = Math.max(5, Math.min(18, Math.floor(usableH / pitch)));
    var stepX = cols > 1 ? usableW / (cols - 1) : 0;
    var stepY = rows > 1 ? usableH / (rows - 1) : 0;
    var maxR = Math.min(pitch * 0.32, stepX * 0.38, stepY * 0.38);
    var isLive = state.bridgeState === "live";

    for (var c = 0; c < cols; c++) {
      var bIdx = Math.min(BANDS - 1, Math.floor((c * BANDS) / cols));
      var lvl = smoothBands[bIdx];
      var pk = peakBands[bIdx];
      var x = padX + c * stepX;
      var litFloat = lvl * (rows - 1);
      var peakRow = Math.round(pk * (rows - 1));

      for (var r = 0; r < rows; r++) {
        var y = padTop + (rows - 1 - r) * stepY;
        var dist = r - litFloat;
        var alpha = 0;
        var rad = maxR;

        if (dist <= 0) {
          var hr = r / Math.max(1, rows - 1);
          alpha = 0.72 + 0.28 * hr;
          rad = maxR * (0.86 + 0.16 * hr);
        } else if (dist < 1.0) {
          var frac = 1.0 - dist;
          alpha = 0.16 + 0.78 * frac;
          rad = maxR * (0.45 + 0.55 * frac);
        } else if (isLive && r === peakRow && pk > 0.08) {
          alpha = 0.96;
          rad = maxR * 0.92;
        } else if (r === 0) {
          alpha = 0.25;
          rad = maxR * 0.62;
        } else {
          alpha = 0.055;
          rad = maxR * 0.48;
        }

        if (alpha > 0.7) setGlow("rgba(255, 255, 255, 0.55)", 8);
        else clearGlow();

        ctx.fillStyle = "rgba(255, 255, 255, " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    clearGlow();
  }

  function renderTrapNationMode() {
    var w = state.width;
    var h = state.height;
    var minDim = Math.min(w, h);
    var bass = getBassEnergy();

    var shakeAmp = bass > 0.35 ? (bass - 0.35) * 3.2 : 0;
    var shakeX = Math.sin(phase * 19.3) * shakeAmp;
    var shakeY = Math.cos(phase * 23.7) * shakeAmp;

    var cx = w * 0.5 + shakeX;
    var cy = h * 0.5 + (state.showTrack ? 8 : 0) + shakeY;
    var baseR = minDim * (0.21 + bass * 0.06);
    var maxReach = minDim * 0.25;

    var maxParticleR = Math.hypot(w * 0.5, h * 0.5);
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      var pr = baseR + pt.dist * (maxParticleR - baseR);
      var px = cx + Math.cos(pt.angle) * pr;
      var py = cy + Math.sin(pt.angle) * pr;
      var pAlpha = Math.sin(pt.dist * Math.PI) * (0.25 + bass * 0.55);
      ctx.fillStyle = "rgba(255, 255, 255, " + pAlpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (0.8 + bass * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }

    var layerDefs = [
      { arr: trapLayers[0], scale: 1.32, blur: 16, fill: "rgba(185, 210, 255, 0.20)" },
      { arr: trapLayers[1], scale: 1.18, blur: 13, fill: "rgba(215, 230, 255, 0.32)" },
      { arr: trapLayers[2], scale: 1.06, blur: 10, fill: "rgba(238, 244, 255, 0.48)" },
      { arr: trapLayers[3], scale: 0.96, blur: 8,  fill: "rgba(250, 252, 255, 0.72)" },
      { arr: smoothBands,   scale: 0.86, blur: 6,  fill: "rgba(255, 255, 255, 0.98)" }
    ];

    var segs = 72;
    var half = segs / 2;

    for (var li = 0; li < layerDefs.length; li++) {
      var ld = layerDefs[li];
      var pts = [];

      for (var s = 0; s < segs; s++) {
        var sym = s <= half ? s : segs - s;
        var u = sym / half;

        var topDip = Math.min(1.0, Math.pow(u / 0.13, 0.85));
        var bottomTaper = Math.pow(Math.max(0, 1.0 - u), 0.75);
        var earBoost = 1.0 + 0.45 * Math.exp(-Math.pow((u - 0.22) / 0.12, 2));

        var bPos = u * (BANDS - 1);
        var i0 = Math.floor(bPos);
        var i1 = Math.min(BANDS - 1, i0 + 1);
        var frac = bPos - i0;
        var val = ld.arr[i0] * (1 - frac) + ld.arr[i1] * frac;

        var amp = val * topDip * bottomTaper * earBoost * maxReach * ld.scale;
        var ang = (s / segs) * Math.PI * 2 - Math.PI * 0.5;
        var rad = baseR + amp;
        pts.push({
          x: cx + Math.cos(ang) * rad,
          y: cy + Math.sin(ang) * rad
        });
      }

      ctx.beginPath();
      var startX = (pts[segs - 1].x + pts[0].x) * 0.5;
      var startY = (pts[segs - 1].y + pts[0].y) * 0.5;
      ctx.moveTo(startX, startY);
      for (var k = 0; k < segs; k++) {
        var nextPt = pts[(k + 1) % segs];
        var midX = (pts[k].x + nextPt.x) * 0.5;
        var midY = (pts[k].y + nextPt.y) * 0.5;
        ctx.quadraticCurveTo(pts[k].x, pts[k].y, midX, midY);
      }
      ctx.closePath();

      setGlow("rgba(255, 255, 255, 0.55)", ld.blur);
      ctx.fillStyle = ld.fill;
      ctx.fill();
    }

    clearGlow();
    var coreR = baseR * 0.96;
    ctx.fillStyle = "rgba(12, 13, 18, 0.92)";
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();

    if (Date.now() - lastCoverRetryMs > 2500) {
      lastCoverRetryMs = Date.now();
      refreshMedia();
    }

    if (coverReady && coverBitmap && coverBitmap.width > 0 && coverBitmap.height > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.clip();

      var iw = coverBitmap.width;
      var ih = coverBitmap.height;
      var diam = coreR * 2;
      var scale = Math.max(diam / iw, diam / ih);
      var dw = iw * scale;
      var dh = ih * scale;
      ctx.drawImage(coverBitmap, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
      ctx.restore();
    } else {
      var logoSize = Math.max(8, baseR * 0.44);
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.font = "900 " + logoSize.toFixed(1) + "px \"Segoe UI\", Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TN", cx, cy + 1);
    }

    setGlow("rgba(255, 255, 255, 0.85)", 12);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(2, minDim * 0.012);
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.stroke();
    clearGlow();
  }

  function buildSmoothSpectrumCurve(padX, usableW, baseY, maxH, count, passes) {
    var vals = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      var t = i / (count - 1);
      var edgeFade = 1.0;
      if (t < 0.06) edgeFade = t / 0.06;
      else if (t > 0.94) edgeFade = (1.0 - t) / 0.06;
      var bandPos = t * (BANDS - 1);
      vals[i] = sampleBand(bandPos) * edgeFade;
    }

    for (var p = 0; p < passes; p++) {
      var next = new Float32Array(count);
      for (var j = 0; j < count; j++) {
        var l = j > 0 ? vals[j - 1] : 0;
        var r = j < count - 1 ? vals[j + 1] : 0;
        next[j] = l * 0.22 + vals[j] * 0.56 + r * 0.22;
      }
      vals = next;
    }

    var boost = passes > 0 ? (1.0 + passes * 0.12) : 1.0;
    var pts = [];
    for (var k = 0; k < count; k++) {
      var x = padX + (k / (count - 1)) * usableW;
      var v = Math.min(1.0, vals[k] * boost);
      var y = baseY - v * maxH;
      pts.push({ x: x, y: y, v: v });
    }
    return pts;
  }

  function traceClosedCurve(pts, baseY) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, baseY);
    ctx.lineTo(pts[0].x, pts[0].y);
    for (var i = 0; i < pts.length - 1; i++) {
      var xc = (pts[i].x + pts[i + 1].x) * 0.5;
      var yc = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    var last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.lineTo(last.x, baseY);
    ctx.closePath();
  }

  function renderFrostMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(12, w * 0.04);
    var padTop = state.showTrack ? 38 : Math.max(12, h * 0.08);
    var padBottom = Math.max(14, h * 0.1);
    var usableW = Math.max(48, w - padX * 2);
    var baseY = h - padBottom;
    var maxH = Math.max(32, baseY - padTop);

    var pts = buildSmoothSpectrumCurve(padX, usableW, baseY, maxH, 44, 1);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, baseY);
    ctx.clip();

    ctx.filter = "blur(10px)";
    traceClosedCurve(pts, baseY);
    var outerGrad = ctx.createLinearGradient(0, padTop, 0, baseY);
    outerGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    outerGrad.addColorStop(0.55, "rgba(235, 248, 255, 0.65)");
    outerGrad.addColorStop(1, "rgba(255, 255, 255, 0.96)");
    ctx.fillStyle = outerGrad;
    ctx.fill();

    ctx.filter = "blur(3.5px)";
    var innerPts = buildSmoothSpectrumCurve(padX, usableW, baseY, maxH * 0.7, 44, 1);
    traceClosedCurve(innerPts, baseY);
    var innerGrad = ctx.createLinearGradient(0, baseY - maxH * 0.7, 0, baseY);
    innerGrad.addColorStop(0, "rgba(255, 255, 255, 0.35)");
    innerGrad.addColorStop(1, "rgba(255, 255, 255, 0.98)");
    ctx.fillStyle = innerGrad;
    ctx.fill();

    ctx.filter = "none";
    ctx.restore();

    setGlow("rgba(255, 255, 255, 0.85)", 8);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.98)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    ctx.lineTo(padX + usableW, baseY);
    ctx.stroke();
    clearGlow();
  }

  function renderOceanMode() {
    var w = state.width;
    var h = state.height;
    var padX = Math.max(12, w * 0.04);
    var padTop = state.showTrack ? 38 : Math.max(12, h * 0.08);
    var padBottom = Math.max(14, h * 0.1);
    var usableW = Math.max(48, w - padX * 2);
    var baseY = h - padBottom;
    var maxH = Math.max(32, baseY - padTop);

    var pts = buildSmoothSpectrumCurve(padX, usableW, baseY, maxH, 48, 2);

    traceClosedCurve(pts, baseY);
    var grad = ctx.createLinearGradient(0, padTop, 0, baseY);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0.88)");

    setGlow("rgba(255, 255, 255, 0.35)", 10);
    ctx.fillStyle = grad;
    ctx.fill();
    clearGlow();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    ctx.lineTo(padX + usableW, baseY);
    ctx.stroke();
  }

  function renderTriadMode() {
    var w = state.width;
    var h = state.height;
    var cx = w * 0.5;
    var cy = h * 0.5 + (state.showTrack ? 8 : 0);
    var minDim = Math.min(w, h);
    var bass = getBassEnergy();

    var triR = minDim * (0.39 + bass * 0.035);
    var strokeW = Math.max(2.8, minDim * 0.025);
    var maxLineLen = minDim * 0.21;
    var lineStartOffset = strokeW * 0.45;

    var verts = [];
    for (var v = 0; v < 3; v++) {
      var ang = triadAngle + (v * Math.PI * 2) / 3 - Math.PI * 0.5;
      verts.push({
        x: cx + Math.cos(ang) * triR,
        y: cy + Math.sin(ang) * triR
      });
    }

    for (var e = 0; e < 3; e++) {
      var pA = verts[e];
      var pB = verts[(e + 1) % 3];
      var dx = pB.x - pA.x;
      var dy = pB.y - pA.y;
      var edgeLen = Math.hypot(dx, dy) || 1;

      var nx = dy / edgeLen;
      var ny = -dx / edgeLen;
      var midX = (pA.x + pB.x) * 0.5;
      var midY = (pA.y + pB.y) * 0.5;
      if ((midX - cx) * nx + (midY - cy) * ny < 0) {
        nx = -nx;
        ny = -ny;
      }

      var linesPerEdge = Math.max(40, Math.round(edgeLen / 1.8));
      var lineW = Math.max(1.1, edgeLen / linesPerEdge);

      setGlow("rgba(255, 255, 255, 0.7)", 6);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
      ctx.lineWidth = lineW;
      ctx.lineCap = "butt";

      ctx.beginPath();
      for (var i = 0; i < linesPerEdge; i++) {
        var t = (i + 0.5) / linesPerEdge;
        var sx = pA.x + dx * t;
        var sy = pA.y + dy * t;
        var u = (t + e * 0.3333) % 1.0;
        var sweep = u < 0.5 ? (u * 2.0) : ((1.0 - u) * 2.0);
        var lvl = sampleBand(sweep * (BANDS - 1));
        var len = Math.max(1.5, lvl * maxLineLen);

        ctx.moveTo(sx + nx * lineStartOffset, sy + ny * lineStartOffset);
        ctx.lineTo(sx + nx * (lineStartOffset + len), sy + ny * (lineStartOffset + len));
      }
      ctx.stroke();
      clearGlow();
    }

    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    ctx.lineTo(verts[1].x, verts[1].y);
    ctx.lineTo(verts[2].x, verts[2].y);
    ctx.closePath();

    ctx.fillStyle = "rgba(8, 8, 12, 0.82)";
    ctx.fill();

    setGlow("rgba(255, 255, 255, 0.82)", 10);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = strokeW;
    ctx.lineJoin = "miter";
    ctx.stroke();
    clearGlow();

    var rSafe = Math.max(14, triR * 0.5 - strokeW * 0.5 - 3);
    var titleSize = Math.max(10, Math.min(26, rSafe * 0.52));
    setGlow("rgba(255, 255, 255, 0.5)", 6);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 " + (titleSize * 0.9).toFixed(1) + "px \"Segoe UI\", Arial, sans-serif";
    ctx.fillText("THE", cx, cy - titleSize * 0.84);
    ctx.font = "900 " + (titleSize * 0.96).toFixed(1) + "px \"Segoe UI\", Arial, sans-serif";
    ctx.fillText("DARK", cx, cy + titleSize * 0.02);
    ctx.font = "900 " + (titleSize * 1.0).toFixed(1) + "px \"Segoe UI\", Arial, sans-serif";
    ctx.fillText("TRIAD", cx, cy + titleSize * 0.86);
    clearGlow();
  }

  function frame(now) {
    if (!state.visible) {
      rafId = 0;
      return;
    }
    // Throttle idle breathing animation to ~15 FPS when bridge is offline/idle to save CPU
    var minInterval = state.bridgeState === "live" ? 0 : 66;
    if (lastFrameMs && minInterval > 0 && (now - lastFrameMs) < minInterval) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    var dt = lastFrameMs ? Math.min(80, now - lastFrameMs) : 16.667;
    lastFrameMs = now;

    if (webAudioKind !== "none") {
      sampleWebAudio();
    }

    stepPhysics(dt);
    ctx.clearRect(0, 0, state.width, state.height);

    if (state.mode === "lano") {
      renderLanoMode();
    } else if (state.mode === "monstercat") {
      renderMonstercatMode();
    } else if (state.mode === "cube") {
      renderCubeMode();
    } else if (state.mode === "wave") {
      renderWaveMode();
    } else if (state.mode === "matrix") {
      renderMatrixMode();
    } else if (state.mode === "trapnation") {
      renderTrapNationMode();
    } else if (state.mode === "frost") {
      renderFrostMode();
    } else if (state.mode === "ocean") {
      renderOceanMode();
    } else if (state.mode === "triad") {
      renderTriadMode();
    } else {
      renderBarsMode();
    }

    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!state.visible) return;
    if (!rafId) {
      lastFrameMs = 0;
      rafId = requestAnimationFrame(frame);
    }
    schedulePoll(10);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = 0;
    }
  }

  function bindUiEvents() {
    btnPrev.addEventListener("click", function () { cycleMode(-1); });
    btnNext.addEventListener("click", function () { cycleMode(1); });
    btnMode.addEventListener("click", function () { cycleMode(1); });

    btnGain.addEventListener("click", function () {
      var idx = GAIN_ORDER.indexOf(state.sensitivity);
      state.sensitivity = GAIN_ORDER[(idx + 1) % GAIN_ORDER.length];
      saveLocalPrefs();
      syncUi();
    });

    btnSys.addEventListener("click", function () {
      startWebAudio("sys");
    });

    btnMic.addEventListener("click", function () {
      startWebAudio("mic");
    });

    statusBadge.addEventListener("click", function () {
      if (state.bridgeState === "offline" && typeof window.pf !== "undefined" && window.pf.open) {
        window.pf.open(BRIDGE_REPO_URL).catch(function () {});
      }
    });
  }

  function initPecoFence() {
    if (typeof window.pf === "undefined") return;

    applyTheme(window.pf.theme);
    applyLang(window.pf.lang);
    applySettings(window.pf.settings);
    loadLocalPrefs();
    syncUi();

    window.pf.on("theme", function (t) { applyTheme(t); });
    window.pf.on("lang", function (l) { applyLang(l); });
    window.pf.on("settings", function (s) { applySettings(s); });
    window.pf.on("resize", function () { resizeCanvas(); });
    window.pf.on("hide", function () {
      state.visible = false;
      if (webAudioCtx && webAudioCtx.state === "running") {
        webAudioCtx.suspend().catch(function () {});
      }
      stopLoop();
    });
    window.pf.on("show", function () {
      state.visible = true;
      if (webAudioCtx && webAudioCtx.state === "suspended") {
        webAudioCtx.resume().catch(function () {});
      }
      resizeCanvas();
      startLoop();
    });
    window.pf.on("media", function () {
      refreshMedia();
    });

    refreshMedia();
  }

  function boot() {
    loadLocalPrefs();
    bindUiEvents();
    resizeCanvas();
    initPecoFence();
    syncUi();

    if (typeof ResizeObserver !== "undefined") {
      var ro = new ResizeObserver(function () { resizeCanvas(); });
      ro.observe(stage);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }

    startLoop();
  }

  boot();
})();
