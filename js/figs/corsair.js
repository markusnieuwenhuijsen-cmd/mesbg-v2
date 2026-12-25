/* Sculpted figures of the Corsair Fleets (COR): every unit and weapon option has its own model. Files that were turned to face the enemy
   are marked in models/SOURCES.md. The Captain and the Bo'sun take the model with the crossbow when they carry one, whichever weapon they use. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  const crossbow = m => m.gear.missile === 'crossbow' || m.gear.missile2 === 'crossbow' ? 'archer' : 'hero';
  FigFiles.add({
    dalamyr: { hero: one('cor_dalamyr') },
    delgamar: { hero: one('cor_delgamar') },
    corsair_captain: { hero: one('cor_captain'), archer: one('cor_captain_xbow'), pick: crossbow },
    corsair_bosun: { hero: one('cor_bosun'), archer: one('cor_bosun_xbow'), pick: crossbow },
    corsair_ballista: { hero: one('cor_siege_veteran') },
    cor_ballista: { sword: one('cor_ballista') },
    corsair_siege_crew: { sword: one('cor_siege_crew') },
    corsair_of_umbar: { archer: one('cor_umbar_bow'), sword: one('cor_umbar_shield'), spear: one('cor_umbar_spear') },
    corsair_crossbowman: { archer: one('cor_crossbowman') },
    corsair_reaver: { sword: one('cor_reaver') }
  });
})();
