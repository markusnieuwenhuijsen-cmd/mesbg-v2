/* War Table – The Eagles (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "The Eagles").
   Gwaihir and the Great Eagle are the units of Men of the West (js/data.js); the Fledgeling Great Eagle is new. */
Object.assign(UNITS, {
  fledgeling: { name: 'Fledgeling Great Eagle', side: 'good', pts: 75, base: 60,
    kw: ['Eagle', 'Infantry', 'Monster'], stats: [12, 6, 4, 5, 7, 2, 3, 5, 5], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws and beak',
    rules: ['Dominant (2)', 'Fly', 'Large Target', 'Monstrous Charge', 'Terror'],
    flags: { fly: 1, terror: 1, monster: 1, monstrousCharge: 1, largeTarget: 1, eagle: 1 },
    opts: [], look: { kind: 'eagle', size: .85, height: 2.1 } }
});
Object.assign(ARMY, {
  EG: {
    naam: 'The Eagles', side: 'good',
    heroes: { gwaihir: 'legend' },
    warriors: ['great_eagle', 'fledgeling'],
    regels: [
      ['“The Eagles are Coming!”', 'Friendly Eagles gain +1 Strength on a turn in which they Charge.'],
      ['Piercing Cry', 'Once per game, at the start of a Move Phase, while Gwaihir is alive and on the battlefield: enemy models within 6" of Gwaihir cannot Charge during that turn, but may otherwise act normally.'],
      ['Composition', 'The army may not include more Fledgeling Great Eagles than Great Eagles.']
    ]
  }
});
