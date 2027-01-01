/* War Table – the armies of Mordor: Minas Morgul, The Black Gate, Army of the Great Eye and Legions of Mordor.
   Profiles, points, options and army rules from Tabletop Admiral (game data 2026.12.18, Legacy included);
   Siege Engine and War Beast rules from the Rules Manual (2024). Rule texts are own short summaries.
   Loaded after data.js: it adds to UNITS, ARMY, OPEN_LISTS, MOUNTS, MISSILES, RULE_TEXT and POWERS. */

Object.assign(OPEN_LISTS, { minas_morgul: 'MM', the_black_gate: 'BG', army_of_the_great_eye: 'AGE' });

Object.assign(MOUNTS, {
  // Fell Beasts: Monster mounts with Fly, Terror, Monstrous Charge and Large Target. Feral: one that loses its rider always flees.
  fellBeast:    { naam: 'Fell Beast', mv: 12, f: 5, s: 6, d: 6, a: 2, w: 3, c: 7, base: 60, look: 'fellbeast', dominant: 3, monster: 1,
                  flags: { fly: 1, largeTarget: 1, monstrousCharge: 1, terror: 1 } },
  armFellBeast: { naam: 'Armoured Fell Beast', mv: 12, f: 5, s: 6, d: 7, a: 2, w: 3, c: 7, base: 60, look: 'fellbeast', barded: 1, dominant: 3, monster: 1,
                  flags: { fly: 1, largeTarget: 1, monstrousCharge: 1, terror: 1 } }
});

/* a Ringwraith: Spirit, Harbinger of Evil, Terror and Will of Evil */
const WRAITH_RULES = ['Harbinger of Evil (12")', 'Terror', 'Will of Evil'];
const WRAITH_FLAGS = { harbinger: 12, terror: 1, willOfEvil: 1 };

