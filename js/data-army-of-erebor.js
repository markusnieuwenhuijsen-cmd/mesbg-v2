/* War Table – Army of Erebor (AE), the army of King Dáin in the War of the Ring. List, points, options, Heroic tiers and army rules from Tabletop Admiral
   (game data 2026.12.18), compared unit by unit. It has no units of its own: Dáin, Thorin III, the Dwarf King and the Iron Hills units are in data-dwarves.js,
   the Champions of Erebor in data-champions.js, Gimli in data.js. The army rules are in js/game (search for 'AE'). */
Object.assign(OPEN_LISTS, { army_of_erebor: 'AE' });
Object.assign(ARMY, {
  AE: {
    naam: 'Army of Erebor', side: 'good',
    heroes: { dain_king: 'legend', thorin3: 'valour', dwarf_king: 'valour', dwalin_ch: 'valour', gimli: 'fortitude', gloin_ch: 'fortitude', nori_ch: 'fortitude', dori_ch: 'fortitude',
      bifur_ch: 'fortitude', bofur_ch: 'fortitude', iron_hills_captain: 'fortitude' },
    warriors: ['iron_hills_warrior', 'iron_hills_goat_rider'],
    regels: [
      ['Wall of Steel', 'Friendly models that are Supporting have +1 To Wound when making Strikes.'],
      ['“For Erebor!”', 'Each friendly Hero may, once per game, declare a Heroic Combat for free.'],
      ['Like Father, Like Son', 'Whilst within 3″ of each other, Gimli and Glóin may re-roll failed To Wound Rolls when making Strikes.'],
      ['Kingdom of Erebor', 'Friendly Dwarf models gain the Erebor keyword. The Heroes among them benefit from Dáin’s Stand Fast.']
    ]
  }
});
