/* War Table – Fields of Celebrant (army list, Legacy). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Fields of Celebrant").
   Eorl the Young, the Sons of Eorl and the King of Men (Gondor) are new here; the Captains, Riders of Rohan, Warriors of Minas Tirith and Citadel Guard
   are those of the other lists: the same profiles and figures. */
Object.assign(MOUNTS, {
  felarof: { naam: 'Felarof', mv: 12, f: 3, s: 3, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', white: 1, barded: 1 }
});
Object.assign(UNITS, {
  eorl: { name: 'Eorl the Young', side: 'good', hero: 1, unique: 1, legacy: 1, pts: 120, base: 25, shieldBase: 1, noModel: 1, cavalry: 'felarof', missile: 'tspear',
    kw: ['Man', 'Rohan', 'Cavalry', 'Unique'], stats: [6, 6, 4, 4, 7, 3, 3, 5, 5], mwf: [3, 2, 2],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon, throwing spears, Felarof',
    heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Son of Eorl)', 'Legendary Hero', 'Spear Mastery'],
    flags: { expertRider: 1, horseLord: 1, legendaryHero: 1, spearMastery: 1, leaderEorl: 1 }, opts: [], look: { kind: 'man', style: 'rohanCaptain', height: 1.3 } },
  king_men: { name: 'King of Men (Gondor)', side: 'good', hero: 1, pts: 75, base: 25, noModel: 1,
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 6, 4, 4, 5, 2, 2, 4, 5], mwf: [3, 2, 2],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic March', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Leader (Citadel Guard)', 'Leader (Guard of the Fountain Court)', 'Shieldwall'], flags: { leaderCitadel: 1, leaderFountain: 1, shieldwall: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }, { id: 'heavy', naam: 'Exchange armour for heavy armour', pts: 5, armour: 1 },
           { id: 'lance', naam: 'Lance', pts: 5, lance: 1 }, { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }],
    look: { kind: 'man', style: 'gondorCaptain', height: 1.3 } },
  son_eorl: { name: 'Son of Eorl', side: 'good', legacy: 1, pts: 20, base: 25, shieldBase: 1, noModel: 1, cavalry: 'armouredHorse',
    kw: ['Man', 'Rohan', 'Cavalry', 'Elite'], stats: [6, 4, 4, 4, 6, 2, 1, 6, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon, armoured horse',
    rules: ['Expert Rider', 'Riders of Eorl'], flags: { expertRider: 1, ridersOfEorl: 1 }, opts: [], look: { kind: 'man', style: 'rohanCaptain', height: 1.3 } }
});
Object.assign(ARMY, {
  FC: {
    naam: 'Fields of Celebrant', side: 'good',
    heroes: { eorl: 'legend', king_men: 'valour', cap_rohan: 'fortitude', cap_mt: 'fortitude' },
    warriors: ['son_eorl', 'rider_rohan', 'w_mt', 'citadel_guard'],
    regels: [
      ['Birth of an Alliance', 'Friendly models within 6″ of both a friendly Rohan Hero and a friendly Gondor Hero have +1 to their Courage and Intelligence Tests.'],
      ['The Charge of Eorl', 'Once per game, at the start of a friendly Activation Phase, while Eorl is alive, on the battlefield and mounted: until the end of the turn friendly Cavalry must Charge when they Move, if able, and friendly Cavalry that Charged re-roll failed To Wound rolls in Strikes.'],
      ['Gondor’s Last Defence', 'Friendly Gondor models within range of an Objective Marker (3″) re-roll To Wound rolls of a natural 1 in Strikes.'],
      ['Composition', 'Eorl the Young is compulsory and always the General. The army has exactly one King of Men, who is of Gondor. Rohan Warriors only join a Rohan Hero, Gondor Warriors only a Gondor Hero; Sons of Eorl only join Eorl and Citadel Guard only the King of Men. Captains of Rohan ride a horse.']
    ]
  }
});
/* compulsory wargear in this list, and the options that belong to certain lists */
UNITS.cap_rohan.mustMount = Object.assign({}, UNITS.cap_rohan.mustMount, { FC: ['horse'] });
UNITS.cap_rohan.opts.find(o => o.id === 'horse').onlyIn.push('FC');
Object.assign(RULE_TEXT, {
  'Leader (Son of Eorl)': ['This Hero may take Sons of Eorl in his warband.', 1],
  'Legendary Hero': ['The first time each turn Eorl spends a Might Point, roll a D6: on a 4+ it is free.', 1],
  'Riders of Eorl': ['+1 Fight while within 6" of Eorl the Young.', 1]
});