Object.assign(UNITS, {
  /* ===== Minas Morgul and The Black Gate (Tabletop Admiral game data 2026.12.18, Legacy included) ===== */
  witchking: {
    name: 'The Witch-king of Angmar', side: 'evil', hero: 1, unique: 1, pts: 150, base: 25,
    mustMount: { LOM: ['afb', 'crown'] },   // Tabletop Admiral: in Legions of Mordor he always rides an Armoured Fell Beast and wears the Crown
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Angmar', 'Infantry'], stats: [6, 6, 4, 4, 8, 3, 1, 4, 4], mwf: [3, 18, 3],
    melee: { type: 'hand' }, gear: 'Heavy armour, sword',
    heroics: ['Heroic Challenge', 'Heroic Channelling', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: WRAITH_RULES.slice(), flags: Object.assign({}, WRAITH_FLAGS),
    powers: [['compel', 12, 3], ['transfix', 12, 3], ['drain', 12, 4], ['enchant', 12, 4], ['blackdart', 6, 5], ['instill', 0, 5], ['staffbroken', 12, 5]],
    opts: [{ id: 'afb', naam: 'Armoured Fell Beast', pts: 70, mount: 'armFellBeast', group: 'a', onlyIn: ['MM', 'AGE', 'LOM'] },
           { id: 'fb', naam: 'Fell Beast', pts: 50, mount: 'fellBeast', group: 'a', onlyIn: ['MM', 'AGE'] },
           { id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', group: 'a', onlyIn: ['MM', 'AGE'] },
           { id: 'crown', naam: 'Crown of Morgul', pts: 25, onlyIn: ['MM', 'AGE', 'LOM'], up: { flags: { crown: 1 }, rules: ['Crown of Morgul'] } },
           { id: 'mblade', naam: 'Morgul Blade', pts: 10, morgulBlade: 1 },
           { id: '2h', naam: 'Two-handed weapon', pts: 5, twoH: 1, onlyIn: ['MM', 'AGE', 'LOM'] }],
    look: { kind: 'wraith', style: 'witchking', height: 1.45 }
  },
  wraith_b: {
    name: 'Ringwraith', side: 'evil', hero: 1, pts: 90, base: 25,
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Infantry'], stats: [6, 5, 4, 4, 8, 2, 1, 4, 4], mwf: [1, 10, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, sword',
    heroics: ['Heroic Channelling'], rules: WRAITH_RULES.slice(), flags: Object.assign({}, WRAITH_FLAGS),
    powers: [['compel', 12, 3], ['transfix', 12, 3], ['drain', 12, 4], ['blackdart', 6, 5], ['instill', 0, 6]],
    opts: [{ id: 'afb', naam: 'Armoured Fell Beast', pts: 70, mount: 'armFellBeast', group: 'a', onlyIn: ['MM'] },
           { id: 'fb', naam: 'Fell Beast', pts: 50, mount: 'fellBeast', group: 'a', onlyIn: ['MM'] },
           { id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', group: 'a' },
           { id: 'mblade', naam: 'Morgul Blade', pts: 10, morgulBlade: 1 }],
    look: { kind: 'wraith', style: 'wraith', height: 1.38 }
  },
  wraith_c: {
    name: 'Ringwraith', side: 'evil', hero: 1, pts: 120, base: 25,
    mustMount: { BG: ['fb'], LOM: ['fb'] },   // Tabletop Admiral: a Ringwraith in these lists always rides a Fell Beast
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Infantry'], stats: [6, 5, 4, 4, 8, 2, 1, 4, 4], mwf: [2, 14, 2],
    melee: { type: 'hand' }, gear: 'Heavy armour, sword',
    heroics: ['Heroic Channelling'], rules: WRAITH_RULES.slice(), flags: Object.assign({}, WRAITH_FLAGS),
    powers: [['compel', 12, 3], ['transfix', 12, 3], ['drain', 12, 4], ['blackdart', 6, 5], ['instill', 0, 6]],
    opts: [{ id: 'afb', naam: 'Armoured Fell Beast', pts: 70, mount: 'armFellBeast', group: 'a', onlyIn: ['AGE'] },
           { id: 'fb', naam: 'Fell Beast', pts: 50, mount: 'fellBeast', group: 'a', onlyIn: ['BG', 'AGE', 'LOM'] },
           { id: 'mblade', naam: 'Morgul Blade', pts: 10, morgulBlade: 1, onlyIn: ['BG', 'AGE', 'LOM'] },
           { id: '2h', naam: 'Two-handed weapon', pts: 5, twoH: 1 }],
    look: { kind: 'wraith', style: 'wraith', height: 1.38 }
  },
  mouth: {
    name: 'The Mouth of Sauron', side: 'evil', hero: 1, unique: 1, pts: 75, base: 25,
    kw: ['Man', 'Mordor', 'Infantry'], stats: [6, 5, 4, 4, 6, 2, 2, 5, 6], mwf: [2, 4, 1],
    melee: { type: 'hah' }, gear: 'Heavy armour, hand-and-a-half weapon',
    heroics: ['Heroic March', 'Heroic Channelling'], rules: ['Harbinger of Evil (6")', 'Terror', 'Sense of impending doom'],
    flags: { harbinger: 6, terror: 1, impendingDoom: 1 },
    powers: [['drain', 12, 3], ['curse', 12, 4], ['transfix', 12, 4]],
    opts: [{ id: 'ahorse', naam: 'Armoured horse', pts: 25, mount: 'armouredHorse' }],
    look: { kind: 'man', style: 'mouth', height: 1.36 }
  },
  troll_chief: {
    name: 'Mordor Troll Chieftain', side: 'evil', hero: 1, pts: 150, base: 60,
    kw: ['Troll', 'Mordor', 'Infantry', 'Monster'], stats: [6, 8, 4, 7, 8, 3, 4, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, missile: 'trollstones', gear: 'Heavy armour, hand weapon',
    heroics: ['Heroic Strength', 'Heroic Strike'], rules: ['Dominant (4)', 'Terror', 'Throw Stones (12", S8)'],
    flags: { monster: 1, terror: 1 },
    opts: [], look: { kind: 'mordorTroll', style: 'chief', height: 2.75 }
  },
  morannon_cap: {
    name: 'Morannon Orc Captain', side: 'evil', hero: 1, pts: 55, base: 25,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 5, 5, 6, 2, 2, 7, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: ['Heroic March'], rules: ['End the Race of Men'], flags: { endRace: 1 },
    opts: [{ id: 'sh', naam: 'Shield', pts: 5, shield: 1 }, { id: '2h', naam: 'Two-handed weapon', pts: 5, twoH: 1 }],
    look: { kind: 'orc', style: 'morannonCaptain', height: 1.22, shield: 'morannon', banner: 'mordor' }
  },
  mordor_cap: {
    name: 'Mordor Orc Captain', side: 'evil', hero: 1, pts: 45, base: 25, shieldBase: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 5, 4, 6, 2, 2, 7, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, shield, hand weapon',
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [], look: { kind: 'orc', style: 'mordorCaptain', height: 1.18, shield: 'mordor', banner: 'mordor' }
  },
  taskmaster: {
    name: 'Mordor Orc Taskmaster', side: 'evil', hero: 1, pts: 45, base: 25,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 5, 4, 5, 2, 2, 7, 7], mwf: [1, 1, 1],
    melee: { type: 'hand' }, missile: 'whip', gear: 'Whip, armour',
    heroics: ['Heroic March'], rules: ['Whips of the Master'], flags: { whips: 1 },
    opts: [], look: { kind: 'orc', style: 'taskmaster', height: 1.18, gear: { lash: 1, noBlade: 1 } }
  },
  mordor_shaman: {
    name: 'Mordor Orc Shaman', side: 'evil', hero: 1, pts: 50, base: 25, spear: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 5, 3, 5, 1, 2, 7, 7], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, spear',
    heroics: ['Heroic Channelling'], rules: [], flags: { furyKw: 'Mordor Orc' },
    powers: [['fury_mordor', 0, 3], ['curse', 12, 4], ['transfix', 12, 5]],
    opts: [{ id: 'warg', naam: 'Warg', pts: 20, mount: 'warg', notIn: ['ASL'] }],
    look: { kind: 'orc', style: 'mordorShaman', height: 1.14, gear: { skullStaff: 1, noBlade: 1 } }
  },
  kardush: {
    name: 'Kardûsh the Firecaller', side: 'evil', hero: 1, unique: 1, pts: 65, base: 25, spear: 1, legacy: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 5, 3, 4, 1, 2, 7, 5], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Armour, spear',
    heroics: ['Heroic Channelling'], rules: ['Heart of Darkness', 'Shadow Pawn'], flags: { heartDark: 1, shadowPawn: 1, furyKw: 'Mordor Orc' },
    powers: [['flameburst', 6, 3], ['fury_mordor', 0, 3]],
    opts: [], look: { kind: 'orc', style: 'kardush', height: 1.14, gear: { fireStaff: 1, noBlade: 1 } }
  },
  mordor_drummer: {
    name: 'Mordor Orc Drummer', side: 'evil', hero: 1, pts: 30, base: 25, drum: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 5, 4, 5, 1, 1, 7, 8], mwf: [0, 0, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, war drum (Mordor Orc)',
    heroics: [], rules: ['War drum (Mordor Orc)'], flags: { drumKw: 'Mordor Orc' },
    opts: [], look: { kind: 'orc', style: 'mordorDrummer', height: 1.14, gear: { chestDrum: 1, noBlade: 1 } }
  },
  orc_tracker: {
    name: 'Orc Tracker', side: 'evil', pts: 6, base: 25, legacy: 1, missile: 'orcbow',
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 4, 3, 3, 1, 1, 8, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon, Orc bow', rules: ['Mountain Dweller'], flags: { mountain: 1 },
    opts: [], look: { kind: 'orc', style: 'tracker', height: 1.12 }
  },
  morgul_stalker: {
    name: 'Morgul Stalker', side: 'evil', pts: 10, base: 25, legacy: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 5, 4, 4, 2, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: ['Stalk Unseen'], flags: { stalk: 1 },
    opts: [], look: { kind: 'orc', style: 'stalker', height: 1.05, gear: { dualBlade: 1 } }
  },
  mordor_orc: {
    name: 'Mordor Orc Warrior', side: 'evil', pts: 5, base: 25, must: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: [], flags: {},
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bow', naam: 'Orc bow', pts: 1, missile: 'orcbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 },
           { id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'orc', style: 'mordorOrc', height: 1.13, shield: 'mordor', banner: 'mordor' }
  },
  morannon_orc: {
    name: 'Morannon Orc Warrior', side: 'evil', pts: 8, base: 25,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 4, 4, 5, 1, 1, 8, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['End the Race of Men'], flags: { endRace: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'shsp', naam: 'Shield and spear', pts: 2, shield: 1, spear: 1 },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'orc', style: 'morannon', height: 1.2, shield: 'morannon', banner: 'mordor' }
  },
  mordor_troll: {
    name: 'Mordor Troll', side: 'evil', pts: 90, base: 60,
    kw: ['Troll', 'Mordor', 'Infantry', 'Monster'], stats: [6, 7, 5, 7, 7, 3, 4, 6, 8], mwf: null,
    melee: { type: 'hah' }, missile: 'trollstones', gear: 'Armour, hand-and-a-half weapon',
    rules: ['Dominant (3)', 'Terror', 'Throw Stones (12", S8)'], flags: { monster: 1, terror: 1, drumKw: 'Mordor' },
    opts: [{ id: 'drum', naam: 'War drum (Mordor)', pts: 25, drum: 1 }],
    look: { kind: 'mordorTroll', style: 'warrior', height: 2.5 }
  },
  spectre: {
    name: 'Spectre', side: 'evil', pts: 15, base: 25,
    kw: ['Spirit', 'Mordor', 'Infantry'], stats: [6, 2, 6, 3, 6, 1, 1, 4, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['Blades of the Dead', 'Spectral Walk', 'Terror', 'A Fell Light is in Them'],
    flags: { blades: 1, spectralWalk: 1, terror: 1, fellLight: 1 },
    opts: [], look: { kind: 'spectre', height: 1.3 }
  }
});

/* a named Ringwraith (Army of the Great Eye and Legions of Mordor, Legacy): the Ringwraith's rules plus its own */
const NAZGUL = (name, extra) => Object.assign({
  name, side: 'evil', hero: 1, unique: 1, pts: 130, base: 25, legacy: 1,
  kw: ['Spirit', 'Ringwraith', 'Mordor', 'Infantry'], melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
  heroics: ['Heroic Channelling'], opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }]
}, extra, {
  rules: WRAITH_RULES.concat(extra.rules || []), flags: Object.assign({}, WRAITH_FLAGS, extra.flags || {})
});

