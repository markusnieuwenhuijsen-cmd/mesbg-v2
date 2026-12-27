/* War Table – Army of Gothmog (AOG). List, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.18), compared unit by unit. It has no unit
   of its own: the Mordor Orcs, the Trolls and the Siege Engines are in data-mordor.js.
   The army rules are in js/game: The Destruction of Men (02, ageOfMenRange and orcTimeRange), Tyrannical Rule (09, beginActivation: standFastFor),
   Ruthless Assault (12, ruthlessAssault). */
Object.assign(OPEN_LISTS, { army_of_gothmog: 'AOG' });
Object.assign(ARMY, {
  AOG: {
    naam: 'Army of Gothmog', side: 'evil',
    heroes: { gothmog: 'legend', zagdush: 'fortitude', goroth: 'fortitude', morannon_cap: 'fortitude', mordor_cap: 'fortitude', enforcer: 'fortitude', guritz: 'fortitude',
              mordor_shaman: 'minor', catapult: 'minor', siege_bow: 'minor' },
    warriors: ['mordor_orc', 'morannon_orc', 'mordor_troll'],
    regels: [
      ['The Destruction of Men', 'Gothmog’s The Age of Men is Over has a range of 12", and his The time of the Orc has come reaches the whole battlefield.'],
      ['Tyrannical Rule', 'Friendly Orc Heroes may benefit from Gothmog’s Stand Fast.'],
      ['Ruthless Assault', 'Friendly Orc models may re-roll To Wound rolls of a natural 1 when making Strikes against a Trapped model.'],
      ['Composition', 'Gothmog must be included and is always the General.']
    ]
  }
});
