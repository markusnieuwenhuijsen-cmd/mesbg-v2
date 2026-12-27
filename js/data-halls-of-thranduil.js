/* War Table – Halls of Thranduil (HT): only a list. The Elves of Mirkwood are in js/data-mirkwood.js, Legolas and Tauriel in js/data-assault-on-ravenhill.js.
   Checked against Tabletop Admiral (game data 2026.12.23). The army rules are in js/game: The Elves of Mirkwood (06, woundRoll), Stoic Command (12, bannerFor). */
Object.assign(OPEN_LISTS, { halls_of_thranduil: 'HT' });
Object.assign(ARMY, {
  HT: {
    naam: 'Halls of Thranduil', side: 'good',
    heroes: { thranduil: 'legend', legolas_mw: 'valour', tauriel: 'fortitude', palace_guard_captain: 'fortitude', mirkwood_captain: 'fortitude', mirkwood_ranger_captain: 'fortitude' },
    warriors: ['mirkwood_warrior', 'palace_guard', 'mirkwood_knight', 'mirkwood_ranger', 'sentinel'],
    regels: [
      ['“The Elves of Mirkwood are not like their kin. They are less wise, and more dangerous”', 'Friendly Mirkwood Warriors within 3″ of Thranduil have +1 To Wound when making Strikes.'],
      ['Stoic Command', 'Friendly Warriors treat your General as a banner.'],
      ['Composition', 'Palace Guard only join the Warband of Thranduil, Legolas or a Palace Guard Captain.']
    ]
  }
});
