/* The Beornings: Beorn and Grimbeorn change between Man and Bear (Skin-changer: the unit key changes to *_bear),
   so each form has its own file; the Beorning Warriors have an axe (sword kind) or a great bow (archer kind). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    beorn: { hero: one('beorn') },
    beorn_bear: { hero: one('beorn_bear') },
    grimbeorn: { hero: one('grimbeorn') },
    grimbeorn_bear: { hero: one('grimbeorn_bear') },
    beorning: { sword: one('beorning'), archer: one('beorning_gbow') }
  });
})();
