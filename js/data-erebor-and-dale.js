/* War Table – Erebor & Dale (ED). List, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.18), compared unit by unit. It has no unit of
   its own: the Dwarves are in data-army-of-thror.js, Girion and the Men of Dale in data-dale.js.
   The army rules are in js/game: Great Prosperity (02, spendMight), Lords of the Kingdoms (12, LORD_BANNERS), Alliance of Men and Dwarves (12, menAndDwarves). */
Object.assign(OPEN_LISTS, { erebor_dale: 'ED' });
Object.assign(ARMY, {
  ED: {
    naam: 'Erebor & Dale', side: 'good',
    heroes: { thror: 'legend', girion: 'legend', thrain: 'valour', young_thorin: 'valour', young_dwalin: 'valour', young_balin: 'valour',
      erebor_cap: 'fortitude', grim_cap: 'fortitude', dale_captain: 'fortitude' },
    warriors: ['erebor_w', 'grim_w', 'dale_warrior', 'dale_knight'],
    regels: [
      ['Alliance of Men and Dwarves', 'Friendly Dale models may re-roll To Wound rolls of a natural 1 when making Strikes if a friendly Erebor model is Engaged in the same Combat. Friendly Erebor models may do the same if a friendly Dale model is Engaged in it.'],
      ['Lords of the Kingdoms', 'Friendly Dale models treat Girion as a banner. Friendly Erebor models treat Thrór as a banner.'],
      ['Great Prosperity', 'Whenever a friendly Hero spends a Might Point, roll a D6. On a natural 6 the Might Point is free.'],
      ['Composition', 'Girion and at least one Unique Erebor Hero. Erebor Warriors join the warband of an Erebor Hero, Dale Warriors that of a Dale Hero. Instead of the usual limits, up to half of the Dale Warriors may have a bow and up to half of the Erebor Warriors may have throwing weapons.']
    ]
  }
});
