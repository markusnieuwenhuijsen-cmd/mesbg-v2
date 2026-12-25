/* War Table – Legions of Mordor: the Mordor list of the Armies of the Lord of the Rings, with the Haradrim and the
   Easterlings that march under the Eye. Profiles, points, options and army rules from Tabletop Admiral
   (game data 2026.12.18, Legacy included); War Beast rules from the Rules Manual (2024). Rule texts are own short summaries.
   Loaded after data-mordor.js: it adds to UNITS, ARMY, OPEN_LISTS, MISSILES, RULE_TEXT and POWERS. */

Object.assign(OPEN_LISTS, { legions_of_mordor: 'LOM' });

Object.assign(MISSILES, {
  blowpipe: { naam: 'Blowpipe', r: 12, s: 2, poison: 1 },
  harbow:   { naam: 'Bow', r: 24, s: 2, bow: 1 }
});

/* Easterling: Phalanx (pike and shield without penalty; two friends may Make Way); The Gleaming Horde (Shieldwall on horseback, rider and horse) */
const EAST_KW = ['Man', 'Easterling'];

Object.assign(UNITS, {
  /* ===== Harad ===== */
  golden_king: {
    name: 'The Golden King of Abrakhân', side: 'evil', hero: 1, unique: 1, pts: 130, base: 50, legacy: 1,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 5, 4, 4, 5, 4, 4, 6, 5], mwf: [2, 6, 2],
    melee: { type: '2h' }, banner: 1, gear: 'Two-handed weapon, the Golden Throne (a banner)',
    heroics: ['Heroic Resolve'], rules: ['Burly', 'Riches Beyond Renown', 'The Lure of Wealth', 'The Golden Throne'],
    flags: { burly: 1, riches: 1, lure: 1, noBannerPen: 1 },
    opts: [], look: { kind: 'man', style: 'goldenKing', height: 1.6, banner: 'golden', gear: { throne: 1 } }
  },
  harad_king: {
    name: 'Haradrim King', side: 'evil', hero: 1, pts: 70, base: 25, legacy: 1,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 5, 4, 4, 5, 2, 2, 5, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic March', 'Heroic Strength'], rules: ['Bane of Kings', 'Tribal King'], flags: { baneKings: 1, tribalKing: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }],
    look: { kind: 'man', style: 'haradKing', height: 1.36, banner: 'harad' }
  },
  harad_taskmaster: {
    name: 'Haradrim Taskmaster', side: 'evil', hero: 1, pts: 45, base: 25,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 6, 7], mwf: [1, 1, 1],
    melee: { type: 'hand' }, missile: 'whip', gear: 'Armour, hand weapon, whip',
    heroics: ['Heroic March'], rules: ['Whips of the Master'], flags: { whips: 1 },
    opts: [], look: { kind: 'man', style: 'haradTaskmaster', height: 1.34, gear: { lash: 1 } }
  },
  raza: {
    name: 'Raza, Fang of the Serpent', side: 'evil', hero: 1, unique: 1, pts: 75, base: 25, spear: 1,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 4, 4, 4, 5, 3, 2, 5, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Armour, spear',
    heroics: ['Heroic Challenge', 'Heroic Strike'], rules: ['Bane of Kings', 'Sworn Protector (Suladan)', 'The Serpent’s Weapon'],
    flags: { baneKings: 1, sworn: 'suladan', serpentWeapon: 1 },
    opts: [], look: { kind: 'man', style: 'raza', height: 1.34 }
  },
  hasharin: {
    name: 'Hasharin', side: 'evil', hero: 1, pts: 80, base: 25,
    kw: ['Man', 'Harad', 'Umbar', 'Infantry'], stats: [6, 5, 3, 4, 4, 3, 2, 6, 4], mwf: [1, 1, 3],
    melee: { type: 'hand' }, missile: 'blowpipe', missile2: 'tweapon', gear: 'Hand weapons, throwing weapons, blowpipe',
    heroics: ['Heroic Defence', 'Heroic Strike'], rules: ['Backstabbers', 'Bane of Kings', 'General Hunter', 'Stalk Unseen', 'Preternatural Agility'],
    flags: { backstab: 1, baneKings: 1, generalHunter: 1, stalk: 1, agility: 1 },
    opts: [], look: { kind: 'man', style: 'hasharin', height: 1.3, gear: { dualBlade: 1 } }
  },
  suladan: {
    name: 'Suladân, the Serpent Lord', side: 'evil', hero: 1, unique: 1, pts: 120, base: 25,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 5, 4, 4, 5, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: 'hand' }, banner: 1, gear: 'Armour, hand weapon, the Serpent Banner',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Resolve', 'Heroic Strike'], rules: ['Poisoned Attacks', 'The Serpent Banner', 'Ascendant'],
    flags: { poisoned: 'all', noBannerPen: 1, bannerRange: 6, standFast: 12 },
    opts: [{ id: 'ahorse', naam: 'Armoured horse', pts: 25, mount: 'armouredHorse' }],
    look: { kind: 'man', style: 'suladan', height: 1.38, banner: 'serpent' }
  },
  harad_chieftain: {
    name: 'Haradrim Chieftain', side: 'evil', hero: 1, pts: 50, base: 25, spear: 1,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, spear, hand weapon',
    heroics: ['Heroic March'], rules: ['Poisoned Attacks (bow)'], flags: { poisoned: 'bow' },
    opts: [{ id: 'bow', naam: 'Bow', pts: 5, missile: 'harbow' }],
    look: { kind: 'man', style: 'haradChieftain', height: 1.34, banner: 'harad' }
  },
  /* War Mûmak of Harad: the Haradrim Commander is the builder entry; the Mûmak and its Howdah come with him.
     Its warband is the crew of the Howdah (up to 12 Haradrim Warriors). */
  war_mumak: {
    name: 'Haradrim Commander (War Mûmak)', side: 'evil', hero: 1, pts: 250, base: 25, spear: 1,
    entry: 'War Mûmak of Harad', warBeast: 'mumak', howdahCrew: ['harad_warrior'],
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, spear',
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [{ id: 'gnarled', naam: 'Gnarled Hide', pts: 25, beastUp: 'gnarled' },
           { id: 'mahud', naam: 'Mahud Beastmaster Chieftain', pts: 25, up: { name: 'Mahud Beastmaster Chieftain (War Mûmak)', stats: [6, 5, 3, 5, 5, 2, 2, 5, 6], mwf: [2, 2, 1], spear: 0, melee: { type: 'hand' }, gear: 'Armour, hand weapon, war horn', rules: ['Mahud Beastmaster Chieftain'], look: { kind: 'man', style: 'mahud', height: 1.36 } }, horn: 1, noSpear: 1 },
           { id: 'rocks', naam: 'Rocks', pts: 20, beastUp: 'rocks' },
           { id: 'sigils', naam: 'Sigils of Defiance', pts: 20, beastUp: 'sigils' },
           { id: 'tusk', naam: 'Tusk Weapons', pts: 20, beastUp: 'tusk' },
           { id: 'foul', naam: 'Foul Temperament', pts: 15, beastUp: 'foul' },
           { id: 'rappel', naam: 'Rappelling Lines', pts: 10, beastUp: 'rappel' }],
    look: { kind: 'man', style: 'haradCommander', height: 1.34 }
  },
  mumak: {
    name: 'War Mûmak', side: 'evil', pts: 0, base: 160, beastOnly: 1,
    kw: ['Mûmak', 'Harad', 'War Beast', 'Monster'], stats: [8, 4, 6, 10, 7, 3, 10, 8, 9], mwf: null,
    melee: { type: 'hand' }, gear: 'Howdah (Defence 9, 5 Wounds, room for 12 Haradrim Warriors)',
    rules: ['Dominant (10)', 'Large Target', 'Terror', 'Trample (3 Strength 9 Impact Hits)', 'Awesome Presence', 'Irresistible Force', 'Immovable Object', 'Stampede'],
    flags: { warBeast: 1, monster: 1, largeTarget: 1, terror: 1, immovable: 1, bannerRange: 6 }, dominant: 10,
    trample: [3, 9], howdah: { d: 9, w: 5 }, seats: MUMAK_SEATS(), /* a Mahud Beastmaster drives from the forked seat on the neck */ neckSeat: [0, 2.2, 4.12],
    opts: [], look: { kind: 'mumak', height: 5.4 }
  },
  mumak_leader: {
    name: 'Mûmak War Leader', side: 'evil', hero: 1, unique: 1, pts: 400, base: 25, spear: 1,
    entry: 'Mûmak War Leader on the Royal War Mûmak', warBeast: 'royal_mumak', howdahCrew: ['harad_warrior'], outside: 12,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 6, 3, 5, 5, 3, 3, 4, 5], mwf: [3, 2, 2],
    melee: { type: 'hah' }, gear: 'Armour, long-bladed spear (a spear or a two-handed sword)',
    heroics: ['Heroic March', 'Heroic Strike', 'Heroic Strength', 'Heroic Challenge'], rules: ['Imposing Presence', 'High King of the South'],
    flags: { imposing: 1, standFast: 12 },
    opts: [], look: { kind: 'man', style: 'mumakLeader', height: 1.4 }
  },
  royal_mumak: {
    name: 'Royal War Mûmak', side: 'evil', pts: 0, base: 160, beastOnly: 1,
    kw: ['Mûmak', 'Harad', 'War Beast', 'Monster'], stats: [8, 5, 6, 10, 8, 4, 10, 7, 9], mwf: null,
    melee: { type: 'hand' }, gear: 'Howdah (Defence 9, 5 Wounds, room for 12 Haradrim Warriors)',
    rules: ['Dominant (10)', 'Large Target', 'Terror', 'Trample (4 Strength 9 Impact Hits)', 'Sigils of Defiance', 'Awesome Presence', 'Irresistible Force', 'Immovable Object', 'Stampede'],
    flags: { warBeast: 1, monster: 1, largeTarget: 1, terror: 1, immovable: 1, bannerRange: 6, sigils: 1 }, dominant: 10,
    trample: [4, 9], howdah: { d: 9, w: 5 }, seats: MUMAK_SEATS(), neckSeat: [0, 2.2, 4.12],
    opts: [], look: { kind: 'mumak', royal: 1, height: 5.6 }
  },
  /* ===== Easterlings ===== */
  east_priest: {
    name: 'Easterling War Priest', side: 'evil', hero: 1, pts: 60, base: 25, pike: 1,
    kw: EAST_KW.concat(['Infantry']), stats: [6, 4, 4, 3, 5, 1, 2, 6, 6], mwf: [1, 3, 1],
    melee: { type: 'hah' }, gear: 'Heavy armour, Easterling halberd (a pike or a two-handed weapon)',
    heroics: ['Heroic Channelling'], rules: [], flags: { furyKw: 'Easterling' },
    powers: [['bladewrath', 6, 3], ['fury_east', 0, 3], ['enchant', 6, 4]],
    opts: [{ id: 'ahorse', naam: 'Armoured horse', pts: 25, mount: 'armouredHorse' }],
    look: { kind: 'man', style: 'eastPriest', height: 1.36, gear: { halberd: 1, noBlade: 1 } }
  },
  amdur: {
    name: 'Amdûr, Lord of Blades', side: 'evil', hero: 1, unique: 1, pts: 135, base: 25,
    kw: EAST_KW.concat(['Black Dragon', 'Infantry']), stats: [6, 7, 4, 4, 6, 3, 3, 5, 5], mwf: [3, 3, 1],
    melee: { type: 'hah', elven: 1 }, gear: 'Heavy armour, Durtuz the Silver Falchion (an Elven hand-and-a-half weapon)',
    heroics: ['Heroic Challenge', 'Heroic Strike'],
    rules: ['General Hunter', 'Unyielding Combat Stance', 'Phalanx', 'The Gleaming Horde', 'Herald of Victory', 'The Lord of Blades', 'Durtuz, the Silver Falchion'],
    flags: { generalHunter: 1, unyielding: 1, phalanx: 1, gleaming: 1, herald: 1, lordBlades: 1, durtuz: 1 },
    opts: [{ id: 'ahorse', naam: 'Armoured horse', pts: 25, mount: 'armouredHorse' }],
    look: { kind: 'man', style: 'amdur', height: 1.4, shield: 'blackDragon', gear: { durtuz: 1, noBlade: 1 } }
  },
  dragon_knight: {
    name: 'Easterling Dragon Knight', side: 'evil', hero: 1, pts: 70, base: 25,
    kw: EAST_KW.concat(['Black Dragon', 'Infantry']), stats: [6, 6, 4, 4, 6, 3, 2, 6, 6], mwf: [2, 0, 0],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapons',
    heroics: ['Heroic Challenge'], rules: ['General Hunter', 'Phalanx', 'The Gleaming Horde', 'Shield of Blades', 'Leader of the Dragon Cult', 'Unyielding Combat Stance'],
    flags: { generalHunter: 1, phalanx: 1, gleaming: 1, shieldBlades: 1, dragonCult: 1, unyielding: 1 },
    opts: [{ id: 'ahorse', naam: 'Armoured horse', pts: 25, mount: 'armouredHorse' }],
    look: { kind: 'man', style: 'dragonKnight', height: 1.38, gear: { dualBlade: 1 } }
  },
  kata_captain: {
    name: 'Easterling Kataphrakt Captain', side: 'evil', hero: 1, pts: 90, base: 25, shieldBase: 1, cavalry: 'armouredHorse',
    kw: EAST_KW.concat(['Cavalry']), stats: [6, 5, 4, 4, 7, 2, 2, 6, 5], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon, armoured horse',
    heroics: ['Heroic March'], rules: ['Phalanx', 'The Gleaming Horde'], flags: { phalanx: 1, gleaming: 1 },
    opts: [], look: { kind: 'man', style: 'kataphraktCaptain', height: 1.36, shield: 'easterling', banner: 'easterling' }
  },
  east_captain: {
    name: 'Easterling Captain', side: 'evil', hero: 1, pts: 60, base: 25, pike: 1,
    kw: EAST_KW.concat(['Infantry']), stats: [6, 5, 4, 4, 6, 2, 2, 6, 5], mwf: [2, 1, 1],
    melee: { type: 'hah' }, gear: 'Heavy armour, Easterling halberd (a pike or a two-handed weapon)',
    heroics: ['Heroic March'], rules: ['Phalanx'], flags: { phalanx: 1 },
    opts: [], look: { kind: 'man', style: 'eastCaptain', height: 1.38, banner: 'easterling', gear: { halberd: 1, noBlade: 1 } }
  },
  /* ===== Warriors ===== */
  watcher_karna: {
    name: 'Watcher of Kârna', side: 'evil', pts: 9, base: 25, legacy: 1, must: 1,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 4, 3, 3, 3, 1, 1, 7, 5], mwf: null,
    melee: { type: 'hand' }, gear: 'Light armour, hand weapon',
    rules: ['Hatred (Spirit)', 'Poisoned Attacks (bow)', 'Resistant to Magic', 'Steely Nerve'], flags: { hatred: 'Spirit', poisoned: 'bow', resistMagic: 1, steely: 1 },
    opts: [{ id: 'bow', naam: 'Bow', pts: 1, missile: 'harbow' },
           { id: 'twin', naam: 'Twin Blades', pts: 1, up: { stats: [6, 4, 3, 3, 3, 2, 1, 7, 5], rules: ['Hatred (Spirit)', 'Poisoned Attacks (bow)', 'Resistant to Magic', 'Steely Nerve', 'Twin Blades'], look: { kind: 'man', style: 'watcher', height: 1.32, gear: { dualBlade: 1 } } } }],
    look: { kind: 'man', style: 'watcher', height: 1.32 }
  },
  abrakhan_guard: {
    name: 'Abrakhân Merchant Guard', side: 'evil', pts: 9, base: 25, legacy: 1,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 4, 4, 4, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: '2h' }, gear: 'Two-handed weapon', rules: ['Burly'], flags: { burly: 1 },
    opts: [], look: { kind: 'man', style: 'merchantGuard', height: 1.36 }
  },
  harad_raider: {
    name: 'Haradrim Raider', side: 'evil', pts: 11, base: 25, cavalry: 'horse', must: 1,
    kw: ['Man', 'Harad', 'Cavalry'], stats: [6, 3, 4, 3, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, horse', rules: ['Poisoned Attacks (bow)'], flags: { poisoned: 'bow' },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bowsp', naam: 'Bow and war spear', pts: 2, missile: 'harbow', spear: 1, lance: 1 },
           { id: 'bow', naam: 'Bow', pts: 1, missile: 'harbow' },
           { id: 'sp', naam: 'War spear', pts: 1, spear: 1, lance: 1 }],
    look: { kind: 'man', style: 'haradRaider', height: 1.32, banner: 'harad' }
  },
  east_kataphrakt: {
    name: 'Easterling Kataphrakt', side: 'evil', pts: 15, base: 25, shieldBase: 1, cavalry: 'armouredHorse',
    kw: EAST_KW.concat(['Cavalry']), stats: [6, 4, 4, 3, 6, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon, armoured horse', rules: ['Phalanx', 'The Gleaming Horde'], flags: { phalanx: 1, gleaming: 1, drumKw: 'Easterling' },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1, group: 'a' },
           { id: 'drum', naam: 'Exchange shield for war drum (Easterling)', pts: 25, drum: 1, noShield: 1, group: 'a', drumKw: 'Easterling' }],
    look: { kind: 'man', style: 'kataphrakt', height: 1.34, shield: 'easterling', banner: 'easterling' }
  },
  black_dragon: {
    name: 'Black Dragon Warrior', side: 'evil', pts: 10, base: 25, shieldBase: 1,
    kw: EAST_KW.concat(['Black Dragon', 'Infantry']), stats: [6, 4, 4, 3, 6, 1, 1, 6, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon', rules: ['Phalanx', 'Warrior of the Dragon Cult'], flags: { phalanx: 1, cultWarrior: 1 },
    opts: [{ id: 'banner', naam: 'Exchange shield for banner', pts: 25, banner: 1, noShield: 1, group: 'a' },
           { id: 'halberd', naam: 'Easterling halberd', pts: 1, pike: 1, halberd: 1, group: 'a' }],
    look: { kind: 'man', style: 'blackDragon', height: 1.36, shield: 'blackDragon', banner: 'easterling' }
  },
  east_warrior: {
    name: 'Easterling Warrior', side: 'evil', pts: 8, base: 25, must: 1,
    kw: EAST_KW.concat(['Infantry']), stats: [6, 4, 4, 3, 5, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['Phalanx'], flags: { phalanx: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'halsh', naam: 'Easterling halberd and shield', pts: 2, pike: 1, halberd: 1, shield: 1 },
           { id: 'bow', naam: 'Bow', pts: 1, missile: 'harbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }],
    look: { kind: 'man', style: 'easterling', height: 1.34, shield: 'easterling', banner: 'easterling' }
  },
  harad_warrior: {
    name: 'Haradrim Warrior', side: 'evil', pts: 6, base: 25, must: 1,
    kw: ['Man', 'Harad', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: ['Poisoned Attacks (bow)'], flags: { poisoned: 'bow' },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'horn', naam: 'War horn', pts: 25, horn: 1 },
           { id: 'bow', naam: 'Bow', pts: 1, missile: 'harbow' },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'man', style: 'haradrim', height: 1.32, banner: 'harad' }
  }
});
/* the Mûmak's seats (x, z, height in inches), fitted to the figure: the Commander on the look-out platform at the top of the
   Howdah, the crew on its two decks: six on the lower deck around the central tower, six on the upper deck */
