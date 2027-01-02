// Lyrics and subtitles: a .lrc (lines with times, words with times in the enhanced format), a .srt
// or .vtt (cues), a text without times (spread over the song). One shape for all:
//   { synced, timed, lines: [{ t, text, chunks: [{ t, s }] | null }] }
(function (MP) {
  'use strict';

  const CJK_WORD = /[぀-ヿ㐀-鿿가-힯]/;

  // The pieces of a line a word at a time (a Chinese, Japanese or Korean line, a character at a
  // time), each starting where the share of the line's time it takes begins.
  function chunks(text, t0, span) {
    const pieces = !/\s/.test(text) && CJK_WORD.test(text) ? Array.from(text) : text.match(/\S+\s*|\s+/g) || [];
    const weight = (p) => Math.max(1, p.trim().length);
    const total = pieces.reduce((n, p) => n + weight(p), 0);
    let before = 0;
    return pieces.map((s) => {
      const piece = { t: t0 + (span * before) / Math.max(1, total), s };
      before += weight(s);
      return piece;
    });
  }

  // How long a line of `characters` characters takes to sing at most: an instrumental part after
  // it must not stretch the last word over the whole gap.
  const singSpan = (characters, gap) => Math.max(0.5, Math.min(gap, 0.5 + 0.18 * characters));

  const seconds = (minutes, rest) => Number(minutes) * 60 + Number(String(rest).replace(':', '.'));

  // Lyrics of a text, .lrc style: "[mm:ss.xx]words", "[offset:ms]", and "<mm:ss.xx>" before the
  // words of the enhanced format. A text without any time stamp has lines without times.
  MP.parseLyrics = function (text) {
    let offset = 0;
    const found = [];
    const plain = [];
    let n = 0;
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      const shift = /^\[offset:\s*([+-]?\d+)\s*\]$/i.exec(line);
      if (shift) { offset = Number(shift[1]) / 1000; continue; }
      if (/^\[[A-Za-z]+:[^\]]*\]$/.test(line)) continue;
      const stamp = /^((?:\[\d+:\d+(?:[.:]\d+)?\])+)(.*)$/.exec(line);
      if (stamp) {
        const body = stamp[2];
        const parts = body.split(/<(\d+):(\d+(?:[.:]\d+)?)>/);
        const times = [...stamp[1].matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
        for (const time of times) {
          const t = Math.max(0, seconds(time[1], time[2]) - offset);
          const entry = { t, i: n++, text: '', chunks: null };
          if (parts.length >= 3) {
            const list = [];
            if (parts[0].trim()) list.push({ t, s: parts[0] });
            for (let k = 1; k + 2 < parts.length; k += 3) {
              list.push({ t: Math.max(0, seconds(parts[k], parts[k + 1]) - offset), s: parts[k + 2] });
            }
            entry.chunks = list;
            entry.text = list.map((c) => c.s).join('').trim();
          } else {
            entry.text = body.trim();
          }
          found.push(entry);
        }
      } else if (line) {
        plain.push(line);
      }
    }
    if (found.length) {
      found.sort((a, b) => a.t - b.t || a.i - b.i);
      found.forEach((e, k) => {
        if (!e.chunks) {
          const gap = k + 1 < found.length ? found[k + 1].t - e.t : 8;
          e.chunks = chunks(e.text, e.t, singSpan(e.text.length, gap));
        }
      });
      return { synced: true, timed: true, lines: found };
    }
    return { synced: false, timed: false, lines: plain.map((text) => ({ t: 0, text, chunks: null })) };
  };

  // Gives the lines of lyrics without times their time: spread over the song (the first and last
  // few percent are left free for the intro and the end), longer lines taking longer.
  MP.spreadLyrics = function (lyrics, duration) {
    if (lyrics.timed || !(duration > 0)) return;
    const weights = lyrics.lines.map((l) => Math.max(1, l.text.length) + 8);
    const total = weights.reduce((a, b) => a + b, 0);
    const from = duration * 0.06;
    const room = duration * 0.88;
    let before = 0;
    lyrics.lines.forEach((line, k) => {
      line.t = from + (room * before) / total;
      before += weights[k];
      const gap = (room * weights[k]) / total;
      line.chunks = chunks(line.text, line.t, singSpan(line.text.length, gap));
    });
    lyrics.timed = true;
  };

  // Subtitles (.srt, .vtt) as a .lrc: "[mm:ss.xx]text" at the start of each cue, its lines joined,
  // its tags (<i>, {\an8}) left out.
  MP.subtitlesToLrc = function (text) {
    const out = [];
    for (const block of text.replace(/^﻿/, '').trim().split(/\r?\n[ \t]*\r?\n/)) {
      const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const at = lines.findIndex((l) => l.includes('-->'));
      if (at < 0) continue;
      const m = /(?:(\d+):)?(\d+):(\d+)[,.](\d+)\s*-->/.exec(lines[at]);
      if (!m) continue;
      const t = Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number('0.' + m[4]);
      const words = lines.slice(at + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '').trim();
      if (!words) continue;
      const minutes = String(Math.floor(t / 60)).padStart(2, '0');
      out.push(`[${minutes}:${(t % 60).toFixed(2).padStart(5, '0')}]${words}`);
    }
    return out.join('\n');
  };

  // The index of the line being sung at `t` (the last one that began), or -1 before the first.
  MP.lineAt = function (lyrics, t) {
    const lines = lyrics.lines;
    let low = 0;
    let high = lines.length - 1;
    let found = -1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (lines[mid].t <= t) { found = mid; low = mid + 1; } else high = mid - 1;
    }
    return found;
  };

  // The index of the word being sung in a line at `t`, or -1.
  MP.chunkAt = function (line, t) {
    if (!line.chunks) return -1;
    let found = -1;
    for (let k = 0; k < line.chunks.length; k++) if (line.chunks[k].t <= t) found = k;
    return found;
  };
})(window.MP = window.MP || {});
