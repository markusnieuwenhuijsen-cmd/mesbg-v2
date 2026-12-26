/* War Table – Assault on Ravenhill (army list AR), with three Heroes that other lists will share: Legolas, Prince of Mirkwood (`legolas_mw`), Tauriel (`tauriel`)
   and Bilbo, Master Burglar (`bilbo_mb`). Profiles, points, options, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.23), compared unit by unit.
   Thorin, Dwalin, Fili and Kili are in data-champions.js. The Legolas of the Fellowship (`legolas` in data.js) is another profile.
   Options that this list does not have (Tabletop Admiral, availableIn) are not here yet: Legolas' Elven cloak and Horse, and Tauriel's Elf bow.
   Add them, with onlyIn, together with the first list that offers them. */
Object.assign(MISSILES, { stonesT: { naam: 'Throwing Stones', r: 8, s: 1, thrown: 1, reWound: 1 } });   // the army rule Throwing Stones: Bilbo's stones are a throwing weapon here
Object.assign(UNITS, {
  legolas_mw: {
    name: 'Legolas Greenleaf, Prince of Mirkwood', side: 'good', hero: 1, unique: 1, pts: 105, base: 25,
    kw: ['Elf', 'Mirkwood', 'Infantry', 'Unique'], stats: [6, 6, 2, 4, 5, 2, 2, 4, 4], mwf: [3, 2, 3],
    melee: { type: 'hand', elven: 1 }, missile: 'elfbow', gear: 'Armour, Elven-made daggers, Elf bow',
    heroics: ['Heroic Accuracy', 'Heroic Strike'],
    rules: ['Leader (Palace Guard)', 'Sharpshooter', 'Woodland Creature', 'Deadly Shot', 'Pinpoint Shot'],
    flags: { sharpshooter: 1, woodland: 1, deadlyShot: 1, pinpoint: 1 }, mustIn: ['AR'],
    opts: [{ id: 'orcrist', naam: 'Orcrist', pts: 0, orcrist: 1, onlyIn: ['AR'] }], look: { kind: 'elf', height: 1.35 }
  },
  tauriel: {
    name: 'Tauriel, Ranger of Mirkwood', side: 'good', hero: 1, unique: 1, pts: 90, base: 25,
    kw: ['Elf', 'Mirkwood', 'Infantry', 'Unique'], stats: [6, 6, 3, 4, 5, 3, 2, 4, 4], mwf: [3, 2, 3],
    melee: { type: 'hand', elven: 1 }, cloak: 1, gear: 'Armour, Elven hand weapons',
    heroics: ['Heroic Accuracy', 'Heroic Strike'],
    rules: ['Expert Shot', 'Sharpshooter', 'Woodland Creature', 'Blade Mistress', 'Vengeful Fury'],
    flags: { expertShot: 1, sharpshooter: 1, woodland: 1, bladeMistress: 1, vengefulFury: 1 },
    opts: [], look: { kind: 'elf', height: 1.3 }
  },
  bilbo_mb: {
    name: 'Bilbo Baggins, Master Burglar', side: 'good', hero: 1, unique: 1, pts: 75, base: 25,
    kw: ['Hobbit', 'Thorin’s Company', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 6, 2, 2, 4, 4], mwf: [3, 3, 3],   // his Defence counts the Mithril Coat
    melee: { type: 'hand' }, missile: 'stones', missileIn: { AR: 'stonesT' }, ring: 1, sting: 1, mithril: 1, gear: 'The One Ring, Mithril Coat, Sting',
    heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Resistant to Magic', 'Throw Stones (8", S1)', 'It has not yet Awoken'], flags: { resistMagic: 1, notAwoken: 1 },
    opts: [], look: { kind: 'hobbit', style: 'bilbo', height: 0.86 }
  }
});
Object.assign(OPEN_LISTS, { assault_on_ravenhill: 'AR' });
Object.assign(ARMY, {
  AR: {
    naam: 'Assault on Ravenhill', side: 'good',
    heroes: { thorin_king: 'legend' },
    // the other Heroes only join Thorin's Warband
    tiers: { dwalin_ch: 'valour', fili_ch: 'valour', kili_ch: 'valour', legolas_mw: 'valour', tauriel: 'fortitude', bilbo_mb: 'fortitude' },
    warriors: ['dwalin_ch', 'fili_ch', 'kili_ch', 'legolas_mw', 'tauriel', 'bilbo_mb'],
    regels: [
      ['Orcrist', 'Legolas begins the game with Orcrist, for free. At the start of any Fight Phase, if he is within 6″ of Thorin and Thorin is Engaged in Combat, he can throw Orcrist to Thorin, who carries it from then on.'],
      ['The Line of Durin', 'Friendly models treat Thorin as a banner with a range of 6″. While he is alive he counts as a banner for Victory Points. Kili and Fili have 3 Attacks.'],
      ['The King’s Protector', 'If Thorin is Engaged in Combat within 6″ of Dwalin, Dwalin may declare a Heroic Combat for free. If it succeeds he must use his Move to join Thorin’s Combat, or move as close to Thorin as possible.'],
      ['Heroes of Mirkwood', 'Legolas has Fight 7 and 3 Attacks. Tauriel re-rolls all failed To Wound rolls when making Strikes.'],
      ['Throwing Stones', 'Bilbo may use his stones as a throwing weapon (8″, Strength 1), and then re-rolls failed To Wound rolls.'],
      ['Composition', 'Thorin is compulsory and always the General. The whole army is one Warband, with Thorin as its Captain.']
    ]
  }
});
Object.assign(RULE_TEXT, {
  'Leader (Palace Guard)': ['May include Palace Guard in his Warband. No list in the game has them yet.', 0],
  'Blade Mistress': ['While she is outnumbered in a Combat, Tauriel has one more Attack for each enemy she is Engaged with after the first. The bonus lasts until the Combat ends.', 1],
  'Vengeful Fury': ['Once the Kili of her army has been removed as a casualty, Tauriel has Strength 5 and Defence 4. If he was slain she must also Charge an enemy whenever she can.', 1]
});
