// Free internet radios from Radio Browser (radio-browser.info), an open directory that
// needs no key and no payment. No paid or licensed directory is used. Nothing is asked until the
// user clicks a button of the Radios tab. The User-Agent PecoFence puts on the plugin's requests
// names the application and its version, as the directory asks. The list of its servers is read
// once from all.api.radio-browser.info; only the servers of the directory's own domain that the
// manifest names are used (one that is down is skipped). The streams are played straight from the
// radios' own servers (permission `streams`).
(function (MP) {
  'use strict';

  const SERVERS_URL = 'https://all.api.radio-browser.info/json/servers';
  // The servers the manifest declares in `network`.
  const KNOWN = [
    'https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info',
    'https://fi1.api.radio-browser.info', 'https://at1.api.radio-browser.info',
  ];
  const CODECS = ['MP3', 'AAC', 'AAC+'];
  const LIMIT = 100;
  const LIST = `/json/stations/search?hidebroken=true&order=clickcount&reverse=true&limit=${LIMIT}`;

  let servers = null;
  let server = '';

  async function serverList() {
    if (servers) return servers;
    let names = [];
    try {
      const answer = await pf.http.get(SERVERS_URL, { headers: { Accept: 'application/json' } });
      if (answer.status === 200) {
        const listed = JSON.parse(answer.body).map((s) => 'https://' + String(s.name || '').toLowerCase());
        names = listed.filter((n) => KNOWN.includes(n));
      }
    } catch (e) { names = []; }
    names = [...new Set(names)].sort(() => Math.random() - 0.5);
    servers = names.length ? names : [KNOWN[0]];
    return servers;
  }

  // The answer (parsed) of a path, from the server that answered last or the next ones; rejects
  // when no server answers.
  async function ask(path) {
    const list = await serverList();
    const order = server && list.includes(server) ? [server, ...list.filter((s) => s !== server)] : list;
    let failure = 'no server answered';
    for (const name of order.slice(0, 3)) {
      try {
        const answer = await pf.http.get(name + path, { headers: { Accept: 'application/json' } });
        if (answer.status === 200) {
          server = name;
          return JSON.parse(answer.body);
        }
        failure = `status ${answer.status}`;
      } catch (e) {
        failure = (e && e.message) || failure;
      }
    }
    server = '';
    throw new Error(failure);
  }

  // The radios the player can play: an http(s) address, MP3 or AAC, not an HLS playlist, found alive.
  // PecoFence 0.5.6 refuses at once a stream whose address is this computer or the local network
  // (localhost, a name without a dot or under .local, a private IP address): the list leaves it out.
  function isLocalAddress(url) {
    let host;
    try { host = new URL(url).hostname.toLowerCase().replace(/^\[|\]$/g, ''); } catch (e) { return true; }
    if (host === 'localhost' || host.endsWith('.local') || !host.includes('.') && !host.includes(':')) return true;
    if (host.includes(':')) return host === '::1' || /^f[cd]/.test(host) || /^fe[89ab]/.test(host);
    const ip = host.match(/^(\d+)\.(\d+)\.\d+\.\d+$/);
    if (!ip) return false;
    const a = Number(ip[1]), b = Number(ip[2]);
    return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127) || a === 0;
  }

  function stations(data) {
    const found = [];
    for (const s of data) {
      const url = String(s.url_resolved || s.url || '').trim();
      const codec = String(s.codec || '').trim().toUpperCase();
      const name = String(s.name || '').trim();
      if (!name || !/^https?:\/\//i.test(url) || !CODECS.includes(codec) || isLocalAddress(url)) continue;
      if (Number(s.hls) !== 0 || Number(s.lastcheckok) !== 1) continue;
      found.push({
        uuid: String(s.stationuuid || ''), name, url, country: String(s.country || ''),
        countryCode: String(s.countrycode || ''), codec, bitrate: Number(s.bitrate) || 0,
      });
    }
    return found;
  }

  // The countries (value: the two-letter code) or the genres (value: the tag) of an answer.
  function items(data, kind) {
    const found = [];
    for (const d of data) {
      const name = String(d.name || '').trim();
      const count = Number(d.stationcount) || 0;
      if (!name || name.length > 60 || count <= 0) continue;
      if (kind === 'countries') {
        const code = String(d.iso_3166_1 || '');
        if (/^[A-Za-z]{2}$/.test(code)) found.push({ name, value: code.toUpperCase(), count });
      } else {
        found.push({ name, value: name, count });
      }
    }
    return found;
  }

  const radio = {
    popular: async () => stations(await ask(LIST)),
    countries: async () => items(await ask('/json/countries?hidebroken=true&order=stationcount&reverse=true'), 'countries'),
    genres: async () => items(await ask('/json/tags?hidebroken=true&order=stationcount&reverse=true&limit=200'), 'genres'),
    byCountry: async (code) => stations(await ask(`${LIST}&countrycode=${encodeURIComponent(code)}`)),
    byGenre: async (tag) => stations(await ask(`${LIST}&tag=${encodeURIComponent(tag)}&tagExact=true`)),
    search: async (name) => stations(await ask(`${LIST}&name=${encodeURIComponent(name.trim().slice(0, 100))}`)),
    // Tells the directory one more person listens to a radio (it ranks the radios by it). Off
    // unless the user turns `countListens` on: the directory then sees this computer's address.
    count: async (uuid) => {
      if (!/^[0-9a-fA-F-]+$/.test(uuid) || !server) return;
      try { await pf.http.get(`${server}/json/url/${uuid}`, { headers: { Accept: 'application/json' } }); } catch (e) { /* not counted */ }
    },
  };
  MP.radio = radio;
})(window.MP = window.MP || {});
