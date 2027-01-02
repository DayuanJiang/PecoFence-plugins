// Start-up: the texts and the theme, the tabs, PecoFence's events (`show`, `hide`, `theme`, `lang`,
// `settings`), and the folder or playlist of last time.
(function (MP) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const TABS = ['play', 'list', 'radio'];
  const PANES = { play: 'panePlay', list: 'paneList', radio: 'paneRadio' };
  const BUTTONS = { play: 'tabPlay', list: 'tabList', radio: 'tabRadio' };

  // True while the fence is shown: nothing is drawn while it is hidden (the sound goes on).
  MP.visible = true;

  MP.showTab = function (tab) {
    if (!TABS.includes(tab)) tab = 'play';
    MP.state.tab = tab;
    for (const name of TABS) {
      $(PANES[name]).classList.toggle('hidden', name !== tab);
      $(BUTTONS[name]).classList.toggle('on', name === tab);
    }
    if (tab === 'play') MP.player.render();
    if (tab === 'list') MP.lists.showCurrent();
    MP.save();
  };

  function applyTexts() {
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = MP.t(e.dataset.t);
    for (const e of document.querySelectorAll('[data-title]')) e.title = MP.t(e.dataset.title);
    $('filter').placeholder = MP.t('filter');
    $('rQuery').placeholder = MP.t('radioSearchPrompt');
    $('onlineLyrics').parentElement.title = MP.t('onlineTip');
    $('onlineSubs').parentElement.title = MP.t('onlineSubsTip');
    $('speedValue').title = MP.t('speedTip');
    $('bSlower').title = MP.t('speedSlower');
    $('bFaster').title = MP.t('speedFaster');
    $('bEarlier').title = MP.t('syncEarlier');
    $('bLater').title = MP.t('syncLater');
    $('syncValue').title = MP.t('syncReset');
    document.documentElement.lang = MP.lang;
  }

  function applyTheme() {
    document.documentElement.dataset.theme = pf.theme === 'light' ? 'light' : 'dark';
  }

  async function start() {
    MP.lang = pf.lang;
    applyTheme();
    applyTexts();
    await MP.load();
    for (const name of TABS) $(BUTTONS[name]).addEventListener('click', () => MP.showTab(name));
    MP.player.setup();
    MP.lists.setup();
    MP.showTab(MP.state.tab);
    MP.player.render();
    MP.player.renderLyrics();

    pf.on('theme', applyTheme);
    pf.on('lang', () => { MP.lang = pf.lang; applyTexts(); MP.player.render(); MP.player.renderLyrics(); MP.lists.renderList(); });
    pf.on('settings', () => { MP.player.render(); MP.player.updateSubsStatus(); });
    pf.on('hide', () => { MP.visible = false; });
    pf.on('show', () => { MP.visible = true; MP.player.render(); });

    await MP.reopen();
  }

  start().catch((e) => MP.log('start: ' + (e && e.message)));
})(window.MP = window.MP || {});
