/* War Table – Army of Dale (AOD). List, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.18), compared unit by unit. It has no unit of
   its own: the Men of Dale and the Windlance are in data-dale.js.
   The army rules are in js/game: Skilled Bowmen (02, S), Protect the King (06, courageAuto), Stoic Defence (07, stoicDefence; stoicStand in 02 says who may not Move). */
Object.assign(OPEN_LISTS, { army_of_dale: 'AOD' });
Object.assign(ARMY, {
  AOD: {
    naam: 'Army of Dale', side: 'good',
    heroes: { brand: 'legend', bard2: 'valour', dale_captain: 'fortitude', windlance: 'minor' },
    warriors: ['dale_warrior', 'dale_knight'],
    regels: [
      ['Skilled Bowmen', 'Friendly Dale models have a Shoot Value of 3+.'],
      ['Protect the King', 'Friendly models gain Sworn Protector (Brand): while Brand is alive and on the battlefield, they pass every Courage Test.'],
      ['Stoic Defence', 'Once per game, at the start of a Move Phase, before Heroic Actions: friendly models cannot Move during their Activation this Move Phase. Until the End Phase they have Dominant (2) and may re-roll failed To Wound rolls when making Strikes.'],
      ['Composition', 'Brand must be included and is always the General.']
    ]
  }
});
