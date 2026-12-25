/* The Fellowship: sculpted GLB files in models/fellowship/ (TTS-derived; sources and rights in models/fellowship/SOURCES.md). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    aragorn_strider: { sword: one('fellowship/aragorn_strider_sword_83de229d'), archer: one('fellowship/aragorn_strider_archer_64ff0e00'), mounted: one('fellowship/aragorn_strider_mounted_198f34da') },
    boromir: { hero: one('fellowship/boromir_hero_fb1e14eff9fc27f3'), mounted: one('fellowship/boromir_mounted_cf4f2d791127abf6') },
    frodo: { hero: one('fellowship/frodo_hero_ef29557165910a6e') },
    sam: { hero: one('fellowship/sam_hero_589af4276029e2f5') },
    bill: { hero: one('fellowship/bill_hero_4a2c18c5adcce26e') },
    // Men of the West units also in The Fellowship: the same files as in models/motw/ (same unit, same sculpt)
    gimli: { hero: one('motw/gimli') },
    legolas: { hero: one('motw/legolas'), mounted: one('motw/legolas_horse'),
      mountedGimli: one('fellowship/legolas_gimli_mounted_68b689e2'), pick: m => m.pass && m.mount && m.mount.alive ? 'mountedGimli' : null },   // Gimli rides along as a Passenger
    gandalf_grey: { hero: one('fellowship/gandalf_grey_hero_0972dd74183929b4') },
    merry_fp: { hero: one('fellowship/merry_fp_hero_4b7e7a1a563dae16') },
    pippin_fp: { hero: one('fellowship/pippin_fp_hero_0671c3ee747908f8') },
  });
})();
