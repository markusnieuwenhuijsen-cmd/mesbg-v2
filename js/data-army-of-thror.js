/* War Table – Army of Thrór (army list). Profiles, points, options, Heroic tiers and army rules from Tabletop Admiral
   (game data 2026.12.23.00, faction "Army of Thror"). Rule texts are TTA's own definitions.
   The Dwarf King is in js/data-dwarves.js; the lists share him. Most of these units also belong to the list Erebor & Dale. The young Thorin, Balin and Dwalin are not those of Thorin's Company: their profiles differ.
   Stats are [Move, Fight, Shoot, Strength, Defence, Attacks, Wounds, Courage, Intelligence]; mwf = [Might, Will, Fate]. */
Object.assign(UNITS, {
  thror: { name: 'Thrór, King Under the Mountain', side: 'good', hero: 1, unique: 1, pts: 130, base: 25, shieldBase: 1, ringDurin: 1,
    kw: ['Dwarf', 'Erebor', 'Infantry', 'Unique'], stats: [5, 6, 4, 4, 9, 3, 3, 4, 5], mwf: [3, 3, 1],
    melee: { type: 'hand' }, gear: 'Mithril armour, shield, hand weapon, the Arkenstone, the Ring of Durin',
    heroics: ['Heroic Challenge', 'Heroic Strike'],
    rules: ['Ancient Enemies (Orc)', 'The Arkenstone', 'The Ring of Durin'], flags: { ancientEnemies: 'Orc', arkenstone: 1 },
    opts: [], look: { kind: 'dwarf', height: 1.0 } },
  thrain: { name: 'Thráin, Son of Thrór', side: 'good', hero: 1, unique: 1, pts: 130, base: 25,
    kw: ['Dwarf', 'Erebor', 'Infantry', 'Unique'], stats: [5, 6, 4, 4, 8, 3, 3, 4, 5], mwf: [3, 3, 3],
    melee: { type: '2h', masterForged: 1 }, gear: 'Heavy Dwarf armour, Master-forged two-handed weapon',
    heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Durin’s Heir', 'Hatred (Gundabad)'], flags: { hatred: 'Gundabad', standFast: 12, standFastKw: 'Dwarf' },
    opts: [{ id: 'ringd', naam: 'The Ring of Durin', pts: 0, ringDurin: 1, notWith: ['thror'] }], look: { kind: 'dwarf', height: 1.0 } },
  young_thorin: { name: 'Young Thorin Oakenshield', side: 'good', hero: 1, unique: 1, pts: 110, base: 25, shieldBase: 1, oakenshield: 1,
    kw: ['Dwarf', 'Erebor', 'Infantry', 'Unique'], stats: [5, 6, 4, 4, 8, 3, 3, 4, 5], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, the Oakenshield',
    heroics: ['Heroic Challenge', 'Heroic Defence', 'Heroic Strength', 'Heroic Strike'],
    rules: ['To Arms!', 'The Oakenshield'], flags: { toArms: 1 }, opts: [], look: { kind: 'dwarf', height: 1.0 } },
  young_balin: { name: 'Young Balin the Dwarf', side: 'good', hero: 1, unique: 1, pts: 60, base: 25,
    kw: ['Dwarf', 'Erebor', 'Infantry', 'Unique'], stats: [5, 5, 4, 4, 6, 2, 2, 4, 4], mwf: [2, 3, 2],
    melee: { type: 'hah' }, gear: 'Armour, hand-and-a-half weapon',
    heroics: ['Heroic Defence', 'Heroic Resolve'],
    rules: ['Longbeard'], flags: { longbeard: 1 }, opts: [], look: { kind: 'dwarf', height: 1.0 } },
  young_dwalin: { name: 'Young Dwalin the Dwarf', side: 'good', hero: 1, unique: 1, pts: 90, base: 25, grasper: 1,
    kw: ['Dwarf', 'Erebor', 'Infantry', 'Unique'], stats: [5, 6, 4, 5, 6, 2, 2, 4, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Armour, Grasper & Keeper',
    heroics: ['Heroic Challenge', 'Heroic Strength'],
    rules: ['Dwarven Fury', 'Fearless', 'Weapon Master', 'Grasper & Keeper'], flags: { fearless: 1, weaponMaster: 1, dwarvenFury: 1 },
    opts: [], look: { kind: 'dwarf', height: 1.0 } },
  erebor_cap: { name: 'Erebor Dwarf Captain', side: 'good', hero: 1, pts: 75, base: 25,
    kw: ['Dwarf', 'Erebor', 'Infantry'], stats: [5, 5, 4, 4, 7, 3, 2, 5, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapons',
    heroics: ['Heroic March'], rules: ['Mountain Dweller'], flags: { mountain: 1 }, opts: [], look: { kind: 'dwarf', height: 1.0 } },
  grim_cap: { name: 'Grim Hammer Captain', side: 'good', hero: 1, pts: 80, base: 25, missile: 'tweapon',
    kw: ['Dwarf', 'Erebor', 'Infantry'], stats: [5, 5, 4, 4, 8, 2, 2, 5, 5], mwf: [2, 1, 1],
    melee: { type: '2h', mattock: 1 }, gear: 'Heavy Dwarf armour, Mattock, throwing weapons',
    heroics: ['Heroic March'], rules: ['Ancient Enemies (Orc)', 'Mattock'], flags: { ancientEnemies: 'Orc' }, opts: [], look: { kind: 'dwarf', height: 1.0 } },
  grim_w: { name: 'Grim Hammer Warrior', side: 'good', pts: 11, base: 25, missile: 'tweapon',
    kw: ['Dwarf', 'Erebor', 'Infantry'], stats: [5, 4, 4, 3, 7, 1, 1, 6, 6], mwf: null,
    melee: { type: '2h', mattock: 1 }, gear: 'Heavy Dwarf armour, Mattock, throwing weapons',
    rules: ['Ancient Enemies (Orc)', 'Mattock'], flags: { ancientEnemies: 'Orc' },
    opts: [{ id: 'guardian', naam: 'Guardian of the King', pts: 1, withHero: 'thror',
      up: { name: 'Grim Hammer Warrior (Guardian of the King)', stats: [5, 4, 4, 4, 7, 1, 1, 6, 6], rules: ['Ancient Enemies (Orc)', 'Mattock', 'Guardian of the King'] } }],
    look: { kind: 'dwarf', height: 1.0 } },
  erebor_w: { name: 'Erebor Dwarf Warrior', side: 'good', pts: 9, base: 25,
    kw: ['Dwarf', 'Erebor', 'Infantry'], stats: [5, 4, 4, 3, 6, 1, 1, 6, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['Mountain Dweller'], flags: { mountain: 1 },
    opts: [{ id: 'sh', naam: 'Shield', pts: 1, shield: 1 }, { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }, { id: 'shsp', naam: 'Shield and spear', pts: 2, shield: 1, spear: 1 }],
    look: { kind: 'dwarf', height: 1.0 } }
});
Object.assign(ARMY, {
  AT: {
    naam: 'Army of Thrór', side: 'good',
    heroes: { thror: 'legend', thrain: 'valour', young_thorin: 'valour', young_dwalin: 'valour', young_balin: 'valour', dwarf_king: 'valour', erebor_cap: 'fortitude', grim_cap: 'fortitude' },
    warriors: ['erebor_w', 'grim_w'],
    regels: [
      ['Thrór ruled with utter surety, never doubting his house would endure', 'Friendly Erebor models treat Thrór as a banner with a range of 6″.'],
      ['Erebor Treasure Hoard', 'Friendly Erebor models within their own deployment zone re-roll To Wound rolls of a natural 1 when making Strikes. They also have +1 To Wound when making Strikes against an enemy in possession of an Objective Marker; none of the scenarios on this table lets a model carry one yet.'],
      ['Composition', 'Up to half of the Warriors may carry throwing weapons, and every Grim Hammer Warrior does. Guardians of the King only join Thrór’s warband.']
    ]
  }
});
Object.assign(RULE_TEXT, {
  'Ancient Enemies (Orc)': ['Re-rolls To Wound rolls of a natural 1 in combat against Orc models.', 1],
  'Hatred (Gundabad)': ['+1 To Wound when making Strikes against Gundabad models.', 1],
  'The Arkenstone': ['The bearer passes Fate Rolls on a 3+. If the result of a Fate Roll is a 4 or better, the Fate Point is free and is not spent.', 1],
  'Durin’s Heir': ['Thráin’s Stand Fast has a range of 12″, and friendly Dwarf Heroes may benefit from it too.', 1],
  'To Arms!': ['Once per game, at the start of his Activation: until the end of the turn all friendly Erebor models within 3″ of Thorin have +1 Strength.', 1],
  'Dwarven Fury': ['At the start of a Combat involving Dwalin, roll a D6. On a 5+ he may re-roll failed To Wound rolls during that Combat; on a 2-4 nothing happens; on a 1 his Fight Value is D3 lower for that Combat.', 1],
  'Weapon Master': ['This model is never considered to be unarmed.', 1],
  'Mattock': ['A two-handed weapon. Having won the Duel, the bearer may, instead of making Strikes, try to knock one enemy in the Combat down: both roll a D6 and add their Strength, and if his total is equal or higher the enemy is knocked Prone.', 1],
  'The Oakenshield': ['A shield. If the bearer used Shielding and his side won the Duel, one enemy model in the Combat suffers a single Strength 4 hit.', 1],
  'Grasper & Keeper': ['Two hand weapons: +1 Attack, and a natural 6 To Wound in a Strike that is not prevented deals 2 Wounds.', 1],
  'Longbeard': ['After the roll for Priority he may spend a Will Point to let his side re-roll its dice.', 1],
  'The Ring of Durin': ['Once per game, after the roll for Priority, the bearer’s side may re-roll its dice.', 1],
  'Guardian of the King': ['+1 Strength. Only in the warband of Thrór, King Under the Mountain.', 1]
});
