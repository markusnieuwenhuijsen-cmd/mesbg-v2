/* Sculpted figures of the Army of Gundabad (GUN): the heroes Azog, Bolg (on foot and on his Fell Warg) and the Gundabad Orc Captain, and the
   Gundabad Berserker, the Orc Warrior (sword and spear), the Troll and the War Bat. Checked in the battle close-up (models-check/tools/battle-closeup.js): the face points to the enemy.
   Orc Warrior: the sword and spear sculpts are turned 270° about the vertical axis (the best reading of the four close-ups; not certain).
   The Troll and the War Bat are linked as the sculpts stand (the close-up could not frame the whole troll). The Berserker's two-handed weapon
   is shown with the sword sculpt. The Orc Warrior's banner stays code-built (no banner sculpt in the Hobbit set). */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    azog: { hero: one('gund_azog') },
    bolg: { hero: one('gund_bolg'), mounted: one('gund_bolg_warg') },
    gundabad_orc_captain: { hero: one('gund_orc_captain') },
    gundabad_berserker: { sword: one('gund_berserker') },
    gundabad_orc_warrior: { sword: one('gund_orc_sword'), spear: one('gund_orc_spear') },
    gundabad_troll: { sword: one('gund_troll') },
    gundabad_war_bat: { sword: one('gund_war_bat') }
  });
})();
