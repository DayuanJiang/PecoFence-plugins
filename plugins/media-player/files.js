// The files: what a picked folder holds (pf.folder.list), the playlists (pf.folder.read), and the
// bytes of a file. The page cannot read a file's bytes with `pf.folder.read` (it gives text);
// `pf.folder.url` gives an address of the page's own origin for a file of a picked folder, which
// `<audio>`, `<video>` and `fetch` (with a Range) read.
(function (MP) {
  'use strict';

  const AUDIO = ['mp3', 'm4a', 'm4b', 'aac', 'wma', 'wav', 'flac', 'aif', 'aiff', 'au', 'mp2', 'mka', 'ogg', 'oga', 'opus', 'weba'];
  const VIDEO = ['mp4', 'm4v', 'mov', 'mkv', 'avi', 'wmv', 'asf', 'mpg', 'mpeg', 'm2ts', 'mts', '3gp', '3g2', 'webm', 'ogv'];
  const PLAYLISTS = ['m3u', 'm3u8', 'pls', 'wpl'];
  const COVER_NAMES = ['cover', 'folder', 'front', 'album', 'albumart', 'albumartsmall'];
  const COVER_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

  // The type each extension is asked of the browser as (canPlayType): the files it cannot play
  // are left out of the lists (WebView2 plays what Edge plays, and Windows' codecs for it).
  const MIME = {
    mp3: 'audio/mpeg', mp2: 'audio/mpeg', m4a: 'audio/mp4', m4b: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav',
    flac: 'audio/flac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg; codecs="opus"', weba: 'audio/webm',
    aif: 'audio/aiff', aiff: 'audio/aiff', au: 'audio/basic', wma: 'audio/x-ms-wma', mka: 'audio/x-matroska',
    mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', ogv: 'video/ogg',
    mkv: 'video/x-matroska', avi: 'video/x-msvideo', wmv: 'video/x-ms-wmv', asf: 'video/x-ms-asf',
    mpg: 'video/mpeg', mpeg: 'video/mpeg', m2ts: 'video/mp2t', mts: 'video/mp2t', '3gp': 'video/3gpp', '3g2': 'video/3gpp2',
  };

  const MAX_TRACKS = 5000;
  const MAX_FOLDERS = 600;
  const MAX_DEPTH = 8;

  const probe = document.createElement('video');
  const playable = {};
  MP.canPlay = function (ext) {
    if (!(ext in playable)) playable[ext] = !!MIME[ext] && probe.canPlayType(MIME[ext]) !== '';
    return playable[ext];
  };
  MP.isVideoExtension = (ext) => VIDEO.includes(ext);
  const isMedia = (ext) => (AUDIO.includes(ext) || VIDEO.includes(ext)) && MP.canPlay(ext);

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  MP.makeTrack = function (path, size) {
    const name = path.slice(Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')) + 1);
    const ext = MP.extension(name);
    return { kind: MP.isVideoExtension(ext) ? 'video' : 'audio', path, name, ext, stem: MP.baseName(path), dir: MP.folderOf(path), size: size || 0 };
  };

  // What every folder scanned holds besides media: its file names (a lyrics file next to a song),
  // its cover picture and its playlists.
  MP.folders = new Map();
  // The media files of a picked folder and its sub-folders (depth first, files before folders,
  // numbers in names in their order), the playlists on the way. `progress(n)` is told the count.
  MP.scanFolder = async function (root, progress, cancelled) {
    const tracks = [];
    const playlists = [];
    let folders = 0;
    MP.folders.clear();
    async function walk(dir, depth) {
      if (cancelled() || tracks.length >= MAX_TRACKS || folders >= MAX_FOLDERS) return;
      folders++;
      const listed = await pf.folder.list(dir);
      const items = listed.items.filter((i) => !/^[.$]/.test(i.name));
      const info = { names: new Map(), cover: null };
      const files = items.filter((i) => !i.folder).sort((a, b) => collator.compare(a.name, b.name));
      for (const file of files) {
        const ext = MP.extension(file.name);
        info.names.set(file.name.toLowerCase(), file.path);
        if (PLAYLISTS.includes(ext)) playlists.push({ path: file.path, name: MP.baseName(file.path) });
        else if (COVER_EXTENSIONS.includes(ext) && COVER_NAMES.includes(MP.baseName(file.path).toLowerCase())) {
          if (!info.cover) info.cover = file.path;
        } else if (isMedia(ext) && tracks.length < MAX_TRACKS) {
          tracks.push(MP.makeTrack(file.path, file.size));
        }
      }
      MP.folders.set(dir.toLowerCase(), info);
      progress(tracks.length);
      if (depth >= MAX_DEPTH) return;
      const subs = items.filter((i) => i.folder).sort((a, b) => collator.compare(a.name, b.name));
      for (const sub of subs) await walk(sub.path, depth + 1);
    }
    await walk(root, 0);
    return { tracks, playlists };
  };

  // A playlist's entry as a full path: a name without a drive is read from the playlist's own
  // folder, and the "." and ".." parts are taken out (PecoFence refuses a path with "..").
  function resolve(dir, name) {
    const full = /^[a-z]:\\/i.test(name) || name.startsWith('\\\\') ? name : dir + '\\' + name;
    const out = [];
    for (const part of full.split('\\')) {
      if (part === '..') { if (out.length > 1) out.pop(); }
      else if (part !== '.' && !(part === '' && out.length > 1)) out.push(part);
    }
    return out.join('\\');
  }

  // The kinds of playlist a page asks the user for (`pf.folder.pickFile`).
  MP.playlistKinds = PLAYLISTS;

  // The files a playlist names (.m3u, .m3u8, .pls, .wpl), as full paths: a name without a drive is
  // read from the playlist's own folder.
  MP.readPlaylist = async function (path) {
    const text = await pf.folder.read(path);
    const ext = MP.extension(path);
    const dir = MP.folderOf(path);
    let names = [];
    if (ext === 'pls') {
      names = [...text.matchAll(/^\s*File\d+\s*=\s*(.+?)\s*$/gim)].map((m) => m[1]);
    } else if (ext === 'wpl') {
      names = [...text.matchAll(/<media\b[^>]*\bsrc\s*=\s*"([^"]+)"/gi)]
        .map((m) => m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'));
    } else {
      names = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    }
    const full = [];
    for (let name of names) {
      // A file: address is a path with its characters written as %20; any other address is no file.
      if (/^file:\/\/\//i.test(name)) {
        try { name = decodeURIComponent(name.slice(8)); } catch (e) { continue; }
      } else if (/^[a-z][a-z0-9+.-]+:\/\//i.test(name)) {
        continue;
      }
      const path2 = resolve(dir, name.replace(/\//g, '\\'));
      const ext2 = MP.extension(path2);
      if (isMedia(ext2)) full.push(path2);
      if (full.length >= MAX_TRACKS) break;
    }
    return full;
  };

  // ---- The bytes of a file ----------------------------------------------------------------

  const urls = new Map();
  // The page's address of a file of a picked folder; a file it cannot be given one for rejects.
  MP.url = function (path) {
    if (!urls.has(path)) {
      if (urls.size > 1000) urls.delete(urls.keys().next().value);
      const asked = pf.folder.url(path);
      urls.set(path, asked);
      asked.catch(() => urls.delete(path));
    }
    return urls.get(path);
  };

  // A reader for tags.js: { size, url, read(start, length) } of the file at `path`.
  MP.openSource = async function (path) {
    const url = await MP.url(path);
    const first = await fetch(url, { headers: { Range: 'bytes=0-0' } });
    if (!first.ok) throw new Error('status ' + first.status);
    const range = /\/(\d+)\s*$/.exec(first.headers.get('content-range') || '');
    const size = range ? Number(range[1]) : (await first.arrayBuffer()).byteLength;
    const read = async (start, length) => {
      const end = Math.min(size, start + length);
      const out = new Uint8Array(Math.max(0, end - start));
      let got = 0;
      while (got < out.length) {
        const answer = await fetch(url, { headers: { Range: `bytes=${start + got}-${end - 1}` } });
        if (!answer.ok) throw new Error('status ' + answer.status);
        const bytes = new Uint8Array(await answer.arrayBuffer());
        if (!bytes.length) break;
        out.set(bytes.subarray(0, out.length - got), got);
        got += bytes.length;
      }
      return out.subarray(0, got);
    };
    return { size, url, read };
  };

  // The text of a lyrics or subtitles file (at most 2 MB), or null when there is none.
  MP.readSidecar = async function (path) {
    try {
      const source = await MP.openSource(path);
      if (source.size > 2 * 1024 * 1024) return null;
      return MP.decodeText(await source.read(0, source.size));
    } catch (e) {
      return null;
    }
  };

  // The first sidecar of `track` that exists, as { kind: 'lrc' | 'srt' | 'txt', text }: .lrc, .srt,
  // .vtt, .txt next to it with its name.
  MP.findSidecar = async function (track) {
    const info = MP.folders.get(track.dir.toLowerCase());
    for (const ext of ['lrc', 'srt', 'vtt', 'txt']) {
      const wanted = (track.stem + '.' + ext).toLowerCase();
      // A folder that was scanned says which files it holds; a playlist's folder is tried.
      if (info && !info.names.has(wanted)) continue;
      const path = info ? info.names.get(wanted) : track.dir + '\\' + track.stem + '.' + ext;
      const text = await MP.readSidecar(path);
      if (text && text.trim()) return { kind: ext === 'vtt' ? 'srt' : ext, text };
    }
    return null;
  };

  // The address of the picture next to a song (cover.jpg, folder.png...), or null.
  MP.siblingCover = async function (track) {
    const info = MP.folders.get(track.dir.toLowerCase());
    if (!info || !info.cover) return null;
    try { return await MP.url(info.cover); } catch (e) { return null; }
  };

  // The fingerprint opensubtitles.com knows a video by: its size plus the 64-bit words (little
  // endian) of its first and last 64 KB, modulo 2^64, as 16 hexadecimal digits. '' under 128 KB.
  MP.movieHash = async function (source) {
    if (source.size < 131072) return '';
    const mask = (1n << 64n) - 1n;
    let hash = BigInt(source.size) & mask;
    for (const at of [0, source.size - 65536]) {
      const chunk = await source.read(at, 65536);
      if (chunk.length < 65536) return '';
      const view = new DataView(chunk.buffer, chunk.byteOffset, 65536);
      for (let i = 0; i < 65536; i += 8) hash = (hash + view.getBigUint64(i, true)) & mask;
    }
    return hash.toString(16).padStart(16, '0');
  };

  // The order the files are played in: the list's, or shuffled (the file that plays stays first).
  MP.shuffled = function (count, first) {
    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (first >= 0) {
      const at = order.indexOf(first);
      if (at > 0) [order[0], order[at]] = [order[at], order[0]];
    }
    return order;
  };
})(window.MP = window.MP || {});
