/* Sculpted figures of the Army of Gundabad (GUN), every unit and weapon option with its own model. All of them were seen in the battle
   close-up from the enemy side and from behind, and face the enemy. Files that were turned are marked in models/SOURCES.md. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    azog: { hero: one('gund_azog'), flail: one('gund_azog_flail') },
    bolg: { hero: one('gund_bolg'), mounted: one('gund_bolg_warg') },
    gundabad_orc_captain: { hero: one('gund_orc_captain') },
    gundabad_berserker: { sword: one('gund_berserker'), twohand: one('gund_berserker_2h') },
    gundabad_orc_warrior: { sword: one('gund_w_shield'), spear: one('gund_w_spear'), banner: one('gund_w_banner') },
    gundabad_troll: { sword: one('gund_troll'), scythe: one('gund_troll_scythe') },
    gundabad_war_bat: { sword: one('gund_war_bat') }
  });
})();
