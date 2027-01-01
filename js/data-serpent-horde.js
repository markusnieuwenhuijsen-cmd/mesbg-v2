/* War Table – The Serpent Horde (SH). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.28), compared unit by unit.
   Most of its units are in data-harad.js and data-mordor.js; new here are the Serpent Guard and the Serpent Rider.
   The army rules are in js/game: The Scorpion's Sting and Suladân's Bodyguard (02, flag), Lethal Toxins (09, lethalToxins; 02, flag 'baneKings'). */
Object.assign(UNITS, {
  serpent_guard: {
    name: 'Serpent Guard', side: 'evil', pts: 8, base: 25, spear: 1,
    kw: ['Man', 'Harad', 'Infantry', 'Elite'], stats: [6, 4, 4, 3, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, spear', heroics: [], rules: ['Poisoned Attacks'], flags: { poisoned: 'all' },
    opts: [], look: { kind: 'man', style: 'raza', height: 1.34 }
  },
  serpent_rider: {
    name: 'Serpent Rider', side: 'evil', pts: 14, base: 25, cavalry: 'horse', spear: 1, lance: 1,
    kw: ['Man', 'Harad', 'Cavalry', 'Elite'], stats: [6, 4, 4, 3, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, war spear, horse', heroics: [], rules: ['Poisoned Attacks'], flags: { poisoned: 'all' },
    opts: [], look: { kind: 'man', style: 'haradRaider', height: 1.32 }
  }
});
UNITS.suladan.rules.push('Leader (Serpent Guard)', 'Leader (Serpent Rider)');
UNITS.raza.rules.push('Leader (Serpent Guard)');
UNITS.suladan.flags.leads = ['serpent_guard', 'serpent_rider'];
UNITS.raza.flags.leads = ['serpent_guard'];
Object.assign(RULE_TEXT, {
  'Leader (Serpent Guard)': ['May include Serpent Guard in his Warband (The Serpent Horde).', 1],
  'Leader (Serpent Rider)': ['May include Serpent Riders in his Warband (The Serpent Horde).', 1]
});
Object.assign(OPEN_LISTS, { the_serpent_horde: 'SH' });
Object.assign(ARMY, {
  SH: {
    naam: 'The Serpent Horde', side: 'evil',
    heroes: { suladan: 'legend', harad_king: 'valour', betrayer: 'valour', raza: 'fortitude', harad_taskmaster: 'fortitude', harad_chieftain: 'fortitude', war_mumak: 'fortitude' },
    warriors: ['serpent_guard', 'serpent_rider', 'harad_raider', 'harad_warrior'],
    regels: [
      ['The Scorpion’s Sting', 'Friendly models with Poisoned Attacks (bow) exchange it for Poisoned Attacks on all of their weapons.'],
      ['Suladân’s Bodyguard', 'While Suladân has Will points left, friendly Elite models (Serpent Guard and Serpent Riders) are his Sworn Protectors: as long as he lives they pass every Courage Test.'],
      ['Lethal Toxins', 'Once per game, at the start of a Fight Phase, Suladân may give all friendly Harad models Bane of Kings until the End Phase: they re-roll failed To Wound rolls.'],
      ['Composition', 'Suladân must be included, and he is always the General. Up to half of the Warriors may be armed with bows, instead of a third. Serpent Guard may only join the warband of Suladân or Raza, and Serpent Riders only that of Suladân. A War Mûmak’s warband is the crew of its Howdah: Haradrim Warriors only.']
    ]
  }
});
