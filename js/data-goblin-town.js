/* War Table – Goblin-town (GT). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.31), compared unit by unit.
   In js/game: the songs of the Goblin King (07, goblinSong; 02, singing), Strength in Numbers (06, courageBonus), prisoners (06, takePrisoner; 12, prisonerVP),
   Blubbery Mass (06, wound), Goblin Projectile (11, doShoot), Swap with Me (12, swapWithMe), the Goblin Scribe (08, isLoad; 09, scribeCommand), The Precious (04, lustTargets). */
Object.assign(MISSILES, { goblinshot: { naam: 'Goblin Projectile', r: 12, s: 8, thrown: 1, goblinShot: 1 } });
Object.assign(UNITS, {
  goblin_king: {
    name: 'The Goblin King', side: 'evil', hero: 1, unique: 1, pts: 150, base: 40,
    kw: ['Goblin', 'Goblin-town', 'Infantry', 'Monster'], stats: [6, 6, 5, 5, 5, 3, 3, 6, 6], mwf: [3, 2, 1],
    melee: { type: '2h' }, missile: 'goblinshot', gear: 'Two-handed weapon',
    heroics: ['Heroic Challenge', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Burly', 'Cave Dweller', 'Resistant to Magic', 'Terror', 'Relentless Advance (Goblin King)', 'Blubbery Mass', 'Goblin Projectile'],
    flags: { monster: 1, burly: 1, caveDweller: 1, resistMagic: 1, terror: 1, relentless: ['Goblin'], blubber: 1, goblinProjectile: 1 },
    opts: [], look: { kind: 'troll', height: 2.1 }
  },
  grinnah: {
    name: 'Grinnah', side: 'evil', hero: 1, unique: 1, pts: 50, base: 25,
    kw: ['Goblin', 'Goblin-town', 'Infantry'], stats: [5, 3, 5, 4, 4, 2, 2, 7, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, missile: 'whip', gear: 'Hand weapon, whip',
    heroics: ['Heroic Challenge'], rules: ['Cave Dweller', 'Chittering Hordes', 'Swap with Me'], flags: { caveDweller: 1, chittering: 1, swapWithMe: 1 },
    opts: [], look: { kind: 'goblin', height: 1.1 }
  },
  goblin_scribe: {
    name: 'The Goblin Scribe', side: 'evil', hero: 1, unique: 1, pts: 50, base: 60,
    kw: ['Goblin', 'Goblin-town', 'Infantry'], stats: [0, 1, 5, 2, 2, 1, 1, 7, 7], mwf: [0, 1, 1],
    melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed',
    heroics: [], rules: ['Immobile', 'The Goblin King’s Command'], flags: { unarmed: 1, immobile: 1, kingsCommand: 1 },
    opts: [], look: { kind: 'goblin', height: 1.5 }
  },
  gollum: {
    name: 'Gollum', side: 'evil', hero: 1, unique: 1, pts: 40, base: 25, ring: 1,
    kw: ['Hobbit', 'Goblin-town', 'Infantry'], stats: [5, 4, 4, 4, 4, 2, 2, 6, 5], mwf: [1, 0, 1],
    melee: { type: 'hand' }, gear: 'Strangling fingers, the One Ring',
    heroics: [], rules: ['Cave Dweller', 'Mountain Dweller', 'Stalk Unseen', 'The Precious', 'The One Ring'], flags: { caveDweller: 1, mountain: 1, stalk: 1, precious: 1 },
    opts: [], look: { kind: 'goblin', height: 1.0 }
  },
  goblin_captain: {
    name: 'Goblin Captain', side: 'evil', hero: 1, pts: 40, base: 25,
    kw: ['Goblin', 'Goblin-town', 'Infantry'], stats: [5, 3, 5, 4, 4, 2, 2, 7, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: ['Heroic March'], rules: ['Cave Dweller', 'Chittering Hordes'], flags: { caveDweller: 1, chittering: 1 },
    opts: [], look: { kind: 'goblin', height: 1.1 }
  },
  goblin_warrior: {
    name: 'Goblin Warrior', side: 'evil', pts: 5, base: 25,
    kw: ['Goblin', 'Goblin-town', 'Infantry'], stats: [5, 2, 5, 3, 3, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: [], rules: ['Cave Dweller', 'Chittering Hordes'], flags: { caveDweller: 1, chittering: 1 },
    opts: [{ id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'goblin', height: 1.0 }
  }
});
Object.assign(RULE_TEXT, {
  'Relentless Advance (Goblin King)': ['When he Charges he may move through friendly Goblins: each of them suffers a Strength 3 hit, and any he ends his Move on top of is slain. War Table only does this when there is no clear way to the enemy.', 1],
  'Blubbery Mass': ['Each Wound he suffers is prevented on a 3+ (4+ against an Elven missile weapon). Magical Powers and Elven weapons in combat ignore this.', 1],
  'Goblin Projectile': ['In the Shoot Phase, in base contact with a friendly Goblin and neither of them in combat, he may throw that Goblin (12", Strength 8). The Goblin is lost, and whoever is hit is knocked Prone.', 1],
  'Swap with Me': ['At the start of the Fight Phase, before Heroic Actions, Grinnah may swap places with a friendly Goblin on a 25 mm base within 3".', 1],
  'Immobile': ['The Scribe cannot Move and is always Trapped when it loses a Duel. Friendly models may carry it as a Heavy Object.', 1],
  'The Goblin King’s Command': ['If the Goblin King calls With Me! in a Heroic Move within 6" of the Scribe, it counts for every friend on the battlefield, and they need not end near him. Once per turn a friendly Goblin Hero who begins his Activation within 3" of the Scribe may spend a Might Point to give one back to the Goblin King.', 1],
  'The Precious': ['When Gollum moves he must Charge an enemy Ringbearer if he can. If he slays the Ringbearer in combat, the One Ring is his.', 1]
});
Object.assign(OPEN_LISTS, { goblin_town: 'GT' });
Object.assign(ARMY, {
  GT: {
    naam: 'Goblin-town', side: 'evil', folPlus: { goblin_king: 6, grinnah: 6, goblin_scribe: 6, goblin_captain: 6 }, tiers: { gollum: 'independent' },
    heroes: { goblin_king: 'legend', grinnah: 'fortitude', goblin_scribe: 'fortitude', goblin_captain: 'fortitude', gollum: 'independent' },
    warriors: ['goblin_warrior', 'gollum'],
    regels: [
      ['“I Feel A Song Coming On”', 'Each turn, once Priority is known, the Goblin King may sing one of his four songs until the end of the turn, but not the song of the turn before. Batter and beat: other Goblins treat him as a banner with a range of 6". Yammer and yelp: other Goblins within 6" cause Terror. Abominations: other Goblins within 6" ignore a Wound on a natural 6. Bones will be shattered: other Goblins within 6" re-roll To Wound rolls of 1 in Strikes.'],
      ['Strength in Numbers', 'While this army is not Broken, friendly Goblins have +1 on Courage Tests to Charge a model with Terror.'],
      ['“If they won’t talk, we’ll make them squawk!”', 'An enemy Hero (no Monster) slain in combat by the Goblin King or Grinnah becomes his prisoner, one at most for each of them. A prisoner is worth 1 Victory Point at the end of the battle if his captor is still alive, up to 20 Victory Points in all.'],
      ['“Down down down in Goblin-town”', 'The warband of each Goblin Hero may hold six more models.'],
      ['Composition', 'The Goblin King must be included, and he is always the General.']
    ]
  }
});
