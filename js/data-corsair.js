// The Corsair Fleets (COR): a draft, closed for players. Profiles and points against Tabletop Admiral (game data 2026.12.18).
// Built now: Corsair Captain, Corsair Captain Leader, Corsair of Umbar, Corsair Crossbowman, Corsair Bo'sun, Delgamar and Dalamyr. Left out for now (see the PR): the Corsair Reaver (Mindless Killers),
// the Corsair Ballista and Siege Crew (siege), and Ballistae Assault. The Fleetmaster and The Last Stroke of Doom are built (see the flag chain and S() in game.js).
Object.assign(MISSILES, {
  smoke: { naam: 'Smoke Bombs', r: 6, s: 1, thrown: 1, smoke: 1 }   // Dalamyr: throwing weapons at Strength 1 (Tabletop Admiral)
});

Object.assign(UNITS, {
  dalamyr: {
    name: 'Dalamyr, Fleetmaster of Umbar', side: 'evil', hero: 1, unique: 1, pts: 100, base: 25,
    kw: ['Man', 'Corsair', 'Umbar', 'Infantry'], stats: [6, 6, 3, 4, 4, 3, 2, 6, 4], mwf: [2, 2, 3],
    melee: { type: 'hand' }, missile: 'smoke', gear: 'Hand weapon, throwing weapons, Smoke Bombs',
    heroics: ['Heroic Defence', 'Heroic Strike'], rules: ['Backstabbers', 'Bane of Kings', 'Stalk Unseen', 'Preternatural Agility'],
    flags: { backstab: 1, baneKings: 1, stalk: 1, agility: 1 },
    opts: [], look: { kind: 'man', style: 'numenorCaptain', height: 1.3 }
  }
});

Object.assign(UNITS, {
  corsair_captain: {
    name: 'Corsair Captain', side: 'evil', hero: 1, pts: 55, base: 25,
    kw: ['Man', 'Corsair', 'Umbar', 'Infantry'], stats: [6, 5, 3, 4, 4, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: '2h' }, gear: 'Light armour, hand weapon, two-handed weapon, throwing weapons',
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [], look: { kind: 'man', style: 'numenorCaptain', height: 1.3 }
  },
  corsair_captain_leader: {
    name: 'Corsair Captain Leader', side: 'evil', hero: 1, pts: 55, base: 25,
    kw: ['Man', 'Corsair', 'Umbar', 'Infantry'], stats: [6, 5, 3, 4, 4, 3, 3, 6, 6], mwf: [2, 1, 1],
    melee: { type: '2h' }, gear: 'Light armour, hand weapon, two-handed weapon and throwing weapons',
    heroics: ['Heroic March'], rules: ['Fearless', 'Sharpshooter'], flags: { fearless: 1, sharpshooter: 1 },
    opts: [], look: { kind: 'man', style: 'numenorCaptain', height: 1.3 }
  },
  corsair_crossbowman: {
    name: 'Corsair Crossbowman', side: 'evil', pts: 10, base: 25,
    kw: ['Man', 'Corsair', 'Umbar', 'Infantry'], stats: [6, 4, 4, 3, 3, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, missile: 'crossbow', gear: 'Hand weapon, crossbow, Pavise',
    heroics: [], rules: ['Pavise'], flags: { pavise: 1 },
    opts: [], look: { kind: 'man', style: 'numenorCaptain', height: 1.3 }
  },
  corsair_bosun: {
    name: "Corsair Bo'sun", side: 'evil', hero: 1, pts: 50, base: 25,
    kw: ['Man', 'Corsair', 'Umbar', 'Infantry'], stats: [6, 4, 3, 4, 4, 2, 2, 6, 6], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Light armour, hand weapon, spear, throwing weapons',
    heroics: ['Heroic March'], rules: ['Commanding Bellow'], flags: { commandingBellow: 1 },
    opts: [], look: { kind: 'man', style: 'numenorCaptain', height: 1.3 }
  },
  delgamar: {
    name: 'Delgamar, Gatemaster of Umbar', side: 'evil', hero: 1, unique: 1, pts: 75, base: 25, must: 0,
    kw: ['Man', 'Corsair', 'Umbar', 'Infantry'], stats: [6, 5, 3, 4, 5, 3, 2, 6, 6], mwf: [3, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, throwing weapons, whip',
    heroics: [], rules: ['Ruthless Commander'], flags: { ruthless: 1 },
    opts: [], look: { kind: 'man', style: 'numenorCaptain', height: 1.3 }
  },
  corsair_of_umbar: {
    name: 'Corsair of Umbar', side: 'evil', pts: 8, base: 25, must: 1,
    kw: ['Man', 'Corsair', 'Umbar', 'Infantry'], stats: [6, 4, 4, 3, 3, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Light armour, hand weapon',
    heroics: [], rules: [], flags: {},
    opts: [{ id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'man', style: 'numenorCaptain', height: 1.3 }
  }
});

Object.assign(ARMY, {
  COR: {
    naam: 'Corsair Fleets', side: 'evil',
    heroes: { corsair_captain: 'fortitude', corsair_captain_leader: 'fortitude', corsair_bosun: 'fortitude', delgamar: 'valour', dalamyr: 'legend' },
    warriors: ['corsair_of_umbar', 'corsair_crossbowman'],
    regels: []
  }
});
