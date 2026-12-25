/* Lothlórien (and Galadhrim) sculpted figures: the units of the Lothlórien and Galadhrim lists. See figmodel.js. */
(function () {
  const { SETS } = window.FigFiles;
  // the Galadhrim Warrior with a banner: the project owner's own model, which carries its own banner (no banner is added in code)
  const gal_w = Object.assign({}, SETS, { banner: { far: 'models/gal_banner_far_512.glb', close: 'models/gal_banner_close_1k.glb' }, own: ['horn'] });
  FigFiles.add({
    gal_w,
    // the Lothlorien Warrior: its bow (archer) or its Wood Elf spear (spear); a bow is shown first, as on every Elf
    lor_w: { archer: { far: 'models/lor_archer_far_512.glb', close: 'models/lor_archer_close_1k.glb' },
             spear: { far: 'models/lor_spear_far_512.glb', close: 'models/lor_spear_close_1k.glb' },
             sword: { far: 'models/lor_sword_far_512.glb', close: 'models/lor_sword_close_1k.glb' },
             own: ['banner'] },   // no banner bearer among the models: the banner is added on a pole
    stormcaller: { sword: { far: 'models/stormcaller_tts.glb', close: 'models/stormcaller_tts.glb' } },
    // the Galadhrim Court Guard: the project owner's own model (spear kind, as his gear); it no longer borrows the Galadhrim spear
    guard_gc: { spear: { far: 'models/guard_gc_far_512.glb', close: 'models/guard_gc_close_1k.glb' },
                banner: { far: 'models/guard_gc_banner_tts.glb', close: 'models/guard_gc_banner_tts.glb' } },
    // the Wood Elf Sentinel: its own bow model (the Sentinel always carries a bow)
    sentinel: { archer: { far: 'models/sentinel_far_512.glb', close: 'models/sentinel_close_1k.glb' } },
    // Galadriel, Lady of Light: her own model on foot, as a Hero (her crown and gear as on every Hero)
    galadriel: { hero: { far: 'models/galadriel_far_512.glb', close: 'models/galadriel_close_1k.glb' },
                 mirror: { far: 'models/mirror_far_512.glb', close: 'models/mirror_far_512.glb' } },
    // Celeborn, Lord of Galadhrim: his own model on foot, as a Hero
    celeborn: { hero: { far: 'models/celeborn_far_512.glb', close: 'models/celeborn_close_1k.glb' } },
    // Haldir: his model with the bow is used with or without the Elf bow; the bow icon shows only when he takes it
    haldir: { hero: { far: 'models/haldir_far_512.glb', close: 'models/haldir_close_1k.glb' } },
    // Rúmil, Warden of Caras Galadhon: his own model on foot, as a Hero
    rumil: { hero: { far: 'models/rumil_far_512.glb', close: 'models/rumil_close_1k.glb' } },
    // Orophin, Elf of Lothlorien: his own model on foot, as a Hero
    lor_cap: { hero: { far: 'models/lor_cap_far_512.glb', close: 'models/lor_cap_close_1k.glb' } },
    gal_cap: { hero: { far: 'models/gal_cap_far_512.glb', close: 'models/gal_cap_close_1k.glb' } },
    orophin: { hero: { far: 'models/orophin_far_512.glb', close: 'models/orophin_close_1k.glb' } },
  });
  // a Galadhrim Knight on foot (his horse slain, or thrown) looks like the Galadhrim Warrior with the same gear
  FigFiles.add({ gal_knight: Object.assign({}, gal_w, {
    mounted: { far: 'models/gal_knight_far_512.glb', close: 'models/gal_knight_close_1k.glb' },
    mountedSh: { far: 'models/gal_knight_sh_far_512.glb', close: 'models/gal_knight_sh_close_1k.glb' } }) });
})();
