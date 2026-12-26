/* War Table – Erebor Reclaimed (army list ER). Units, Heroic tiers, options and army rules from Tabletop Admiral (faction "Erebor Reclaimed", game data 2026.12.23).
   Its units are shared: Thorin and the Champions in data-champions.js, Dáin and the Iron Hills Dwarves in data-dwarves.js. */
Object.assign(OPEN_LISTS, { erebor_reclaimed: 'ER' });
Object.assign(ARMY, {
  ER: {
    naam: 'Erebor Reclaimed', side: 'good', familyTies: 1, rallying: 1, toTheKing: 1,
    heroes: {
      thorin_king: 'legend', dain: 'valour', dwalin_ch: 'valour', balin_ch: 'valour', fili_ch: 'valour', kili_ch: 'valour',
      gloin_ch: 'fortitude', oin_ch: 'fortitude', ori_ch: 'fortitude', nori_ch: 'fortitude', dori_ch: 'fortitude', bifur_ch: 'fortitude', bofur_ch: 'fortitude', bombur_ch: 'fortitude',
      iron_hills_captain: 'fortitude'
    },
    warriors: ['iron_hills_warrior'],
    regels: [
      ['“The Dwarves, they’re rallying”', 'Every Infantry Hero may declare a Heroic March, even if it is not one of his Heroic Actions. Infantry models can still Charge after taking part in a Heroic March.'],
      ['Family Ties', 'Balin and Dwalin; Kili and Fili; Bifur, Bofur and Bombur; Ori, Nori and Dori; Oin and Gloin. Within 3″ of a Hero of his own family a Dwarf may spend that Hero’s Might, Will and Fate as if they were his own.'],
      ['“To the King!”', 'If the army has only Infantry Heroes at the beginning of the game, friendly models re-roll any natural 1 To Wound when making Strikes. A Warrior or the Troll Brute in the army switches this off.']
    ]
  }
});
