/* War Table – the Men of Dale that several army lists share. Profiles, points, options and rules from Tabletop Admiral (game data 2026.12.18).
   A list opens a unit by naming it in its own ARMY entry. */
Object.assign(UNITS, {
  // siegeUnit: an option of a Hero that brings a Siege Engine of which he is the crew (gunOf in js/game/02 and 08). Tabletop Admiral offers it to Girion only in Garrison of Dale
  girion: {
    name: 'Girion, Lord of Dale', side: 'good', hero: 1, unique: 1, pts: 80, base: 25,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 5, 3, 4, 6, 3, 2, 4, 5], mwf: [3, 2, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Accuracy', 'Heroic Strike'], rules: ['Hatred (Dragon)', 'Lord of Dale (Girion)', 'Windlance Trained'], flags: { hatred: 'Dragon', standFast: 12, girionLord: 1, windlanceTrained: 1 },
    opts: [{ id: 'windlance', naam: 'Windlance', pts: 50, siegeUnit: 'dale_windlance', onlyIn: ['GD'] }], look: { kind: 'man', style: 'gondorCaptain', height: 1.3 }
  },
  bard2: {
    name: 'Bard II, Prince of Dale', side: 'good', hero: 1, unique: 1, pts: 100, base: 25, shieldBase: 1, spear: 1,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 5, 4, 4, 7, 3, 2, 4, 5], mwf: [3, 2, 2],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, spear, hand weapon',
    heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strike'], rules: ['Wall of Blades'], flags: { wallBlades: 1 },
    opts: [], look: { kind: 'man', style: 'gondorCaptain', shield: 1, height: 1.3 }
  },
  brand: {
    name: 'Brand, King of Dale', side: 'good', hero: 1, unique: 1, pts: 110, base: 25, shieldBase: 1,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 5, 4, 4, 7, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
    heroics: ['Heroic Resolve', 'Heroic Strength', 'Heroic Strike'], rules: ['Lord of Dale', 'Stoic Fighter'], flags: { standFast: 12, stoic: 1 },
    opts: [], look: { kind: 'man', style: 'king', shield: 1, height: 1.3 }
  },
  dale_captain: {
    name: 'Captain of Dale', side: 'good', hero: 1, pts: 55, base: 25, shieldBase: 1,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, shield, hand weapon',
    heroics: ['Heroic March'], rules: ['Hatred (Dragon)'], flags: { hatred: 'Dragon' },
    opts: [], look: { kind: 'man', style: 'gondorCaptain', shield: 1, height: 1.3 }
  },
  dale_warrior: {
    name: 'Warrior of Dale', side: 'good', pts: 7, base: 25,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 4, 4, 3, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics: [], rules: ['Hatred (Dragon)'], flags: { hatred: 'Dragon' },
    opts: [{ id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'shsp', naam: 'Shield and spear', pts: 2, shield: 1, spear: 1 },
           { id: 'bow', naam: 'Esgaroth bow', pts: 2, missile: 'esgarothbow' },
           { id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'horn', naam: 'War horn', pts: 25, horn: 1 }],
    look: { kind: 'man', style: 'gondor', height: 1.3 }
  },
  dale_knight: {
    name: 'Knight of Dale', side: 'good', pts: 11, base: 25, shieldBase: 1, spear: 1,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 4, 4, 3, 6, 1, 1, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, spear, hand weapon', heroics: [], rules: ['Wall of Blades'], flags: { wallBlades: 1 },
    opts: [], look: { kind: 'man', style: 'gondor', shield: 1, height: 1.3 }
  },
  /* the Siege Engine: the builder entry is the Siege Veteran (as in js/data-mordor.js). Tabletop Admiral names no keywords for him and the crew: they are Men of Dale */
  windlance: {
    name: 'Dale Siege Veteran', side: 'good', hero: 1, pts: 70, base: 25,
    entry: 'Windlance', siege: { engine: 'windlance', unit: 'dale_windlance', crew: [['dale_siege_crew', 1]] },
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 4, 4, 3, 4, 1, 1, 7, 7], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, sword', heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 },
    opts: [], look: { kind: 'man', style: 'gondor', height: 1.3 }
  },
  dale_windlance: {
    name: 'Windlance', side: 'good', pts: 0, base: 50, engineOnly: 1,
    kw: ['Siege Engine', 'Dale'], stats: [0, 0, 0, 10, 10, 0, 3, 0, 0], mwf: null,
    melee: { type: 'none', unarmed: 1 }, gear: 'Range 6"-60", Strength 10 (Small Siege Engine)',
    rules: ['Siege Engine (Small)', 'Direct Shot', 'Accurate', 'Piercing Shot (Windlance)'], flags: { siegeEngine: 1, immovable: 1 },
    engine: { s: 10, min: 6, max: 60, large: 0, direct: 1, accurate: 1, piercing: 'd3' },
    missile: 'windlance', opts: [], look: { kind: 'siegeBow', height: 2.1 }
  },
  dale_siege_crew: {
    name: 'Dale Crew', side: 'good', pts: 0, base: 25, crewOnly: 1,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 4, 4, 3, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, sword', rules: [], flags: {},
    opts: [], look: { kind: 'man', style: 'gondor', height: 1.3 }
  }
});
Object.assign(MISSILES, { esgarothbow: { naam: 'Esgaroth bow', r: 24, s: 3, bow: 1 }, windlance: { naam: 'Windlance', r: 60, s: 10, siege: 1 } });
Object.assign(RULE_TEXT, {
  'Wall of Blades': ['+1 To Wound when making Strikes with his spear against a model that Charged him this turn.', 1],
  'Lord of Dale': ['Brand’s Stand Fast has a range of 12″.', 1],
  'Lord of Dale (Girion)': ['Girion’s Stand Fast has a range of 12″. Friendly Dale models within 3″ of him may re-roll To Wound rolls of a natural 1 when making Strikes.', 1],
  'Windlance Trained': ['With a Windlance of his own he is its only crew. He may be further than 6″ away from it, turns it by himself without −1 To Hit, and adds +1 to its Scatter roll against a Monster. It has no effect without a Windlance.', 1],
  'Piercing Shot (Windlance)': ['As Piercing Shot, but the model that is hit is flung back D3″: models it passes over suffer a Strength 5 hit and are knocked Prone. Striking terrain or a Strength 6+ model stops it and both suffer a Strength 6 hit. It lands Prone.', 1],
  'Stoic Fighter': ['At the start of a Combat, if Brand would be Trapped should he lose, he may re-roll a single D6 of his Duel Roll and a single D6 To Wound.', 1],
  'Hatred (Dragon)': ['+1 To Wound when making Strikes against Dragon models.', 1]
});
