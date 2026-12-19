/* War Table – game data.
   Profiles and points from Armies of The Lord of the Rings (2024) and the Rules Manual (2024),
   updated with the official designers' commentary of July 2026.
   Personal use only. Rule texts are own short summaries. */

const BOOKS = {
  lotr: 'Armies of The Lord of the Rings',
  hobbit: 'Armies of The Hobbit',
  more: 'Later releases and supplements',
  legacy: 'Legacy army lists'
};

/* Every army list from the two books. */
const LISTS = [
  // LOTR – Goed
  ...[
    'The Fellowship','The Shire','Road to Rivendell','Breaking of the Fellowship','Kingdom of Rohan',
    'Road to Helm’s Deep','Defenders of Helm’s Deep','Ride Out','Riders of Éomer','Riders of Théoden',
    'Army of Edoras','Defenders of the Hornburg','Minas Tirith','Garrison of Ithilien','Reclamation of Osgiliath',
    'Atop the Wall','Return of the King','Defenders of the Pelennor','Men of the West','Númenor','Lindon',
    'Rivendell','The Last Alliance','Lothlórien','Fangorn','The Eagles','Realms of Men'
  ].map(n => ({ name: n, side: 'good', book: 'lotr' })),
  // LOTR – Kwaad
  ...[
    'Barad-dûr','The Black Riders','Wraiths on Wings','Army of Gothmog','Legions of Mordor','Minas Morgul',
    'Cirith Ungol','The Black Gate','Army of the White Hand','Lurtz’s Scouts','Uglúk’s Scouts','Wolves of Isengard',
    'Muster of Isengard','Assault Upon Helm’s Deep','Usurpers of Edoras','Besiegers of the Hornburg',
    'Depths of Moria','Harad','Corsair Fleets'
  ].map(n => ({ name: n, side: 'evil', book: 'lotr' })),
  // Hobbit – Goed
  ...[
    'Thorin’s Company','Army of Thrór','The Iron Hills','Erebor Reclaimed','Army of Lake-town','Survivors of Lake-town',
    'Garrison of Dale','Erebor & Dale','Halls of Thranduil','Rangers of Mirkwood',
    'The Battle of Five Armies','Assault on Ravenhill','Radagast’s Alliance','The White Council'
  ].map(n => ({ name: n, side: 'good', book: 'hobbit' })),
  // Hobbit – Kwaad
  ...[
    'Army of Gundabad','Pits of Dol Guldur','Azog’s Hunters','Rise of the Necromancer','Goblin-town',
    'The Three Trolls','Desolator of the North'
  ].map(n => ({ name: n, side: 'evil', book: 'hobbit' })),
  // Later releases and Legacy lists, as listed on Tabletop Admiral (game data 2026.12.10)
  ...[{"name": "The Spider Queen’s Brood", "side": "evil", "book": "legacy"}, {"name": "Far Harad", "side": "evil", "book": "legacy"}, {"name": "Ravagers of the Shire", "side": "evil", "book": "legacy"}, {"name": "Army of Dunland", "side": "evil", "book": "legacy"}, {"name": "Variags of Khand", "side": "evil", "book": "legacy"}, {"name": "Assault on Lothlorien", "side": "evil", "book": "legacy"}, {"name": "Fell Beings of Mirkwood", "side": "evil", "book": "legacy"}, {"name": "Expedition to the East", "side": "good", "book": "legacy"}, {"name": "Reclamation of Moria", "side": "good", "book": "legacy"}, {"name": "Fields of Celebrant", "side": "good", "book": "legacy"}, {"name": "Battle of Greenfields", "side": "good", "book": "legacy"}, {"name": "Grand Army of the South", "side": "evil", "book": "more"}, {"name": "Umbar", "side": "evil", "book": "more"}, {"name": "The Serpent Horde", "side": "evil", "book": "more"}, {"name": "Host of the Dragon Emperor", "side": "evil", "book": "more"}, {"name": "The Easterlings", "side": "evil", "book": "more"}, {"name": "Dragons of the North", "side": "evil", "book": "more"}, {"name": "Moria", "side": "evil", "book": "more"}, {"name": "Sharkey’s Rogues", "side": "evil", "book": "more"}, {"name": "Army of the Great Eye", "side": "evil", "book": "more"}, {"name": "Defenders of Erebor", "side": "good", "book": "more"}, {"name": "Army of Erebor", "side": "good", "book": "more"}, {"name": "Kingdom of Khazad-dum", "side": "good", "book": "more"}, {"name": "Army of Dale", "side": "good", "book": "more"}, {"name": "The Grief of Eomer", "side": "good", "book": "more"}, {"name": "The Fiefdoms", "side": "good", "book": "more"}, {"name": "Paths of the Druadan", "side": "good", "book": "more"}, {"name": "Fords of Isen", "side": "good", "book": "more"}, {"name": "The Beornings", "side": "good", "book": "more"}, {"name": "The Grey Company", "side": "good", "book": "more"}, {"name": "Battle of Bywater", "side": "good", "book": "more"}, {"name": "Arnor", "side": "good", "book": "more"}, {"name": "Battle of Fornost", "side": "good", "book": "more"}, {"name": "Arathorn’s Stand", "side": "good", "book": "more"}, {"name": "Host of the Witch-King", "side": "evil", "book": "more"}, {"name": "Shadows of Angmar", "side": "evil", "book": "more"}, {"name": "Buhrdur’s Horde", "side": "evil", "book": "more"}, {"name": "Wolf Pack of Angmar", "side": "evil", "book": "more"}, {"name": "Army of Carn Dum", "side": "evil", "book": "more"}]
];
LISTS.forEach(l => { l.id = l.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); });
const OPEN_LISTS = { men_of_the_west: 'MOTW', army_of_the_white_hand: 'WH' };

/* Scenarios: To the Death! is playable, the rest will follow. */
const SCENARIOS = [
  { id: 'to_the_death', name: 'To the Death!', open: true, zone: 12, about: 'Crush the foe and slay the enemy leader.' },
  { id: 'domination', name: 'Domination', open: true, zone: 24, about: 'Hold five objectives: 1, 2 or 3 points each for having more, twice as many or the only models within 3″.' },
  { id: 'destroy_supplies', name: 'Destroy the Supplies', open: true, zone: 12, about: 'Each army guards three Supply Markers. Stand against an enemy marker in the End Phase, without fighting, shooting or casting, to burn it.' },
  ...['Hold Ground','Reconnoitre','Fog of War','Capture & Control','Breakthrough',
      'Stake a Claim','Lords of Battle','Contest of Champions','Heirloom of Ages Past','Sites of Power',
      'Command the Battlefield','Retrieval','Seize the Prizes','Treasure Hoard','Storm the Camp','Divide & Conquer',
      'Escort the Wounded','Clash by Moonlight'].map(n => ({ id: n, name: n, open: false }))
];

