/* Dwarf units that several lists share: sculpted GLB files in models/dwarves/ (TTS-derived; sources and rights in models/dwarves/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/dwarves/' + f + '.glb', close: 'models/dwarves/' + f + '.glb' });
  FigFiles.add({
    dwarf_king: { hero: one('dwarf_king') }
  });
})();
