/* War Table – the Back button of the browser, a phone or the Android app goes one screen back instead of out of the game.
   `path` is the way from the main menu to the open screen. The browser's history gets one entry for each step of it, always at
   the same address. Going back does what the Back or Menu button on that screen does, so there is one way of leaving a screen. */
(() => {
  const $ = id => document.getElementById(id), HOME = 'scrMenu';
  let path = [HOME], pos = 0, moving = 0;   // pos: the step of the path where the browser's history stands; moving: it is on its way there
  const stepOf = s => s && typeof s.wtStep === 'number' ? s.wtStep : 0;
  /* brings the browser's history in line with the path. history.go() answers later (popstate), so nothing else is done until then */
  function align() {
    if (moving) return;
    const want = path.length - 1;
    try {
      while (pos < want) { history.pushState({ wtStep: pos + 1 }, ''); pos++; }
      if (pos > want) { moving = setTimeout(() => { moving = 0; }, 1000); history.go(want - pos); }
    } catch (e) { }   // a page without a history of its own: the buttons on the screen still work
  }
  /* the screen that opens; a battle ('table') is reached from the menu, or from the lessons */
  function at(id) {
    if (id === 'table') path = path.includes('scrLearn') ? [HOME, 'scrLearn', id] : [HOME, id];
    else { const i = path.indexOf(id); if (i >= 0) path.length = i + 1; else { if (path.at(-1) === 'table') path.pop(); path.push(id); } }
    align();
  }
  /* what Back does on the open screen */
  function goBack() {
    if (path.at(-1) === 'table') {
      if (!$('trainBar').hidden) return $('trainStop').click();
      if (!$('logView').hidden) return $('lvClose').click();
      if (!$('viewMenu').hidden) { $('viewMenu').hidden = true; return $('tView').setAttribute('aria-expanded', 'false'); }
      if (window.WTLEARN && WTLEARN.at) return WTLEARN.leave();
      if (!$('hud').hidden) return $('hMenu').click();
    } else { const b = document.querySelector('.screen:not([hidden]) .back'); if (b) return b.click(); }
    showScreen(HOME);
  }
  addEventListener('popstate', e => {
    const was = pos; pos = stepOf(e.state);
    if (moving) { clearTimeout(moving); moving = 0; }
    else if (pos < was && path.length > 1) goBack();
    align();
  });
  pos = stepOf(history.state);   // after a refresh the history may stand further on, while the page shows the menu
  align();
  window.WTBACK = { at, press() { if (path.length < 2) return false; goBack(); return true; }, get path() { return path.slice(); } };
})();
