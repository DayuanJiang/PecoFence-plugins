// The online lookups, each off until the user ticks its box or turns its setting on:
//  - lrclib.net: the lyrics of a song without any (https://lrclib.net/docs). The plugin names itself
//    in the User-Agent (PecoFence puts "PecoFence-plugin/media-player <version>" on every request),
//    asks one song at a time, at least 500 ms apart, after the song has played a few seconds, asks
//    each song once (answers are kept; "not found" for a week), and honours Retry-After on 429/503.
//  - musicbrainz.org and coverartarchive.org: the cover of a song without one, when the setting is
//    on (one search per song, 1.1 s apart, each song asked once, see below).
//  - opensubtitles.com: the subtitles of a video without any, with the user's own API key, by the
//    file's fingerprint (moviehash), then by its name. The key goes on every request to the API and
//    never to the download server; search parameters are in alphabetical order with "+" for spaces;
//    redirects are followed by PecoFence; Retry-After is honoured; the daily download quota is
//    respected: each subtitle is downloaded once, kept, and nothing is asked until the quota is back.
// What is sent is in README.md.
(function (MP) {
  'use strict';

  const WEEK = 7 * 24 * 3600 * 1000;
  const LRCLIB = 'https://lrclib.net/api/get';
  const SUBTITLES_API = 'https://api.opensubtitles.com/api/v1';
  const MIN_LYRICS_GAP = 500;
  const MIN_SUBTITLES_GAP = 1000;
  const ERROR_BACKOFF = 300 * 1000;
  const DEFAULT_RETRY = 60 * 1000;
  const REFUSED_RETRY = 3600 * 1000;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // ---- Kept answers -----------------------------------------------------------------------

  const caches = {};
  async function cache(name) {
    if (!caches[name]) {
      let data = {};
      try { data = JSON.parse((await pf.data.read(name)) || '{}') || {}; } catch (e) { data = {}; }
      caches[name] = data;
    }
    return caches[name];
  }
  const saving = {};
  function keep(name, data, most) {
    const keys = Object.keys(data).sort((a, b) => data[a].at - data[b].at);
    for (const old of keys.slice(0, Math.max(0, keys.length - most))) delete data[old];
    clearTimeout(saving[name]);
    saving[name] = setTimeout(() => {
      pf.data.write(name, JSON.stringify(data)).catch((e) => MP.log('cache: ' + (e && e.message)));
    }, 2000);
  }

  // The time a 429 or 503 asks to wait: Retry-After in seconds or as a date, a little more.
  function retryAfter(headers, fallback) {
    const value = headers && headers['retry-after'];
    let ms = fallback;
    if (value) {
      const seconds = Number(value);
      const date = Date.parse(value);
      if (isFinite(seconds)) ms = seconds * 1000;
      else if (isFinite(date)) ms = Math.max(0, date - Date.now());
    }
    return ms * (1 + 0.3 * Math.random());
  }

  // One request at a time, `gap` ms after the last one ended, none before `blocked`.
  function lane(gap) {
    let last = 0;
    let tail = Promise.resolve();
    const self = {
      blocked: 0,
      run(job) {
        const result = tail.then(async () => {
          const wait = Math.max(last + gap, self.blocked) - Date.now();
          if (wait > 0) await sleep(wait);
          try { return await job(); } finally { last = Date.now(); }
        });
        tail = result.catch(() => {});
        return result;
      },
    };
    return self;
  }
  const lyricsLane = lane(MIN_LYRICS_GAP);
  const subtitlesLane = lane(MIN_SUBTITLES_GAP);

  // ---- lrclib.net -------------------------------------------------------------------------

  // The lyrics of a song as .lrc or plain text, '' when lrclib.net has none, null when it could
  // not be asked (the song is asked again later). `meta`: { artist, title, album, duration }.
  MP.lookupLyrics = async function (meta) {
    if (!meta.artist || !meta.title) return '';
    const kept = await cache('lyrics-cache.json');
    const key = [meta.artist, meta.title, meta.album, Math.round(meta.duration || 0)].join('|').toLowerCase();
    const hit = kept[key];
    if (hit && (hit.text || Date.now() - hit.at < WEEK)) return hit.text;
    const query = new URLSearchParams({ artist_name: meta.artist, track_name: meta.title });
    if (meta.album) query.set('album_name', meta.album);
    if (meta.duration) query.set('duration', String(Math.round(meta.duration)));
    return lyricsLane.run(async () => {
      let answer;
      try {
        answer = await pf.http.get(`${LRCLIB}?${query}`, { headers: { Accept: 'application/json' } });
      } catch (e) {
        lyricsLane.blocked = Date.now() + ERROR_BACKOFF;
        MP.log('lrclib: ' + (e && e.message));
        return null;
      }
      if (answer.status === 429 || answer.status === 503) {
        lyricsLane.blocked = Date.now() + retryAfter(answer.headers, DEFAULT_RETRY);
        return null;
      }
      if (answer.status >= 500) {
        lyricsLane.blocked = Date.now() + ERROR_BACKOFF;
        return null;
      }
      let text = '';
      if (answer.status === 200) {
        try {
          const found = JSON.parse(answer.body);
          text = String(found.syncedLyrics || found.plainLyrics || '');
        } catch (e) { text = ''; }
      }
      kept[key] = { at: Date.now(), text };
      keep('lyrics-cache.json', kept, 300);
      return text;
    });
  };

  // ---- opensubtitles.com ------------------------------------------------------------------

  const subtitles = { refusedUntil: 0, quotaUntil: 0 };
  MP.subtitlesState = subtitles;

  // A search parameter as opensubtitles.com asks: lower case, "+" for the spaces.
  const parameter = (value) => encodeURIComponent(value.toLowerCase()).replace(/%20/g, '+');

  // The subtitle to download among the answer of a search: one made for this very file (its
  // fingerprint) first, then in the language wanted first, made by people rather than by a
  // machine, and the most downloaded.
  function choose(answer, languages) {
    const choices = [];
    for (const item of answer.data || []) {
      const a = item.attributes;
      if (!a || !a.files || !a.files[0] || !a.files[0].file_id) continue;
      const rank = languages.indexOf(String(a.language || '').toLowerCase());
      choices.push({
        id: a.files[0].file_id,
        match: !!a.moviehash_match,
        rank: rank < 0 ? languages.length : rank,
        machine: !!(a.machine_translated || a.ai_translated),
        downloads: Number(a.download_count) || 0,
      });
    }
    choices.sort((x, y) => (y.match - x.match) || (x.rank - y.rank) || (x.machine - y.machine) || (y.downloads - x.downloads));
    return choices[0] || null;
  }

  function guard(status, headers, body) {
    if (status === 401 || status === 403) {
      subtitles.refusedUntil = Date.now() + REFUSED_RETRY;
      MP.log('opensubtitles.com refused the API key');
      return true;
    }
    if (status === 429 || status === 503) {
      subtitlesLane.blocked = Date.now() + retryAfter(headers, DEFAULT_RETRY);
      return true;
    }
    if (status === 406) {
      let until = Date.now() + REFUSED_RETRY;
      try {
        const reset = Date.parse(JSON.parse(body).reset_time_utc);
        if (isFinite(reset) && reset > Date.now()) until = reset;
      } catch (e) { /* no time in the answer */ }
      subtitles.quotaUntil = until;
      return true;
    }
    if (status === 0 || status >= 500) {
      subtitlesLane.blocked = Date.now() + ERROR_BACKOFF;
      return true;
    }
    return false;
  }

  // The subtitles of a video as .srt text: '' when opensubtitles.com has none, null when nothing
  // could be asked now (the video is asked again later). `meta`: { name, hash, languages[], key }.
  MP.lookupSubtitles = async function (meta) {
    if (!meta.key || Date.now() < subtitles.refusedUntil) return null;
    const languages = [...meta.languages].sort().join(',');
    const kept = await cache('subtitles-cache.json');
    const cacheKey = [meta.hash, meta.name, languages].join('|').toLowerCase();
    const hit = kept[cacheKey];
    if (hit && (hit.text || Date.now() - hit.at < WEEK)) return hit.text;
    if (Date.now() < subtitles.quotaUntil) return null;

    const api = async (method, url, body) => {
      const options = { headers: { 'Api-Key': meta.key, Accept: 'application/json' } };
      if (method === 'POST') { options.headers['Content-Type'] = 'application/json'; options.body = body; }
      return subtitlesLane.run(async () => {
        try {
          return await (method === 'POST' ? pf.http.post(url, options) : pf.http.get(url, options));
        } catch (e) {
          MP.log('opensubtitles: ' + (e && e.message));
          return { status: 0, headers: {}, body: '' };
        }
      });
    };
    // The parameters in alphabetical order (languages, moviehash, query).
    const base = `${SUBTITLES_API}/subtitles?languages=${languages}`;
    const byName = meta.name ? `${base}&query=${parameter(meta.name)}` : null;
    const searches = [meta.hash ? `${base}&moviehash=${meta.hash}` : null, byName].filter(Boolean);
    let best = null;
    for (const url of searches) {
      const found = await api('GET', url);
      if (guard(found.status, found.headers, found.body)) return null;
      if (found.status !== 200) return '';
      try { best = choose(JSON.parse(found.body), meta.languages); } catch (e) { best = null; }
      if (best) break;
    }
    if (!best) {
      kept[cacheKey] = { at: Date.now(), text: '' };
      keep('subtitles-cache.json', kept, 40);
      return '';
    }
    const download = await api('POST', `${SUBTITLES_API}/download`, JSON.stringify({ file_id: best.id, sub_format: 'srt' }));
    if (guard(download.status, download.headers, download.body)) return null;
    let link = '';
    try {
      const answer = JSON.parse(download.body);
      link = String(answer.link || '');
      // The last download of the quota: no other one is asked for until it comes back.
      if (answer.remaining !== undefined && Number(answer.remaining) <= 0) {
        const reset = Date.parse(answer.reset_time_utc);
        subtitles.quotaUntil = isFinite(reset) && reset > Date.now() ? reset : Date.now() + REFUSED_RETRY;
      }
    } catch (e) { link = ''; }
    if (!link) return '';
    // The file comes from another server: without the key.
    const file = await subtitlesLane.run(async () => {
      try { return await pf.http.get(link, { headers: { Accept: '*/*' } }); } catch (e) { return { status: 0, headers: {}, body: '' }; }
    });
    if (file.status !== 200) {
      if (file.status === 0 || file.status >= 500) subtitlesLane.blocked = Date.now() + ERROR_BACKOFF;
      return null;
    }
    kept[cacheKey] = { at: Date.now(), text: file.body };
    keep('subtitles-cache.json', kept, 40);
    return file.body;
  };

  // ---- MusicBrainz and Cover Art Archive: the cover of a song ----------------------------------
  // MusicBrainz (musicbrainz.org/doc/MusicBrainz_API) lists the official releases of an artist that
  // have a song, one search per song; the Cover Art Archive (musicbrainz.org/doc/Cover_Art_Archive/API) gives an album's front
  // cover. MusicBrainz asks a program for a User-Agent that says who it is (PecoFence puts the
  // plugin's name, version and the project's address on every request) and takes about one request
  // a second from it: one search at a time, 1.1 s apart, each song asked once. The Cover Art Archive
  // has no rate limit today; it sends each picture on to https://archive.org/download/..., which sends it
  // on to a file server of archive.org whose name changes (https://dn711308.ca.archive.org/...): the
  // manifest's `network` names coverartarchive.org, archive.org and *.archive.org for that.

  const MUSICBRAINZ = 'https://musicbrainz.org/ws/2/release/';
  const COVER_ART = 'https://coverartarchive.org/release-group/';
  const MIN_SEARCH_GAP = 1100;
  const MIN_COVER_GAP = 300;
  const MAX_ALBUMS = 3;          // albums tried for one song, best first
  const MIN_SCORE = 95;          // of MusicBrainz's 100: the song's own title, not one that looks like it
  const MAX_COVER = 4 * 1024 * 1024;
  const searchLane = lane(MIN_SEARCH_GAP);
  const coverLane = lane(MIN_COVER_GAP);
  const covers = new Map();      // this run's pictures by song (a Blob), the newest 30

  // The words of a text in small letters without accents or signs ("Zoë, Müller" -> zoe muller).
  const words = (text) => String(text || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  // The share of the words of `wanted` that `found` has.
  function overlap(wanted, found) {
    const a = words(wanted);
    const b = new Set(words(found));
    return a.length ? a.filter((w) => b.has(w)).length / a.length : 0;
  }

  // What a file name or tag says without what is not the song's: "(1973)", "[HD]", a site's name ("Site.com").
  const clean = (text) => String(text || '').replace(/[([{][^)\]}]*[)\]}]/g, ' ').replace(/\b[\w-]+\.(?:com|net|org|app|io|me|cc|tv|fm|to|ws)\b/gi, ' ')
    .replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
  // A text as a phrase of a MusicBrainz search (its quotes and backslashes are the query's own).
  const phrase = (text) => `"${text.replace(/["\\]/g, ' ')}"`;

  // The albums (release groups) a search lists for a song, the best first: the album asked for, then
  // an album, an EP or a single of the artist before a compilation, a live recording or a DJ mix. A
  // release of another artist (a "Various Artists" compilation) is left out.
  function albumsOf(answer, artist, album) {
    const found = new Map();
    for (const release of answer.releases || []) {
      const group = release['release-group'];
      const by = (release['artist-credit'] || []).map((c) => c.name).join(' ');
      if (!group || !group.id || release.score < MIN_SCORE) continue;
      if (overlap(artist, by) < 0.5 && overlap(by, artist) < 0.5) continue;
      const score = release.score + (album && overlap(album, release.title) >= 0.8 ? 30 : 0)
        + ((group['secondary-types'] || []).length ? 0 : 20) + ({ Album: 5, EP: 3, Single: 3 }[group['primary-type']] || 0);
      if (!found.has(group.id) || found.get(group.id) < score) found.set(group.id, score);
    }
    return [...found].sort((x, y) => y[1] - x[1]).slice(0, MAX_ALBUMS).map((e) => e[0]);
  }

  // The front cover of an album as a Blob, '' when the archive has none (a 404), null when it could
  // not be asked (the song is asked again later).
  async function frontCover(group) {
    return coverLane.run(async () => {
      try {
        const answer = await fetch(`${COVER_ART}${group}/front-500`);
        if (answer.status === 404) return '';
        if (!answer.ok) {
          MP.log('cover picture: status ' + answer.status);
          if (answer.status >= 500 || answer.status === 429) coverLane.blocked = Date.now() + ERROR_BACKOFF;
          return null;
        }
        const blob = await answer.blob();
        return /^image\/(jpeg|png|webp)$/.test(blob.type) && blob.size <= MAX_COVER ? blob : '';
      } catch (e) {
        coverLane.blocked = Date.now() + ERROR_BACKOFF;
        MP.log('cover picture: ' + (e && e.message));
        return null;
      }
    });
  }

  // The cover of a song as a Blob, '' when there is none (no artist, MusicBrainz does not know the
  // song, or its albums have no cover), null when it could not be asked (the song is asked again
  // later). `meta`: { artist, title, album }. A song without an artist is not looked up: a title
  // alone is too many songs.
  MP.lookupCover = async function (meta) {
    const artist = clean(meta.artist);
    const title = clean(meta.title);
    if (!words(artist).length || !title) return '';
    const key = [artist, title].join('|').toLowerCase();
    if (covers.has(key)) return covers.get(key);
    const kept = await cache('covers-cache.json');
    let groups;
    const hit = kept[key];
    if (hit && (hit.groups.length || Date.now() - hit.at < WEEK)) {
      groups = hit.groups;
    } else {
      // Each word of the artist on its own: "Ana Ben" is two artists MusicBrainz credits as
      // "Ana & Ben", which one phrase does not find.
      const by = words(artist).slice(0, 4).map((w) => ` AND artist:${w}`).join('');
      const query = `recording:${phrase(title)}${by} AND status:official`;
      const answer = await searchLane.run(async () => {
        try {
          return await pf.http.get(`${MUSICBRAINZ}?${new URLSearchParams({ query, fmt: 'json', limit: '25' })}`,
            { headers: { Accept: 'application/json' } });
        } catch (e) {
          searchLane.blocked = Date.now() + ERROR_BACKOFF;
          MP.log('musicbrainz: ' + (e && e.message));
          return null;
        }
      });
      if (!answer) return null;
      if (answer.status === 429 || answer.status === 503) {
        MP.log('musicbrainz: status ' + answer.status);
        searchLane.blocked = Date.now() + retryAfter(answer.headers, DEFAULT_RETRY);
        return null;
      }
      if (answer.status !== 200) {
        MP.log('musicbrainz: status ' + answer.status);
        searchLane.blocked = Date.now() + ERROR_BACKOFF;
        return null;
      }
      try { groups = albumsOf(JSON.parse(answer.body), artist, clean(meta.album)); } catch (e) { groups = []; }
    }
    // The albums one after the other, until one has a cover; the album that had one is kept.
    let blob = '';
    for (const group of groups) {
      blob = await frontCover(group);
      if (blob === null) return null;
      if (blob) {
        groups = [group];
        break;
      }
    }
    kept[key] = { at: Date.now(), groups: blob ? groups : [] };
    keep('covers-cache.json', kept, 300);
    if (!blob) return '';
    if (covers.size >= 30) covers.delete(covers.keys().next().value);
    covers.set(key, blob);
    return blob;
  };
})(window.MP = window.MP || {});
