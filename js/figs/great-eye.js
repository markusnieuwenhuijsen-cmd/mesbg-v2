/* Army of the Great Eye sculpted figures (MESBG_Cleaned, or LOTR_Evil where no Cleaned version exists). See figmodel.js.
   Each file is the original TTS model with its base rebased to the rule size, sculpt textures unchanged; see models/age/SOURCES.md. */
(function () {
  const f = (name) => ({ far: 'models/age/' + name + '.glb', close: 'models/age/' + name + '.glb' });
  FigFiles.add({
    // warriors (one source per kind; the Black Guard has no two-handed model yet, see SOURCES.md)
    mordor_orc: { archer: f('mordor_orc_archer') },   // sword, shield and spear: minas-morgul.js
    morannon_orc: { sword: f('morannon_orc_sword'), spear: f('morannon_orc_spear') },
    mordor_uruk: { sword: f('mordor_uruk_sword'), twohand: f('mordor_uruk_twohand') },
    black_guard: { sword: f('black_guard_sword'), banner: f('black_guard_banner') },
    bn_warrior: { sword: f('bn_warrior_ge_sword') },
    // the pack has one Mordor Warg Rider (with a bow): he stands for every weapon
    mordor_warg: { archer: f('mordor_warg_archer'), sword: f('mordor_warg_archer'), shield: f('mordor_warg_archer'), foot: { far: 'models/mm_orc_warrior.glb', close: 'models/mm_orc_warrior.glb' } },   // foot: he lost his Warg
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
    goroth: { hero: f('goroth') }, mouth: { hero: f('mouth') }, great_beast: { hero: f('orc_commander') },
    shelob: { hero: f('shelob') }, kardush: { hero: f('kardush') }, razgush: { hero: f('razgush') },
    guritz: { hero: f('guritz') }, muzgur: { hero: f('muzgur') }, mordor_shaman: { hero: f('mordor_shaman') },
    mordor_drummer: { hero: f('mordor_drummer') }, bg_drummer: { hero: f('bg_drummer'), own: ['drum'] },
    enforcer: { hero: f('enforcer') }, bn_marshal: { hero: f('bn_marshal') },
    wraith_c: { hero: f('wraith_c') }, gothmog: { hero: f('gothmog') },
    // the Great Beast of Gorgoroth with its Howdah and Orc crew, and the siege engines with theirs
    gb_beast: { archer: f('great_beast') },
    mw_catapult: { sword: f('war_catapult') }, mw_siegebow: { sword: f('siege_bow') }, siege_crew: { sword: f('siege_crew') },
    catapult_troll: { sword: f('catapult_troll'), own: ['drum'] },
    catapult: { hero: { far: 'models/lom_siege_veteran.glb', close: 'models/lom_siege_veteran.glb' } },
    // the Nazgûl on foot, on a horse and on a Fell Beast are in legions-of-mordor.js, the Witch-king in minas-morgul.js.
    // The Tainted: only his Fell Beast has a model
    tainted: { beast: f('tainted_fb') }
  });
})();