const TIERS = {
  legend:      { naam: 'Hero of Legend',    max: 18, rank: 5 },
  valour:      { naam: 'Hero of Valour',    max: 15, rank: 4 },
  fortitude:   { naam: 'Hero of Fortitude', max: 12, rank: 3 },
  minor:       { naam: 'Minor Hero',        max: 6,  rank: 2 },
  independent: { naam: 'Independent Hero',  max: 0,  rank: 1 }
};

/* Missile weapons: range and strength */
const MISSILES = {
  bow:     { naam: 'Bow',            r: 24, s: 2, bow: 1 },
  elfbow:  { naam: 'Elf bow',        r: 24, s: 3, bow: 1, elven: 1 },
  orcbow:  { naam: 'Orc bow',        r: 18, s: 2, bow: 1 },
  urukbow: { naam: 'Uruk-hai bow',   r: 18, s: 3, bow: 1 },
  tspear:  { naam: 'Throwing spears',r: 8,  s: 3, thrown: 1 },
  tweapon: { naam: 'Throwing weapons',r: 6, s: 3, thrown: 1 },
  stones:  { naam: 'Throw Stones',   r: 8,  s: 1, stones: 1 },
  longbow: { naam: 'Longbow',        r: 24, s: 3, bow: 1 },
  crossbow:{ naam: 'Crossbow',       r: 24, s: 4, bow: 1, still: 1 },
  trollstones: { naam: 'Throw Stones', r: 12, s: 8, stones: 1 }
};