Object.assign(UNITS, {
  /* ===== Army of the Great Eye (Tabletop Admiral game data 2026.12.18, Legacy included) ===== */
  knight_umbar: NAZGUL('The Knight of Umbar', {
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Umbar', 'Infantry'], stats: [6, 5, 4, 4, 8, 1, 1, 4, 5], mwf: [2, 12, 2],
    gear: 'Armour of the Sundered Land (heavy armour), hand weapon', rules: ['Combat Mimicry', 'Armour of the Sundered Land'], flags: { mimicry: 1, sundered: 1 },
    powers: [['compel', 12, 4], ['drain', 12, 4], ['transfix', 12, 4], ['blackdart', 6, 4], ['enchant', 12, 5], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'umbar', height: 1.38 }
  }),
  betrayer: NAZGUL('The Betrayer', {
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Harad', 'Infantry'], stats: [6, 5, 4, 4, 8, 1, 1, 4, 4], mwf: [2, 14, 2],
    rules: ['Bane of Kings', 'Master of Poisons'], flags: { baneKings: 1, poisonMaster: 1 },
    powers: [['compel', 12, 4], ['drain', 12, 4], ['transfix', 12, 4], ['blackdart', 6, 4], ['panic', 12, 5], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'betrayer', height: 1.38 }
  }),
  undying: NAZGUL('The Undying', {
    stats: [6, 5, 4, 4, 8, 1, 1, 4, 4], mwf: [2, 18, 0], melee: { type: 'hah' }, gear: 'Heavy armour, hand-and-a-half weapon',
    rules: ['Arcana Leech', 'Eternal Willpower'], flags: { arcanaLeech: 1, eternalWill: 1 },
    powers: [['compel', 12, 3], ['transfix', 12, 3], ['drain', 12, 4], ['foil', 12, 4], ['blackdart', 6, 5], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'undying', height: 1.4 }
  }),
  shadow_lord: NAZGUL('The Shadow Lord', {
    stats: [6, 5, 4, 4, 8, 1, 1, 5, 4], mwf: [2, 14, 2],
    rules: ['Pall of Darkness'], flags: { pall: 1 },
    powers: [['compel', 12, 3], ['fog', 0, 3], ['transfix', 12, 3], ['drain', 12, 4], ['blackdart', 6, 5], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'shadowLord', height: 1.38 }
  }),
  dark_marshal: NAZGUL('The Dark Marshal', {
    stats: [6, 6, 4, 4, 8, 1, 1, 4, 4], mwf: [2, 14, 2],
    rules: ['Rule Through Fear'], flags: { ruleFear: 1 },
    powers: [['aura', 0, 3], ['compel', 12, 3], ['transfix', 12, 3], ['drain', 12, 4], ['blackdart', 6, 5], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'darkMarshal', height: 1.4 }
  }),
  dwimmerlaik: NAZGUL('The Dwimmerlaik', {
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Angmar', 'Infantry'], stats: [6, 5, 4, 4, 8, 1, 1, 4, 5], mwf: [0, 16, 2],
    melee: { type: '2h' }, gear: 'Heavy armour, two-handed weapon',
    rules: ['Sap Fortitude'], flags: { sapFort: 1 },
    powers: [['compel', 12, 3], ['transfix', 12, 3], ['curse', 12, 4], ['drain', 12, 4], ['blackdart', 6, 5], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'dwimmerlaik', height: 1.4 }
  }),
  tainted: NAZGUL('The Tainted', {
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Angmar', 'Infantry'], stats: [6, 5, 4, 4, 8, 1, 1, 4, 4], mwf: [2, 14, 2],
    rules: ['Miasmatic Presence', 'Seeping Decay'], flags: { miasma: 1, seeping: 1 },
    powers: [['compel', 12, 3], ['transfix', 12, 3], ['drain', 12, 4], ['blackdart', 6, 5], ['wither', 12, 5], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'tainted', height: 1.36 }
  }),
  khamul: NAZGUL('Khamûl the Easterling', {
    kw: ['Spirit', 'Ringwraith', 'Mordor', 'Easterling', 'Infantry'], stats: [6, 5, 4, 4, 8, 1, 1, 4, 5], mwf: [2, 12, 2],
    heroics: ['Heroic Challenge', 'Heroic Channelling', 'Heroic Strike'],
    rules: ['Essence Leech'], flags: { essenceLeech: 1 },
    powers: [['bladewrath', 12, 4], ['compel', 12, 4], ['transfix', 12, 4], ['drain', 12, 5], ['blackdart', 6, 6], ['instill', 0, 6]],
    look: { kind: 'wraith', style: 'khamul', height: 1.4 }
  }),
  gothmog: {
    name: 'Gothmog, Lieutenant of Sauron', side: 'evil', hero: 1, unique: 1, pts: 120, base: 25,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 5, 5, 4, 6, 2, 3, 5, 4], mwf: [3, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: ['Heroic Defence', 'Heroic March'], rules: ['Master of Battle (2+)', 'The Age of Men is Over', 'The time of the Orc has come'],
    flags: { masterBattle: 2, ageOfMen: 1, timeOfOrc: 1 },
    opts: [{ id: 'warg', naam: 'Warg', pts: 20, mount: 'warg' }, { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }],
    look: { kind: 'orc', style: 'gothmog', height: 1.2, shield: 'mordor', banner: 'mordor' }
  },
  enforcer: {
    name: 'Gothmog’s Enforcer', side: 'evil', hero: 1, unique: 1, pts: 55, base: 25,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 5, 4, 6, 2, 2, 7, 6], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: ['Heroic Defence'], rules: ['Gothmog’s Right Hand'], flags: { rightHand: 1 },
    opts: [], look: { kind: 'orc', style: 'enforcer', height: 1.24 }
  },
  shagrat: {
    name: 'Shagrat, Captain of Cirith Ungol', side: 'evil', hero: 1, unique: 1, pts: 110, base: 25,
    kw: ['Uruk-hai', 'Mordor', 'Mordor Uruk-hai', 'Infantry'], stats: [6, 6, 4, 5, 5, 3, 3, 5, 5], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Challenge', 'Heroic Strength', 'Heroic Strike'], rules: ['General Hunter', 'Hands off the shiny shirt; that’s mine!', 'Cleaving Blow'],
    flags: { generalHunter: 1, cleave: 1 },
    opts: [], look: { kind: 'uruk', style: 'shagrat', height: 1.3, shield: 'shagrat' }
  },
  gorbag: {
    name: 'Gorbag, Orc Captain', side: 'evil', hero: 1, unique: 1, pts: 60, base: 25,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 5, 5, 4, 5, 2, 2, 6, 5], mwf: [3, 2, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Challenge', 'Heroic Strike'], rules: ['Orcish Brawler', 'Adaptive Fighter'], flags: { brawler: 1, adaptive: 1 },
    opts: [], look: { kind: 'orc', style: 'gorbag', height: 1.16 }
  },
  zagdush: {
    name: 'Zagdush, Orc Captain', side: 'evil', hero: 1, unique: 1, pts: 60, base: 25, legacy: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 4, 4, 5, 3, 2, 6, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapons',
    heroics: ['Heroic Strength', 'Heroic Strike'], rules: ['Reckless Fighter'], flags: { reckless: 1 },
    opts: [], look: { kind: 'orc', style: 'zagdush', height: 1.16, gear: { dualBlade: 1 } }
  },
  goroth: {
    name: 'Goroth, Captain of the Morannon', side: 'evil', hero: 1, unique: 1, pts: 85, base: 25, legacy: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 5, 5, 5, 6, 2, 2, 6, 6], mwf: [2, 2, 2],
    melee: { type: '2h' }, gear: 'Heavy armour, two-handed weapon',
    heroics: ['Heroic Strike'], rules: ['Burly', 'Dominant (2)', '“Come here maggot!”'], flags: { burly: 1, maggot: 1 },
    opts: [], look: { kind: 'orc', style: 'goroth', height: 1.26 }
  },
  muzgur: {
    name: 'Muzgûr, Orc Shaman', side: 'evil', hero: 1, unique: 1, pts: 70, base: 25, legacy: 1, spear: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 6, 6], mwf: [2, 4, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, spear',
    heroics: ['Heroic Channelling', 'Heroic Defence'], rules: ['Power from Death'], flags: { powerDeath: 1 },
    powers: [['drain', 12, 3], ['wither', 12, 3], ['transfix', 12, 4]],
    opts: [], look: { kind: 'orc', style: 'muzgur', height: 1.16, gear: { skullStaff: 1, noBlade: 1 } }
  },
  razgush: {
    name: 'Razgush, War Leader of the North', side: 'evil', hero: 1, unique: 1, pts: 120, base: 25, legacy: 1, shieldBase: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 6, 4, 4, 7, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: 'hand', boneBreaker: 1 }, gear: 'Heavy armour, Bone-breaker (hand weapon), shield',
    heroics: ['Heroic Strength', 'Heroic Strike'], rules: ['Elfbane', 'Hatred (Elf)', 'The Beasts of Mirkwood', 'War Leader of the North', 'Bone-breaker'],
    flags: { bane: 'Elf', hatred: 'Elf', standFast: 12 },
    opts: [], look: { kind: 'orc', style: 'razgush', height: 1.24, shield: 'razgush' }
  },
  bg_cap: {
    name: 'Captain of the Black Guard', side: 'evil', hero: 1, pts: 70, base: 25, shieldBase: 1, legacy: 1,
    kw: ['Uruk-hai', 'Mordor', 'Mordor Uruk-hai', 'Infantry'], stats: [6, 5, 4, 5, 7, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, shield',
    heroics: ['Heroic March'], rules: ['“For the Dark Lord!”'], flags: { darkLord: 1 },
    opts: [], look: { kind: 'uruk', style: 'blackGuardCaptain', height: 1.32, shield: 'blackGuard', banner: 'mordor' }
  },
  bg_drummer: {
    name: 'Black Guard Drummer', side: 'evil', hero: 1, pts: 35, base: 25, drum: 1, legacy: 1,
    kw: ['Uruk-hai', 'Mordor', 'Mordor Uruk-hai', 'Infantry'], stats: [6, 4, 4, 5, 5, 1, 1, 6, 6], mwf: [0, 0, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, war drum (Mordor Uruk-hai)',
    heroics: [], rules: ['War drum (Mordor Uruk-hai)'], flags: { drumKw: 'Mordor Uruk-hai' },
    opts: [], look: { kind: 'uruk', style: 'blackGuard', height: 1.28, gear: { chestDrum: 1, noBlade: 1 } }
  },
  uruk_cap_m: {
    name: 'Mordor Uruk-hai Captain', side: 'evil', hero: 1, pts: 55, base: 25,
    kw: ['Uruk-hai', 'Mordor', 'Mordor Uruk-hai', 'Infantry'], stats: [6, 5, 4, 5, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic March'], rules: ['Cleaving Blow'], flags: { cleave: 1 },
    opts: [{ id: '2h', naam: 'Two-handed weapon', pts: 5, twoH: 1 }],
    look: { kind: 'uruk', style: 'mordorUrukCaptain', height: 1.3, banner: 'mordor' }
  },
  bn_marshal: {
    name: 'Black Númenórean Marshal', side: 'evil', hero: 1, pts: 70, base: 25, shieldBase: 1,
    kw: ['Man', 'Mordor', 'Infantry'], stats: [6, 5, 4, 4, 7, 2, 2, 5, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
    heroics: ['Heroic March'], rules: ['Terror', 'Visage of Terror'], flags: { terror: 1, visage: 1 },
    opts: [{ id: 'ahorse', naam: 'Armoured horse', pts: 25, mount: 'armouredHorse', onlyIn: ['AGE', 'LOM', 'BD'] },
           { id: 'lance', naam: 'Lance', pts: 5, lance: 1, onlyIn: ['AGE', 'LOM', 'BD'] }],
    look: { kind: 'man', style: 'blackNumenoreanCaptain', height: 1.36, shield: 'blackNumenor', banner: 'mordor' }
  },
  shelob: {
    name: 'Shelob', side: 'evil', hero: 1, unique: 1, pts: 100, base: 80,
    kw: ['Spider', 'Mordor', 'Infantry', 'Monster', 'Beast'], stats: [10, 7, 4, 7, 7, 1, 6, 6, 5], mwf: [0, 6, 0],
    melee: { type: 'hand' }, gear: 'Fangs (hand weapon)',
    heroics: [], rules: ['Dominant (4)', 'Monstrous Charge', 'Survival Instinct', 'Swift Movement', 'Terror', 'Venom', 'Lone Hunter',
                         'She is always hungry', 'She hungers for sweeter meats', 'Caught in a Web'],
    flags: { monster: 1, monstrousCharge: 1, survival: 1, swift: 1, terror: 1, venom: 1, loneHunter: 1, hungry: 1, sweeterMeats: 1, webBpa: 1 },
    opts: [], look: { kind: 'shelob', height: 1.9 }
  },
  guritz: {
    name: 'Guritz, Master of Reserves', side: 'evil', hero: 1, unique: 1, pts: 65, base: 25,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 5, 5, 6, 2, 2, 7, 6], mwf: [2, 2, 1],
    melee: { type: 'hah' }, gear: 'Heavy armour, two-handed weapon, hand weapon',
    heroics: ['Heroic March'], rules: ['Master of Reserves', 'End the Race of Men'], flags: { endRace: 1, reserves: 1 },
    opts: [], look: { kind: 'orc', style: 'guritz', height: 1.2 }
  },
  /* the Great Beast of Gorgoroth (War Beast): the builder entry is its Orc Commander, who rides the Beast */
  great_beast: {
    name: 'Orc Commander (Great Beast)', side: 'evil', hero: 1, pts: 175, base: 25, legacy: 1, spear: 1,
    entry: 'Great Beast of Gorgoroth', warBeast: 'gb_beast',
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 4, 5, 4, 5, 2, 2, 6, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, spear',
    heroics: [], rules: ['Plenty of Orcs'], flags: { plentyOrcs: 1 },
    opts: [], look: { kind: 'orc', style: 'beastCommander', height: 1.14, gear: { noBlade: 1 } }
  },
  gb_beast: {
    name: 'Great Beast of Gorgoroth', side: 'evil', pts: 0, base: 106, legacy: 1, beastOnly: 1,
    kw: ['Great Beast', 'Mordor', 'War Beast', 'Monster'], stats: [8, 4, 6, 6, 7, 3, 6, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Howdah (Defence 7, 9 Wounds, Shoot 5+)',
    rules: ['Dominant (6)', 'Large Target', 'Terror', 'Trample (3 Strength 6 hits)', 'Orc Archers', 'Irresistible Force', 'Immovable Object', 'Stampede'],
    flags: { warBeast: 1, monster: 1, largeTarget: 1, terror: 1, immovable: 1, orcArchers: 1 },
    trample: [3, 6], howdah: { d: 7, w: 9, sh: 5 }, seats: [[0, -.35, 2.5]],
    opts: [], look: { kind: 'greatBeast', height: 3.1 }
  },
  /* Siege Engines: the builder entry is the Siege Veteran, whose warband holds only the engine and its crew */
  catapult: {
    name: 'Mordor Orc Siege Veteran (War Catapult)', side: 'evil', hero: 1, pts: 150, base: 25,
    entry: 'Mordor War Catapult', siege: { engine: 'catapult', unit: 'mw_catapult', crew: [['siege_crew', 2], ['catapult_troll', 1]] },
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 8, 8], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 },
    opts: [{ id: 'flame', naam: 'Flaming Ammunition', pts: 10, ammo: 'flame' },
           { id: 'heads', naam: 'Severed Heads', pts: 20, ammo: 'heads' },
           { id: 'drum', naam: 'War drum (Mordor) for the Troll loader', pts: 25, crewDrum: 1 }],
    look: { kind: 'orc', style: 'siegeVeteran', height: 1.12 }
  },
  siege_bow: {
    name: 'Mordor Orc Siege Veteran (Siege Bow)', side: 'evil', hero: 1, pts: 50, base: 25,
    entry: 'Mordor Siege Bow', siege: { engine: 'siegeBow', unit: 'mw_siegebow', crew: [['siege_crew', 2]] },
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 8, 8], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 },
    opts: [{ id: 'flame', naam: 'Flaming Ammunition', pts: 10, ammo: 'flame' }],
    look: { kind: 'orc', style: 'siegeVeteran', height: 1.12 }
  },
  /* the engines themselves (Rules Manual p.150-153): Range, Strength, Defence and Wounds only. In the game an engine is a model that
     never Activates, has no Control Zone, is never Engaged, never counts as a model (Break Point, objectives) and counts as Strength 6. */
  mw_catapult: {
    name: 'Mordor War Catapult', side: 'evil', pts: 0, base: 106, engineOnly: 1,
    kw: ['Siege Engine', 'Mordor'], stats: [0, 0, 0, 10, 10, 0, 4, 0, 0], mwf: null,
    melee: { type: 'none', unarmed: 1 }, gear: 'Range 12"-96", Strength 10 (Large Siege Engine)',
    rules: ['Siege Engine (Large)', 'Arcing Shot', 'Troll Loader', 'Area Effect', 'Wall-breaker'],
    flags: { siegeEngine: 1, immovable: 1 },
    engine: { s: 10, min: 12, max: 96, large: 1, arcing: 1, area: 1, wallBreaker: 1, trollLoader: 1 },
    missile: 'catapult', opts: [], look: { kind: 'catapult', height: 2.6 }
  },
  mw_siegebow: {
    name: 'Mordor Siege Bow', side: 'evil', pts: 0, base: 40, engineOnly: 1,
    kw: ['Siege Engine', 'Mordor'], stats: [0, 0, 0, 8, 9, 0, 3, 0, 0], mwf: null,
    melee: { type: 'none', unarmed: 1 }, gear: 'Range 6"-48", Strength 8 (Small Siege Engine)',
    rules: ['Siege Engine (Small)', 'Direct Shot', 'Accurate', 'Piercing Shot'],
    flags: { siegeEngine: 1, immovable: 1 },
    engine: { s: 8, min: 6, max: 48, large: 0, direct: 1, accurate: 1, piercing: 1 },
    missile: 'siegebow', opts: [], look: { kind: 'siegeBow', height: 1.2 }
  },
  siege_crew: {
    name: 'Mordor Orc Siege Crew', side: 'evil', pts: 0, base: 25, crewOnly: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: [], flags: {},
    opts: [], look: { kind: 'orc', style: 'siegeCrew', height: 1.1 }
  },
  catapult_troll: {
    name: 'Mordor Troll (Catapult)', side: 'evil', pts: 0, base: 60, crewOnly: 1,
    kw: ['Troll', 'Mordor', 'Infantry', 'Monster'], stats: [6, 7, 4, 7, 6, 3, 4, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon', rules: ['Dominant (3)', 'Terror', 'Troll Loader'], flags: { monster: 1, terror: 1, drumKw: 'Mordor' },
    opts: [], look: { kind: 'mordorTroll', style: 'loader', height: 2.4 }
  },
  black_guard: {
    name: 'Black Guard of Barad-dûr', side: 'evil', pts: 12, base: 25, legacy: 1, shieldBase: 1,
    kw: ['Uruk-hai', 'Mordor', 'Mordor Uruk-hai', 'Infantry'], stats: [6, 4, 4, 5, 6, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, shield', rules: [], flags: {},
    opts: [{ id: 'banner', naam: 'Exchange shield for banner', pts: 25, banner: 1, noShield: 1 }],
    look: { kind: 'uruk', style: 'blackGuard', height: 1.28, shield: 'blackGuard', banner: 'mordor' }
  },
  bn_warrior: {
    name: 'Black Númenórean Warrior', side: 'evil', pts: 10, base: 25, shieldBase: 1,
    kw: ['Man', 'Mordor', 'Infantry'], stats: [6, 4, 4, 3, 6, 1, 1, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon', rules: ['Terror', 'Visage of Terror'], flags: { terror: 1, visage: 1 },
    opts: [], look: { kind: 'man', style: 'blackNumenorean', height: 1.32, shield: 'blackNumenor' }
  },
  bn_knight: {
    name: 'Black Númenórean Knight', side: 'evil', pts: 20, base: 25, shieldBase: 1, cavalry: 'armouredHorse', lance: 1,
    kw: ['Man', 'Mordor', 'Cavalry'], stats: [6, 4, 4, 3, 6, 1, 1, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon, lance, armoured horse', rules: ['Terror', 'Visage of Terror'], flags: { terror: 1, visage: 1 },
    opts: [{ id: 'banner', naam: 'Exchange lance for banner', pts: 25, banner: 1, noLance: 1, group: 'a' },
           { id: 'horn', naam: 'Exchange lance for war horn', pts: 25, horn: 1, noLance: 1, group: 'a' }],
    look: { kind: 'man', style: 'blackNumenorean', height: 1.32, shield: 'blackNumenor', banner: 'mordor' }
  },
  mordor_uruk: {
    name: 'Mordor Uruk-hai', side: 'evil', pts: 8, base: 25,
    kw: ['Uruk-hai', 'Mordor', 'Mordor Uruk-hai', 'Infantry'], stats: [6, 4, 4, 4, 4, 1, 1, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: ['Cleaving Blow'], flags: { cleave: 1 },
    opts: [{ id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'uruk', style: 'mordorUruk', height: 1.26 }
  },
  mordor_warg: {
    name: 'Mordor Warg Rider', side: 'evil', pts: 11, base: 25, cavalry: 'warg', must: 1,
    kw: ['Orc', 'Mordor', 'Mordor Orc', 'Cavalry'], stats: [6, 3, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, Warg', rules: [], flags: {},
    opts: [{ id: 'shts', naam: 'Shield and throwing spears', pts: 2, shield: 1, missile: 'tspear' },
           { id: 'bow', naam: 'Orc bow', pts: 1, missile: 'orcbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'ts', naam: 'Throwing spears', pts: 1, missile: 'tspear' }],
    look: { kind: 'orc', style: 'mordorOrc', height: 1.13, shield: 'mordor' }
  }
});

Object.assign(ARMY, {
  AGE: {
    naam: 'Army of the Great Eye', side: 'evil', newModels: 1,
    heroes: { witchking: 'legend',
              knight_umbar: 'valour', betrayer: 'valour', undying: 'valour', shadow_lord: 'valour', dark_marshal: 'valour', dwimmerlaik: 'valour',
              tainted: 'valour', khamul: 'valour', wraith_c: 'valour', gothmog: 'valour', mouth: 'valour', razgush: 'valour',
              shagrat: 'fortitude', gorbag: 'fortitude', zagdush: 'fortitude', goroth: 'fortitude', muzgur: 'fortitude', kardush: 'fortitude',
              bg_cap: 'fortitude', uruk_cap_m: 'fortitude', morannon_cap: 'fortitude', mordor_cap: 'fortitude', taskmaster: 'fortitude',
              troll_chief: 'fortitude', bn_marshal: 'fortitude', enforcer: 'fortitude', guritz: 'fortitude', great_beast: 'fortitude',
              mordor_shaman: 'minor', catapult: 'minor', siege_bow: 'minor',
              shelob: 'independent', mordor_drummer: 'independent', bg_drummer: 'independent' },
    warriors: ['mordor_orc', 'morannon_orc', 'mordor_uruk', 'black_guard', 'mordor_warg', 'mordor_troll', 'bn_warrior', 'bn_knight', 'orc_tracker', 'morgul_stalker'],
    regels: [
      ['The Great Eye', 'At the start of the game a Great Eye Marker is placed in your deployment zone. At the end of each Move Phase roll a D6: on a 2+ you move it up to 6", on a 1 your opponent moves it up to 12". Friendly models treat it as a banner; enemy models within 3" of it suffer -1 on Courage and Intelligence Tests. An enemy Ringbearer wearing the Ring within 3" of it in the End Phase is slain on a 3+.'],
      ['Composition', 'The General must be a Ringwraith.']
    ]
  },
  MM: {
    naam: 'Minas Morgul', side: 'evil',
    heroes: { witchking: 'legend', wraith_b: 'valour', kardush: 'fortitude', morannon_cap: 'fortitude', mordor_cap: 'fortitude', taskmaster: 'fortitude',
              mordor_shaman: 'minor', mordor_drummer: 'independent' },
    warriors: ['mordor_orc', 'morannon_orc', 'mordor_troll', 'spectre', 'orc_tracker', 'morgul_stalker'],
    regels: [
      ['The Dead City', 'Mordor Orc Captains and Mordor Orc Warriors gain the Blades of the Dead special rule.'],
      ['Call of Morgul', 'An enemy Ringbearer suffers -1 when rolling for Sauron’s Will.'],
      ['Lead through fear', 'Friendly Orc models within 3" of a friendly Spirit model automatically pass Courage Tests to charge a model with Terror.'],
      ['Composition', 'The Witch-king of Angmar is compulsory and always the General.']
    ]
  },
  BG: {
    naam: 'The Black Gate', side: 'evil',
    heroes: { mouth: 'valour', wraith_c: 'fortitude', troll_chief: 'fortitude', morannon_cap: 'fortitude', mordor_cap: 'fortitude', taskmaster: 'fortitude',
              mordor_shaman: 'minor' },
    // Greatest of the Trolls: the Mordor Troll Chieftain that is the General is a Hero of Valour
    genTier: { troll_chief: 'valour' },
    warriors: ['mordor_orc', 'morannon_orc', 'mordor_troll'],
    regels: [
      ['Greatest of the Trolls', 'The Mordor Troll Chieftain that is your General is a Hero of Valour and gains Fearless and one extra point each of Might, Will and Fate.'],
      ['The Hordes of Mordor', 'Friendly Mordor Orcs Engaged in a Combat gain +1 To Wound when making Strikes against an outnumbered opponent (supporters do not count).'],
      ['Temptation of Sauron', 'At the start of each Move Phase, before Heroic Actions, you may choose one enemy model on the battlefield. It takes an Intelligence Test; if it fails, you move it up to its Move (and may make it charge). It cannot move later that Move Phase.'],
      ['Composition', 'A Mordor Troll Chieftain is compulsory and always the General, and the Mouth of Sauron is compulsory. In this army a Ringwraith must ride a Fell Beast.']
    ]
  }
});

Object.assign(MISSILES, {
  blackdart: { naam: 'Black Dart', r: 6, s: 6 },
  // the shot of a Siege Engine: range and Strength come from the engine's own profile (UNITS[...].engine)
  catapult: { naam: 'Mordor War Catapult', r: 96, s: 10, siege: 1 },
  siegebow: { naam: 'Mordor Siege Bow', r: 48, s: 8, siege: 1 }
});

Object.assign(RULE_TEXT, {
  'Will of Evil': ['In the End Phase it gives up 1 Will point if it was in one or more fights that turn (not if it fought an Invisible model). At 0 Will it is banished and removed. It cannot use its last Will point to cast a power. It ignores the Invisible special rule.', 1],
  'Harbinger of Evil (6")': ['Enemy models within 6" suffer -1 on Courage Tests (not cumulative with similar rules). Models with Harbinger of Evil are unaffected by enemy Harbingers.', 1],
  'Crown of Morgul': ['Enemies within 6" of the Witch-king, or charging him, cannot use rules that let them pass Courage Tests automatically (Heroic Resolve still works). Once per game, at the start of a Fight Phase, his blade ignites: until the end of the turn every model wounded by his Strikes is Set Ablaze.', 1],
  'Sense of impending doom': ['Enemy models within 6" of the Mouth of Sauron cannot re-roll 1s in a Duel Roll (no army in War Table re-rolls Duel 1s yet).', 1],
  'End the Race of Men': ['+1 Fight while Engaged in Combat with an enemy Man model.', 1],
  'Whips of the Master': ['When a friendly Hero within 6" declares a Heroic Move or Heroic March, roll a D6: on a 4+ the Might point is not spent.', 1],
  'Heart of Darkness': ['At the start of the Move Phase, before Heroic Actions, Kardûsh may remove a friendly Orc Warrior within 6" as a casualty to regain D3 Will points spent earlier.', 1],
  'Shadow Pawn': ['At the start of the Move Phase, before Heroic Actions, if Kardûsh is within 6" of a friendly Ringwraith he may be removed as a casualty: one friendly Ringwraith within 6" of him regains D6 Will points spent earlier.', 1],
  'War drum (Mordor Orc)': ['In the Declare Heroic Actions step of each Move Phase he may declare a Heroic March for free (War Drum), without Might. He then always calls At the Double! when he Activates: 12" range, only for friendly Mordor Orcs that have not yet moved; they move 3" further (5" when mounted), must end within 12" of him and cannot charge. Models cannot gain from both a war drum and a Heroic March in one turn.', 1],
  'War drum (Mordor)': ['In the Declare Heroic Actions step of each Move Phase it may declare a Heroic March for free (War Drum), without Might. It then always calls At the Double! when it Activates: 12" range, only for friendly Mordor models that have not yet moved; they move 3" further (5" when mounted), must end within 12" of it and cannot charge.', 1],
  'Blades of the Dead': ['Its Strikes do not compare Strength with Defence: the target counts its Defence as 10 minus its Courage (Courage 4+ means Defence 6).', 1],
  'Spectral Walk': ['Never slowed by Difficult Terrain, and always passes Jump Tests.', 1],
  'A Fell Light is in Them': ['At the end of its move it may choose an enemy within 12" and in sight: that model takes an Intelligence Test, and if it fails it is moved up to its Move straight towards the Spectre (stopping at other enemies’ Control Zones and obstacles), possibly charging the Spectre. It cannot move again that turn or use Active abilities.', 1],
  'The Dead City': ['Mordor Orc Captains and Mordor Orc Warriors gain Blades of the Dead (Minas Morgul).', 1],
  'Greatest of the Trolls': ['The General of The Black Gate: a Hero of Valour with Fearless and +1 Might, Will and Fate.', 1],
  // Army of the Great Eye
  'Combat Mimicry': ['At the start of the Fight Phase, before Heroic Actions, he may spend a Will point: he picks one enemy he is fighting and may use its Fight, Attacks and/or Strength (any mix) until the End Phase.', 1],
  'Armour of the Sundered Land': ['Unique heavy armour. He only loses a Will point for a fight (Will of Evil) if his side loses a Combat in the Fight Phase.', 1],
  'Bane of Kings': ['Must re-roll all failed To Wound rolls, with Shooting Attacks and Strikes.', 1],
  'Master of Poisons': ['At the start of the Move Phase, before Heroic Actions, he may spend a Will point: until the End Phase, friends with Poisoned Attacks within 6" re-roll every failed To Wound roll of those attacks, not just 1s.', 1],
  'Arcana Leech': ['At the start of the Move Phase, before Heroic Actions, he may spend a Will point: until the End Phase he regains a spent Will point each time another model casts a Magical Power successfully within 6".', 1],
  'Eternal Willpower': ['The Undying can spend Will points as if they were Fate points.', 1],
  'Pall of Darkness': ['At the start of the Move Phase, before Heroic Actions, he may spend a Will point: until the End Phase, shots at him or at any model within 6" of him only hit on a 6.', 1],
  'Rule Through Fear': ['At the start of the Fight Phase, before Heroic Actions, he may spend a Will point: until the End Phase friendly Warriors treat him as a banner with a 6" range.', 1],
  'Sap Fortitude': ['At the start of the Move Phase, before Heroic Actions, he may spend a Will point: until the End Phase an enemy Hero within 6" that declares a Heroic Action takes an Intelligence Test; if it fails, the action is cancelled and the Might point lost.', 1],
  'Miasmatic Presence': ['At the start of the Move Phase, before Heroic Actions, he may spend a Will point: until the End Phase, Warriors (friend and foe) within 6" of him cannot use Stand Fast or take part in Heroic Actions.', 1],
  'Seeping Decay': ['At the start of the Fight Phase, before Heroic Actions, roll a D6 for every non-Spirit model touching him (friend or foe; rider and Mount apart): a natural 6 is a Wound.', 1],
  'Essence Leech': ['Each enemy he slays in a fight gives back a spent Will point. At the start of the Fight Phase, before Heroic Actions, he may spend a Will point for +1 Fight, Strength or Attacks until the End Phase (not his Mount).', 1],
  'Master of Battle (2+)': ['When an enemy Hero within 6" declares a Heroic Action, roll a D6: on a 2+ he may declare one of the same kind for free, even without Might or the action itself. If it fails he may still declare one he could anyway, paying the Might.', 1],
  'The Age of Men is Over': ['Friendly Mordor Orcs within 3" of Gothmog (12" in the Army of Gothmog) have Hatred (Man): +1 To Wound with Strikes on Man models.', 1],
  'The time of the Orc has come': ['Once per game, at the start of a Fight Phase: until the end of the turn friendly Mordor Orcs within 12" of Gothmog (the whole battlefield in the Army of Gothmog) re-roll failed To Wound rolls with Strikes.', 1],
  'Gothmog’s Right Hand': ['While the Enforcer is within 3" of Gothmog, Gothmog may pay for a Heroic Move or March with the Enforcer\'s Will points, and may measure With Me! or At the Double! from the Enforcer.', 1],
  'Elfbane': ['Each successful Strike on an Elf causes D3 Wounds instead of 1.', 1],
  'Hatred (Elf)': ['+1 To Wound with Strikes on Elf models.', 1],
  'The Beasts of Mirkwood': ['He may take Bat Swarms, Mirkwood Giant Spiders, Mirkwood Hunting Spiders and Fell Wargs in his Warband even when the list does not have them.', 1],
  'War Leader of the North': ['His Stand Fast! reaches 12" instead of 6".', 1],
  'Bone-breaker': ['Unique hand weapon. Enemies with an Elven weapon fighting him, or supporting a model fighting him, get no bonus in the roll-off of a drawn Duel.', 1],
  'Hands off the shiny shirt; that’s mine!': ['In scenarios where Objectives are carried, during his move he may pick a friend within 3" carrying one and take an Intelligence Test: passed, he takes it. He may carry several (no War Table scenario has carried Objectives yet).', 1],
  'Cleaving Blow': ['A natural 6 To Wound with a Strike that wounds does 2 Wounds instead of 1.', 1],
  'Orcish Brawler': ['While outnumbered in a Combat his Attacks are 3.', 1],
  'Adaptive Fighter': ['If he wins the Duel, before anyone Backs Away he picks one enemy of the fight and Backs it Away in the direction he chooses.', 1],
  'Reckless Fighter': ['At the start of each of his Combats he may take -1 Defence and +1 Strength until it is resolved.', 1],
  '“Come here maggot!”': ['When he suffers a Wound, before Fate, he rolls a D6: on a 2+ a friendly Mordor Orc within 1" takes the Wound instead.', 1],
  'Power from Death': ['Each enemy he slays in a fight gives back a spent Will point.', 1],
  '“For the Dark Lord!”': ['While a friendly Ringwraith is on the battlefield his Courage is 4+.', 1],
  'Visage of Terror': ['An enemy that fails its Terror test to charge him ends its Activation at once; it cannot shoot this turn or move in a Heroic Combat.', 1],
  'Master of Reserves': ['When rolling for Warbands to arrive (or where a Warband deploys) he may change his Warband\'s roll by 1, and the others\' too while he is on the battlefield (Hold Ground and Reconnoitre).', 1],
  'Plenty of Orcs': ['If he would lose his last Wound while riding the Great Beast, the Howdah suffers the Wound instead. If the Great Beast is slain, he is slain too.', 1],
  'Siege Veteran': ['A Minor Hero whose Warband holds only his Siege Engine and its crew. He may use his Might on its To Hit, Scatter and To Wound rolls.', 1],
  'Swift Movement': ['Never slowed by Difficult Terrain (except water); crosses obstacles without Jump or Climb Tests.', 1],
  'Venom': ['Re-rolls every failed To Wound roll with Strikes. At the end of the Combat, one enemy this model wounded but did not slay rolls a D6: on a natural 6 it suffers another Wound.', 1],
  'Lone Hunter': ['Never part of another model\'s Warband, and never benefits from other models\' Heroic Actions.', 1],
  'She is always hungry': ['At the start of her Activation, if not in a fight, she may slay a friend within 1": until the end of the turn she may re-roll one dice in each of her Duel Rolls.', 1],
  'She hungers for sweeter meats': ['+1 Attack while fighting an enemy Man, Elf, Dwarf or Hobbit.', 1],
  'Caught in a Web': ['Instead of Striking she may pick one enemy of the fight: it suffers a Strength 8 hit and, if it lives, is Paralysed (it does not recover when she is gone).', 1],
  'War drum (Mordor Uruk-hai)': ['In the Declare Heroic Actions step of each Move Phase he may declare a Heroic March for free (War Drum), without Might. He then always calls At the Double! when he Activates: 12" range, only for friendly Mordor Uruk-hai that have not yet moved; they move 3" further (5" when mounted), must end within 12" of him and cannot charge.', 1],
  'Trample (3 Strength 6 hits)': ['A War Beast does not move normally: it pivots to face any way, then moves its full Move straight ahead (it must move if it can). Every model it touches suffers 3 Strength 6 hits (Cavalry: rider and Mount); a survivor stops it, counting as a charge. It crosses obstacles up to 2" and Difficult Terrain, never woods. Two War Beasts meeting deal three Strength 8 hits to each other. It can still Trample when charged if the chargers\' Strength together is not more than its own; they are Trampled first.', 1],
  'Orc Archers': ['The Orcs in the Howdah are not models. In the Shoot Phase the Howdah shoots once per Wound it has left, with its Shoot 5+ and Orc bows, even when the Beast moved more than half (and with no -1 for moving). Range from the Beast\'s base.', 1],
  'Irresistible Force': ['If the War Beast Trampled into a fight and wins it, every enemy in that fight with Strength up to its own is knocked Prone.', 1],
  'Immovable Object': ['Never knocked Prone, Hurled or Barged, never Trapped, and never Backs Away: its opponents do. Between two such models, the smaller one Backs Away (same size: D6, 1-3 Evil\'s, 4+ Good\'s).', 1],
  'Stampede': ['Each Wound it suffers calls for a Courage Test on its Commander\'s Courage (its own if he is gone or Transfixed). If one fails, it Stampedes at the start of its next Activation: the opponent turns it and it Tramples its full Move; off the board it is lost with its riders, and into terrain it takes three Strength 8 hits. Without riders it tests at the start of each Activation. A slain War Beast drops its riders: Falling Damage, then Prone.', 1],
  'Siege Engine (Large)': ['Never Activates and is never a model (Break Point, objectives). Three models that touch it at the start of the Move Phase may push it (a Monster counts as three) up to the slowest one\'s Move, or just turn it. It shoots if not moved, with two crew touching it who are not fighting, in its 45° arc; turned that turn it is -1 To Hit. Battlefield Targets that are hit may scatter (D6: 1 wide, 2-5 slight deviation, 6 dead on); a Wound slays them outright. An enemy touching it in the End Phase that did nothing but move disables it.', 1],
  'Siege Engine (Small)': ['As a Large Siege Engine, but two models move it and one crew can fire it.', 1],
  'Arcing Shot': ['Needs no line of sight when a friend sees the target, and makes no In The Way tests (except for the Howdah over a War Beast).', 1],
  'Direct Shot': ['Needs line of sight, also to a model the shot scatters to, and makes In The Way tests as usual.', 1],
  'Troll Loader': ['If the Troll is one of the models firing the War Catapult, it may re-roll the To Hit roll.', 1],
  'Area Effect': ['When the actual target is a Battlefield Target, every other model within 2" of it suffers a Strength 5 hit and, if it survives, is knocked Prone.', 1],
  'Wall-breaker': ['Against a Siege Target it rolls two dice To Wound and keeps the best, and a Wound does D3 Wounds.', 1],
  'Accurate': ['Its shots scatter only 3" instead of 6".', 1],
  'Piercing Shot': ['A model of Strength 5 or less that is hit is flung D6" straight away from it; models it passes over suffer a Strength 5 hit and are knocked Prone. Striking terrain or a Strength 6+ model stops it and both suffer a Strength 6 hit. It lands Prone.', 1],
  'Flaming Ammunition': ['May re-roll failed To Wound rolls against Siege Targets.', 1],
  'Severed Heads': ['Instead of rolling To Wound, the actual target and every enemy within 3" of it take a Courage Test; those that fail flee and are removed.', 1],
  'The Great Eye': ['A Great Eye Marker starts in your deployment zone. At the end of each Move Phase roll a D6: on a 2+ you place it within 6" of where it was, on a 1 your opponent places it within 12". Your models treat it as a banner; enemies within 3" suffer -1 on Courage and Intelligence Tests. An enemy Ringbearer (not Sauron) wearing the Ring within 3" of it in the End Phase is slain on a 3+.', 1]
});

Object.assign(POWERS, {
  drain:       { naam: 'Drain Courage',       dur: 'i', enemy: 1, tekst: 'The target’s Courage worsens by 1 for the rest of the game (Courage 5+ becomes 6+). Against Cavalry it is the rider.' },
  blackdart:   { naam: 'Black Dart',          dur: 'i', enemy: 1, tekst: 'One Strength 6 hit. Against Cavalry the caster chooses rider or Mount.' },
  wither:      { naam: 'Wither',              dur: 'i', enemy: 1, tekst: 'The target’s Strength drops by 1 for the rest of the game; at Strength 0 it is slain. Against Cavalry the caster chooses rider or Mount.' },
  fury_mordor: { naam: 'Fury (Mordor Orc)',   dur: 'e', self: 1, kw: 'Mordor Orc', tekst: 'Friendly Mordor Orcs within 6" of the caster automatically pass Courage Tests.' },
  aura:        { naam: 'Aura of Command',     dur: 'e', self: 1, tekst: 'The caster and all friendly models within 6" automatically pass Courage Tests.' },
  panic:       { naam: 'Panic Steed',         dur: 'i', enemy: 1, cav: 1, tekst: 'An enemy Cavalry model: its Mount flees and is removed, and the rider is Knocked Flying.' }
});
POWERS.banish = Object.assign({}, POWERS.banish, { tekst: 'A Spirit model suffers 1 Wound. Against Cavalry the caster chooses rider or Mount.' });
