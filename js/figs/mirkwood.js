/* Legolas, Prince of Mirkwood, and Tauriel in models/mirkwood/ (TTS-derived; sources and rights in models/mirkwood/SOURCES.md). Legolas holds Orcrist for as
   long as he carries it, and his bow once he has thrown it to Thorin. Bilbo, Master Burglar, has the sculpt of the Bilbo of Thorin's Company. See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' }), mw = f => one('mirkwood/' + f);
  FigFiles.add({
    legolas_mw: { hero: { far: 'models/motw/legolas.glb', close: 'models/motw/legolas.glb' }, orcrist: mw('legolas_mw_orcrist_2a81ce5c'), pick: m => m.gear && m.gear.orcrist ? 'orcrist' : null },
    tauriel: { hero: mw('tauriel_e2538d69') },
    bilbo_mb: { hero: one('thorins-company/bilbo_tc_dace4d65') }
  });
})();
