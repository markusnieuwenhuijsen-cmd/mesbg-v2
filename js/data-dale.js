/* War Table – the Men of Dale that several army lists share. Profiles, points, options and rules from Tabletop Admiral (game data 2026.12.18).
   A list opens a unit by naming it in its own ARMY entry. */
Object.assign(UNITS, {
  // Tabletop Admiral offers him the Windlance only in Garrison of Dale; that list is not open yet, so the option is not here and Windlance Trained is text only
  girion: {
    name: 'Girion, Lord of Dale', side: 'good', hero: 1, unique: 1, pts: 80, base: 25,
    kw: ['Man', 'Dale', 'Infantry'], stats: [6, 5, 3, 4, 6, 3, 2, 4, 5], mwf: [3, 2, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Accuracy', 'Heroic Strike'], rules: ['Hatred (Dragon)', 'Lord of Dale (Girion)', 'Windlance Trained'], flags: { hatred: 'Dragon', standFast: 12, girionLord: 1 },
    opts: [], look: { kind: 'man', style: 'gondorCaptain', height: 1.3 }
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
  }
});
Object.assign(MISSILES, { esgarothbow: { naam: 'Esgaroth bow', r: 24, s: 3, bow: 1 } });
Object.assign(RULE_TEXT, {
  'Wall of Blades': ['+1 To Wound when making Strikes with his spear against a model that Charged him this turn.', 1],
  'Lord of Dale': ['Brand’s Stand Fast has a range of 12″.', 1],
  'Lord of Dale (Girion)': ['Girion’s Stand Fast has a range of 12″. Friendly Dale models within 3″ of him may re-roll To Wound rolls of a natural 1 when making Strikes.', 1],
  'Windlance Trained': ['He is the only crew of a Windlance. Only for an army that gives him one: he has no effect from it without a Windlance.', 1],
  'Stoic Fighter': ['At the start of a Combat, if Brand would be Trapped should he lose, he may re-roll a single D6 of his Duel Roll and a single D6 To Wound.', 1],
  'Hatred (Dragon)': ['+1 To Wound when making Strikes against Dragon models.', 1]
});
