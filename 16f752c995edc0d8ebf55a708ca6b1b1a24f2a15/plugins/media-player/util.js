// Small helpers shared by the player's files: the texts, times, and the page's own log.
(function (MP) {
  'use strict';

  // Errors go to the console, never into the fence (at most 50 lines a run).
  let logged = 0;
  MP.log = function (message) {
    if (logged++ < 50) console.warn('media-player: ' + message);
  };

  // A text of the display language (`pf.lang`), else English; {0}, {1} stand for the arguments.
  MP.t = function (key, ...args) {
    const all = MP.strings;
    const text = (all[MP.lang] && all[MP.lang][key]) || all.en[key] || key;
    return text.replace(/\{(\d)\}/g, (_, n) => (args[n] === undefined ? '' : args[n]));
  };

  // 83.4 -> "1:23", 3700 -> "1:01:40"
  MP.formatTime = function (seconds) {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    const s = Math.floor(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  };

  MP.clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  // The extension of a file name, in small letters, without the dot.
  MP.extension = (name) => (name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '');

  // The name of a path without its folder and its extension; the folder of a path.
  MP.baseName = function (path) {
    const name = path.slice(Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')) + 1);
    return name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name;
  };
  MP.folderOf = (path) => path.slice(0, Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')));

  // Text of bytes: UTF-8 when it is valid, else Windows-1252 (the .lrc and .srt of older files).
  MP.decodeText = function (bytes) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, '');
    } catch (e) {
      return new TextDecoder('windows-1252').decode(bytes);
    }
  };
})(window.MP = window.MP || {});
