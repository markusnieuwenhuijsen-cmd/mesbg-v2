/* The Iron Hills: sculpted GLB files in models/dwarves/ (TTS-derived; sources and rights in models/dwarves/SOURCES.md). The units that other Dwarf lists
   use too are in dwarves.js. See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/dwarves/' + f + '.glb', close: 'models/dwarves/' + f + '.glb' });
  FigFiles.add({
    murin: { hero: one('murin') },
    drar: { hero: one('drar') },
    // the Chariot's crew is part of its sculpt, with or without a Captain. Its base is drawn as the real oval, 170x105 mm
    iron_hills_chariot: { hero: one('ih_chariot') },
    iron_hills_captain_chariot: { hero: one('ih_chariot') },
    iron_hills_ballista: { hero: one('ih_siege_veteran') },
    ih_ballista: { hero: one('ih_ballista') },
    ih_siege_crew: { hero: one('ih_crew') }
  });
})();