function MUMAK_SEATS() {
  const s = [[0, -1.5, 6.63]];
  for (const z of [1.0, 0, -1.0]) for (const x of [-.85, .85]) s.push([x, z, 4.52]);   // lower deck
  for (const z of [.5, -.25, -.95]) for (const x of [-.48, .48]) s.push([x, z, 5.56]);   // upper deck
  return s;
}

Object.assign(POWERS, {
  fury_east: { naam: 'Fury (Easterling)', dur: 'e', self: 1, kw: 'Easterling', tekst: 'Friendly Easterlings within 6" of the caster automatically pass Courage Tests.' }
});

Object.assign(ARMY, {
  LOM: {
    naam: 'Legions of Mordor', side: 'evil',
    heroes: { witchking: 'legend',
              golden_king: 'valour', harad_king: 'valour', knight_umbar: 'valour', betrayer: 'valour', undying: 'valour', shadow_lord: 'valour',
              dark_marshal: 'valour', dwimmerlaik: 'valour', tainted: 'valour', khamul: 'valour', suladan: 'valour', amdur: 'valour',
              gothmog: 'valour', wraith_c: 'valour', mumak_leader: 'valour',
              great_beast: 'fortitude', zagdush: 'fortitude', goroth: 'fortitude', bn_marshal: 'fortitude', harad_taskmaster: 'fortitude',
              raza: 'fortitude', hasharin: 'fortitude', east_priest: 'fortitude', kata_captain: 'fortitude', morannon_cap: 'fortitude',
              mordor_cap: 'fortitude', enforcer: 'fortitude', guritz: 'fortitude', east_captain: 'fortitude', harad_chieftain: 'fortitude',
              war_mumak: 'fortitude',
              mordor_shaman: 'minor', dragon_knight: 'minor', catapult: 'minor', siege_bow: 'minor' },
    warriors: ['watcher_karna', 'abrakhan_guard', 'harad_raider', 'bn_warrior', 'bn_knight', 'east_kataphrakt', 'black_dragon',
               'mordor_orc', 'morannon_orc', 'mordor_troll', 'east_warrior', 'harad_warrior'],
    regels: [
      ['Bring the City to its Knees', 'Friendly Heroes may re-roll To Wound rolls of a natural 1 when making Strikes against an enemy Hero.'],
      ['Composition', 'Mordor Warriors may only join the warband of a Mordor Hero, Harad Warriors that of a Harad Hero and Easterling Warriors that of an Easterling Hero. Black Dragon Warriors only join a Black Dragon Hero, and an Easterling Dragon Knight leads only Black Dragon Warriors. The Witch-king must ride an Armoured Fell Beast and wear the Crown of Morgul; a Ringwraith rides a Fell Beast. A War Mûmak’s warband is the crew of its Howdah: Haradrim Warriors only.']
    ]
  }
});

