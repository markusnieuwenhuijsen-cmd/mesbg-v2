/* War Table – Cirith Ungol (CU). List, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.23), compared unit by unit. It has no unit
   of its own: they are all in data-mordor.js.
   The army rules are in js/game: Animosity (12, animosity, shared with Uglúk's Scouts), Rivals for Power (12, rivalBehind), Swift Hunter (09, swiftHunter).
   Tabletop Admiral lists the Drummer among the Heroes and among the Warriors: he leads his own warband or joins that of an Orc Hero. */
Object.assign(OPEN_LISTS, { cirith_ungol: 'CU' });
Object.assign(ARMY, {
  CU: {
    naam: 'Cirith Ungol', side: 'evil',
    heroes: { shagrat: 'valour', gorbag: 'valour', uruk_cap_m: 'fortitude', mordor_cap: 'fortitude', taskmaster: 'fortitude', mordor_shaman: 'minor',
              shelob: 'independent', mordor_drummer: 'independent' },
    warriors: ['mordor_orc', 'mordor_uruk', 'orc_tracker', 'mordor_drummer'],
    regels: [
      ['Animosity', 'Friendly Orc models gain +1 To Wound in their Strikes if a friendly Uruk-hai model is Engaged in the same fight, and friendly Uruk-hai gain +1 To Wound if a friendly Orc model is Engaged in the same fight.'],
      ['Rivals for Power', 'Keep track of how many models Gorbag and Shagrat have each killed. While one of them has fewer kills than the other, he may re-roll a single D6 in his Duel Rolls.'],
      ['Swift Hunter', 'When Heroic Actions are declared in the Move Phase, Shelob may kill a friendly model within 1" of her. If she does, she may declare a Heroic Move for free, without With Me!'],
      ['Composition', 'Shagrat and Gorbag must be included, and Shagrat is always the General. Orc Warriors may only join the warband of an Orc Hero, and Uruk-hai Warriors that of an Uruk-hai Hero.']
    ]
  }
});
