/* War Table – the Army of Gundabad (GUN), open for players. Profiles, points, tiers, wargear and rules from Tabletop Admiral
   (list "Army of Gundabad"), compared unit by unit on 2026-12-25; the engine side is in game.js (search for Gundabad).
   Tabletop Admiral has two texts for Mercenary Ambush: the one built here takes an Intelligence Test at the end of the Activation Phase, terms of
   the Rules Manual 2024; the other speaks of a "Move phase" as the older edition does. Loaded after data-harad-army.js. */

Object.assign(UNITS, {
  /* ===== Army of Gundabad ===== */
  azog: {
    name: 'Azog, the Defiler', side: 'evil', hero: 1, unique: 1, pts: 175, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 7, 4, 5, 5, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: 'hand' }, gear: 'Hand weapons',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strength', 'Heroic Strike'], rules: ['Burly', 'General of the North', 'I am the Master'],
    mustMount: { GUN: ['harm'] },   // Tabletop Admiral: Heavy Armour is required in this list
    flags: { burly: 1, standFast: 12, standFastKw: 'Orc' },
    opts: [{ id: 'harm', naam: 'Heavy armour', pts: 10, armour: 2 }, { id: 'flail', naam: 'Stone Flail', pts: 15, flail: 1, hahGear: 1 }],
    look: { kind: 'orc', style: 'captain', height: 1.45 }
  },
  bolg: {
    name: 'Bolg, Spawn of Azog', side: 'evil', hero: 1, unique: 1, pts: 175, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 7, 4, 5, 7, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: '2h' }, gear: 'Heavy armour, two-handed weapon',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strength', 'Heroic Strike'], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Burly', 'The Bringer of Death'],
    /* The Bringer of Death is in flag() in game.js. The Fell Warg (with Fell Sight) is a mount in data.js. */
    flags: { ancientEnemies: ['Dwarf', 'Elf'], burly: 1 },
    opts: [{ id: 'fellwarg', naam: 'Fell Warg', pts: 20, mount: 'fellwarg' }, { id: 'bow', naam: 'Orc Bow', pts: 5, missile: 'orcbow' }],
    look: { kind: 'orc', style: 'captain', height: 1.45 }
  },
  gundabad_orc_captain: {
    name: 'Gundabad Orc Captain', side: 'evil', hero: 1, pts: 60, base: 25, shieldBase: 1,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 5, 5, 5, 7, 2, 2, 6, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
    heroics: ['Heroic March'], rules: ['Ancient Enemies (Dwarf)(Elf)'], flags: { ancientEnemies: ['Dwarf', 'Elf'] },
    opts: [], look: { kind: 'orc', style: 'captain', height: 1.3 }
  },
  gundabad_orc_warrior: {
    name: 'Gundabad Orc Warrior', side: 'evil', pts: 9, base: 25, must: 1,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 4, 5, 4, 5, 1, 1, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: [], rules: ['Ancient Enemies (Dwarf)(Elf)'], flags: { ancientEnemies: ['Dwarf', 'Elf'] },
    opts: [{ id: 'bsh', naam: 'Banner and shield', pts: 26, banner: 1, shield: 1 },
           { id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'orc', style: 'orcWarrior', height: 1.2 }
  },
  gundabad_berserker: {
    name: 'Gundabad Berserker', side: 'evil', pts: 15, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [8, 4, 5, 4, 5, 2, 1, 4, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Oblivious to Pain'],
    flags: { ancientEnemies: ['Dwarf', 'Elf'], oblivious: 1 },
    opts: [{ id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'orc', style: 'orcWarrior', height: 1.25 }
  },
  gundabad_troll: {
    name: 'Gundabad Troll', side: 'evil', pts: 120, base: 80, must: 1,
    kw: ['Troll', 'Gundabad', 'Infantry', 'Monster'], stats: [6, 7, 4, 7, 8, 3, 4, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour',
    heroics: [], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Dominant (4)', 'Large Target', 'Terror'],
    flags: { ancientEnemies: ['Dwarf', 'Elf'], largeTarget: 1, terror: 1, monster: 1 },
    opts: [{ id: 'club', naam: 'Crushing Club', pts: 0, club: 1 }, { id: 'scythe', naam: 'Scythe Gauntlets', pts: 10, scythe: 1 }],
    look: { kind: 'troll', height: 2.3 }
  },
  gundabad_ogre: {
    name: 'Gundabad Ogre', side: 'evil', pts: 60, base: 50,
    kw: ['Ogre', 'Gundabad', 'Infantry', 'Monster'], stats: [8, 5, 6, 6, 5, 3, 3, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: [], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Dominant (3)', 'Terror', 'Relentless Advance'],
    flags: { ancientEnemies: ['Dwarf', 'Elf'], terror: 1, monster: 1, relentless: ['Orc', 'Goblin', 'Bat'] },
    opts: [], look: { kind: 'troll', height: 2.1 }
  },
  /* An Independent Hero without Might, Will or Fate. It is a model like any other that carries a Siege Engine: `engine` is the Catapult's own
     profile, and the shot runs through the Siege Engine rules in game.js (search for carriesCatapult). */
  gundabad_catapult_troll: {
    name: 'Gundabad Catapult Troll', side: 'evil', hero: 1, pts: 180, base: 160,
    kw: ['Troll', 'Gundabad', 'Infantry', 'Monster', 'Siege Engine'], stats: [6, 7, 4, 8, 8, 3, 5, 6, 7], mwf: [0, 0, 0],
    melee: { type: 'hand' }, missile: 'trollcatapult', gear: 'Catapult (12"-96", Strength 10), metal gauntlets',
    heroics: [], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Dominant (5)', 'Large Target', 'Terror', 'Goblin Crew', 'Catapult', 'Arcing Shot', 'Area Effect', 'Metal Gauntlets'],
    flags: { ancientEnemies: ['Dwarf', 'Elf'], largeTarget: 1, terror: 1, monster: 1, goblinCrew: 1, catapult: 1, gauntlets: 1 },
    engine: { s: 10, min: 12, max: 96, arcing: 1, area: 1 },
    opts: [], look: { kind: 'troll', height: 5 }
  },
  gundabad_war_bat: {
    name: 'War Bat', side: 'evil', pts: 25, base: 40,
    kw: ['Bat', 'Gundabad', 'Infantry', 'Beast'], stats: [12, 3, 6, 4, 4, 2, 2, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Razor-sharp teeth and talons',
    heroics: [], rules: ['Fly', 'Piercing Talons', 'Pluck'],
    flags: { fly: 1, piercingTalons: 1, pluck: 1 },
    opts: [], look: { kind: 'crebain', height: 0.9 }
  }
});

/* The Troll Brute: a War Beast (the rules are in game.js, search for War Beasts). As in Tabletop Admiral the entry of 120 points holds two
   profiles: the Orc Commander, a Hero who rides it, and the Troll itself. It has no Howdah, so the Commander is shot at without that test. */
Object.assign(UNITS, {
  troll_brute: {
    name: 'Orc Commander (Troll Brute)', side: 'evil', hero: 1, pts: 120, base: 25,
    entry: 'Troll Brute', warBeast: 'gund_brute',
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 5, 5, 5, 6, 2, 2, 6, 7], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: ['Heroic March'], rules: ['Ancient Enemies (Dwarf)(Elf)'], flags: { ancientEnemies: ['Dwarf', 'Elf'] },
    opts: [], look: { kind: 'orc', style: 'captain', height: 1.3 }
  },
  gund_brute: {
    name: 'Troll Brute', side: 'evil', pts: 0, base: 80, beastOnly: 1,
    kw: ['Troll', 'Gundabad', 'War Beast', 'Monster'], stats: [6, 5, 6, 7, 6, 3, 4, 6, 9], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapons',
    heroics: [], rules: ['Dominant (5)', 'Fearless', 'Large Target', 'Terror', 'Trample (2 Strength 10 hits)', 'Irresistible Force', 'Immovable Object', 'Stampede'],
    flags: { warBeast: 1, monster: 1, largeTarget: 1, terror: 1, immovable: 1, fearless: 1 },
    trample: [2, 10], seats: [[0, .1, 3.3]],
    opts: [], look: { kind: 'troll', height: 3.4 }
  }
});

/* Goblin Mercenaries. Mercenary Ambush is in game.js (search for ambush). */
Object.assign(UNITS, {
  goblin_merc_captain: {
    name: 'Goblin Mercenary Captain', side: 'evil', hero: 1, pts: 50, base: 25,
    kw: ['Goblin', 'Gundabad', 'Infantry'], stats: [5, 3, 5, 4, 5, 2, 2, 7, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic March'], rules: ['Cave Dweller', 'Chittering Hordes', 'Mercenary Ambush'], flags: { caveDweller: 1, chittering: 1, ambush: 1 },
    opts: [], look: { kind: 'goblin', height: 1.1 }
  },
  goblin_merc: {
    name: 'Goblin Mercenary', side: 'evil', pts: 6, base: 25,
    kw: ['Goblin', 'Gundabad', 'Infantry'], stats: [5, 2, 5, 3, 4, 1, 1, 8, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Cave Dweller', 'Chittering Hordes', 'Mercenary Ambush'], flags: { caveDweller: 1, chittering: 1, ambush: 1 },
    opts: [], look: { kind: 'goblin', height: 1.0 }
  }
});

Object.assign(MISSILES, { trollcatapult: { naam: 'Catapult', r: 96, s: 10, siege: 1 } });

Object.assign(ARMY, {
  GUN: {
    naam: 'Army of Gundabad', side: 'evil',
    heroes: { azog: 'legend', bolg: 'valour', gundabad_orc_captain: 'fortitude', troll_brute: 'independent', gundabad_catapult_troll: 'independent', goblin_merc_captain: 'fortitude' },
    warriors: ['gundabad_orc_warrior', 'gundabad_berserker', 'gundabad_troll', 'gundabad_ogre', 'gundabad_war_bat', 'goblin_merc'],
    regels: [
      ['Commander of Legions', 'If your General is Azog or Bolg, he gains Master of Battle (5+).'],
      ['“Here ends your filthy bloodline!”', 'Azog may re-roll failed To Wound rolls when making Strikes against Erebor models.'],
      ['The Horn of Gorgoroth', 'Once per game, after Priority has been determined and while your General lives: until the end of the turn friendly Gundabad models gain +2 on Courage Tests and all enemy models suffer -2 (not cumulative with similar penalties).'],
      ['Raise the Banners', 'Each turn, after Priority has been determined and while your General lives, you may raise one banner until the End Phase, never the same as last turn. Dol Guldur: friendly Gundabad models count as in range of a banner. Gundabad: friendly Gundabad Heroes may declare a Heroic March for free. Angmar: Gundabad models ignore a Wound on a natural 6, Berserkers on a 5+.']
    ]
  }
});

Object.assign(RULE_TEXT, {
  'Trample (2 Strength 10 hits)': ['A War Beast does not move normally: it pivots to face any way, then moves its full Move straight ahead (it must move if it can). Every model it touches suffers 2 Strength 10 hits (Cavalry: rider and Mount); a survivor stops it, counting as a charge. It crosses obstacles up to 2" and Difficult Terrain, never woods. Two War Beasts meeting deal three Strength 8 hits to each other. It can still Trample when charged if the chargers\' Strength together is not more than its own; they are Trampled first.', 1],
  'Ancient Enemies (Dwarf)(Elf)': ['Re-rolls 1s To Wound in Combat against Dwarves and against Elves.', 1],
  'General of the North': ['His Stand Fast reaches 12″, and friendly Orc Heroes can benefit from it too.', 1],
  'I am the Master': ['When he Strikes an enemy Hero he may choose that a natural 3+ always wounds, whatever the Defence.', 1],
  'The Bringer of Death': ['Counts the enemies he kills in Combat: Terror from two, Harbinger of Evil (12″) from five, Mighty Hero from eight.', 1],
  'Chittering Hordes': ['Supports as if it had a spear, but only another model with this rule.', 1],
  'Mercenary Ambush': ['A Warband of only Goblin Mercenaries led by their Captain may be kept in reserve. From turn 2, at the end of its player\'s Activation Phase, the Captain takes an Intelligence Test: passed, its player decides whether they arrive; failed, the opponent does. The whole Warband is placed in a wood, or against a ruin or rock large enough for all of it, outside enemy Control Zones, and cannot move that turn. If it fits nowhere it enters from a table edge.', 1],
  'Relentless Advance': ['When it Charges it may move through friendly Orcs, Goblins and Bats: each of them suffers a Strength 3 hit, and any it ends its Move on top of is slain. War Table only does this when there is no clear way to the enemy.', 1],
  'Goblin Crew': ['When it wins a Combat and has made its Strikes, the Goblins on its back make D6 more Strikes at Strength 3 (not after a Hurl or Barge, which end the Combat).', 1],
  'Catapult': ['Range 12"-96", Strength 10, no crew needed. It may still shoot after moving, even its full Move, but then only hits on a natural 6. It may shoot while Engaged in Combat, but then a natural 1 To Hit costs the Troll a Wound. A target outside its 45° arc: it turns towards it and shoots at -1 To Hit.', 1],
  'Metal Gauntlets': ['Its Strikes are made at Strength 10, and it may re-roll the Hurl distance.', 1],
  'Piercing Talons': ['+1 To Wound with Strikes in a turn in which it Charges.', 1],
  'Pluck': ['When it Charges, one enemy on a 25 mm base that it moved over is knocked Prone on a 4+.', 1]
});