Object.assign(RULE_TEXT, {
  'Bring the City to its Knees': ['Friendly Heroes may re-roll To Wound rolls of a natural 1 when making Strikes against an enemy Hero.', 1],
  'Riches Beyond Renown': ['When an enemy Hero within 12" and in sight takes a Courage Test, the Golden King may spend Will points, even after the roll: each one lowers that test by 1.', 1],
  'The Lure of Wealth': ['If the Golden King loses a Duel he may spend a Will point: no enemy may make Strikes against him in that fight.', 1],
  'The Golden Throne': ['A unique banner. The Golden King suffers no -1 to his Duel roll for carrying it.', 1],
  'Tribal King': ['If he is your General he has 3 Attacks and gains General Hunter.', 1],
  'Sworn Protector (Suladan)': ['While Suladân is alive and on the battlefield, Raza passes every Courage Test.', 1],
  'The Serpent’s Weapon': ['After deployment one enemy Hero is secretly chosen as Raza’s target. In a fight with his target Raza has +2 Fight.', 1],
  'Preternatural Agility': ['While standing, this model never counts as Trapped.', 1],
  'Poisoned Attacks': ['This model re-rolls To Wound rolls of a natural 1 when it shoots or makes Strikes.', 1],
  'Poisoned Attacks (bow)': ['This model re-rolls To Wound rolls of a natural 1 with its bow.', 1],
  'The Serpent Banner': ['A unique banner with a range of 6". Suladân suffers no -1 to his Duel roll for carrying it.', 1],
  'Ascendant': ['Suladân’s Stand Fast! reaches 12" instead of 6".', 1],
  'Mahud Beastmaster Chieftain': ['The Haradrim Commander is replaced by a Mahud Beastmaster Chieftain, on the forked platform at the front of the Howdah.', 1],
  'Imposing Presence': ['While he rides his Royal War Mûmak, the first time each turn an enemy declares a Heroic Move within 12" of the Mûmak, roll a D6: on a 4+ that Heroic Move is cancelled and its Might point lost.', 1],
  'High King of the South': ['His Stand Fast! reaches 12". Models of his warband may deploy within 12" of the Royal War Mûmak, also outside the Howdah.', 1],
  'Awesome Presence': ['Friendly models treat this model as a banner with a range of 6".', 1],
  'Trample (3 Strength 9 Impact Hits)': ['When the Mûmak Tramples, every model it meets suffers 3 Strength 9 Impact Hits (4 with Tusk Weapons).', 1],
  'Trample (4 Strength 9 Impact Hits)': ['When the Royal War Mûmak Tramples, every model it meets suffers 4 Strength 9 Impact Hits.', 1],
  'Sigils of Defiance': ['The Mûmak and the models in its Howdah are Resistant to Magic, and whenever one of them suffers a Wound it is prevented on a natural 6.', 1],
  'Gnarled Hide': ['The Mûmak has Defence 8 instead of 7.', 1],
  'Tusk Weapons': ['When the Mûmak Tramples it inflicts 4 Strength 9 Impact Hits instead of 3.', 1],
  'Foul Temperament': ['The Mûmak has 4 Attacks instead of 3, but suffers -1 on its Courage Tests to see if it Stampedes.', 1],
  'Rappelling Lines': ['A model in the Howdah may try to climb down during its Activation: on a 2+ it is placed in base contact with the Mûmak and may go on with its move (even charge) but not shoot that turn; on a 1 it suffers Falling Damage first.', 1],
  'Rocks': ['A pile of Rocks for defending battlements (siege scenarios only); it has no use on an open battlefield.', 1],
  'Howdah': ['The Howdah holds the Commander and up to 12 Haradrim Warriors. They are never Engaged, shoot as normal however far the Mûmak moved, and the Howdah is always In The Way when they are shot at. If the Commander dies, a model in the Howdah takes his place. If the Howdah is destroyed every rider suffers Falling Damage and is placed Prone beside the Mûmak.', 1],
  'Phalanx': ['This model may use a pike and a shield together without penalty. If an Infantry model with Phalanx loses a fight, up to two friendly Phalanx models may Make Way for it instead of one.', 1],
  'The Gleaming Horde': ['This model has Shieldwall also while it is Cavalry, and the +1 Defence then counts for rider and horse. Heroes without a shield benefit too.', 1],
  'Shield of Blades': ['A Dragon Knight may use the Shielding rule without a shield.', 1],
  'Leader of the Dragon Cult': ['This model may only include Black Dragon Warriors in its warband.', 1],
  'Warrior of the Dragon Cult': ['Only in the warband of a Black Dragon Hero. Within 3" of a Black Dragon Hero it has +1 Fight.', 1],
  'Unyielding Combat Stance': ['Whenever this model would be knocked Prone, roll a D6: on a 4+ it keeps its footing. A rider that passes is still separated from its mount, as a 6 on the Thrown Rider chart.', 1],
  'Herald of Victory': ['Friendly Easterlings treat Amdûr as a banner; once he has slain the enemy General, as a banner with a range of 6".', 1],
  'The Lord of Blades': ['Whenever an enemy Hero in a fight with Amdûr declares a Heroic Strike, Amdûr may declare a Heroic Strike for free.', 1],
  'Durtuz, the Silver Falchion': ['A unique Elven hand-and-a-half weapon. In Strikes against a Hero a natural 5+ always wounds.', 1],
  'Hatred (Spirit)': ['+1 To Wound in Strikes against Spirit models.', 1],
  'Steely Nerve': ['+2 on the Courage Test to charge a model with Terror. Blades of the Dead treat his Courage as 5+.', 1],
  'Twin Blades': ['A Watcher of Kârna with Twin Blades has 2 Attacks.', 1]
});
