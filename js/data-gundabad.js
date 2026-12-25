/* War Table – the Army of Gundabad (GUN) of the Shadow, open for players (Ogre, Catapult Troll and Goblin Mercenaries not built yet). Profiles, points, tiers and wargear from
   Tabletop Admiral (game data 2026.12.23, list "Army of Gundabad"). Units are the ones whose rules are all in the game.
   Left out for now (see the PR): Azog, Bolg, the Gundabad Catapult Troll, the Gundabad Ogre, the War Bat, the Goblin Mercenaries
   (their rules are not in the game yet), and the Troll Brute (no profile in Tabletop Admiral). Scythe Gauntlets (no weapon
   profile yet) is not offered. Army rules Commander of Legions, The Horn of Gorgoroth and Raise the Banners are not in the game yet.
   Loaded after data-harad-army.js. */

Object.assign(UNITS, {
  /* ===== Army of Gundabad ===== */
  azog: {
    name: 'Azog, the Defiler', side: 'evil', hero: 1, unique: 1, pts: 175, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 7, 4, 5, 5, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: 'hand' }, gear: 'Hand weapons',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strength', 'Heroic Strike'], rules: ['Burly'],
    /* General of the North: Stand Fast 12" (the High Kings' range). volgt nog: friendly Orc Heroes benefit from it, and I am the Master
       (a choice in his Strikes against Heroes). Commander of Legions (Master of Battle (5+) for a General who is Azog or Bolg) is in flag() in game.js.
       volgt nog: the Stone Flail (no weapon profile in the game yet). */
    flags: { burly: 1, standFast: 12 },
    opts: [{ id: 'harm', naam: 'Heavy armour', pts: 10, armour: 2 }],
    look: { kind: 'orc', style: 'captain', height: 1.45 }
  },
  bolg: {
    name: 'Bolg, Spawn of Azog', side: 'evil', hero: 1, unique: 1, pts: 175, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 7, 4, 5, 7, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: '2h' }, gear: 'Heavy armour, two-handed weapon',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strength', 'Heroic Strike'], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Burly'],
    /* The Bringer of Death: Terror after two kills, Harbinger of Evil (12") after five (flag() in game.js). volgt nog: Mighty Hero at eight
       (not a rule in the game yet). The Fell Warg is the Warg mount (same profile as TTA's Fell Warg) */
    flags: { ancientEnemies: ['Dwarf', 'Elf'], burly: 1 },
    opts: [{ id: 'fellwarg', naam: 'Fell Warg', pts: 20, mount: 'warg' }, { id: 'bow', naam: 'Orc Bow', pts: 5, missile: 'orcbow' }],
    look: { kind: 'orc', style: 'captain', height: 1.45 }
  },
  gundabad_orc_captain: {
    name: 'Gundabad Orc Captain', side: 'evil', hero: 1, pts: 60, base: 25,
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
    name: 'Gundabad Berserker', side: 'evil', pts: 15, base: 25, must: 1,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [8, 4, 5, 4, 5, 2, 1, 4, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Oblivious to Pain'],
    flags: { ancientEnemies: ['Dwarf', 'Elf'], oblivious: 1 },
    opts: [{ id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'orc', style: 'orcWarrior', height: 1.25 }
  },
  gundabad_troll: {
    name: 'Gundabad Troll', side: 'evil', pts: 120, base: 80,
    kw: ['Troll', 'Gundabad', 'Infantry', 'Monster'], stats: [6, 7, 4, 7, 8, 3, 4, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, Crushing Club',
    heroics: [], rules: ['Ancient Enemies (Dwarf)(Elf)', 'Dominant (4)', 'Large Target', 'Terror'],
    flags: { ancientEnemies: ['Dwarf', 'Elf'], largeTarget: 1, terror: 1, monster: 1 },
    opts: [], look: { kind: 'troll', height: 2.3 }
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

/* Goblin Mercenaries: not in the army yet. Mercenary Ambush (reserve arrival) is not built, so the Mercenaries stay out of the list. */
Object.assign(UNITS, {
  goblin_merc_captain: {
    name: 'Goblin Mercenary Captain', side: 'evil', hero: 1, pts: 50, base: 25,
    kw: ['Goblin', 'Gundabad', 'Infantry'], stats: [5, 3, 5, 4, 5, 2, 2, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Cave Dweller', 'Chittering Hordes'], flags: { caveDweller: 1, chittering: 1 },
    opts: [], look: { kind: 'goblin', height: 1.1 }
  },
  goblin_merc: {
    name: 'Goblin Mercenary', side: 'evil', pts: 6, base: 25,
    kw: ['Goblin', 'Gundabad', 'Infantry'], stats: [5, 2, 5, 3, 4, 1, 1, 8, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Cave Dweller', 'Chittering Hordes'], flags: { caveDweller: 1, chittering: 1 },
    opts: [], look: { kind: 'goblin', height: 1.0 }
  }
});

Object.assign(ARMY, {
  GUN: {
    naam: 'Army of Gundabad', side: 'evil',
    heroes: { azog: 'legend', bolg: 'valour', gundabad_orc_captain: 'fortitude' },
    warriors: ['gundabad_orc_warrior', 'gundabad_berserker', 'gundabad_troll', 'gundabad_war_bat'],
    regels: [
      ['Ancient Enemies (Dwarf)(Elf)', 'Re-rolls 1s To Wound in Combat against Dwarves and Elves.']
    ]
  }
});

Object.assign(RULE_TEXT, {
  'Ancient Enemies (Dwarf)(Elf)': ['Re-rolls 1s To Wound in Combat against Dwarves and against Elves.', 1]
});
