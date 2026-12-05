// The player: what is played, the two media elements (one fades into the other for the
// crossfade), and what the Playback tab shows. The state this fence keeps (folder, volume, mute,
// shuffle, repeat, crossfade, the online boxes, the shifts of lyrics, the favorite radios) is in
// the fence's own data file.
(function (MP) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const ICON = {
    prev: '\uE892', play: '\uE768', pause: '\uE769', stop: '\uE71A', next: '\uE893', repeatAll: '\uE8EE',
    repeatOne: '\uE8ED', crossfade: '\uE8B1', volume: '\uE767', mute: '\uE74F',
  };
  const SPEEDS = Array.from({ length: 16 }, (_, i) => (i + 1) * 0.25);   // 0.25 to 4, a step each
  const EMOJI = { music: '\u{1F3B5}', video: '\u{1F3AC}', radio: '\u{1F4FB}' };
  const LOSSLESS = ['flac', 'wav', 'aif', 'aiff', 'au'];
  const PREV_RESTART = 3;      // Previous restarts a file played longer than this
  const ONLINE_AFTER = 3;      // seconds of playing before an online lookup
  const SYNC_STEP = 0.1;
  const SYNC_MAX = 60;
  const RADIO_STALL = 3;       // a radio silent this many seconds is opened again
  const RADIO_RECONNECTS = 3;
  const KEY_PAGE = 'https://www.opensubtitles.com/en/consumers';

  const S = {
    tab: 'play',
    source: null,             // { type: 'folder' | 'playlist', path, folder }
    tracks: [],               // the files of the folder or playlist
    order: [],                // the play order: indexes into tracks
    pos: -1,                  // the place in order of the file being played
    playlists: [],
    volume: 0.8, muted: false, shuffle: false, repeat: 'off', crossfade: false, speed: 1,
    onlineLyrics: false, onlineSubs: false,
    offsets: {},              // shift of the lyrics or subtitles of a file, seconds
    favorites: [],            // radios: { uuid, name, url, country, countryCode, codec, bitrate }
    mode: 'stopped',          // 'stopped' | 'playing' | 'paused'
    lyrics: null,
  };
  MP.state = S;

  // ---- What this fence keeps --------------------------------------------------------------

  const KEPT = ['source', 'volume', 'muted', 'shuffle', 'repeat', 'crossfade', 'onlineLyrics', 'onlineSubs', 'offsets', 'favorites', 'tab'];
  let saveTimer = 0;
  let stateFile = '';
  MP.save = function () {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const kept = {};
      for (const key of KEPT) kept[key] = S[key];
      pf.data.write(stateFile, JSON.stringify(kept)).catch((e) => MP.log('save: ' + (e && e.message)));
    }, 500);
  };
  MP.load = async function () {
    stateFile = pf.fence.id + '-state.json';
    try {
      const kept = JSON.parse((await pf.data.read(stateFile)) || '{}') || {};
      for (const key of KEPT) if (key in kept) S[key] = kept[key];
    } catch (e) { MP.log('load: ' + (e && e.message)); }
    S.volume = MP.clamp(Number(S.volume) || 0, 0, 1);
    if (!['off', 'all', 'one'].includes(S.repeat)) S.repeat = 'off';
    if (!S.offsets || typeof S.offsets !== 'object') S.offsets = {};
    if (!Array.isArray(S.favorites)) S.favorites = [];
    S.favorites = S.favorites.slice(0, 200);
  };

  // ---- The media elements -----------------------------------------------------------------

  const els = [$('v0'), $('v1')];
  const gains = [1, 1];
  let active = 0;
  const el = () => els[active];
  let ticket = 0;              // a newer start makes the one before give up
  let current = null;          // { type: 'file', track } | { type: 'radio', station, list, index }
  let meta = null;             // { track, tags, source }
  let coverUrl = '';
  let coverType = '';
  let failures = 0;
  let fade = null;
  let dragging = false;
  let radio = null;            // { reconnects, lastTime, still, since }
  const onlineTried = new Map();
  const coverTried = new Map();
  const listeners = [];
  MP.onChange = (fn) => listeners.push(fn);
  const changed = () => {
    holdKeys(S.mode !== 'stopped');
    listeners.forEach((fn) => { try { fn(); } catch (e) { MP.log('change: ' + (e && e.message)); } });
  };

  // The keyboard's media keys (play/pause, next, previous, stop) are the player's from the moment
  // it plays until it stops (PecoFence 0.5.5 and later; an older one has no pf.mediakeys).
  let keysHeld = false;
  function holdKeys(on) {
    if (keysHeld === on || typeof pf.mediakeys !== 'function') return;
    keysHeld = on;
    pf.mediakeys(on).catch((e) => MP.log('media keys: ' + (e && e.message)));
  }

  function applyVolume() {
    els.forEach((e, i) => {
      e.volume = MP.clamp(S.volume * gains[i], 0, 1);
      e.muted = S.muted;
    });
  }

  const duration = () => (isFinite(el().duration) ? el().duration : 0);

  // `holdMs`: the next file's start leaves this text alone for that long (a failure is read).
  let holdUntil = 0;
  function setStatus(text, onClick, holdMs) {
    const box = $('status');
    box.textContent = text || '';
    box.classList.toggle('link', !!onClick);
    box.onclick = onClick || null;
    holdUntil = holdMs ? Date.now() + holdMs : 0;
  }

  // The title line, with the icon of what plays; and a line of the information block, hidden while
  // it has nothing to say.
  function showTitle(icon, text) {
    $('titleIcon').textContent = icon;
    $('title').textContent = text;
  }
  function setRow(id, text) {
    $(id).textContent = text;
    $(id).parentElement.classList.toggle('hidden', !text);
  }

  // ---- Starting and stopping --------------------------------------------------------------

  function halt(e) {
    e.pause();
    e.removeAttribute('src');
    e.load();
  }

  function setVideoLayout(video) {
    $('top').classList.toggle('video', video);
    for (const e of els) e.classList.toggle('idle', e !== el() || !video);
  }

  // Starts the file at place `place` of the play order. `fadeSeconds`: the crossfade, the file
  // before fades out as this one fades in.
  async function playPlace(place, fadeSeconds) {
    const index = S.order[place];
    const track = S.tracks[index];
    if (!track) return;
    const mine = ++ticket;
    const before = el();
    if (fadeSeconds) {
      active ^= 1;
    } else {
      endFade();
      halt(before);
    }
    const e = el();
    stopRadioWatch();
    S.pos = place;
    current = { type: 'file', track };
    meta = { track, tags: null, source: null };
    S.lyrics = null;
    gains[active] = fadeSeconds ? 0 : 1;
    setVideoLayout(track.kind === 'video');
    showFile(track);
    let url;
    try {
      url = await MP.url(track.path);
    } catch (err) {
      if (mine === ticket) failed(track, err);
      return;
    }
    if (mine !== ticket) return;
    e.src = url;
    e.defaultPlaybackRate = S.speed;
    e.playbackRate = S.speed;
    applyVolume();
    S.mode = 'playing';
    try {
      await e.play();
    } catch (err) {
      if (mine !== ticket || (err && err.name === 'AbortError')) return;
      if (err && err.name === 'NotAllowedError') { S.mode = 'paused'; render(); return; }
      failed(track, err);
      return;
    }
    if (fadeSeconds) beginFade(before, fadeSeconds);
    if (track.kind === 'video') measureFps(e);
    loadMeta(track, mine);
    changed();
  }

  // A file that cannot be played: said at the bottom, and the next one is tried (not forever).
  // The element's error event and the rejection of play() both report it: once per start.
  let failedAt = 0;
  function failed(track, err) {
    if (failedAt === ticket) return;
    failedAt = ticket;
    MP.log('cannot play ' + track.name + ': ' + (err && err.message));
    setStatus(MP.t('cannotPlay', track.name), null, 6000);
    failures++;
    const mine = ticket;
    if (failures < S.tracks.length && failures < 20) setTimeout(() => { if (mine === ticket) advance(true); }, 400);
    else { failures = 0; stop(); }
  }

  function stop() {
    ++ticket;
    endFade();
    stopRadioWatch();
    const e = el();
    if (current && current.type === 'radio') halt(e);
    else { e.pause(); try { e.currentTime = 0; } catch (err) { /* nothing loaded */ } }
    S.mode = 'stopped';
    render();
    changed();
  }

  // The place after the one playing, or -1 at the end of the list.
  function nextPlace(auto) {
    if (S.repeat === 'one' && auto) return S.pos;
    const place = S.pos + 1;
    if (place < S.order.length) return place;
    return S.repeat === 'all' && S.order.length ? 0 : -1;
  }

  function advance(auto) {
    if (current && current.type === 'radio') return stepRadio(1);
    const place = nextPlace(auto);
    if (place < 0) { stop(); return; }
    playPlace(place, 0);
  }

  function previous() {
    if (current && current.type === 'radio') return stepRadio(-1);
    const e = el();
    if (S.mode !== 'stopped' && e.currentTime > PREV_RESTART) { e.currentTime = 0; return; }
    let place = S.pos - 1;
    if (place < 0) place = S.repeat === 'all' ? S.order.length - 1 : -1;
    if (place < 0) { e.currentTime = 0; return; }
    playPlace(place, 0);
  }

  // Play and pause together (the media keys, a click on a video): a radio is live, so playing it
  // again joins the stream again instead of going on from where it was paused.
  function playPause() {
    const e = el();
    if (S.mode === 'playing') {
      e.pause();
    } else if (current && current.type === 'radio') {
      playStation(current.station, current.list, current.index);
    } else if (S.mode === 'paused' && e.src) {
      e.play().catch(() => {});
    } else if (S.order.length) {
      failures = 0;
      playPlace(S.pos >= 0 ? S.pos : 0, 0);
    }
  }

  // The Play button plays (never pauses) and the Pause button pauses (never plays).
  function play() {
    if (S.mode !== 'playing') playPause();
  }
  function pauseNow() {
    if (S.mode === 'playing') el().pause();
  }

  // The name of the file (or radio) a step of `dir` leads to, for the tooltips of Previous and Next.
  function stepName(dir) {
    if (current && current.type === 'radio') {
      const { list, index } = current;
      return list && list.length > 1 ? list[(index + dir + list.length) % list.length].name : '';
    }
    if (!current || S.mode === 'stopped' || !S.order.length) return '';
    if (dir < 0 && el().currentTime > PREV_RESTART) return current.track.name;
    let place = S.pos + dir;
    if (place >= S.order.length || place < 0) {
      if (S.shuffle) return '';
      place = dir > 0 ? 0 : S.order.length - 1;
    }
    const track = S.tracks[S.order[place]];
    return track ? track.name : '';
  }
  function stepTip(label, dir) {
    const name = stepName(dir);
    return name ? label + '\n' + name : label;
  }

  // Plays the file `index` of the library (a double-click in the list).
  MP.playTrack = function (index) {
    failures = 0;
    if (S.shuffle) { S.order = MP.shuffled(S.tracks.length, index); playPlace(0, 0); return; }
    S.order = S.tracks.map((_, i) => i);
    playPlace(index, 0);
  };

  // ---- The crossfade ----------------------------------------------------------------------

  let fadeTimer = 0;
  function beginFade(old, seconds) {
    fade = { old, started: performance.now(), length: seconds * 1000 };
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      const p = MP.clamp((performance.now() - fade.started) / fade.length, 0, 1);
      // Constant power: the sum of the two squares stays 1.
      gains[els.indexOf(old)] = Math.cos(p * Math.PI / 2);
      gains[active] = Math.sin(p * Math.PI / 2);
      applyVolume();
      if (p >= 1) endFade();
    }, 80);
  }
  function endFade() {
    clearInterval(fadeTimer);
    if (!fade) return;
    const old = fade.old;
    fade = null;
    if (old !== el()) halt(old);
    gains[0] = 1;
    gains[1] = 1;
    applyVolume();
  }

  function maybeFade(e) {
    if (!S.crossfade || fade || !current || current.type !== 'file' || e.paused || !duration()) return;
    const seconds = MP.clamp(Number(pf.settings.crossfadeSeconds) || 10, 1, 30);
    const length = Math.min(seconds, duration() / 3);
    if (duration() - e.currentTime > length + 0.1) return;
    const place = nextPlace(true);
    if (place < 0 || place === S.pos) return;
    const next = S.tracks[S.order[place]];
    // A video is not faded into or out of: its picture would cut.
    if (!next || next.kind === 'video' || current.track.kind === 'video') return;
    playPlace(place, length);
  }

  // ---- Radios -----------------------------------------------------------------------------

  async function playStation(station, list, index) {
    const mine = ++ticket;
    endFade();
    halt(el());
    const e = el();
    current = { type: 'radio', station, list, index };
    meta = null;
    dropCover();
    S.lyrics = null;
    lyricsLoading = false;
    setVideoLayout(false);
    setStatus(MP.t('radioConnecting'));
    e.src = station.url;
    e.defaultPlaybackRate = 1;
    e.playbackRate = 1;
    gains[active] = 1;
    applyVolume();
    S.mode = 'playing';
    radio = { reconnects: 0, lastTime: -1, still: 0, since: Date.now() };
    watchRadio();
    renderCover('');
    renderLyrics();
    render();
    changed();
    try {
      await e.play();
    } catch (err) {
      if (mine !== ticket || (err && err.name === 'AbortError')) return;
      MP.log('radio ' + station.name + ': ' + (err && err.message));
    }
    if (mine === ticket && MP.countListens()) MP.radio.count(station.uuid);
  }
  MP.playStation = playStation;
  MP.countListens = () => pf.settings.countListens === true;

  function stepRadio(delta) {
    const { list, index } = current;
    if (!list || !list.length) return;
    const next = (index + delta + list.length) % list.length;
    playStation(list[next], list, next);
  }

  let radioTimer = 0;
  function watchRadio() {
    clearInterval(radioTimer);
    radioTimer = setInterval(() => {
      if (!radio || S.mode !== 'playing') return;
      const e = el();
      const at = e.currentTime;
      radio.still = !e.paused && at === radio.lastTime ? radio.still + 1 : 0;
      radio.lastTime = at;
      if (Date.now() - radio.since > 30000) radio.reconnects = 0;
      if (radio.still >= RADIO_STALL) reconnectRadio();
    }, 1000);
  }
  function stopRadioWatch() {
    clearInterval(radioTimer);
    radio = null;
  }

  // A stream that goes silent or fails is opened again, up to three times; then the radio is
  // said to be unplayable at the bottom.
  function reconnectRadio() {
    if (!radio || !current || current.type !== 'radio') return;
    if (radio.reconnects >= RADIO_RECONNECTS) {
      setStatus(MP.t('radioFailed'));
      stop();
      return;
    }
    radio.reconnects++;
    radio.still = 0;
    radio.lastTime = -1;
    radio.since = Date.now();
    const e = el();
    e.src = current.station.url;
    e.play().catch(() => {});
  }

  // ---- Tags, cover, lyrics ----------------------------------------------------------------

  function renderCover(url) {
    $('cover').style.visibility = url ? 'visible' : 'hidden';
    if (url) $('cover').src = url; else $('cover').removeAttribute('src');
  }

  // "Artist - Title" of a file name, for a file without tags.
  function fromName(stem) {
    const parts = stem.split(/\s+-\s+/);
    return parts.length > 1 ? { artist: parts[0], title: parts.slice(1).join(' - ') } : { artist: '', title: stem };
  }

  // The lyrics are being looked for (beside the file, in its tags): "..." says so.
  let lyricsLoading = false;

  function showFile(track) {
    const guess = fromName(track.stem);
    measuredFps = 0;
    lyricsLoading = !!track.stem;
    showTitle(track.kind === 'video' ? EMOJI.video : EMOJI.music, guess.title);
    setRow('artist', guess.artist);
    setRow('album', '');
    setRow('genre', '');
    setRow('tech', '');
    renderCover('');
    if (Date.now() >= holdUntil) setStatus('');
    renderLyrics();
    render();
  }

  // The cover given to the page as a picture of its own (a Blob), and its release.
  function dropCover() {
    if (coverUrl) URL.revokeObjectURL(coverUrl);
    coverUrl = '';
    coverType = '';
  }
  function showCover(blob) {
    dropCover();
    coverUrl = URL.createObjectURL(blob);
    coverType = blob.type;
    renderCover(coverUrl);
    updateSession();
  }

  async function loadMeta(track, mine) {
    let tags = null;
    let source = null;
    try {
      source = await MP.openSource(track.path);
      tags = await MP.readTags(source, track.ext);
    } catch (err) {
      MP.log('tags of ' + track.name + ': ' + (err && err.message));
    }
    if (mine !== ticket) return;
    meta.tags = tags;
    meta.source = source;
    dropCover();
    let cover = '';
    if (tags && tags.picture) {
      coverUrl = URL.createObjectURL(new Blob([tags.picture.bytes], { type: tags.picture.mime }));
      coverType = tags.picture.mime;
      cover = coverUrl;
    } else if (track.kind === 'audio') {
      cover = (await MP.siblingCover(track)) || '';
      if (mine !== ticket) return;
    }
    meta.hasCover = !!cover;
    renderCover(cover);
    showInfo();
    updateSession();
    loadLyrics(track, mine);
  }

  function showInfo() {
    if (!current || current.type !== 'file' || !meta) return;
    const { track, tags } = meta;
    const guess = fromName(track.stem);
    const title = (tags && tags.title) || guess.title;
    const artist = (tags && tags.artist) || (tags && tags.title ? '' : guess.artist);
    // As the script fence showed them: the album with its year, the genre with the track's number.
    const album = !tags ? '' : tags.album ? (tags.year ? `${tags.album} (${tags.year})` : tags.album) : tags.year;
    const genre = tags ? [tags.genre, tags.track ? '#' + tags.track : ''].filter(Boolean).join('  \u00B7  ') : '';
    showTitle(track.kind === 'video' ? EMOJI.video : EMOJI.music, title);
    setRow('artist', artist);
    setRow('album', album);
    setRow('genre', genre);
    setRow('tech', techLine());
  }

  // The file's kind, then what is known of it, as the script fence wrote it: "mp4, 640x360,
  // 25 fps, 44,1 kHz, 232 kbit/s" (the bit depth only of a lossless file).
  function techLine() {
    if (!meta) return '';
    const { track, tags } = meta;
    const e = el();
    const number = (value, digits) => value.toLocaleString(MP.lang, { maximumFractionDigits: digits });
    const parts = [track.ext];
    if (track.kind === 'video' && e.videoWidth) parts.push(`${e.videoWidth}x${e.videoHeight}`);
    const fps = (tags && tags.fps) || measuredFps;
    if (fps) parts.push(`${number(fps, 2)} fps`);
    if (tags && tags.sampleRate) parts.push(`${number(tags.sampleRate / 1000, 3)} kHz`);
    if (tags && tags.bitDepth && (tags.lossless || LOSSLESS.includes(track.ext))) parts.push(`${tags.bitDepth} bit`);
    if (track.size && duration() > 1) {
      const kbit = track.size * 8 / duration() / 1000;
      parts.push(kbit >= 1000 ? `${number(kbit / 1000, 2)} Mbit/s` : `${Math.round(kbit)} kbit/s`);
    }
    return parts.join(', ');
  }

  // The frame rate of a video the file does not say (webm, mkv): the frames shown over a second or
  // two of its time.
  let measuredFps = 0;
  function measureFps(e) {
    if (typeof e.requestVideoFrameCallback !== 'function') return;
    const mine = ticket;
    let first = null;
    const step = (_, frame) => {
      if (mine !== ticket || e !== el()) return;
      if (!first) {
        first = frame;
      } else if (frame.mediaTime - first.mediaTime >= 1.5 && frame.presentedFrames > first.presentedFrames) {
        measuredFps = (frame.presentedFrames - first.presentedFrames) / (frame.mediaTime - first.mediaTime);
        setRow('tech', techLine());
        return;
      }
      e.requestVideoFrameCallback(step);
    };
    e.requestVideoFrameCallback(step);
  }

  function setLyrics(text) {
    const lyrics = MP.parseLyrics(text);
    if (!lyrics.lines.length) return false;
    S.lyrics = lyrics;
    MP.spreadLyrics(lyrics, duration());
    renderLyrics();
    return true;
  }

  async function loadLyrics(track, mine) {
    const side = await MP.findSidecar(track);
    if (mine !== ticket) return;
    lyricsLoading = false;
    if (side) {
      const text = side.kind === 'srt' ? MP.subtitlesToLrc(side.text) : side.text;
      if (setLyrics(text)) return;
    }
    if (meta.tags && meta.tags.lyrics && setLyrics(meta.tags.lyrics)) return;
    renderLyrics();
  }

  // The lookup online, once the file has played a few seconds: lyrics of a song when the first
  // box is ticked, subtitles of a video when the second is and a key is given.
  async function maybeOnline(e) {
    if (!current || current.type !== 'file' || S.lyrics || !meta || !meta.tags || e.currentTime < ONLINE_AFTER) return;
    const track = current.track;
    if ((onlineTried.get(track.path) || 0) > Date.now()) return;
    const mine = ticket;
    onlineTried.set(track.path, Date.now() + 3600 * 1000);
    let found = null;
    try {
      if (track.kind === 'audio' && S.onlineLyrics) {
        const guess = fromName(track.stem);
        found = await MP.lookupLyrics({
          artist: meta.tags.artist || guess.artist, title: meta.tags.title || guess.title,
          album: meta.tags.album, duration: duration(),
        });
        if (found && mine === ticket && !S.lyrics) setLyrics(found);
      } else if (track.kind === 'video' && S.onlineSubs) {
        found = await lookUpSubtitles(track, mine);
      } else {
        onlineTried.delete(track.path);
        return;
      }
    } catch (err) {
      MP.log('online: ' + (err && err.message));
    }
    // Nothing could be asked (a delay, a refusal): this file is looked up again in a minute.
    if (found === null) onlineTried.set(track.path, Date.now() + 60 * 1000);
    updateSubsStatus();
  }

  // The artist, title and album a cover is looked up by: the tags', else "Artist - Title" in the
  // title tag (a video's title: "Artist - Title (Official Video)") or in the file's name.
  function coverNames(track) {
    const tags = meta.tags || {};
    const inTitle = tags.artist ? { artist: '', title: tags.title || '' } : fromName(tags.title || '');
    const inFile = fromName(track.stem);
    return {
      artist: tags.artist || inTitle.artist || inFile.artist,
      title: tags.title ? inTitle.title || tags.title : inFile.title,
      album: tags.album,
    };
  }

  // The cover of a song that has none (in its tags, beside it), looked for online once it has
  // played a few seconds, when the setting `onlineCovers` is on (MusicBrainz, Cover Art Archive).
  async function maybeCover(e) {
    if (pf.settings.onlineCovers !== true || !current || current.type !== 'file' || current.track.kind !== 'audio') return;
    if (!meta || meta.hasCover || e.currentTime < ONLINE_AFTER) return;
    const track = current.track;
    if ((coverTried.get(track.path) || 0) > Date.now()) return;
    coverTried.set(track.path, Date.now() + 3600 * 1000);
    const mine = ticket;
    let blob = null;
    try {
      blob = await MP.lookupCover(coverNames(track));
    } catch (err) {
      MP.log('cover: ' + (err && err.message));
    }
    // Nothing could be asked (a delay, a refusal): this song is looked up again in a minute.
    if (blob === null) coverTried.set(track.path, Date.now() + 60 * 1000);
    if (blob && mine === ticket && !meta.hasCover) {
      meta.hasCover = true;
      showCover(blob);
    }
  }

  function subtitleLanguages() {
    const wanted = String(pf.settings.subtitleLanguages || 'auto').trim().toLowerCase();
    if (wanted && wanted !== 'auto') return wanted.split(/[\s,;]+/).filter(Boolean);
    const own = String(pf.lang || 'en').toLowerCase();
    return own === 'en' ? ['en'] : [own, 'en'];
  }

  async function lookUpSubtitles(track, mine) {
    const key = String(pf.settings.openSubtitlesKey || '').trim();
    if (!key) return null;
    const hash = meta.source ? await MP.movieHash(meta.source) : '';
    if (mine !== ticket) return '';
    const name = track.stem.replace(/[._]+/g, ' ').replace(/\s+/g, ' ').trim();
    const text = await MP.lookupSubtitles({ name, hash, languages: subtitleLanguages(), key });
    if (text && mine === ticket && !S.lyrics) setLyrics(MP.subtitlesToLrc(text));
    return text;
  }

  function updateSubsStatus() {
    if (!current || current.type !== 'file' || current.track.kind !== 'video' || !S.onlineSubs) return;
    const key = String(pf.settings.openSubtitlesKey || '').trim();
    const state = MP.subtitlesState;
    if (!key) setStatus(MP.t('subsKey'), () => pf.open(KEY_PAGE).catch(() => {}));
    else if (Date.now() < state.refusedUntil) setStatus(MP.t('subsRefused'));
    else if (Date.now() < state.quotaUntil) setStatus(MP.t('subsQuota', new Date(state.quotaUntil).toLocaleTimeString()));
    else if (!S.lyrics && el().currentTime > ONLINE_AFTER) setStatus('');
  }

  // ---- What the Playback tab shows --------------------------------------------------------

  function offset() {
    return current && current.type === 'file' ? Number(S.offsets[current.track.path]) || 0 : 0;
  }

  function renderLyrics() {
    const box = $('lyrics');
    box.textContent = '';
    lyricState = { line: -2, chunk: -2, lines: [] };
    const radioNow = current && current.type === 'radio';
    if (!S.lyrics) {
      const note = document.createElement('div');
      note.className = 'message';
      if (!current) note.textContent = S.tracks.length ? MP.t('pressPlay') : MP.t('noSongs');
      else if (radioNow) note.textContent = '';
      else if (lyricsLoading) note.textContent = '...';
      else note.textContent = current.track.kind === 'video' ? MP.t('noSubtitles') : MP.t('noLyrics');
      box.append(note);
      return;
    }
    const frag = document.createDocumentFragment();
    S.lyrics.lines.forEach((line) => {
      const div = document.createElement('div');
      div.className = 'line';
      if (line.chunks && line.chunks.length) {
        line.words = line.chunks.map((c) => {
          const span = document.createElement('span');
          span.className = 'w';
          span.textContent = c.s;
          div.append(span);
          return span;
        });
      } else {
        div.textContent = line.text;
      }
      // An instrumental part (a line without words) is a note.
      if (!div.textContent) div.textContent = '\u266A';
      frag.append(div);
      lyricState.lines.push(div);
    });
    if (!S.lyrics.synced) {
      const note = document.createElement('div');
      note.className = 'message';
      note.textContent = MP.t('approx');
      frag.append(note);
    }
    box.append(frag);
    $('syncValue').textContent = syncText();
    tickLyrics();
  }

  let lyricState = { line: -2, chunk: -2, lines: [] };
  let scrolledAt = 0;

  // Marks the line being sung and its word; scrolls to the line unless the user scrolled lately.
  function tickLyrics() {
    const lyrics = S.lyrics;
    if (!lyrics || !lyrics.timed || !lyricState.lines.length) return;
    const t = el().currentTime - offset();
    const index = MP.lineAt(lyrics, t);
    const line = lyrics.lines[index];
    const chunk = line ? MP.chunkAt(line, t) : -1;
    if (index !== lyricState.line) {
      const old = lyricState.lines[lyricState.line];
      if (old) old.classList.remove('cur');
      // The lines before the one being sung are dimmed.
      lyricState.lines.forEach((div, k) => div.classList.toggle('past', k < index));
      const now = lyricState.lines[index];
      if (now) {
        now.classList.add('cur');
        if (Date.now() - scrolledAt > 5000) now.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      const before = lyrics.lines[lyricState.line];
      if (before && before.words) before.words.forEach((w) => w.classList.remove('sung'));
      lyricState.line = index;
      lyricState.chunk = -2;
    }
    if (line && line.words && chunk !== lyricState.chunk) {
      line.words.forEach((w, k) => w.classList.toggle('sung', k === chunk));
      lyricState.chunk = chunk;
    }
  }

  // The shift in seconds, with three decimals in the user's format ("0,000 s").
  function syncText() {
    return offset().toLocaleString(MP.lang, { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' s';
  }

  function shiftLyrics(delta) {
    if (!current || current.type !== 'file') return;
    const next = delta === 0 ? 0 : MP.clamp(Math.round((offset() + delta) * 10) / 10, -SYNC_MAX, SYNC_MAX);
    if (next === 0) delete S.offsets[current.track.path]; else S.offsets[current.track.path] = next;
    $('syncValue').textContent = syncText();
    lyricState.line = -2;
    tickLyrics();
    MP.save();
  }

  function render() {
    const radioNow = current && current.type === 'radio';
    // The button of what is going on is drawn pressed in.
    $('bPlay').classList.toggle('on', S.mode === 'playing');
    $('bPause').classList.toggle('on', S.mode === 'paused');
    $('bRepeat').textContent = S.repeat === 'one' ? ICON.repeatOne : ICON.repeatAll;
    $('bRepeat').title = S.repeat === 'off' ? MP.t('repeatOff') : S.repeat === 'all' ? MP.t('repeatAll') : MP.t('repeatOne');
    $('bRepeat').classList.toggle('on', S.repeat !== 'off');
    $('bShuffle').title = S.shuffle ? MP.t('shuffleOn') : MP.t('shuffleOff');
    $('bShuffle').classList.toggle('on', S.shuffle);
    $('bFade').title = S.crossfade ? MP.t('crossfadeOn', Number(pf.settings.crossfadeSeconds) || 10) : MP.t('crossfadeOff');
    $('bFade').classList.toggle('on', S.crossfade);
    $('bMute').textContent = S.muted || S.volume === 0 ? ICON.mute : ICON.volume;
    $('bMute').classList.toggle('on', S.muted);
    $('bMute').title = S.muted ? MP.t('unmute') : MP.t('mute');
    $('volume').value = String(Math.round(S.volume * 100));
    $('volume').title = `${MP.t('volume')} ${Math.round((S.muted ? 0 : S.volume) * 100)}%`;
    $('volPct').textContent = Math.round((S.muted ? 0 : S.volume) * 100) + '%';
    fill($('volume'));
    $('speedValue').textContent = S.speed.toFixed(2);
    $('seek').disabled = !!radioNow;
    $('bShuffle').disabled = !!radioNow;
    $('bRepeat').disabled = !!radioNow;
    $('bFade').disabled = !!radioNow;
    $('bSlower').disabled = $('bFaster').disabled = $('speedValue').disabled = !!radioNow;
    $('onlineLyrics').checked = S.onlineLyrics;
    $('onlineSubs').checked = S.onlineSubs;
    // A radio has no lyrics or subtitles: neither the boxes nor the shift are shown.
    $('boxes').classList.toggle('hidden', !!radioNow);
    $('syncRow').classList.toggle('hidden', !!radioNow);
    $('syncValue').textContent = syncText();
    if (radioNow) showRadioInfo();
    renderTime();
  }

  function showRadioInfo() {
    const st = current.station;
    showTitle(EMOJI.radio, st.name);
    setRow('artist', st.country);
    setRow('album', '');
    setRow('genre', '');
    setRow('tech', [st.codec, st.bitrate ? st.bitrate + ' kbit/s' : ''].filter(Boolean).join(', '));
  }

  function fill(range) {
    const span = Number(range.max) - Number(range.min);
    range.style.setProperty('--fill', ((Number(range.value) - Number(range.min)) / span * 100) + '%');
  }

  function renderTime() {
    const e = el();
    const radioNow = current && current.type === 'radio';
    $('pos').textContent = MP.formatTime(e.currentTime || 0);
    if (radioNow) {
      $('dur').textContent = MP.t('radioLive');
      $('dur').classList.add('live');
      return;
    }
    $('dur').classList.remove('live');
    $('dur').textContent = MP.formatTime(duration());
    if (!dragging) {
      $('seek').value = duration() ? String(Math.round(e.currentTime / duration() * 1000)) : '0';
      fill($('seek'));
    }
  }

  // ---- The page's events ------------------------------------------------------------------

  function onElement(e) {
    const mine = () => e === el();
    e.addEventListener('timeupdate', () => {
      if (!mine()) return;
      if (MP.visible) renderTime();
      maybeFade(e);
      maybeOnline(e);
      maybeCover(e);
    });
    e.addEventListener('loadedmetadata', () => {
      if (!mine()) return;
      if (S.lyrics && !S.lyrics.timed) { MP.spreadLyrics(S.lyrics, duration()); renderLyrics(); }
      if (current && current.type === 'file') { failures = 0; showInfo(); }
      updateSession();
      render();
    });
    e.addEventListener('durationchange', () => { if (mine() && MP.visible) renderTime(); });
    e.addEventListener('play', () => { if (mine()) { S.mode = 'playing'; render(); updateSession(); changed(); } });
    e.addEventListener('playing', () => { if (mine() && current && current.type === 'radio') setStatus(''); });
    e.addEventListener('pause', () => {
      // Pausing is not the end of the file, nor the old file of a crossfade being silenced.
      if (!mine() || e.ended || S.mode === 'stopped' || e.readyState === 0) return;
      S.mode = 'paused';
      render();
      updateSession();
      changed();
    });
    e.addEventListener('ended', () => { if (mine()) advance(true); });
    e.addEventListener('error', () => {
      if (!mine() || !e.getAttribute('src')) return;
      if (current && current.type === 'radio') reconnectRadio();
      else if (current && endsOnJunk(e)) advance(true);
      else if (current) failed(current.track, new Error('media error ' + (e.error && e.error.code)));
    });
  }
  els.forEach(onElement);

  // A decoding error in the last second of a file is its end, not a failure: some AAC files end on a
  // frame of junk bytes (about 23 ms) that Windows' decoder refuses and FFmpeg skips; the song has
  // been played, so the next one follows instead of "cannot play".
  function endsOnJunk(e) {
    return !!e.error && e.error.code === MediaError.MEDIA_ERR_DECODE && isFinite(e.duration)
      && e.duration > 1 && e.currentTime > e.duration - 1;
  }

  // ---- Windows' media session: the keyboard's media keys and the volume flyout ------------

  function updateSession() {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    const radioNow = current && current.type === 'radio';
    if (!current) { navigator.mediaSession.metadata = null; return; }
    const tags = meta && meta.tags;
    const title = radioNow ? current.station.name : $('title').textContent;
    const artwork = !radioNow && coverUrl ? [{ src: coverUrl, sizes: '512x512', type: coverType }] : [];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title, artist: radioNow ? current.station.country : $('artist').textContent,
        album: tags ? tags.album : '', artwork,
      });
    } catch (e) { MP.log('media session: ' + e.message); }
    navigator.mediaSession.playbackState = S.mode === 'playing' ? 'playing' : S.mode === 'paused' ? 'paused' : 'none';
  }

  function setupSession() {
    if (!('mediaSession' in navigator)) return;
    const handlers = {
      play: () => { if (S.mode !== 'playing') playPause(); },
      pause: () => { if (S.mode === 'playing') playPause(); },
      stop: () => stop(),
      previoustrack: () => previous(),
      nexttrack: () => advance(false),
      seekto: (d) => { if (current && current.type === 'file' && isFinite(d.seekTime)) el().currentTime = d.seekTime; },
    };
    for (const [name, fn] of Object.entries(handlers)) {
      try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) { /* not known here */ }
    }
  }

  // ---- The controls -----------------------------------------------------------------------

  function setSpeed(value) {
    S.speed = value;
    for (const e of els) { e.defaultPlaybackRate = value; e.playbackRate = value; }
    $('speedValue').textContent = value.toFixed(2);
    MP.save();
  }

  function setup() {
    $('bPlay').textContent = ICON.play;
    $('bPause').textContent = ICON.pause;
    $('bPrev').textContent = ICON.prev;
    $('bStop').textContent = ICON.stop;
    $('bNext').textContent = ICON.next;
    $('bFade').textContent = ICON.crossfade;
    $('bPlay').addEventListener('click', play);
    $('bPause').addEventListener('click', pauseNow);
    // The tooltips of Previous and Next name the file they lead to.
    for (const [id, label, dir] of [['bPrev', 'prev', -1], ['bNext', 'next', 1]]) {
      $(id).addEventListener('mouseenter', () => { $(id).title = stepTip(MP.t(label), dir); });
    }
    $('bStop').addEventListener('click', stop);
    $('bPrev').addEventListener('click', previous);
    $('bNext').addEventListener('click', () => advance(false));
    $('bRepeat').addEventListener('click', () => {
      S.repeat = S.repeat === 'off' ? 'all' : S.repeat === 'all' ? 'one' : 'off';
      render(); MP.save();
    });
    $('bShuffle').addEventListener('click', () => {
      S.shuffle = !S.shuffle;
      const playing = S.order[S.pos];
      S.order = S.shuffle ? MP.shuffled(S.tracks.length, playing === undefined ? -1 : playing) : S.tracks.map((_, i) => i);
      S.pos = playing === undefined ? -1 : S.order.indexOf(playing);
      render(); MP.save();
    });
    $('bFade').addEventListener('click', () => { S.crossfade = !S.crossfade; render(); MP.save(); });
    $('bMute').addEventListener('click', () => { S.muted = !S.muted; applyVolume(); render(); MP.save(); });
    $('volume').addEventListener('input', () => {
      S.volume = Number($('volume').value) / 100;
      if (S.volume > 0) S.muted = false;
      applyVolume(); render(); MP.save();
    });
    $('seek').addEventListener('input', () => { dragging = true; fill($('seek')); });
    $('seek').addEventListener('change', () => {
      dragging = false;
      if (duration()) el().currentTime = Number($('seek').value) / 1000 * duration();
    });
    $('bSlower').addEventListener('click', () => {
      const lower = SPEEDS.filter((s) => s < S.speed - 0.001);
      if (lower.length) setSpeed(lower[lower.length - 1]);
    });
    $('bFaster').addEventListener('click', () => {
      const higher = SPEEDS.filter((s) => s > S.speed + 0.001);
      if (higher.length) setSpeed(higher[0]);
    });
    $('speedValue').addEventListener('click', () => setSpeed(1));
    $('bEarlier').addEventListener('click', () => shiftLyrics(-SYNC_STEP));
    $('bLater').addEventListener('click', () => shiftLyrics(SYNC_STEP));
    $('syncValue').addEventListener('click', () => shiftLyrics(0));
    $('onlineLyrics').addEventListener('change', () => {
      S.onlineLyrics = $('onlineLyrics').checked;
      onlineTried.clear(); MP.save();
    });
    $('onlineSubs').addEventListener('change', () => {
      S.onlineSubs = $('onlineSubs').checked;
      onlineTried.clear(); updateSubsStatus(); MP.save();
    });
    // A click on the picture of a video plays or pauses it.
    $('stage').addEventListener('click', () => { if (current && current.type === 'file' && current.track.kind === 'video') playPause(); });
    $('lyrics').addEventListener('wheel', () => { scrolledAt = Date.now(); }, { passive: true });
    setInterval(() => { if (MP.visible && S.mode === 'playing') tickLyrics(); }, 150);
    setupSession();
    pf.on('mediakey', (key) => {
      if (key === 'playpause') playPause();
      else if (key === 'next') advance(false);
      else if (key === 'prev') previous();
      else if (key === 'stop') stop();
    });
    applyVolume();
    for (const e of els) { e.defaultPlaybackRate = S.speed; e.playbackRate = S.speed; }
  }

  MP.player = {
    setup, render, renderLyrics, updateSubsStatus,
    // A folder or a playlist became the library: its files, the play order, and nothing plays.
    setLibrary(tracks, playlists) {
      ++ticket;
      endFade();
      if (current && current.type === 'file') { el().pause(); S.mode = 'stopped'; current = null; }
      S.tracks = tracks;
      S.order = S.shuffle ? MP.shuffled(tracks.length, -1) : tracks.map((_, i) => i);
      S.pos = -1;
      if (playlists) S.playlists = playlists;
      S.lyrics = null;
      failures = 0;
      showFile({ stem: '', name: '', kind: 'audio' });
      renderLyrics();
      render();
      changed();
    },
    playingIndex: () => (current && current.type === 'file' ? S.order[S.pos] : -1),
    playingStation: () => (current && current.type === 'radio' ? current.station : null),
  };
})(window.MP = window.MP || {});
