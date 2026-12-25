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
    // the Troll Brute: 'ridden' with his Orc Commander in the saddle, 'hero' once the Commander is gone; the Commander has his own model on foot
    troll_brute: { hero: one('mm_orc_captain') },
    gund_brute: { ridden: one('gund_brute'), hero: one('gund_brute_riderless') },
    gundabad_ogre: { sword: one('gund_ogre') },
    gundabad_catapult_troll: { hero: one('gund_catapult_troll') },
    goblin_merc_captain: { hero: one('gund_merc_captain') },
    goblin_merc: { sword: one('gund_merc') },
    gundabad_war_bat: { sword: one('gund_war_bat') }
  });
})();
