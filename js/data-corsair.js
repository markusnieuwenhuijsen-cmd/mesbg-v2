/* War Table – the Corsair Fleets (army list, key COR). Profiles, points, options, Heroic tiers and army rules from Tabletop Admiral
   (game data 2026.12.18, faction "Corsair Fleets"). Loaded after data-mordor.js and data-harad.js, whose Siege Engine and keyword rules it uses.
   Tabletop Admiral also lists a "Corsair Captain Leader": that is the Corsair Captain with The Fleetmaster already added to his profile. Here
   the General Captain gets that bonus by himself (S(), flagOf() and buildArmies in js/game.js), so there is one Captain to choose. */
Object.assign(OPEN_LISTS, { corsair_fleets: 'COR' });
Object.assign(MISSILES, {
  smoke: { naam: 'Smoke Bombs', r: 6, s: 1, thrown: 1, smoke: 1 },   // Dalamyr: throwing weapons at Strength 1
  corballista: { naam: 'Corsair Ballista', r: 48, s: 8, siege: 1 }   // range and Strength come from the engine's own profile
});

const COR_KW = ['Man', 'Corsair', 'Umbar', 'Infantry'];
const corLook = height => ({ kind: 'man', style: 'numenorCaptain', height });   // drawn only while the sculpted model loads (js/figs/corsair.js)
Object.assign(UNITS, {
  dalamyr: {
    name: 'Dalamyr, Fleetmaster of Umbar', side: 'evil', hero: 1, unique: 1, pts: 100, base: 25,
    kw: COR_KW, stats: [6, 6, 3, 4, 4, 3, 2, 6, 4], mwf: [2, 2, 3],
    melee: { type: 'hand' }, missile: 'smoke', missile2: 'tweapon', gear: 'Hand weapon, throwing weapons, Smoke Bombs',
    heroics: ['Heroic Defence', 'Heroic Strike'], rules: ['Backstabbers', 'Bane of Kings', 'Stalk Unseen', 'Preternatural Agility', 'Smoke Bombs'],
    flags: { backstab: 1, baneKings: 1, stalk: 1, agility: 1 },
    opts: [], look: corLook(1.22)
  },
  delgamar: {
    name: 'Delgamar, Gatemaster of Umbar', side: 'evil', hero: 1, unique: 1, pts: 75, base: 25,
    kw: COR_KW, stats: [6, 5, 3, 4, 5, 3, 2, 6, 6], mwf: [3, 1, 1],
    melee: { type: 'hand' }, missile: 'tweapon', missile2: 'whip', gear: 'Armour, hand weapon, throwing weapons, whip',
    heroics: ['Heroic Strength'], rules: ['Ruthless Commander'], flags: { ruthless: 1 },
    opts: [], look: corLook(1.34)
  },
  corsair_captain: {
    name: 'Corsair Captain', side: 'evil', hero: 1, pts: 55, base: 25,
    kw: COR_KW, stats: [6, 5, 3, 4, 4, 2, 2, 6, 6], mwf: [2, 1, 1],
    // a hand weapon and a two-handed weapon: he chooses in each Combat, as with a hand-and-a-half weapon
    melee: { type: 'hah' }, missile: 'tweapon', gear: 'Light armour, hand weapon, two-handed weapon, throwing weapons',
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [{ id: 'xb', naam: 'Crossbow instead of the two-handed weapon', pts: 0, missile: 'crossbow', missile2: 'tweapon', noHah: 1 }],
    look: corLook(1.32)
  },
  corsair_bosun: {
    name: "Corsair Bo'sun", side: 'evil', hero: 1, pts: 50, base: 25, spear: 1,
    kw: COR_KW, stats: [6, 4, 3, 4, 4, 2, 2, 6, 6], mwf: [1, 1, 1],
    melee: { type: 'hand' }, missile: 'tweapon', gear: 'Light armour, hand weapon, spear, throwing weapons',
    heroics: ['Heroic March'], rules: ['Commanding Bellow'], flags: { commandingBellow: 1 },
    opts: [{ id: 'xb', naam: 'Crossbow instead of the spear', pts: 0, missile: 'crossbow', missile2: 'tweapon', noSpear: 1 }],
    look: corLook(1.27)
  },
  /* the Siege Engine: the builder entry is the Siege Veteran, whose warband holds only the engine and its crew (as in js/data-mordor.js) */
  corsair_ballista: {
    name: 'Corsair Siege Veteran (Ballista)', side: 'evil', hero: 1, pts: 70, base: 25,
    entry: 'Corsair Ballista', siege: { engine: 'ballista', unit: 'cor_ballista', crew: [['corsair_siege_crew', 2]] },
    kw: COR_KW, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Light armour, hand weapon',
    heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 },
    opts: [], look: corLook(1.23)
  },
  cor_ballista: {
    name: 'Corsair Ballista', side: 'evil', pts: 0, base: 40, engineOnly: 1,
    kw: ['Siege Engine', 'Corsair'], stats: [0, 0, 0, 8, 10, 0, 4, 0, 0], mwf: null,
    melee: { type: 'none', unarmed: 1 }, gear: 'Range 0"-48", Strength 8 (Small Siege Engine)',
    rules: ['Siege Engine (Small)', 'Direct Shot', 'Piercing Shot', 'Bladed Bolts'],
    flags: { siegeEngine: 1, immovable: 1 },
    engine: { s: 8, min: 0, max: 48, large: 0, direct: 1, piercing: 1, bladed: 1 },
    missile: 'corballista', opts: [], look: { kind: 'siegeBow', height: 1.2 }
  },
  corsair_siege_crew: {
    name: 'Corsair Siege Crew', side: 'evil', pts: 0, base: 25, crewOnly: 1,
    kw: COR_KW, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Light armour, hand weapon', rules: [], flags: {},
    opts: [], look: corLook(1.17)
  },
  corsair_of_umbar: {
    name: 'Corsair of Umbar', side: 'evil', pts: 8, base: 25, must: 1,
    kw: COR_KW, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Light armour, hand weapon',
    heroics: [], rules: [], flags: {},
    opts: [{ id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' },
           { id: 'lstw', naam: 'Light shield and throwing weapons', pts: 1, lightShield: 1, missile: 'tweapon' },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: corLook(1.23)
  },
  corsair_crossbowman: {
    name: 'Corsair Crossbowman', side: 'evil', pts: 10, base: 25,
    kw: COR_KW, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, missile: 'crossbow', gear: 'Hand weapon, crossbow, Pavise',
    heroics: [], rules: ['Pavise'], flags: { pavise: 1 },
    opts: [], look: corLook(1.27)
  },
  corsair_reaver: {
    name: 'Corsair Reaver', side: 'evil', pts: 9, base: 25, legacy: 1,
    kw: ['Man', 'Corsair', 'Infantry'], stats: [6, 4, 4, 3, 3, 2, 1, 6, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapons',
    heroics: [], rules: ['Fearless', 'Mindless Killers'], flags: { fearless: 1, mindless: 1 },
    opts: [], look: corLook(1.23)
  }
});

Object.assign(ARMY, {
  COR: {
    naam: 'Corsair Fleets', side: 'evil',
    heroes: { dalamyr: 'legend', delgamar: 'valour', corsair_captain: 'fortitude', corsair_bosun: 'fortitude', corsair_ballista: 'minor' },
    warriors: ['corsair_of_umbar', 'corsair_crossbowman', 'corsair_reaver'],
    regels: [
      ['The Fleetmaster', 'The Corsair Captain who is your General has 3 Attacks and 3 Wounds, and is Fearless and a Sharpshooter.'],
      ['The Last Stroke of Doom', 'Friendly Corsair models are Backstabbers: +1 To Wound when striking a Trapped model.'],
      ['Ballistae Assault', 'After both sides have deployed, before the first turn, one Corsair Ballista may shoot.'],
      ['Composition', 'The army always includes a Corsair Captain, who is its General, unless Dalamyr is taken.']
    ]
  }
});

Object.assign(RULE_TEXT, {
  'Pavise': ['A great shield: +3 Defence while this model is not Engaged in Combat.', 1],
  'Commanding Bellow': ['Friendly Corsair models treat a Corsair Bo’sun as a banner.', 1],
  'Ruthless Commander': ['Once per Combat a Corsair Warrior within 3″ of Delgamar re-rolls one dice of the Duel, after any other re-rolls. If his side still loses the Duel, he suffers a Strength 2 hit.', 1],
  'Smoke Bombs': ['Throwing weapons, 6″ and Strength 1. A model hit but not slain spends a Will Point, or is Transfixed with its Fight halved until the End Phase. On a To Hit roll of 1 the supply has run out.', 1],
  'Mindless Killers': ['If it Activates more than 6″ from a friendly Corsair Bo’sun it takes an Intelligence Test. Failed: a friend within 1″ suffers a Strength 3 hit and this model must Charge if it can; with no friend that near its Activation ends. For that turn it re-rolls failed To Wound rolls and has +1 To Wound with Strikes.', 1],
  'Bladed Bolts': ['Re-rolls To Wound rolls of 1, also for the Strength 6 hits when the model it flings back slams into something.', 1]
});
