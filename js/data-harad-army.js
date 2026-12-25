/* War Table – the Harad army (HAR) of the Shadow: the Haradrim and their War Mûmakil. Profiles, points, tiers and options from
   Tabletop Admiral (game data 2026.12.23, list "Harad"). Units are the ones in data-harad.js (the Mûmak units included). Open (OPEN_LISTS) once its tests pass. Army rules, own short summaries:
   - up to 50% of the Warriors may carry bows (TTA adjustLimits, bow 50%): handled in builder.js check();
   - War Beasts from the South: friendly Mûmak models are Harbingers of Evil (12"): flag() in game.js.
   - Monstrous Rampage: a Hero atop a Mûmak may once per game declare a Heroic Combat for free: rampageFree() in game.js.
   - The Scorpion's Sting: friendly models with Poisoned Attacks (bow) get Poisoned Attacks on all their weapons: flag() in game.js.
   Loaded after data-harad.js. */

Object.assign(OPEN_LISTS, { harad: 'HAR' });

Object.assign(ARMY, {
  HAR: {
    naam: 'Harad', side: 'evil',
    heroes: { golden_king: 'valour', harad_king: 'valour', betrayer: 'valour', mumak_leader: 'legend',
              harad_taskmaster: 'fortitude', harad_chieftain: 'fortitude', war_mumak: 'fortitude' },
    warriors: ['watcher_karna', 'abrakhan_guard', 'harad_raider', 'harad_warrior'],
    regels: [
      ['Harad Bows', 'Up to half of the Warriors in a Harad army may be armed with bows, instead of a third.'],
      ['The Scorpion’s Sting', 'Friendly models with Poisoned Attacks (bow) exchange it for Poisoned Attacks on all of their weapons.'],
      ['War Beasts from the South', 'Friendly Mûmak models gain Harbinger of Evil (12").'],
      ['Monstrous Rampage', 'Each Hero commanding a Mûmak may, once per game, declare a Heroic Combat for free whilst atop a Mûmak. If it succeeds the Mûmak Tramples again, straight ahead without a pivot.']
    ]
  }
});

Object.assign(RULE_TEXT, {
  'Harad Bows': ['Up to half of the Warriors in a Harad army may be armed with bows, instead of a third.', 1],
  'The Scorpion’s Sting': ['Friendly models with Poisoned Attacks (bow) exchange it for Poisoned Attacks on all of their weapons.', 1],
  'War Beasts from the South': ['Friendly Mûmak models gain Harbinger of Evil (12").', 1],
  'Monstrous Rampage': ['Each Hero commanding a Mûmak may, once per game, declare a Heroic Combat for free whilst atop a Mûmak. If it succeeds the Mûmak Tramples again, straight ahead without a pivot.', 1]
});