/* Mounts */
const MOUNTS = {
  horse:          { naam: 'Horse',          mv: 10, f: 2, s: 3, d: 4, a: 0, w: 1, c: 7, base: 40, look: 'horse' },
  armouredHorse:  { naam: 'Armoured horse', mv: 10, f: 2, s: 3, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', barded: 1 },
  firefoot:       { naam: 'Firefoot',       mv: 12, f: 2, s: 3, d: 4, a: 0, w: 1, c: 7, base: 40, look: 'horse' },
  firefootArmour: { naam: 'Firefoot (armour)', mv: 12, f: 2, s: 3, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', barded: 1 },
  shadowfax:      { naam: 'Shadowfax',      mv: 12, f: 3, s: 4, d: 5, a: 0, w: 1, c: 5, base: 40, look: 'horse', white: 1, mwf: [0, 2, 1], mearas: 1 },
  warg:           { naam: 'Warg',           mv: 10, f: 3, s: 4, d: 4, a: 1, w: 1, c: 8, base: 40, look: 'warg' }
};

/* Profiles. stats: mv f sh s d a w c i (c/i as target number, 4 = 4+). mwf = Might/Will/Fate. */
const UNITS = {
  /* ---------------- Men of the West ---------------- */
  aragorn: {
    name: 'Aragorn, King Elessar', side: 'good', hero: 1, unique: 1, pts: 225, base: 25,
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 7, 3, 4, 7, 3, 3, 4, 3], mwf: [3, 3, 3],
    melee: { type: 'hah', elven: 1, anduril: 1 }, gear: 'Heavy armour, Ring of Barahir, Andúril',
    heroics: ['Heroic Challenge', 'Heroic Defence', 'Heroic March', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Horse Lord', 'Mighty Hero', 'Resistant to Magic', 'Stand, Men of the West', 'Andúril', 'Ring of Barahir'],
    flags: { mightyHero: 1, resistMagic: 1, bannerRange: 6, barahir: 1, horseLord: 1 },
    opts: [{ id: 'ahorse', naam: 'Armoured horse', pts: 25, mount: 'armouredHorse' }],
    look: { kind: 'man', style: 'king', height: 1.3 }
  },
  gwaihir: {
    name: 'Gwaihir', side: 'good', hero: 1, unique: 1, pts: 200, base: 60,
    kw: ['Eagle', 'Infantry', 'Monster'], stats: [12, 8, 4, 6, 8, 3, 3, 3, 3], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Claws and beak',
    heroics: ['Heroic Defence', 'Heroic Strength'],
    rules: ['Dominant (4)', 'Fly', 'Large Target', 'Monstrous Charge', 'Terror', 'The Windlord'],
    flags: { fly: 1, terror: 1, monster: 1, monstrousCharge: 1, largeTarget: 1, windlord: 1, eagle: 1 },
    opts: [], look: { kind: 'eagle', size: 1.15, height: 2.6 }
  },
  gandalf_white: {
    name: 'Gandalf the White', side: 'good', hero: 1, unique: 1, pts: 200, base: 25,
    kw: ['Wizard', 'Fellowship', 'Infantry'], stats: [6, 6, 4, 4, 6, 3, 3, 3, 3], mwf: [3, 6, 3],
    melee: { type: 'hah', elven: 1, glamdring: 1 }, gear: 'Glamdring, Narya (no Staff of Power in this army)',
    heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Glamdring', 'Narya', 'The White Wizard'],
    flags: { narya: 1, wizard: 1, whiteWizard: 1 },
    powers: [['blinding', 0, 3], ['terrifying', 0, 3], ['transfix', 12, 3], ['foil', 12, 4], ['fortify', 12, 4],
             ['strengthen', 12, 4], ['banish', 12, 5], ['blast', 12, 5], ['staffbroken', 12, 5]],
    opts: [{ id: 'sfax', naam: 'Shadowfax', pts: 25, mount: 'shadowfax' },
           { id: 'pippin', naam: 'Pippin (op Shadowfax)', pts: 25, pippin: 1, needs: 'sfax' }],
    look: { kind: 'wizard', robe: 0xe9e6dc, staff: 0xf2efe6, height: 1.35 }
  },
  eomer: {
    name: 'Éomer, Marshal of the Riddermark', side: 'good', hero: 1, unique: 1, pts: 110, base: 25,
    kw: ['Man', 'Rohan', 'Infantry'], stats: [6, 6, 4, 4, 6, 3, 3, 4, 5], mwf: [3, 3, 3],
    melee: { type: 'hand', guthwine: 1 }, gear: 'Heavy armour, Gúthwinë',
    heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Gúthwinë'],
    flags: { expertRider: 1, horseLord: 1 },
    opts: [{ id: 'ffa', naam: 'Firefoot with armour', pts: 25, mount: 'firefootArmour', group: 'm' },
           { id: 'ff', naam: 'Firefoot', pts: 20, mount: 'firefoot', group: 'm' },
           { id: 'sh', naam: 'Shield', pts: 5, shield: 1 },
           { id: 'ts', naam: 'Throwing spears', pts: 5, missile: 'tspear' }],
    look: { kind: 'man', style: 'rohanLord', height: 1.3 }
  },
  legolas: {
    name: 'Legolas Greenleaf', side: 'good', hero: 1, unique: 1, pts: 100, base: 25,
    kw: ['Elf', 'Fellowship', 'Infantry'], stats: [6, 6, 2, 4, 4, 2, 2, 4, 4], mwf: [3, 2, 3],
    melee: { type: 'hand', elven: 1 }, missile: 'elfbow', gear: 'Elven hand weapon, Elf bow',
    heroics: ['Heroic Accuracy', 'Heroic Strike'],
    rules: ['Sharpshooter', 'Woodland Creature', 'Deadly Shot', 'Pinpoint Shot', '“Final Count, 42”'],
    flags: { sharpshooter: 1, woodland: 1, deadlyShot: 1, pinpoint: 1, countLegolas: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' },
           { id: 'arm', naam: 'Armour', pts: 5, armour: 1 },
           { id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1 }],
    look: { kind: 'elf', height: 1.35 }
  },
  gimli: {
    name: 'Gimli, son of Glóin', side: 'good', hero: 1, unique: 1, pts: 100, base: 25,
    kw: ['Dwarf', 'Fellowship', 'Infantry'], stats: [5, 6, 4, 4, 8, 2, 2, 4, 6], mwf: [3, 2, 3],
    melee: { type: 'gimli', masterForged: 1 }, missile: 'tweapon', gear: 'Heavy Dwarf armour, Master-forged two-handed weapon, two hand weapons, throwing weapons',
    heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Axes of the Dwarves!', '“I myself am sitting pretty on 43”'],
    flags: { countGimli: 1 },
    opts: [{ id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1 }],
    look: { kind: 'dwarf', height: 1.0 }
  },
  cap_mt: {
    name: 'Captain of Minas Tirith', side: 'good', hero: 1, pts: 60, base: 25,
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, shield', shieldBase: 1,
    heroics: ['Heroic March'], rules: ['Shieldwall'], flags: { shieldwall: 1 },
    opts: [], look: { kind: 'man', style: 'gondorCaptain', shield: 1, height: 1.3 }
  },
  cap_rohan: {
    name: 'Captain of Rohan', side: 'good', hero: 1, pts: 45, base: 25,
    kw: ['Man', 'Rohan', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic March'], rules: ['Expert Rider', 'Horse Lord'], flags: { expertRider: 1, horseLord: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' },
           { id: 'heavy', naam: 'Exchange armour for heavy armour', pts: 5, armour: 1 },
           { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }],
    look: { kind: 'man', style: 'rohanCaptain', height: 1.3 }
  },
  merry: {
    name: 'Meriadoc Brandybuck, Esquire of Rohan', side: 'good', hero: 1, unique: 1, pts: 25, base: 25,
    kw: ['Hobbit', 'Rohan', 'Infantry'], stats: [4, 3, 3, 2, 4, 1, 2, 5, 6], mwf: [1, 1, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Armour, hand weapon',
    heroics: ['Heroic Strike'], rules: ['Resistant to Magic', 'Throw Stones (8", S1)'], flags: { resistMagic: 1 },
    opts: [{ id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1 }, { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }],
    look: { kind: 'hobbit', style: 'rohan', height: 0.9 }
  },
  pippin: {
    name: 'Peregrin Took, Guard of the Citadel', side: 'good', hero: 1, unique: 1, pts: 25, base: 25,
    kw: ['Hobbit', 'Gondor', 'Infantry'], stats: [4, 3, 3, 2, 4, 1, 2, 5, 6], mwf: [1, 1, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Armour, hand weapon',
    heroics: ['Heroic Defence'], rules: ['Resistant to Magic', 'Throw Stones (8", S1)'], flags: { resistMagic: 1 },
    opts: [{ id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1 }],
    look: { kind: 'hobbit', style: 'gondor', height: 0.9 }
  },
  w_mt: {
    name: 'Warrior of Minas Tirith', side: 'good', pts: 8, base: 25,
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 4, 4, 3, 5, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['Shieldwall'], flags: { shieldwall: 1 },
    must: 1,
    opts: [{ id: 'hornsh', naam: 'War horn and shield', pts: 26, horn: 1, shield: 1 },
           { id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'shsp', naam: 'Shield and spear', pts: 2, shield: 1, spear: 1 },
           { id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }],
    look: { kind: 'man', style: 'gondor', height: 1.3 }
  },
  w_rohan: {
    name: 'Warrior of Rohan', side: 'good', pts: 6, base: 25,
    kw: ['Man', 'Rohan', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: ['Spear Mastery'], flags: { spearMastery: 1 },
    must: 1,
    opts: [{ id: 'hornts', naam: 'War horn, shield and throwing spears', pts: 28, horn: 1, shield: 1, missile: 'tspear' },
           { id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'shts', naam: 'Shield and throwing spears', pts: 3, shield: 1, missile: 'tspear' },
           { id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }],
    look: { kind: 'man', style: 'rohan', height: 1.3 }
  },
  great_eagle: {
    name: 'Great Eagle', side: 'good', pts: 100, base: 60,
    kw: ['Eagle', 'Infantry', 'Monster'], stats: [12, 7, 4, 6, 8, 2, 3, 4, 4], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws and beak',
    rules: ['Dominant (3)', 'Fly', 'Large Target', 'Monstrous Charge', 'Terror'],
    flags: { fly: 1, terror: 1, monster: 1, monstrousCharge: 1, largeTarget: 1, eagle: 1 },
    opts: [], look: { kind: 'eagle', size: 1, height: 2.4 }
  },

  /* ---------------- Army of the White Hand ---------------- */
  saruman: {
    name: 'Saruman', side: 'evil', hero: 1, unique: 1, pts: 170, base: 25,
    kw: ['Wizard', 'Isengard', 'Infantry'], stats: [6, 5, 4, 4, 5, 1, 3, 3, 3], mwf: [3, 6, 3],
    melee: { type: 'hah', staff: 1 }, gear: 'Staff of Power, Palantír',
    heroics: ['Heroic Channelling', 'Heroic Defence'],
    rules: ['Staff of Power', 'Palantír', 'Voice of Curunír', 'Saruman’s Deceit'],
    flags: { wizard: 1, staffOfPower: 1, palantir: 1, curunir: 1, deceit: 1 },
    powers: [['compel', 18, 3], ['terrifying', 0, 3], ['transfix', 18, 3], ['curse', 12, 4], ['foil', 18, 4],
             ['dismay', 0, 5], ['flameburst', 12, 5], ['blast', 12, 5]],
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }],
    look: { kind: 'wizard', robe: 0xf4f1ea, staff: 0x1c1a18, tall: 1, height: 1.4 }
  },
  oathmaker: {
    name: 'The Wild Man Oathmaker', side: 'evil', hero: 1, unique: 1, pts: 55, base: 25,
    kw: ['Man', 'Dunland', 'Isengard', 'Infantry'], stats: [6, 4, 4, 4, 4, 2, 2, 6, 6], mwf: [3, 1, 1],
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: ['Heroic Strength'], rules: ['Fearless', 'Hatred (Rohan)', 'Bloodoath', '“We will die for Saruman”'],
    flags: { fearless: 1, hatred: 'Rohan', bloodoath: 1, dieForSaruman: 1 },
    opts: [], look: { kind: 'man', style: 'dunlandChief', height: 1.32 }
  },
  orc_cap: {
    name: 'Isengard Orc Captain', side: 'evil', hero: 1, pts: 45, base: 25,
    kw: ['Orc', 'Isengard', 'Infantry'], stats: [6, 4, 5, 4, 6, 2, 2, 7, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, shield, hand weapon', shieldBase: 1,
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [{ id: 'warg', naam: 'Warg', pts: 20, mount: 'warg' }],
    look: { kind: 'orc', style: 'captain', shield: 1, height: 1.15 }
  },
  chieftain: {
    name: 'Wild Man Chieftain', side: 'evil', hero: 1, pts: 40, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 4, 4, 4, 4, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: ['Heroic March'], rules: ['Hatred (Rohan)'], flags: { hatred: 'Rohan' },
    opts: [{ id: 'ls', naam: 'Light shield', pts: 5, lightShield: 1 }, { id: '2h', naam: 'Two-handed weapon', pts: 5, twoH: 1 }],
    look: { kind: 'man', style: 'dunlandChief', height: 1.32 }
  },
  scout_cap: {
    name: 'Uruk-hai Scout Captain', side: 'evil', hero: 1, pts: 55, base: 25,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 5, 4, 5, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: '2h' }, gear: 'Armour, two-handed weapon',
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [], look: { kind: 'uruk', style: 'captain', height: 1.35 }
  },
  grima: {
    name: 'Gríma Wormtongue', side: 'evil', hero: 1, unique: 1, pts: 25, base: 25,
    kw: ['Man', 'Isengard', 'Infantry'], stats: [6, 2, 4, 3, 3, 1, 1, 8, 6], mwf: [0, 0, 0],
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: [], rules: ['Wormtongue', 'A Traitor Within'], flags: { wormtongue: 1 },
    opts: [], look: { kind: 'man', style: 'grima', height: 1.25 }
  },
  uruk_scout: {
    name: 'Uruk-hai Scout', side: 'evil', pts: 8, base: 25,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 4, 4, 4, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: [], flags: {},
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'bow', naam: 'Uruk-hai bow', pts: 1, missile: 'urukbow' }],
    look: { kind: 'uruk', style: 'scout', height: 1.32 }
  },
  wildman: {
    name: 'Wild Man of Dunland', side: 'evil', pts: 5, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 3, 4, 3, 3, 1, 1, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon', rules: ['Hatred (Rohan)'], flags: { hatred: 'Rohan' },
    opts: [{ id: 'lsfb', naam: 'Light shield and Flaming Brand', pts: 2, lightShield: 1, brand: 1 },
           { id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' },
           { id: 'fb', naam: 'Flaming Brand', pts: 1, brand: 1 },
           { id: 'ls', naam: 'Light shield', pts: 1, lightShield: 1 },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 },
           { id: '2h', naam: 'Two-handed axe', pts: 1, twoH: 1 },
           { id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bannerls', naam: 'Banner and light shield', pts: 26, banner: 1, lightShield: 1 },
           { id: 'horn', naam: 'War horn', pts: 25, horn: 1 },
           { id: 'hornls', naam: 'War horn and light shield', pts: 26, horn: 1, lightShield: 1 }],
    look: { kind: 'man', style: 'dunland', height: 1.3 }
  },
  orc_w: {
    name: 'Isengard Orc Warrior', side: 'evil', pts: 5, base: 25,
    kw: ['Orc', 'Isengard', 'Infantry'], stats: [6, 3, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: [], flags: {},
    must: 1,
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bow', naam: 'Orc bow', pts: 1, missile: 'orcbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 },
           { id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'orc', style: 'warrior', height: 1.15 }
  },
  warg_rider: {
    name: 'Isengard Warg Rider', side: 'evil', pts: 11, base: 25, cavalry: 'warg',
    kw: ['Orc', 'Isengard', 'Cavalry'], stats: [6, 3, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, Warg', rules: [], flags: {},
    must: 1,
    opts: [{ id: 'shts', naam: 'Shield and throwing spears', pts: 2, shield: 1, missile: 'tspear' },
           { id: 'bow', naam: 'Orc bow', pts: 1, missile: 'orcbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'ts', naam: 'Throwing spears', pts: 1, missile: 'tspear' }],
    look: { kind: 'orc', style: 'rider', height: 1.15 }
  },
  crebain: {
    name: 'Crebain', side: 'evil', pts: 20, base: 40,
    kw: ['Bird', 'Dunland', 'Infantry', 'Beast', 'Swarm'], stats: [12, 2, 6, 2, 2, 2, 3, 8, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Beaks and claws', rules: ['Fly', 'Keen Sight', 'Cloud of Birds'],
    flags: { fly: 1, cloudOfBirds: 1, beast: 1 },
    opts: [], look: { kind: 'crebain', height: 0.9 }
  }
  ,
  /* ---- added after checking Tabletop Admiral (game data 2026.12.10); legacy: 1 marks Legacy profiles ---- */
  imrahil: {
    name: 'Prince Imrahil', side: 'good', hero: 1, unique: 1, pts: 140, base: 25, shieldBase: 1,
    kw: ['Man', 'Gondor', 'Dol Amroth', 'Infantry'], stats: [6, 7, 4, 4, 7, 3, 3, 4, 3], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
    heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: ['The Lineage of Númenor', '“Dol Amroth for Gondor!”'], flags: { standFast: 12, dolAmrothBanner: 1 },
    opts: [], look: { kind: 'man', style: 'dolAmrothLord', height: 1.3 }
  },
  cap_da: {
    name: 'Captain of Dol Amroth', side: 'good', hero: 1, pts: 65, base: 25, shieldBase: 1,
    kw: ['Man', 'Gondor', 'Dol Amroth', 'Infantry'], stats: [6, 5, 4, 4, 7, 2, 2, 5, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
    heroics: ['Heroic March'], rules: ['Pride of Dol Amroth'], flags: { pride: 1 },
    opts: [], look: { kind: 'man', style: 'dolAmrothCaptain', height: 1.3 }
  },
  elladan: {
    name: 'Elladan', side: 'good', hero: 1, unique: 1, pts: 160, base: 25, companion: 'elrohir',
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 6, 3, 4, 6, 2, 2, 4, 4], mwf: [2, 2, 2],
    melee: { type: 'twin', elven: 1 }, gear: 'Heavy armour, Elven hand weapons (comes with Elrohir)',
    heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Woodland Creature', 'Unbreakable Bond', 'Twin Elven Blades', 'Strength of Brotherhood'], flags: { woodland: 1, twin: 'elrohir' },
    opts: [], look: { kind: 'elf', style: 'twin', height: 1.35 }
  },
  elrohir: {
    name: 'Elrohir', side: 'good', hero: 1, unique: 1, pts: 0, base: 25, companionOnly: 1,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 6, 3, 4, 6, 2, 2, 4, 4], mwf: [2, 2, 2],
    melee: { type: 'twin', elven: 1 }, gear: 'Heavy armour, Elven hand weapons',
    heroics: ['Heroic Defence', 'Heroic Strike'],
    rules: ['Woodland Creature', 'Unbreakable Bond', 'Twin Elven Blades', 'Strength of Brotherhood'], flags: { woodland: 1, twin: 'elladan' },
    opts: [], look: { kind: 'elf', style: 'twin', height: 1.35 }
  },
  beregond: {
    name: 'Beregond, Guard of the Citadel', side: 'good', hero: 1, unique: 1, pts: 65, base: 25,
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 5, 3, 4, 6, 2, 2, 6, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, missile: 'longbow', gear: 'Heavy armour, hand weapon, longbow',
    heroics: ['Heroic Accuracy'], rules: ['Bodyguard', 'An Unlikely Friendship'], flags: { bodyguard: 1, friendOf: 'pippin' },
    opts: [], look: { kind: 'man', style: 'citadel', height: 1.3 }
  },
  knight_da: {
    name: 'Knight of Dol Amroth', side: 'good', pts: 11, base: 25, shieldBase: 1,
    kw: ['Man', 'Gondor', 'Dol Amroth', 'Infantry'], stats: [6, 4, 4, 3, 6, 1, 1, 6, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon (on foot in this list)', rules: ['Pride of Dol Amroth'], flags: { pride: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 }, { id: 'horn', naam: 'War horn', pts: 25, horn: 1 }],
    look: { kind: 'man', style: 'dolAmroth', height: 1.3 }
  },
  maa_da: {
    name: 'Man-at-arms of Dol Amroth', side: 'good', pts: 10, base: 25, legacy: 1, pike: 1,
    kw: ['Man', 'Gondor', 'Dol Amroth', 'Infantry'], stats: [6, 4, 4, 3, 5, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, pike', rules: ['Pride of Dol Amroth', 'Pike'], flags: { pride: 1 },
    opts: [], look: { kind: 'man', style: 'dolAmrothMan', height: 1.3 }
  },
  dun_chief: {
    name: 'Dunlending Chieftain', side: 'evil', hero: 1, pts: 55, base: 25, legacy: 1,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 4, 4, 5, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hah' }, gear: 'Armour, hand weapon, two-handed weapon',
    heroics: ['Heroic March'], rules: ['Two-handed weapon'], flags: {},
    opts: [], look: { kind: 'man', style: 'dunlendingChief', height: 1.32 }
  },
  frida: {
    name: 'Frída Tallspear', side: 'evil', hero: 1, unique: 1, pts: 70, base: 25, legacy: 1, shieldBase: 1, spear: 1,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, spear, shield',
    heroics: ['Heroic Defence', 'Heroic Strength'], rules: ['Leader (Dunlending Huscarl)', 'Readied Stance', '“Go for the Horse!”'], flags: { readied: 1, goForHorse: 1 },
    opts: [], look: { kind: 'man', style: 'frida', height: 1.28 }
  },
  gorulf: {
    name: 'Gorûlf Ironskin', side: 'evil', hero: 1, unique: 1, pts: 70, base: 25, legacy: 1,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 5, 4, 5, 5, 3, 2, 6, 6], mwf: [2, 1, 2],
    melee: { type: 'hand' }, gear: 'Armour, two hand weapons',
    heroics: ['Heroic Defence', 'Heroic Strength', 'Heroic Strike'], rules: ['Leader (Dunlending Huscarl)', 'Ironskin'], flags: { ironskin: 1 },
    opts: [], look: { kind: 'man', style: 'gorulf', height: 1.36 }
  },
  thrydan: {
    name: 'Thrydan Wolfsbane', side: 'evil', hero: 1, unique: 1, pts: 90, base: 40, legacy: 1,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 5, 4, 5, 5, 2, 2, 6, 6], mwf: [3, 2, 2],
    melee: { type: 'hah' }, gear: 'Armour, hand weapon, two-handed weapon',
    heroics: ['Heroic Strength', 'Heroic Strike'], rules: ['Leader (Dunlending Huscarl)', 'Mighty Blow', 'Lord of Dunland', 'Two-handed weapon'], flags: { mightyBlow: 1, standFast: 12 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }], look: { kind: 'man', style: 'thrydan', height: 1.4 }
  },
  vrasku: {
    name: 'Vraskû', side: 'evil', hero: 1, unique: 1, pts: 70, base: 25, legacy: 1,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 5, 3, 5, 5, 2, 2, 6, 5], mwf: [2, 2, 1],
    melee: { type: 'hand' }, missile: 'crossbow', gear: 'Armour, hand weapon, crossbow',
    heroics: ['Heroic Accuracy', 'Heroic March'], rules: ['Expert Shot', 'Sharpshooter'], flags: { expertShot: 1, sharpshooter: 1 },
    opts: [], look: { kind: 'uruk', style: 'vrasku', height: 1.34 }
  },
  orc_shaman: {
    name: 'Isengard Orc Shaman', side: 'evil', hero: 1, pts: 50, base: 25, spear: 1,
    kw: ['Orc', 'Isengard', 'Infantry'], stats: [6, 3, 5, 3, 5, 1, 2, 7, 7], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, spear',
    heroics: ['Heroic Channelling'], rules: [], flags: { furyKw: 'Orc' },
    powers: [['fury_orc', 0, 3], ['enrage', 6, 4], ['transfix', 12, 5]],
    opts: [{ id: 'warg', naam: 'Warg', pts: 20, mount: 'warg' }], look: { kind: 'orc', style: 'shaman', height: 1.15 }
  },
  uruk_shaman: {
    name: 'Uruk-hai Shaman', side: 'evil', hero: 1, pts: 55, base: 25, spear: 1,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 4, 4, 4, 4, 1, 2, 6, 6], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Hand weapon, spear',
    heroics: ['Heroic Channelling'], rules: [], flags: { furyKw: 'Uruk-hai' },
    powers: [['fury_uruk', 0, 3], ['bladewrath', 6, 4], ['transfix', 12, 5]],
    opts: [{ id: 'armour', naam: 'Armour', pts: 5, armour: 1 }], look: { kind: 'uruk', style: 'shaman', height: 1.3 }
  },
  dun_horse: {
    name: 'Dunlending Horseman', side: 'evil', pts: 12, base: 25, legacy: 1, cavalry: 'horse', shieldBase: 1,
    kw: ['Man', 'Dunland', 'Cavalry'], stats: [6, 3, 4, 4, 5, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, shield, horse', rules: ['“Slay their Horses!”'], flags: { slayHorses: 1 },
    opts: [], look: { kind: 'man', style: 'dunlending', height: 1.3 }
  },
  dun_war: {
    name: 'Dunlending Warrior', side: 'evil', pts: 7, base: 25, legacy: 1, must: 1,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 3, 4, 4, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: [], flags: {},
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 }, { id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }, { id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'man', style: 'dunlending', height: 1.3 }
  },
  feral: {
    name: 'Feral Uruk-hai', side: 'evil', pts: 13, base: 25, legacy: 1,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 4, 4, 4, 4, 2, 1, 5, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Light armour, two hand weapons', rules: ['Hatred (Man)', 'Oblivious to Pain'], flags: { hatred: 'Man', oblivious: 1 },
    opts: [], look: { kind: 'uruk', style: 'feral', height: 1.32 }
  },
  troll: {
    name: 'Isengard Troll', side: 'evil', pts: 100, base: 60, shieldBase: 1,
    kw: ['Troll', 'Isengard', 'Infantry', 'Monster'], stats: [6, 7, 5, 7, 8, 3, 4, 6, 8], mwf: null,
    melee: { type: 'hand' }, missile: 'trollstones', gear: 'Heavy armour, shield, hand weapon',
    rules: ['Dominant (3)', 'Terror', 'Throw Stones (12", S8)'], flags: { monster: 1, terror: 1 },
    opts: [{ id: 'drum', naam: 'Swap shield for war drum (Isengard)', pts: 25, drum: 1, noShield: 1 }, { id: 'sp', naam: 'Spear', pts: 5, spear: 1 }],
    look: { kind: 'troll', height: 2.3 }
  }
};

/* Who may join which list, and at which heroic tier. */
const ARMY = {
  MOTW: {
    naam: 'Men of the West', side: 'good',
    heroes: { aragorn: 'legend', gwaihir: 'legend', gandalf_white: 'valour', eomer: 'valour', legolas: 'valour', gimli: 'valour',
              cap_mt: 'fortitude', cap_rohan: 'fortitude', merry: 'independent', pippin: 'independent',
              imrahil: 'legend', cap_da: 'fortitude', elladan: 'fortitude', beregond: 'fortitude' },
    warriors: ['w_mt', 'w_rohan', 'knight_da', 'maa_da', 'merry', 'pippin', 'great_eagle'],
    regels: [
      ['“For Frodo!”', 'Once per game, at the start of a Fight Phase: friendly non-Eagle models within 6" of Aragorn gain +1 Fight and re-roll natural 1s To Wound until the end of the turn.'],
      ['“This day we fight!”', 'While Aragorn is alive and on the battlefield, friendly models automatically pass every Courage Test.'],
      ['The Final Stand', 'Friendly Infantry within 3" of a friendly Hero gain Dominant (2).'],
      ['The White Wizard', 'Gandalf may re-roll one dice of his Casting Test.'],
      ['Composition', 'Aragorn is compulsory and always the General. Cavalry and Eagles cannot be combined. Only Gwaihir may take Great Eagles, and only Great Eagles. Gandalf has no Staff of Power here.']
    ]
  },
  WH: {
    naam: 'Army of the White Hand', side: 'evil',
    heroes: { saruman: 'legend', thrydan: 'valour', oathmaker: 'fortitude', orc_cap: 'fortitude', chieftain: 'fortitude', scout_cap: 'fortitude',
              dun_chief: 'fortitude', frida: 'fortitude', gorulf: 'fortitude', vrasku: 'fortitude', orc_shaman: 'minor', uruk_shaman: 'minor', grima: 'independent' },
    warriors: ['uruk_scout', 'feral', 'wildman', 'dun_war', 'dun_horse', 'orc_w', 'warg_rider', 'troll', 'crebain'],
    regels: [
      ['Serve the White Wizard', 'Other friendly models that can see Saruman gain +1 to Courage Tests.'],
      ['The Voice of Saruman', 'Instead of casting, Saruman may use each once per game: Conjure Lightning (a point at least 12" from friends; everything within 2" suffers a S6 hit), Summon Gale (enemies halve their Move this turn), Call Thunder (enemies become Fearful this turn).'],
      ['Spies of Saruman', 'Saruman may draw Line of Sight from friendly Crebain.'],
      ['Gríma', 'Gríma joins Saruman’s warband without taking up a slot.']
    ]
  }
};

/* Short explanation per special rule for the model card. Second value: handled by the engine (1) or not yet (0). */
const RULE_TEXT = {
  'Horse Lord': ['A Wound on his Mount is ignored on a natural 6.', 1],
  'Mighty Hero': ['Gains a free Might point every turn, lost at the end of the turn.', 1],
  'Resistant to Magic': ['Gains an extra free dice on every Resist Test.', 1],
  'Stand, Men of the West': ['Friendly models treat Aragorn as a banner with a 6" range.', 1],
  'Andúril': ['Elven hand-and-a-half weapon: never needs worse than 4+ To Wound (3+ when used two-handed).', 1],
  'Ring of Barahir': ['After a failed Resist, roll a D6: on a natural 6 the power has no effect.', 1],
  'Dominant (4)': ['Counts as 4 models near objectives and supplies (not used in To the Death!).', 0],
  'Dominant (3)': ['Counts as 3 models near objectives and supplies (not used in To the Death!).', 0],
  'Fly': ['Flies 12" over models and terrain and ignores Control Zones; cannot land in woods.', 1],
  'Large Target': ['Large target (not yet in the engine).', 0],
  'Monstrous Charge': ['+1 Attack after charging; if it wins, weaker enemies are knocked Prone.', 1],
  'Terror': ['A model wishing to charge this one must first pass a Courage Test.', 1],
  'The Windlord': ['Only Eagles and Wizards benefit from Gwaihir’s Stand Fast and Heroic Actions.', 1],
  'Glamdring': ['Elven hand-and-a-half weapon: +1 Strength when making Strikes.', 1],
  'Narya': ['Failed Fate rolls may be re-rolled.', 1],
  'The White Wizard': ['May re-roll one dice of a Casting Test.', 1],
  'Expert Rider': ['Keeps the shield bonus with bow and shield while mounted.', 1],
  'Leader (Rohan Royal Guard)': ['May lead Rohan Royal Guard (not in this list).', 0],
  'Gúthwinë': ['On a natural 6 To Wound: one extra To Wound roll against the same target.', 1],
  'Sharpshooter': ['Chooses rider or Mount when shooting at Cavalry.', 1],
  'Woodland Creature': ['Moves through woods without penalty.', 1],
  'Deadly Shot': ['Three shots per Shoot Phase, no -1 after moving on foot; may shoot while in combat if no other friend is in that combat, without In The Way rolls against his own opponents.', 1],
  'Pinpoint Shot': ['Instead of shooting normally: one shot at an enemy fighting a friend; if it hits it strikes that target, no In The Way rolls.', 1],
  '“Final Count, 42”': ['With Gimli in the army: +1 To Wound with shots while he has fewer kills.', 1],
  'Axes of the Dwarves!': ['Each fight: three Attacks with two axes, or the Master-forged two-handed axe (no -1).', 1],
  '“I myself am sitting pretty on 43”': ['With Legolas in the army: +1 To Wound with Strikes while he has fewer kills.', 1],
  'Shieldwall': ['With a shield and touching two friends with Shieldwall and shields: +1 Defence.', 1],
  'Throw Stones (8", S1)': ['If the model did not move it may throw a stone (8", S1).', 1],
  'Spear Mastery': ['Throwing spears count as a spear in fights if not thrown this turn.', 1],
  'Staff of Power': ['Hand-and-a-half weapon and a free Will point every turn.', 1],
  'Palantír': ['Once per game Saruman automatically wins the roll for Priority.', 1],
  'Voice of Curunír': ['Stand Fast range 12", and friendly Heroes benefit too.', 1],
  'Saruman’s Deceit': ['One enemy Hero suffers -1 on Resist dice against Saruman.', 1],
  'Fearless': ['Always passes Courage Tests.', 1],
  'Hatred (Rohan)': ['+1 To Wound against Rohan models.', 1],
  'Bloodoath': ['Friendly Dunland models within 6" are Fearless.', 1],
  '“We will die for Saruman”': ['While Saruman lives, the Oathmaker and Dunland models re-roll natural 1s To Wound.', 1],
  'Wormtongue': ['An enemy Hero within 6" must pay 2 Might for a Heroic Action.', 1],
  'A Traitor Within': ['May deploy within the enemy army (not yet in the engine; he deploys with Saruman).', 0],
  'Keen Sight': ['Enemies within 12" gain no benefit from Stalk Unseen.', 1],
  'Cloud of Birds': ['Shots at Crebain only hit on a natural 6.', 1],
  'The Lineage of Númenor': ['Stand Fast range 12".', 1],
  '“Dol Amroth for Gondor!”': ['Other friendly Dol Amroth models treat Imrahil as a banner with a 6" range.', 1],
  'Pride of Dol Amroth': ['+1 Fight while within 3" of Prince Imrahil.', 1],
  'Unbreakable Bond': ['If his brother is slain he gains +1 Strength for the rest of the game (the forced charge is not yet in the engine).', 1],
  'Twin Elven Blades': ['Each fight: 3 Attacks, or use the blades as Elven hand-and-a-half weapons, or parry (Shielding).', 1],
  'Strength of Brotherhood': ['Within 3" of his brother: re-roll natural 1s To Wound, and Dominant (2) near objectives.', 1],
  'Bodyguard': ['Guards the General; passes Courage Tests while that Hero lives (in this list Aragorn already makes everyone pass).', 1],
  'An Unlikely Friendship': ['Within 3" of Pippin: re-roll failed To Wound rolls.', 1],
  'Pike': ['Supports like a spear, and may also support a friend who is supporting with a pike (two ranks).', 1],
  'Two-handed weapon': ['May fight two-handed: -1 on the Duel roll (unless a natural 6), +1 To Wound.', 1],
  'Leader (Dunlending Huscarl)': ['May lead Dunlending Huscarls (not in this list).', 0],
  'Readied Stance': ['Cavalry fighting her, or a model she supports, gain no Extra Attack or Knock to the Ground.', 1],
  '“Go for the Horse!”': ['Friendly Dunland models within 3" re-roll failed To Wound rolls against Mounts.', 1],
  'Ironskin': ['If he starts the Fight Phase in combat with an enemy Hero, he gets a free Heroic Defence.', 1],
  'Mighty Blow': ['Each Wound he causes with a Strike becomes 2 Wounds.', 1],
  'Lord of Dunland': ['Stand Fast range 12".', 1],
  'Expert Shot': ['Two shots per Shoot Phase.', 1],
  '“Slay their Horses!”': ['While mounted: re-roll natural 1s To Wound against Mounts.', 1],
  'Hatred (Man)': ['+1 To Wound against Man models.', 1],
  'Oblivious to Pain': ['Each time it suffers a Wound, roll a D6: on a natural 6 the Wound is ignored.', 1],
  'Throw Stones (12", S8)': ['If it did not move it may throw a boulder (12", S8).', 1],
  'War drum (Isengard)': ['A free Heroic March every Move Phase: At the Double for Isengard models within 12".', 1]
};

/* Magical powers (own summaries). dur: i = instant, t = until end of turn, e = until the caster has 0 Will. */
const POWERS = {
  blinding:    { naam: 'Blinding Light',      dur: 't', self: 1, tekst: 'Enemy shots at models within 6" of the caster only hit on a 6.' },
  terrifying:  { naam: 'Terrifying Aura',     dur: 'e', self: 1, tekst: 'The caster gains Terror.' },
  transfix:    { naam: 'Transfix',            dur: 't', enemy: 1, tekst: 'Until the end of the turn the target cannot Activate, shoot or make Strikes.' },
  foil:        { naam: 'Foil Magic',          dur: 'i', enemy: 1, tekst: 'Ends one lasting power of the target.' },
  fortify:     { naam: 'Fortify Spirit',      dur: 'e', friend: 1, tekst: 'The target gains a free Resist dice against enemy powers.' },
  strengthen:  { naam: 'Strengthen Will',     dur: 'i', friend: 1, tekst: 'The target regains 1 Will point.' },
  banish:      { naam: 'Banishment',          dur: 'i', enemy: 1, spirit: 1, tekst: 'A Spirit model suffers 1 Wound. (No Spirits in the enemy army.)' },
  blast:       { naam: 'Sorcerous Blast',     dur: 'i', enemy: 1, tekst: 'S5 hit; if the target survives it is knocked Prone. Others in its fight with S5 or less are knocked Prone too.' },
  staffbroken: { naam: 'Your Staff is Broken',dur: 'i', enemy: 1, staff: 1, tekst: 'Destroys the target’s Staff of Power.' },
  compel:      { naam: 'Compel',              dur: 'i', enemy: 1, tekst: 'Move the target up to half its Move; it cannot move again this turn.' },
  curse:       { naam: 'Curse',               dur: 'i', enemy: 1, tekst: 'The target loses 1 Fate point.' },
  dismay:      { naam: 'Aura of Dismay',      dur: 'e', self: 1, tekst: 'Enemies within 6" suffer -1 on Courage Tests.' },
  flameburst:  { naam: 'Flameburst',          dur: 'i', enemy: 1, tekst: 'S6 hit (fire).' },
  fury_orc:    { naam: 'Fury (Isengard Orc)', dur: 'e', self: 1, kw: 'Orc', tekst: 'Friendly Orc models within 6" of the caster automatically pass Courage Tests.' },
  fury_uruk:   { naam: 'Fury (Uruk-hai)',     dur: 'e', self: 1, kw: 'Uruk-hai', tekst: 'Friendly Uruk-hai within 6" of the caster automatically pass Courage Tests.' },
  bladewrath:  { naam: 'Bladewrath',          dur: 't', friend: 1, tekst: 'This turn the target’s Strikes are made at Strength 6.' },
  enrage:      { naam: 'Enrage Beast',        dur: 't', friend: 1, beast: 1, tekst: 'A friendly Beast gains +2 Fight, Strength and Attacks and is Fearless until the End Phase, then suffers 1 Wound.' }
};

/* What already works and what will follow – shown in the menu. */
const STATUS = {
  klaar: [
    'Priority: the winner of the roll chooses who has Priority; on a tie the other player chooses. Palantír.',
    'Move Phase with Activations per model; Control Zones, charges only with Line of Sight, Terror and Fearful.',
    'Difficult terrain (woods), small models jumping the low walls, standing up, flying.',
    'Heroic Actions: Move (With Me), March (At the Double), Resolve, Channelling, Accuracy, Combat, Strike, Strength, Defence.',
    'Might on Duel, To Hit and To Wound rolls, Fate and Courage; Will for casting, resisting and Courage. Mighty Hero, Staff of Power.',
    'Magic of Gandalf and Saruman, Resist Tests, Fortify Spirit, Resistant to Magic, Ring of Barahir, Saruman’s Deceit, Voice of Saruman.',
    'Shooting: -1 after moving, bows at most half a move, Good never shoots past friends or into fights, Evil may (4+), In The Way, shooting past friends.',
    'Pairing off fights, spear support, banners, two-handed and hand-and-a-half weapons, Shielding, Elven weapons, Shieldwall, Trapped and Prone models.',
    'Cavalry: Mount values, Extra Attack and Knock to the Ground after charging (Rules Manual p.73), rider or Mount hits, Thrown Rider.',
    'Monsters: Monstrous Charge and the Brutal Power Attacks Rend, Barge and Hurl. Broken armies, Stand Fast, Last Stand, war horns.',
    'Scenarios To the Death!, Domination and Destroy the Supplies with Victory Points, Dominant (X) and The Final Stand.',
    'NPC opponent that learns from every game and from training against itself.',
    'All heroes and warriors of Men of the West and the Army of the White Hand, Legacy models included, checked against Tabletop Admiral (game data 2026.12.10): Dol Amroth, Elladan and Elrohir, Beregond, the Dunlendings, Vraskû, the Shamans, Feral Uruk-hai and the Isengard Troll.',
    'Twin Elven Blades, pikes in two ranks, Mighty Blow, Oblivious to Pain, Expert Shot, crossbows, war drum, Fury, Bladewrath and Enrage Beast.'
  ],
  later: [
    'Heroic Challenge and Heroic Shoot (Loose).',
    'Large Target, and the free Strike of a Monster against the supporters of a model it slays.',
    'Defended positions (barriers, doorways), climbing, Make Way.',
    'Throwing weapons during a charge, dismounting.',
    'Gríma as a traitor inside the enemy army.',
    'Unbreakable Bond forcing a charge, choosing whom a Bodyguard protects, the Huscarls that Dunlending heroes may lead.',
    'Hold Ground, Reconnoitre, Fog of War, the other scenarios and army lists.'
  ]
};
