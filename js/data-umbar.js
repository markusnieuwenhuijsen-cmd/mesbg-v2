/* War Table – Umbar (UMB): only a list. Tiers and army rules from Tabletop Admiral (game data 2026.12.28), compared unit by unit. Its units are in
   data-corsair.js, data-harad.js and data-mordor.js. Tabletop Admiral does not give this list the Corsair Crossbowman or the Ballista, nor the Black
   Númenórean Marshal his horse and lance (onlyIn on those options).
   The army rules are in js/game: Seize Command (09, seizeCommand), Shadows of Umbar (02, flag 'stalk'), Death to Gondor (02, hatredOf). */
Object.assign(OPEN_LISTS, { umbar: 'UMB' });
Object.assign(ARMY, {
  UMB: {
    naam: 'Umbar', side: 'evil',
    heroes: { dalamyr: 'legend', delgamar: 'valour', knight_umbar: 'valour', hasharin: 'fortitude', corsair_captain: 'fortitude', corsair_bosun: 'fortitude',
              harad_chieftain: 'fortitude', bn_marshal: 'fortitude' },
    warriors: ['corsair_of_umbar', 'corsair_reaver', 'bn_warrior', 'harad_warrior'],
    regels: [
      ['Seize Command', 'In the End Phase, if your General has a single Wound remaining and is within 3" and in sight of another friendly Hasharin, you may remove the General as a casualty. Another friendly Hero of the highest Heroic Tier left becomes the General at once, and the old one no longer counts as a General for Victory Points.'],
      ['Shadows of Umbar', 'Friendly models have Stalk Unseen.'],
      ['Death to Gondor', 'Friendly models have Hatred (Gondor): +1 To Wound in Strikes against Gondor models.'],
      ['Composition', 'At least one Hasharin must be included.']
    ]
  }
});
