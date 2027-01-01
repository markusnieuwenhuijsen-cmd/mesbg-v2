/* Sculpted figures of the Minas Morgul list (Tabletop Admiral). One file per model, original textures (byte for byte);
   the close-up file is the same file. Sources and hashes: models/SOURCES.md. A kind without a file stays code-built. */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  // a warrior of one kind: the same file for its bow, spear and sword (the option shows as gear, not as a new model)
  const warrior = f => ({ sword: one(f), spear: one(f), archer: one(f) });
  const MM = {
    // The Witch-king: on foot, on his horse, and on an Armoured Fell Beast (rider and beast in one file)
    // the Witch-King on his Armoured Fell Beast: one sculpt of rider and beast, at source scale (the wings span ~7 inch)
    witchking: { hero: one('mm_witchking_foot'), mounted: one('mm_witchking_horse'), beast: one('mm_witchking_afb') },
    // Ringwraith (Minas Morgul, Barad-dûr, The Black Riders): his foot model, his horse and his Fell Beast
    wraith_b: { hero: one('mm_ringwraith_foot'), mounted: one('mm_ringwraith_horse'), beast: one('mm_ringwraith_afb') },
    // the Captains, Taskmaster, Drummer, Kardûsh and Morgul Stalker have their files in great-eye.js
    mordor_drummer: { own: ['drum'] },  // the drum is part of the sculpt
    mordor_orc: Object.assign(warrior('mm_orc_warrior'), { banner: one('mm_orc_warrior_banner') }),           // Orc Warrior (LOTR_Evil), as the Mordor Orc
    morannon_orc: warrior('mm_morannon_warrior'),
    mordor_troll: { sword: one('age/mordor_troll_sword') },
    spectre: { sword: one('mm_spectre') },
    orc_tracker: warrior('mm_orc_tracker')
    // mordor_shaman: no Mordor Orc Shaman in the index (checked 2026-12-24): still code-built
  };
  FigFiles.add(MM);
})();
