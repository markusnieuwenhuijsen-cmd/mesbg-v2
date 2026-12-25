/* Sculpted figures of the Army of Gundabad (GUN): the heroes Azog, Bolg (on foot and on his Fell Warg) and the Gundabad Orc Captain, and the
   Gundabad Berserker. Checked in the battle close-up (models-check/tools/battle-closeup.js): the face points to the enemy.
   Left code-built on purpose, for now: the Gundabad Orc Warrior (the close-up could not show which way it faces), the Gundabad Troll (the
   close-up framed only its legs), the War Bat (its sculpt is a bat on a rock) and the Berserker's two-handed weapon (the sword sculpt is shown). */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    azog: { hero: one('gund_azog') },
    bolg: { hero: one('gund_bolg'), mounted: one('gund_bolg_warg') },
    gundabad_orc_captain: { hero: one('gund_orc_captain') },
    gundabad_berserker: { sword: one('gund_berserker') }
  });
})();
