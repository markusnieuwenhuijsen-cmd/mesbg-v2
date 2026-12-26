/* Army of Thrór: sculpted GLB files in models/thror/ (sources and rights in models/thror/SOURCES.md). See figmodel.js.
   Young Thorin has no sculpt of his own: he uses the older Thorin with the Oakenshield, the file of Thorin's Company. */
(function () {
  const one = f => ({ far: 'models/thror/' + f + '.glb', close: 'models/thror/' + f + '.glb' });
  FigFiles.add({
    thror: { hero: one('thror_19c06866') },
    thrain: { hero: one('thrain_e4dca4ee') },
    young_thorin: { hero: { far: 'models/thorins-company/thorin_oakenshield_bac1d963.glb', close: 'models/thorins-company/thorin_oakenshield_bac1d963.glb' } },
    young_balin: { hero: one('young_balin_2f7e5ffc') },
    young_dwalin: { hero: one('young_dwalin_1b26d8e9') },
    erebor_cap: { hero: one('erebor_captain_95a21c1f') },
    grim_cap: { hero: one('grim_captain_87781bab') },
    grim_w: { sword: one('grim_warrior_8c249ef6'), guardian: one('grim_guardian_776f07d7'), pick: m => (m.ux || []).includes('guardian') ? 'guardian' : null },
    // there is no sculpt without a shield or spear: a Warrior with only his hand weapon gets the one with the shield
    erebor_w: { sword: one('erebor_warrior_shield_e49a3340'), spear: one('erebor_warrior_spear_d314cac1'), shieldSpear: one('erebor_warrior_shield_spear_00716c61'),
      pick: m => m.gear.spear && m.gear.shield ? 'shieldSpear' : null }
  });
})();
