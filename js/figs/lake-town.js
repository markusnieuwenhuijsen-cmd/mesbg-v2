/* The people of Lake-town: sculpted GLB files in models/lake-town/ (TTS-derived; sources and rights in models/lake-town/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/lake-town/' + f + '.glb', close: 'models/lake-town/' + f + '.glb' });
  FigFiles.add({
    bard: { hero: one('bard') }, bain: { hero: one('bain') }, sigrid: { hero: one('sigrid') }, tilda: { hero: one('tilda') }, alfrid: { hero: one('alfrid') },
    master_laketown: { hero: one('master') }, braga: { hero: one('braga') }, guard_captain: { hero: one('guard_captain') },
    laketown_guard: { sword: one('guard'), spear: one('guard_spear'), archer: one('guard_bow') }
  });
})();
