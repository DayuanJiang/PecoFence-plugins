// Tags of a media file (title, artist, album, year, genre, track, lyrics, cover, sampling rate and
// bit depth), read from its bytes: ID3v2 and ID3v1 (mp3), MP4 atoms (m4a, m4b, mp4), FLAC, Ogg
// Vorbis and Opus comments, and the format chunk of a WAV file.
//
// A `source` is { size, read(start, length) }: read gives a Uint8Array of at most `length` bytes
// (the page reads them with `fetch` and a Range header from the address of pf.folder.url).
// readTags(source) never rejects: what it cannot read stays empty.
(function (MP) {
  'use strict';

  // The biggest tag, atom or picture block read whole (a cover may be a few MB).
  const MAX_BLOCK = 12 * 1024 * 1024;

  const u32be = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  const u32le = (b, i) => ((b[i + 3] << 24) | (b[i + 2] << 16) | (b[i + 1] << 8) | b[i]) >>> 0;
  const u24be = (b, i) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
  const synchsafe = (b, i) => ((b[i] & 0x7f) << 21) | ((b[i + 1] & 0x7f) << 14) | ((b[i + 2] & 0x7f) << 7) | (b[i + 3] & 0x7f);
  const ascii = (b, from, to) => String.fromCharCode(...b.subarray(from, to));
  const utf8 = (b) => new TextDecoder('utf-8').decode(b);
  const clean = (text) => text.replace(/\u0000+$/, '').replace(/^﻿/, '').trim();

  function emptyTags() {
    return { title: '', artist: '', album: '', year: '', genre: '', track: '', lyrics: '',
      picture: null, sampleRate: 0, bitDepth: 0, lossless: false, fps: 0 };
  }

  // ---- ID3 --------------------------------------------------------------------------------

  // Text of an ID3 frame in its encoding byte: 0 Latin-1, 1 UTF-16 with a mark, 2 UTF-16BE, 3 UTF-8.
  function id3Text(encoding, bytes) {
    if (encoding === 1) {
      const le = bytes[0] === 0xFF && bytes[1] === 0xFE;
      const be = bytes[0] === 0xFE && bytes[1] === 0xFF;
      return new TextDecoder(be ? 'utf-16be' : 'utf-16le').decode(le || be ? bytes.subarray(2) : bytes);
    }
    if (encoding === 2) return new TextDecoder('utf-16be').decode(bytes);
    if (encoding === 3) return utf8(bytes);
    return new TextDecoder('windows-1252').decode(bytes);
  }

  // Where the text of `encoding` that starts at `from` ends: the index of its terminator, or the end.
  function id3End(encoding, bytes, from) {
    if (encoding === 1 || encoding === 2) {
      for (let i = from; i + 1 < bytes.length; i += 2) if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
      return bytes.length;
    }
    const at = bytes.indexOf(0, from);
    return at < 0 ? bytes.length : at;
  }

  function unsync(bytes) {
    const out = [];
    for (let i = 0; i < bytes.length; i++) {
      out.push(bytes[i]);
      if (bytes[i] === 0xFF && bytes[i + 1] === 0) i++;
    }
    return Uint8Array.from(out);
  }

  // One text frame: its values (a value ends at a terminator) joined with " / ".
  function id3Values(frame) {
    const encoding = frame[0];
    const step = encoding === 1 || encoding === 2 ? 2 : 1;
    const values = [];
    let at = 1;
    while (at < frame.length) {
      const end = id3End(encoding, frame, at);
      const text = clean(id3Text(encoding, frame.subarray(at, end)));
      if (text) values.push(text);
      at = end + step;
    }
    return values.join(' / ');
  }

  function id3Lyrics(frame) {
    const encoding = frame[0];
    const step = encoding === 1 || encoding === 2 ? 2 : 1;
    const at = id3End(encoding, frame, 4) + step;
    return clean(id3Text(encoding, frame.subarray(at)));
  }

  function id3Picture(frame, v22) {
    const encoding = frame[0];
    let at = 1;
    let mime;
    if (v22) {
      mime = ascii(frame, 1, 4).toLowerCase() === 'png' ? 'image/png' : 'image/jpeg';
      at = 4;
    } else {
      const end = frame.indexOf(0, 1);
      mime = ascii(frame, 1, end < 0 ? 1 : end);
      at = (end < 0 ? 1 : end) + 1;
    }
    at += 1;
    const step = encoding === 1 || encoding === 2 ? 2 : 1;
    at = id3End(encoding, frame, at) + step;
    const bytes = frame.subarray(at);
    if (!/^image\//.test(mime)) mime = bytes[0] === 0x89 ? 'image/png' : 'image/jpeg';
    return bytes.length ? { mime, bytes } : null;
  }

  const ID3_NAMES = {
    TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album',
    TYER: 'year', TYE: 'year', TDRC: 'year', TCON: 'genre', TCO: 'genre', TRCK: 'track', TRK: 'track',
  };

  function readFrames(tags, body, version) {
    const v22 = version === 2;
    const head = v22 ? 6 : 10;
    let at = 0;
    while (at + head <= body.length && body[at] !== 0) {
      const id = ascii(body, at, v22 ? at + 3 : at + 4);
      const size = v22 ? u24be(body, at + 3) : version === 4 ? synchsafe(body, at + 4) : u32be(body, at + 4);
      const flags = v22 ? 0 : (body[at + 8] << 8) | body[at + 9];
      let frame = body.subarray(at + head, at + head + size);
      at += head + size;
      if (size === 0 || at > body.length) continue;
      if (version === 4) {
        // compressed (8) or encrypted (4): not read; a length indicator (1) goes first.
        if (flags & 0x0C) continue;
        if (flags & 0x01) frame = frame.subarray(4);
        if (flags & 0x02) frame = unsync(frame);
      } else if (version === 3 && (flags & 0x00C0)) {
        continue;
      }
      const key = ID3_NAMES[id];
      if (key && !tags[key]) tags[key] = id3Values(frame);
      else if ((id === 'USLT' || id === 'ULT') && !tags.lyrics) tags.lyrics = id3Lyrics(frame);
      else if ((id === 'APIC' || id === 'PIC') && !tags.picture) tags.picture = id3Picture(frame, v22);
    }
    tags.year = (tags.year.match(/\d{4}/) || [''])[0];
    tags.track = (tags.track.match(/^\d+/) || [''])[0];
    tags.genre = tags.genre.replace(/^\(\d+\)\s*/, '').replace(/^\d+$/, '');
  }

  // The sampling rate of the first MPEG audio frame at or after `from`.
  function mpegRate(bytes) {
    for (let i = 0; i + 4 < bytes.length; i++) {
      if (bytes[i] !== 0xFF || (bytes[i + 1] & 0xE0) !== 0xE0) continue;
      const version = (bytes[i + 1] >> 3) & 3;
      const layer = (bytes[i + 1] >> 1) & 3;
      const index = (bytes[i + 2] >> 2) & 3;
      if (version === 1 || layer === 0 || index === 3) continue;
      const rates = version === 3 ? [44100, 48000, 32000] : version === 2 ? [22050, 24000, 16000] : [11025, 12000, 8000];
      return rates[index];
    }
    return 0;
  }

  async function readId3(src, tags) {
    const head = await src.read(0, 10);
    let audioAt = 0;
    if (ascii(head, 0, 3) === 'ID3') {
      const version = head[3];
      let size = synchsafe(head, 6);
      audioAt = 10 + size + (head[5] & 0x10 ? 10 : 0);
      if (size > MAX_BLOCK) size = 0;
      let body = await src.read(10, size);
      if (version <= 3 && head[5] & 0x80) body = unsync(body);
      if (head[5] & 0x40 && version >= 3) {
        const extended = version === 4 ? synchsafe(body, 0) : u32be(body, 0) + 4;
        body = body.subarray(extended);
      }
      readFrames(tags, body, version);
    }
    const audio = await src.read(audioAt, 8192);
    tags.sampleRate = mpegRate(audio);
    // ID3v1 at the end when there is nothing else.
    if (!tags.title && src.size > 128) {
      const tail = await src.read(src.size - 128, 128);
      if (ascii(tail, 0, 3) === 'TAG') {
        const text = (from, to) => clean(new TextDecoder('windows-1252').decode(tail.subarray(from, to)));
        tags.title = text(3, 33);
        tags.artist = text(33, 63);
        tags.album = text(63, 93);
        tags.year = (text(93, 97).match(/\d{4}/) || [''])[0];
      }
    }
  }

  // ---- Vorbis comments, FLAC pictures, Ogg ------------------------------------------------

  function flacPicture(block) {
    const mimeLength = u32be(block, 4);
    const mime = ascii(block, 8, 8 + mimeLength);
    let at = 8 + mimeLength;
    at += 4 + u32be(block, at) + 16;
    const length = u32be(block, at);
    const bytes = block.subarray(at + 4, at + 4 + length);
    return bytes.length ? { mime: /^image\//.test(mime) ? mime : 'image/jpeg', bytes } : null;
  }

  function base64Bytes(text) {
    const raw = atob(text);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  // The comments of a Vorbis comment block (also Opus's): KEY=value, each with its length.
  function vorbisComments(tags, block, from) {
    let at = from + 4 + u32le(block, from);
    const count = u32le(block, at);
    at += 4;
    for (let n = 0; n < count && at + 4 <= block.length; n++) {
      const length = u32le(block, at);
      const text = utf8(block.subarray(at + 4, at + 4 + length));
      at += 4 + length;
      const eq = text.indexOf('=');
      if (eq < 1) continue;
      const key = text.slice(0, eq).toUpperCase();
      const value = text.slice(eq + 1);
      const set = (name) => { if (!tags[name]) tags[name] = value.trim(); };
      if (key === 'TITLE') set('title');
      else if (key === 'ARTIST') set('artist');
      else if (key === 'ALBUM') set('album');
      else if (key === 'DATE' || key === 'YEAR') set('year');
      else if (key === 'GENRE') set('genre');
      else if (key === 'TRACKNUMBER') set('track');
      else if (key === 'LYRICS' || key === 'UNSYNCEDLYRICS') set('lyrics');
      else if (key === 'METADATA_BLOCK_PICTURE' && !tags.picture) {
        try { tags.picture = flacPicture(base64Bytes(value)); } catch (e) { /* not a picture */ }
      }
    }
    tags.year = (tags.year.match(/\d{4}/) || [''])[0];
    tags.track = (tags.track.match(/^\d+/) || [''])[0];
  }

  async function readFlac(src, tags) {
    let at = 4;
    for (let blocks = 0; blocks < 64 && at + 4 <= src.size; blocks++) {
      const head = await src.read(at, 4);
      const last = head[0] & 0x80;
      const type = head[0] & 0x7f;
      const length = u24be(head, 1);
      at += 4;
      if (type === 0 && length >= 18) {
        const info = await src.read(at, 18);
        tags.sampleRate = (info[10] << 12) | (info[11] << 4) | (info[12] >> 4);
        tags.bitDepth = (((info[12] & 1) << 4) | (info[13] >> 4)) + 1;
        tags.lossless = true;
      } else if ((type === 4 || type === 6) && length <= MAX_BLOCK) {
        const block = await src.read(at, length);
        if (type === 4) vorbisComments(tags, block, 0);
        else if (!tags.picture) tags.picture = flacPicture(block);
      }
      at += length;
      if (last) break;
    }
  }

  // The packets of Ogg pages: the first two (the identification and the comment header).
  function oggPackets(bytes, wanted) {
    const packets = [];
    let current = [];
    let at = 0;
    while (at + 27 <= bytes.length && ascii(bytes, at, at + 4) === 'OggS' && packets.length < wanted) {
      const segments = bytes[at + 26];
      let body = at + 27 + segments;
      for (let s = 0; s < segments; s++) {
        const lace = bytes[at + 27 + s];
        if (body + lace > bytes.length) return packets;
        current.push(bytes.subarray(body, body + lace));
        body += lace;
        if (lace < 255) {
          const joined = new Uint8Array(current.reduce((n, p) => n + p.length, 0));
          let used = 0;
          for (const p of current) { joined.set(p, used); used += p.length; }
          packets.push(joined);
          current = [];
        }
      }
      at = body;
    }
    return packets;
  }

  async function readOgg(src, tags) {
    let size = 256 * 1024;
    for (;;) {
      const bytes = await src.read(0, Math.min(size, src.size));
      const packets = oggPackets(bytes, 2);
      if (packets.length >= 2) {
        const [ident, comments] = packets;
        if (ascii(ident, 0, 8) === 'OpusHead') {
          tags.sampleRate = u32le(ident, 12);
          if (ascii(comments, 0, 8) === 'OpusTags') vorbisComments(tags, comments, 8);
        } else if (ident[0] === 1 && ascii(ident, 1, 7) === 'vorbis') {
          tags.sampleRate = u32le(ident, 12);
          if (comments[0] === 3) vorbisComments(tags, comments, 7);
        }
        return;
      }
      if (size >= MAX_BLOCK || size >= src.size) return;
      size *= 4;
    }
  }

  // ---- MP4 --------------------------------------------------------------------------------

  // The boxes of bytes[from, to): { type, start (of the body), end }.
  function boxes(bytes, from, to) {
    const found = [];
    let at = from;
    while (at + 8 <= to) {
      let size = u32be(bytes, at);
      let head = 8;
      if (size === 1) { size = u32be(bytes, at + 12); head = 16; }
      if (size === 0) size = to - at;
      if (size < head || at + size > to) break;
      found.push({ type: ascii(bytes, at + 4, at + 8), start: at + head, end: at + size });
      at += size;
    }
    return found;
  }

  function below(bytes, box, names) {
    let level = [box];
    for (const name of names) {
      const next = [];
      for (const b of level) {
        const skip = b.type === 'meta' ? 4 : 0;
        next.push(...boxes(bytes, b.start + skip, b.end).filter((c) => c.type === name));
      }
      level = next;
    }
    return level;
  }

  function mp4Items(tags, bytes, moov) {
    for (const ilst of below(bytes, moov, ['udta', 'meta', 'ilst'])) {
      for (const item of boxes(bytes, ilst.start, ilst.end)) {
        const data = boxes(bytes, item.start, item.end).find((c) => c.type === 'data');
        if (!data || data.end - data.start < 8) continue;
        const kind = u32be(bytes, data.start) & 0xFFFFFF;
        const payload = bytes.subarray(data.start + 8, data.end);
        const text = () => utf8(payload).trim();
        const name = item.type.replace('©', '(c)');
        const set = (key) => { if (!tags[key]) tags[key] = text(); };
        if (name === '(c)nam') set('title');
        else if (name === '(c)ART' || (name === 'aART' && !tags.artist)) { tags.artist = text(); }
        else if (name === '(c)alb') set('album');
        else if (name === '(c)day') set('year');
        else if (name === '(c)gen') set('genre');
        else if (name === '(c)lyr') set('lyrics');
        else if (name === 'trkn' && payload.length >= 4 && !tags.track) tags.track = String((payload[2] << 8) | payload[3]);
        else if (name === 'covr' && !tags.picture && payload.length) {
          tags.picture = { mime: kind === 14 ? 'image/png' : 'image/jpeg', bytes: payload };
        }
      }
    }
    tags.year = (tags.year.match(/\d{4}/) || [''])[0];
  }

  // The sampling rate of the first audio sample entry (stsd) of the file.
  function mp4Rate(tags, bytes, moov) {
    for (const trak of boxes(bytes, moov.start, moov.end).filter((b) => b.type === 'trak')) {
      for (const stsd of below(bytes, trak, ['mdia', 'minf', 'stbl', 'stsd'])) {
        const entry = stsd.start + 8;
        if (entry + 36 > stsd.end) continue;
        const type = ascii(bytes, entry + 4, entry + 8);
        if (!/^(mp4a|alac|ac-3|ec-3|fLaC|Opus|sowt|twos|in24|in32|fl32)$/.test(type)) continue;
        tags.sampleRate = (bytes[entry + 32] << 8) | bytes[entry + 33];
        tags.bitDepth = type === 'alac' || type === 'fLaC' ? (bytes[entry + 27] | (bytes[entry + 26] << 8)) : 0;
        tags.lossless = type === 'alac' || type === 'fLaC';
        return;
      }
    }
  }

  // The frame rate of the first video track: its samples over its duration (stts and mdhd).
  function mp4Video(tags, bytes, moov) {
    for (const trak of boxes(bytes, moov.start, moov.end).filter((b) => b.type === 'trak')) {
      const [hdlr] = below(bytes, trak, ['mdia', 'hdlr']);
      if (!hdlr || ascii(bytes, hdlr.start + 8, hdlr.start + 12) !== 'vide') continue;
      const [mdhd] = below(bytes, trak, ['mdia', 'mdhd']);
      const [stts] = below(bytes, trak, ['mdia', 'minf', 'stbl', 'stts']);
      if (!mdhd || !stts) continue;
      const long = bytes[mdhd.start] === 1;
      const scale = u32be(bytes, mdhd.start + (long ? 20 : 12));
      const length = long ? u32be(bytes, mdhd.start + 24) * 4294967296 + u32be(bytes, mdhd.start + 28) : u32be(bytes, mdhd.start + 16);
      const entries = u32be(bytes, stts.start + 4);
      let samples = 0;
      for (let i = 0; i < entries && stts.start + 16 + i * 8 <= stts.end; i++) samples += u32be(bytes, stts.start + 8 + i * 8);
      if (scale && length && samples) tags.fps = (samples * scale) / length;
      return;
    }
  }

  async function readMp4(src, tags) {
    let at = 0;
    for (let hops = 0; hops < 64 && at + 8 <= src.size; hops++) {
      const head = await src.read(at, 16);
      let size = u32be(head, 0);
      let skip = 8;
      if (size === 1) { size = u32be(head, 12); skip = 16; }
      if (size === 0) size = src.size - at;
      if (size < skip) return;
      if (ascii(head, 4, 8) === 'moov') {
        if (size > MAX_BLOCK) return;
        const bytes = await src.read(at, size);
        const moov = { type: 'moov', start: skip, end: bytes.length };
        mp4Items(tags, bytes, moov);
        mp4Rate(tags, bytes, moov);
        mp4Video(tags, bytes, moov);
        return;
      }
      at += size;
    }
  }

  // ---- WAV --------------------------------------------------------------------------------

  async function readWav(src, tags) {
    const bytes = await src.read(0, 4096);
    let at = 12;
    while (at + 8 <= bytes.length) {
      const id = ascii(bytes, at, at + 4);
      const length = u32le(bytes, at + 4);
      if (id === 'fmt ' && at + 24 <= bytes.length) {
        tags.sampleRate = u32le(bytes, at + 12);
        tags.bitDepth = bytes[at + 22] | (bytes[at + 23] << 8);
        tags.lossless = true;
        return;
      }
      at += 8 + length + (length & 1);
    }
  }

  // ---- The file ---------------------------------------------------------------------------

  async function readTags(src, ext) {
    const tags = emptyTags();
    try {
      const magic = await src.read(0, 12);
      const kind = ascii(magic, 0, 3) === 'ID3' ? 'id3'
        : ascii(magic, 0, 4) === 'fLaC' ? 'flac'
        : ascii(magic, 0, 4) === 'OggS' ? 'ogg'
        : ascii(magic, 0, 4) === 'RIFF' && ascii(magic, 8, 12) === 'WAVE' ? 'wav'
        : ascii(magic, 4, 8) === 'ftyp' ? 'mp4'
        : /^(mp3|mp2)$/i.test(ext) ? 'id3' : '';
      if (kind === 'id3') await readId3(src, tags);
      else if (kind === 'flac') await readFlac(src, tags);
      else if (kind === 'ogg') await readOgg(src, tags);
      else if (kind === 'mp4') await readMp4(src, tags);
      else if (kind === 'wav') await readWav(src, tags);
    } catch (e) {
      MP.log('tags: ' + (e && e.message));
    }
    return tags;
  }

  MP.readTags = readTags;
})(window.MP = window.MP || {});
