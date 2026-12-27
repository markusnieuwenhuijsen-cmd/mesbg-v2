/* Survivors of Lake-town: sculpted GLB files in models/lake-town/ (TTS-derived; sources and rights in models/lake-town/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/lake-town/' + f + '.glb', close: 'models/lake-town/' + f + '.glb' });
  FigFiles.add({
    militia_captain: { hero: one('militia_captain_70103100') },
    percy: { hero: one('percy_e1680083') },
    hilda: { hero: one('hilda_0cab6912') },
    lake_militia: { archer: one('militia_bow_9f8b8572'), spear: one('militia_spear_2c1af3d7'), sword: one('militia_shield_7e8bc632') },
    bard: { mounted: one('bard_horse_13beb217') },   // on foot he has the sculpt of js/figs/lake-town.js
    gandalf_grey: { mounted: one('gandalf_grey_horse_dbc18b83') }
  });
})();
