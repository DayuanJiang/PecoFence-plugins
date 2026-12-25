// The source of the files (a folder, or a playlist found in it), the Playlist tab and the Radios tab.
(function (MP) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const S = MP.state;
  // The marks before a row, as in the script fence: playing, selected, the others.
  const MARK = { playing: '▶', selected: '●', other: '○' };

  function element(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // ---- The source: a folder, or a playlist of it ------------------------------------------

  let scanTicket = 0;
  let selected = -1;
  let filterText = '';
  let rows = new Map();       // track index -> its row
  let marked = -1;

  async function openFolder(path) {
    const mine = ++scanTicket;
    selected = -1;
    S.source = { type: 'folder', path, folder: path };
    renderSource();
    $('listInfo').textContent = MP.t('scanning');
    $('list').textContent = '';
    try {
      const found = await MP.scanFolder(path, (n) => {
        if (mine === scanTicket) $('listInfo').textContent = MP.t('scanning') + ' ' + n;
      }, () => mine !== scanTicket);
      if (mine !== scanTicket) return;
      MP.player.setLibrary(found.tracks, found.playlists);
      MP.save();
    } catch (e) {
      if (mine !== scanTicket) return;
      MP.log('folder: ' + (e && e.message));
      MP.player.setLibrary([], []);
      $('listInfo').textContent = MP.t('folderGone');
      return;
    }
    renderList();
  }

  async function openPlaylist(entry) {
    const mine = ++scanTicket;
    selected = -1;
    const folder = (S.source && S.source.folder) || MP.folderOf(entry.path);
    S.source = { type: 'playlist', path: entry.path, folder };
    renderSource();
    try {
      const paths = await MP.readPlaylist(entry.path);
      if (mine !== scanTicket) return;
      MP.player.setLibrary(paths.map((p) => MP.makeTrack(p, 0)), null);
      MP.save();
    } catch (e) {
      MP.log('playlist: ' + (e && e.message));
    }
    renderList();
  }

  async function browse() {
    let path = null;
    try { path = await pf.folder.pick(); } catch (e) { MP.log('pick: ' + (e && e.message)); }
    if (path) await openFolder(path);
  }

  // "Open playlist...": Windows' file dialog, opened by PecoFence (`pf.folder.pickFile`): it gives
  // the playlist's place, and the folder that holds the playlist becomes a folder the plugin may
  // read, so the files the playlist names are found and played with no second question. When
  // the playlist is not in the folder open now, that folder becomes the source.
  async function pickPlaylist() {
    let path = null;
    try { path = await pf.folder.pickFile(MP.playlistKinds); } catch (e) { MP.log('pickFile: ' + (e && e.message)); }
    if (!path) return;
    const root = (S.source && S.source.folder) || '';
    if (!root || !path.toLowerCase().startsWith(root.toLowerCase() + '\\')) await openFolder(MP.folderOf(path));
    await openPlaylist({ path, name: MP.baseName(path) });
  }

  // At the start: the folder or playlist of last time, read again.
  MP.reopen = async function () {
    const source = S.source;
    if (!source || !source.path) { renderList(); return; }
    const root = source.type === 'folder' ? source.path : source.folder;
    if (!root) { renderList(); return; }
    await openFolder(root);
    if (source.type === 'playlist') {
      const entry = S.playlists.find((p) => p.path.toLowerCase() === source.path.toLowerCase());
      // A playlist that is not in the scanned folder's own tree is opened by its place.
      await openPlaylist(entry || { path: source.path, name: MP.baseName(source.path) });
    }
  };

  // The line of the source on the Playback tab: its icon and its path.
  function renderSource() {
    const source = S.source;
    $('srcIcon').textContent = source && source.type !== 'folder' ? '\u{1F4C2}' : '\u{1F4C1}';
    $('srcPath').textContent = source ? source.path : '';
    $('source').classList.toggle('hidden', !source);
  }

  function renderChips() {
    const box = $('playlists');
    box.textContent = '';
    if (!S.playlists.length) return;
    const folder = element('button', 'chip' + (S.source && S.source.type === 'folder' ? ' on' : ''), MP.t('allFiles'));
    folder.addEventListener('click', () => openFolder((S.source && S.source.folder) || ''));
    box.append(folder);
    for (const entry of S.playlists.slice(0, 60)) {
      const on = S.source && S.source.type === 'playlist' && S.source.path.toLowerCase() === entry.path.toLowerCase();
      const chip = element('button', 'chip' + (on ? ' on' : ''), entry.name);
      chip.title = MP.t('playlists');
      chip.addEventListener('click', () => openPlaylist(entry));
      box.append(chip);
    }
  }

  // ---- The Playlist tab -------------------------------------------------------------------

  const markOf = (index) => (index === MP.player.playingIndex() ? MARK.playing : index === selected ? MARK.selected : MARK.other);

  function renderList() {
    renderSource();
    renderChips();
    const list = $('list');
    list.textContent = '';
    rows = new Map();
    const wanted = filterText.trim().toLowerCase();
    const frag = document.createDocumentFragment();
    let shown = 0;
    S.tracks.forEach((track, index) => {
      if (wanted && !track.name.toLowerCase().includes(wanted)) return;
      shown++;
      const row = element('div', 'item' + (index === selected ? ' sel' : ''));
      row.append(mark(markOf(index)));
      row.append(element('span', 'name', `${index + 1}. ${track.name}`));
      row.addEventListener('click', () => select(index));
      row.addEventListener('dblclick', () => { MP.playTrack(index); MP.showTab('play'); });
      rows.set(index, row);
      frag.append(row);
    });
    list.append(frag);
    marked = MP.player.playingIndex();
    $('listInfo').textContent = S.tracks.length
      ? MP.t('files', wanted ? `${shown}/${S.tracks.length}` : S.tracks.length)
      : MP.t('noSongs');
  }

  // The mark of a row; the one of what plays is blue.
  function mark(char) {
    return element('span', 'mark' + (char === MARK.playing ? ' now' : ''), char);
  }

  function setMark(index) {
    const row = rows.get(index);
    if (row) row.querySelector('.mark').replaceWith(mark(markOf(index)));
  }

  function select(index) {
    const before = selected;
    selected = index;
    if (rows.has(before)) rows.get(before).classList.remove('sel');
    if (rows.has(index)) rows.get(index).classList.add('sel');
    setMark(before);
    setMark(index);
  }

  // The blue mark follows the file that plays.
  function refreshMarks() {
    const now = MP.player.playingIndex();
    if (now === marked) return;
    const before = marked;
    marked = now;
    setMark(before);
    setMark(now);
  }

  // The tab shows the file that plays (or is selected) when it opens.
  function showCurrent() {
    const row = rows.get(MP.player.playingIndex()) || rows.get(selected);
    if (row) row.scrollIntoView({ block: 'center' });
  }

  // ---- Radios -----------------------------------------------------------------------------

  const R = { view: 'start', source: '', items: [], label: '', selected: -1, busy: false, error: false, last: null };
  // The button of each list; the one of the list shown is drawn pressed in.
  const SOURCES = { top: 'rPopular', countries: 'rCountries', country: 'rCountries', genres: 'rGenres', genre: 'rGenres', favorites: 'rFavorites' };

  const favoriteAt = (station) => S.favorites.findIndex((f) => f.uuid ? f.uuid === station.uuid : f.url === station.url);

  function toggleFavorite(station) {
    const at = favoriteAt(station);
    if (at >= 0) S.favorites.splice(at, 1);
    else if (S.favorites.length < 200) S.favorites.unshift(station);
    MP.save();
    if (R.view === 'favorites') showFavorites(); else renderRadios();
  }

  async function load(label, request, view, source) {
    R.busy = true;
    R.error = false;
    R.last = { label, request, view, source };
    renderRadios();
    try {
      const items = await request();
      R.items = items;
      R.view = view;
      R.source = source;
      R.label = label;
      R.selected = -1;
    } catch (e) {
      MP.log('radio: ' + (e && e.message));
      R.error = true;
    }
    R.busy = false;
    renderRadios();
  }

  function showFavorites() {
    R.view = 'favorites';
    R.source = 'favorites';
    R.items = S.favorites.slice();
    R.label = MP.t('radioFavorites');
    R.selected = -1;
    R.error = false;
    renderRadios();
  }

  function startSearch() {
    const name = $('rQuery').value.trim();
    if (name) load(MP.t('radioSearchLabel', name), () => MP.radio.search(name), 'stations', 'search');
  }

  function renderRadios() {
    const list = $('rList');
    const top = list.scrollTop;
    list.textContent = '';
    for (const id of new Set(Object.values(SOURCES))) $(id).classList.toggle('on', SOURCES[R.source] === id);
    $('rSearch').classList.toggle('on', R.source === 'search');
    $('rLabel').textContent = R.view === 'start' ? '' : '\u{1F4FB} ' + R.label;
    const message = $('rMessage');
    message.onclick = null;
    message.classList.remove('link');
    message.textContent = '';
    if (R.busy) { message.textContent = MP.t('radioConnecting'); return; }
    if (R.error) {
      message.textContent = MP.t('radioError');
      message.classList.add('link');
      message.onclick = () => R.last && load(R.last.label, R.last.request, R.last.view, R.last.source);
    }
    if (R.view === 'start') { list.append(element('div', 'message', MP.t('radioStart'))); return; }
    if (!R.items.length) {
      list.append(element('div', 'message', R.view === 'favorites' ? MP.t('radioNoFavorites') : MP.t('radioNone')));
      return;
    }
    const playing = MP.player.playingStation();
    const frag = document.createDocumentFragment();
    R.items.forEach((item, index) => {
      const row = element('div', 'item' + (index === R.selected ? ' sel' : ''));
      if (R.view === 'countries' || R.view === 'genres') {
        // A country or a genre, with the number of its radios.
        row.append(element('span', 'mark', R.view === 'countries' ? '\u{1F30D}' : '\u{1F3F7}'));
        row.append(element('span', 'name', `${item.name} (${item.count})`));
        row.addEventListener('click', () => {
          const label = MP.t(R.view === 'countries' ? 'radioCountryLabel' : 'radioGenreLabel', item.name);
          const countries = R.view === 'countries';
          load(label, () => (countries ? MP.radio.byCountry(item.value) : MP.radio.byGenre(item.value)), 'stations', countries ? 'country' : 'genre');
        });
      } else {
        const on = playing && (playing.uuid ? playing.uuid === item.uuid : playing.url === item.url);
        const detail = [item.countryCode, item.bitrate ? item.bitrate + ' kbps' : ''].filter(Boolean).join(', ');
        row.append(mark(on ? MARK.playing : index === R.selected ? MARK.selected : MARK.other));
        row.append(element('span', 'name', `${index + 1}. ${item.name}${detail ? `  (${detail})` : ''}`));
        // A selected radio can be played, added to the favorites or taken out of them.
        const go = element('span', 'go');
        const play = element('button', 'text', MP.t('play'));
        const star = element('button', 'text' + (favoriteAt(item) >= 0 ? ' on' : ''),
          '⭐ ' + (favoriteAt(item) >= 0 ? MP.t('radioFavRemove') : MP.t('radioFavAdd')));
        play.addEventListener('click', (e) => { e.stopPropagation(); playRadio(index); });
        star.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(item); });
        go.append(play, star);
        row.append(go);
        row.addEventListener('click', () => { R.selected = index; renderRadios(); });
        row.addEventListener('dblclick', () => playRadio(index));
      }
      frag.append(row);
    });
    list.append(frag);
    list.scrollTop = top;
  }

  function playRadio(index) {
    MP.playStation(R.items[index], R.items.slice(), index);
    MP.showTab('play');
  }

  // ---- The tabs ---------------------------------------------------------------------------

  MP.lists = {
    setup() {
      $('bBrowse').addEventListener('click', browse);
      $('bBrowsePlay').addEventListener('click', browse);
      $('bOpenList').addEventListener('click', pickPlaylist);
      $('filter').placeholder = MP.t('filter');
      $('filter').addEventListener('input', () => { filterText = $('filter').value; renderList(); });
      $('rQuery').placeholder = MP.t('radioSearchPrompt');
      $('rQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') startSearch(); });
      $('rSearch').addEventListener('click', startSearch);
      $('rPopular').addEventListener('click', () => load(MP.t('radioPopular'), () => MP.radio.popular(), 'stations', 'top'));
      $('rCountries').addEventListener('click', () => load(MP.t('radioCountries'), () => MP.radio.countries(), 'countries', 'countries'));
      $('rGenres').addEventListener('click', () => load(MP.t('radioGenres'), () => MP.radio.genres(), 'genres', 'genres'));
      $('rFavorites').addEventListener('click', showFavorites);
      MP.onChange(() => { refreshMarks(); if (R.view === 'stations' || R.view === 'favorites') renderRadios(); });
      renderRadios();
    },
    renderList,
    showCurrent,
  };
})(window.MP = window.MP || {});
