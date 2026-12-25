/* Army of the Great Eye sculpted figures (MESBG_Cleaned, or LOTR_Evil where no Cleaned version exists). See figmodel.js.
   Each file is the original TTS model with its base rebased to the rule size, sculpt textures unchanged; see models/age/SOURCES.md. */
(function () {
  const f = (name) => ({ far: 'models/age/' + name + '.glb', close: 'models/age/' + name + '.glb' });
  FigFiles.add({
    // warriors (one source per kind; the Black Guard has no two-handed model yet, see SOURCES.md)
    mordor_orc: { archer: f('mordor_orc_archer') },
    morannon_orc: { sword: f('morannon_orc_sword'), spear: f('morannon_orc_spear') },
    mordor_uruk: { sword: f('mordor_uruk_sword'), twohand: f('mordor_uruk_twohand') },
    black_guard: { sword: f('black_guard_sword') },
    bn_warrior: { sword: f('bn_warrior_ge_sword') },
    mordor_warg: { archer: f('mordor_warg_archer') },
    mordor_troll: { sword: f('mordor_troll_sword') },
    orc_tracker: { archer: f('orc_tracker_archer') },
    morgul_stalker: { sword: f('morgul_stalker_sword') },
    // captains and officers
    uruk_cap_m: { sword: f('uruk_cap_m_sword'), twohand: f('uruk_cap_m_twohand') },
    morannon_cap: { sword: f('morannon_cap_sword'), shield: f('morannon_cap_shield') },
    bg_cap: { sword: f('bg_cap_sword') },
    troll_chief: { sword: f('troll_chief_sword') },
    taskmaster: { sword: f('taskmaster_sword') },
    mordor_cap: { sword: f('mordor_cap_sword') },
    // heroes on foot
    shagrat: { hero: f('shagrat') }, gorbag: { hero: f('gorbag') }, zagdush: { hero: f('zagdush') },
    goroth: { hero: f('goroth') }, mouth: { hero: f('mouth') }, great_beast: { hero: f('great_beast') },
    shelob: { hero: f('shelob') }, kardush: { hero: f('kardush') }, razgush: { hero: f('razgush') },
    guritz: { hero: f('guritz') }, muzgur: { hero: f('muzgur') }, mordor_shaman: { hero: f('mordor_shaman') },
    mordor_drummer: { hero: f('mordor_drummer') }, bg_drummer: { hero: f('bg_drummer') },
    enforcer: { hero: f('enforcer') }, bn_marshal: { hero: f('bn_marshal') },
    wraith_c: { hero: f('wraith_c') }, gothmog: { hero: f('gothmog') },
    // heroes on a fell beast (the rider and beast as one model, 60 mm base)
    witchking: { hero: f('mm_witchking_foot'), mounted: f('mm_witchking_afb') }, knight_umbar: { mounted: f('knight_umbar_fb') },
    betrayer: { mounted: f('betrayer_fb') }, undying: { mounted: f('undying_fb') },
    shadow_lord: { mounted: f('shadow_lord_fb') }, dark_marshal: { mounted: f('dark_marshal_fb') },
    dwimmerlaik: { mounted: f('dwimmerlaik_fb') }, tainted: { mounted: f('tainted_fb') },
    khamul: { mounted: f('khamul_fb') }
  });
})();
