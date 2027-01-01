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
  ...[{"name": "The Spider Queen’s Brood", "side": "evil", "book": "legacy"}, {"name": "Far Harad", "side": "evil", "book": "legacy"}, {"name": "Ravagers of the Shire", "side": "evil", "book": "legacy"}, {"name": "Army of Dunland", "side": "evil", "book": "legacy"}, {"name": "Variags of Khand", "side": "evil", "book": "legacy"}, {"name": "Assault on Lothlórien", "side": "evil", "book": "legacy"}, {"name": "Fell Beings of Mirkwood", "side": "evil", "book": "legacy"}, {"name": "Expedition to the East", "side": "good", "book": "legacy"}, {"name": "Reclamation of Moria", "side": "good", "book": "legacy"}, {"name": "Fields of Celebrant", "side": "good", "book": "legacy"}, {"name": "Battle of Greenfields", "side": "good", "book": "legacy"}, {"name": "Grand Army of the South", "side": "evil", "book": "more"}, {"name": "Umbar", "side": "evil", "book": "more"}, {"name": "The Serpent Horde", "side": "evil", "book": "more"}, {"name": "Host of the Dragon Emperor", "side": "evil", "book": "more"}, {"name": "The Easterlings", "side": "evil", "book": "more"}, {"name": "Dragons of the North", "side": "evil", "book": "more"}, {"name": "Moria", "side": "evil", "book": "more"}, {"name": "Sharkey’s Rogues", "side": "evil", "book": "more"}, {"name": "Army of the Great Eye", "side": "evil", "book": "more"}, {"name": "Defenders of Erebor", "side": "good", "book": "more"}, {"name": "Army of Erebor", "side": "good", "book": "more"}, {"name": "Kingdom of Khazad-dum", "side": "good", "book": "more"}, {"name": "Army of Dale", "side": "good", "book": "more"}, {"name": "The Grief of Éomer", "side": "good", "book": "more"}, {"name": "The Fiefdoms", "side": "good", "book": "more"}, {"name": "Paths of the Druadan", "side": "good", "book": "more"}, {"name": "Fords of Isen", "side": "good", "book": "more"}, {"name": "The Beornings", "side": "good", "book": "more"}, {"name": "The Grey Company", "side": "good", "book": "more"}, {"name": "Battle of Bywater", "side": "good", "book": "more"}, {"name": "Arnor", "side": "good", "book": "more"}, {"name": "Battle of Fornost", "side": "good", "book": "more"}, {"name": "Arathorn’s Stand", "side": "good", "book": "more"}, {"name": "Host of the Witch-King", "side": "evil", "book": "more"}, {"name": "Shadows of Angmar", "side": "evil", "book": "more"}, {"name": "Buhrdur’s Horde", "side": "evil", "book": "more"}, {"name": "Wolf Pack of Angmar", "side": "evil", "book": "more"}, {"name": "Army of Carn Dum", "side": "evil", "book": "more"}]
];
LISTS.forEach(l => { l.id = l.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); });
const OPEN_LISTS = { men_of_the_west: 'MOTW', army_of_the_white_hand: 'WH', lothlo_rien: 'LL', depths_of_moria: 'DM', the_last_alliance: 'LA', rivendell: 'RIV', lindon: 'LIN', moria: 'MO', dragons_of_the_north: 'DN', desolator_of_the_north: 'DS', lurtz_s_scouts: 'LS', uglu_k_s_scouts: 'US', the_beornings: 'BE', kingdom_of_rohan: 'KR', minas_tirith: 'MT', the_fellowship: 'FP', army_of_gundabad: 'GUN', the_eagles: 'EG', nu_menor: 'NUM', fords_of_isen: 'FI', riders_of_e_omer: 'RE', riders_of_the_oden: 'RT', road_to_helm_s_deep: 'RH', ride_out: 'RO', breaking_of_the_fellowship: 'BF', radagast_s_alliance: 'RA', fields_of_celebrant: 'FC', the_grief_of_e_omer: 'GE', army_of_thro_r: 'AT' };
// The Watcher's water rules wait until the table has water features

/* Scenarios: those with open: true are playable, the rest will follow. */
const SCENARIOS = [
  { id: 'to_the_death', name: 'To the Death!', open: true, zone: 12, about: 'Crush the foe and slay the enemy leader.' },
  { id: 'domination', name: 'Domination', open: true, zone: 24, about: 'Hold five objectives: 1, 2 or 3 points each for having more, twice as many or the only models within 3″.' },
  { id: 'destroy_supplies', name: 'Destroy the Supplies', open: true, zone: 12, about: 'Each army guards three Supply Markers. Stand against an enemy marker in the End Phase, without fighting, shooting or casting, to burn it.' },
  /* arrive: the armies come on during the battle (Matched Play Guide p.12 and p.20). range: how near an objective a model has to be.
     randomEnd: once an army is Broken a D6 decides each turn. timeOfHeroes: A Time of Heroes (p.13).
     Victory Points: gen for the General slain (3), brk for the enemy Broken and we are not (3), noBanner: 2 when the enemy has none left, banners: 1 or 2 for our own */
  { id: 'hold_ground', name: 'Hold Ground', open: true, zone: 12, arrive: 'maelstrom', range: 6, randomEnd: 1, noBanner: 1, about: 'Maelstrom of Battle: nobody starts on the table, and a roll for each Warband says when and on which edge it arrives. Have more models within 6″ of the centre: 4 points, 8 for twice as many, 12 for three times as many or the only ones. Once an army is Broken, the battle may end on any turn.' },
  { id: 'reconnoitre', name: 'Reconnoitre', open: true, zone: 12, arrive: 'edge', gen: 2, about: 'Both armies arrive from their own edge and try to leave by the enemy’s. More models escaped than the enemy: 4 points, 8 for twice as many (at least two), 12 for three times as many (at least three), and 1 for each Hero, up to 3.' },
  { id: 'lead_from_the_front', name: 'Lead from the Front', open: true, zone: 12, timeOfHeroes: 1, noBanner: 1, about: 'Only Heroes hold the three objectives: 4 points for each with your Hero and no enemy Hero within 3″, 2 if both sides have one there and yours is of a higher Heroic Tier. A Hero in a fight where an enemy Hero falls regains a spent Might point.' },
  /* zone 24: each army has its own half. apart: at least 1″ from the enemy. nearRoll, camp: see js/game/04c-scenarios.js */
  { id: 'capture_control', name: 'Capture & Control', open: true, zone: 24, apart: 1, nearRoll: 1, range: .12, randomEnd: 1, brk: 2, about: 'Five objectives, 3 points each. One is yours once only your models touch it in an End Phase, and stays yours when they move on, until the enemy touches it. A roll for each Warband says whether it starts near the centre line. Once an army is Broken, the battle may end on any turn.' },
  { id: 'lords_of_battle', name: 'Lords of Battle', open: true, zone: 24, apart: 1, randomEnd: 1, timeOfHeroes: 1, about: 'The army that does the most harm wins. Every Wound the enemy suffers and every Fate point he spends counts for your Wound Tally: 4 points for the higher one, 8 for twice as high, 12 for three times. A Hero in a fight where an enemy Hero falls regains a spent Might point.' },
  { id: 'command_battlefield', name: 'Command the Battlefield', open: true, zone: 12, arrive: 'maelstrom', about: 'Maelstrom of Battle: nobody starts on the table, and a roll for each Warband says when and on which edge it arrives. Each quarter of the table gives 1, 2 or 3 points for having more, twice as many or the only models in it. Within 12″ of the centre nobody counts.' },
  { id: 'seize_prizes', name: 'Seize the Prizes', open: true, zone: 12, arts: 1, banners: 1, about: 'Three Artefacts lie buried on the centre line. An Infantry model that ends its Move touching one may free it with an Intelligence Test. Carry it in your own half for 2 points, in the enemy half for 3, or off the table by the enemy’s edge for 4. The battle lasts until all three are gone or both armies are at 25%.' },
  { id: 'storm_camp', name: 'Storm the Camp', open: true, zone: 18, camp: 1, brk: 2, about: 'Two camps in opposite corners. Have more models in the enemy camp than he has: 5 points, 7 with a Hero there, 10 with a banner, and 1 for each model in it, up to 5. Whoever starts a turn in his own camp passes his Courage Tests.' },
  /* arts: objective markers with an Artefact under them. middle: the zone is a half circle round the middle of the own table edge. night: Dark of Night (p.13), for both sides */
  { id: 'stake_claim', name: 'Stake a Claim', open: true, zone: 12, about: 'Five objectives, counted every turn. In each End Phase an objective gives 1 Fortification Point for more models within 3″ than the enemy, or 2 when only you have models there. At the end: 4 points for more Fortification Points, 8 for twice as many, 12 for three times as many, and 2 for holding the most objectives.' },
  { id: 'treasure_hoard', name: 'Treasure Hoard', open: true, zone: 12, middle: 1, arts: 1, about: 'Six buried Artefacts, three in each half. An Infantry model that ends its Move touching one may free it with an Intelligence Test, and then carries it. 2 points for each Artefact your models hold at the end, and 1 for a model within 12″ of the enemy’s edge, or 2 for three. The armies start within 12″ of the middle of their own edge.' },
  { id: 'clash_moonlight', name: 'Clash by Moonlight', open: true, zone: 12, night: 1, gen: 4, brk: 4, noBanner: 1, banners: 1, about: 'A battle at night: models see 12″ far, and shots gain +1 To Wound against models in the dark. Slay the enemy General for 4 points, break his army for 4, and 1 for each Hero slain, up to 4. More models within 3″ of the centre: 1 point, or 4 for twice as many.' },
  ...['Fog of War','Breakthrough','Assassination','Contest of Champions','Heirloom of Ages Past','Sites of Power',
      'Retrieval','Divide & Conquer','Escort the Wounded','Convergence'].map(n => ({ id: n, name: n, open: false }))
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
  whip:    { naam: 'Whip',           r: 2,  s: 1, thrown: 1 },
  shieldthrow: { naam: 'Thrown shield', r: 6, s: 4, thrown: 1, shieldThrow: 1 },
  stones:  { naam: 'Throw Stones',   r: 8,  s: 1, stones: 1 },
  longbow: { naam: 'Longbow',        r: 24, s: 3, bow: 1 },
  crossbow:{ naam: 'Crossbow',       r: 24, s: 4, bow: 1, still: 1 },
  greatbow:{ naam: 'Great bow',      r: 24, s: 4, bow: 1 },
  trollstones: { naam: 'Throw Stones', r: 12, s: 8, stones: 1 },
  chain:   { naam: 'Troll chain',    r: 3, s: 5, thrown: 1 },
  lash:    { naam: 'Fiery Lash',     r: 8, s: 7, thrown: 1, drag: 1, fire: 1 },
  tentacles: { naam: 'Grasping Tentacles', r: 6, s: 3, drag: 1, tentacles: 1 },
  dragonfire: { naam: 'Breathe Fire', r: 12, s: 10, bow: 1, fire: 1, breath: 'dragon' },
  smaugfire:  { naam: 'Breathe Fire', r: 18, s: 10, bow: 1, fire: 1, breath: 'smaug' }
};

/* Mounts */
const MOUNTS = {
  horse:          { naam: 'Horse',          mv: 10, f: 2, s: 3, d: 4, a: 0, w: 1, c: 7, base: 40, look: 'horse' },
  armouredHorse:  { naam: 'Armoured horse', mv: 10, f: 2, s: 3, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', barded: 1 },
  firefoot:       { naam: 'Firefoot',       mv: 12, f: 2, s: 3, d: 4, a: 0, w: 1, c: 7, base: 40, look: 'horse' },
  firefootArmour: { naam: 'Firefoot (armour)', mv: 12, f: 2, s: 3, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', barded: 1 },
  shadowfax:      { naam: 'Shadowfax',      mv: 12, f: 3, s: 4, d: 5, a: 0, w: 1, c: 5, base: 40, look: 'horse', white: 1, mwf: [0, 2, 1], mearas: 1 },
  galadhrimSteed: { naam: 'Galadhrim Steed', mv: 10, f: 2, s: 3, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', barded: 1, elvish: 1, woodland: 1 },
  asfaloth:       { naam: 'Asfaloth',       mv: 12, f: 3, s: 3, d: 4, a: 0, w: 1, c: 6, base: 40, look: 'horse', white: 1, mwf: [0, 1, 1], woodland: 1 },
  warg:           { naam: 'Warg',           mv: 10, f: 3, s: 4, d: 4, a: 1, w: 1, c: 8, base: 40, look: 'warg' },
  fellwarg:       { naam: 'Fell Warg',      mv: 10, f: 3, s: 4, d: 4, a: 1, w: 1, c: 8, base: 40, look: 'warg', flags: { fellSight: 1 } }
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
    melee: { type: 'hah', elven: 1, glamdring: 1 }, gear: 'Glamdring, Narya, Staff of Power (not in Men of the West)',
    heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Glamdring', 'Narya', 'The White Wizard'],
    flags: { narya: 1, wizard: 1, whiteWizard: 1 },
    powers: [['blinding', 0, 3], ['terrifying', 0, 3], ['transfix', 12, 3], ['foil', 12, 4], ['fortify', 12, 4],
             ['strengthen', 12, 4], ['banish', 12, 5], ['blast', 12, 5], ['staffbroken', 12, 5]],
    opts: [{ id: 'sfax', naam: 'Shadowfax', pts: 25, mount: 'shadowfax' },
           { id: 'pippin', naam: 'Pippin (op Shadowfax)', pts: 25, pippin: 1, needs: 'sfax', onlyIn: ['MOTW'] }],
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
           { id: 'ff', naam: 'Firefoot', pts: 20, mount: 'firefoot', group: 'm', onlyIn: ['MOTW', 'KR'] },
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
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', onlyIn: ['MOTW', 'RH', 'RO'] },
           { id: 'arm', naam: 'Armour', pts: 5, armour: 1, onlyIn: ['MOTW', 'RO'] },
           { id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1, onlyIn: ['MOTW', 'RH', 'RO'] }],
    look: { kind: 'elf', height: 1.35 }
  },
  gimli: {
    name: 'Gimli, son of Glóin', side: 'good', hero: 1, unique: 1, pts: 100, base: 25,
    kw: ['Dwarf', 'Fellowship', 'Infantry'], stats: [5, 6, 4, 4, 8, 2, 2, 4, 6], mwf: [3, 2, 3],
    melee: { type: 'gimli', masterForged: 1 }, missile: 'tweapon', gear: 'Heavy Dwarf armour, Master-forged two-handed weapon, two hand weapons, throwing weapons',
    heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Axes of the Dwarves!', '“I myself am sitting pretty on 43”'],
    flags: { countGimli: 1 },
    opts: [{ id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1, onlyIn: ['MOTW', 'RH'] }],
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
    opts: [{ id: 'heavy', naam: 'Exchange armour for heavy armour', pts: 5, armour: 1 },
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
    opts: [],
    look: { kind: 'orc', style: 'captain', shield: 1, height: 1.15 }
  },
  chieftain: {
    name: 'Wild Man Chieftain', side: 'evil', hero: 1, pts: 40, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 4, 4, 4, 4, 2, 2, 6, 7], mwf: [2, 1, 1],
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
    opts: [{ id: 'horses', naam: 'Horses for Elladan and Elrohir', pts: 40, mount: 'horse', both: 1, onlyIn: ['RIV'] }], look: { kind: 'elf', style: 'twin', height: 1.35 }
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
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon', rules: ['Pride of Dol Amroth'], flags: { pride: 1 },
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
    opts: [{ id: 'warg', naam: 'Warg', pts: 20, mount: 'warg', onlyIn: ['WH'] }], look: { kind: 'orc', style: 'shaman', height: 1.15 }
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
  },
  /* ===== Lothlórien (Tabletop Admiral game data 2026.12.18, Legacy included) ===== */
  galadriel: {
    name: 'Galadriel, Lady of Lothlórien', side: 'good', hero: 1, unique: 1, pts: 125, base: 25,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 3, 3, 1, 3, 3, 3], mwf: [3, 6, 3],
    melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed, Nenya',
    heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Resolve'],
    rules: ['Terror', 'Woodland Creature', 'The Lady of Lórien', 'Nenya', 'Unarmed'],
    flags: { terror: 1, woodland: 1, freeWill: 1, nenya: 1, unarmed: 1 },
    powers: [['compel', 12, 3], ['transfix', 12, 3], ['blessing', 12, 4], ['blinding', 0, 4], ['fog', 0, 4], ['foil', 12, 4]],
    opts: [{ id: 'mirror', naam: 'Mirror of Galadriel', pts: 25, mirror: 1 }],
    look: { kind: 'elf', style: 'galadriel', height: 1.38 }
  },
  celeborn: {
    name: 'Celeborn, Lord of Lothlórien', side: 'good', hero: 1, unique: 1, pts: 125, base: 25,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 4, 4, 1, 3, 3, 4], mwf: [3, 3, 3],
    melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed',
    heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Strike'],
    rules: ['Terror', 'Woodland Creature', 'The Lord of Lórien', 'Battle Wisdom', 'Unarmed'],
    flags: { terror: 1, woodland: 1, freeWill: 1, battleWisdom: 1, unarmed: 1 },
    powers: [['transfix', 12, 3], ['dismay', 0, 4], ['enchant', 6, 4], ['vines', 0, 4]],
    opts: [],
    look: { kind: 'elf', style: 'celeborn', height: 1.4 }
  },
  haldir: {
    name: 'Haldir, Galadhrim Captain', side: 'good', hero: 1, unique: 1, pts: 70, base: 25,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 4, 4, 2, 2, 4, 4], mwf: [3, 1, 1],
    melee: { type: 'hah', elven: 1 }, gear: 'Elven-made hand-and-a-half sword',
    heroics: ['Heroic Accuracy', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Expert Shot', 'Sharpshooter', 'Woodland Creature', 'One Final Blow'],
    flags: { expertShot: 1, sharpshooter: 1, woodland: 1, finalBlow: 1 },
    opts: [{ id: 'harm', naam: 'Heavy armour', pts: 10, armour: 2 },
           { id: 'bow', naam: 'Elf bow', pts: 5, missile: 'elfbow' },
           { id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1 }],
    look: { kind: 'elf', style: 'haldir', height: 1.36 }
  },
  gal_cap: {
    name: 'Galadhrim Captain', side: 'good', hero: 1, pts: 70, base: 25,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 4, 6, 2, 2, 4, 4], mwf: [2, 1, 1],
    melee: { type: 'hah', elven: 1 }, gear: 'Heavy armour, Elven-made hand-and-a-half sword',
    heroics: ['Heroic March'], rules: ['Sharpshooter', 'Woodland Creature'], flags: { sharpshooter: 1, woodland: 1 },
    opts: [{ id: 'bow', naam: 'Elf bow', pts: 5, missile: 'elfbow' }],
    look: { kind: 'elf', style: 'galadhrimCaptain', height: 1.35 }
  },
  lor_cap: {
    name: 'Lothlórien Captain', side: 'good', hero: 1, pts: 65, base: 25, missile: 'elfbow', cloak: 1,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 4, 4, 2, 2, 4, 5], mwf: [2, 1, 1],
    melee: { type: 'hah', elven: 1 }, gear: 'Elven-made hand-and-a-half weapon, Elf bow, Elven cloak',
    heroics: ['Heroic March'], rules: ['Woodland Creature'], flags: { woodland: 1 },
    opts: [], look: { kind: 'elf', style: 'lorienCaptain', height: 1.35 }
  },
  rumil: {
    name: 'Rúmil, Warden of Caras Galadhon', side: 'good', hero: 1, unique: 1, pts: 85, base: 25,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 4, 7, 2, 2, 4, 4], mwf: [2, 1, 2],
    melee: { type: 'hand', elven: 1 }, gear: 'Heavy armour, shield, Elven hand weapon (shield counted in Defence)', shieldBase: 1,
    heroics: ['Heroic Defence'], rules: ['Woodland Creature', 'Swift Parry'], flags: { woodland: 1, swiftParry: 1 },
    opts: [], look: { kind: 'elf', style: 'rumil', height: 1.35 }
  },
  orophin: {
    name: 'Orophin, Galadhrim Captain', side: 'good', hero: 1, unique: 1, pts: 85, base: 25,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 4, 6, 3, 2, 4, 4], mwf: [2, 1, 1],
    melee: { type: 'hand', elven: 1 }, gear: 'Heavy armour, Elven hand weapons',
    heroics: ['Heroic Strength'], rules: ['Woodland Creature', 'Whirl of Blades'], flags: { woodland: 1, whirl: 1 },
    opts: [], look: { kind: 'elf', style: 'orophin', height: 1.35 }
  },
  stormcaller: {
    name: 'Lothlórien Stormcaller', side: 'good', hero: 1, pts: 65, base: 25, legacy: 1,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 5, 3, 3, 4, 1, 2, 5, 5], mwf: [1, 3, 1],
    melee: { type: 'hand', elven: 1 }, gear: 'Armour, Elven hand weapons',
    heroics: ['Heroic Channelling'], rules: ['Woodland Creature', 'Powers of Nature'], flags: { woodland: 1, powersOfNature: 1 },
    powers: [['winds', 12, 3], ['enchant', 12, 4], ['vines', 0, 4]],
    opts: [], look: { kind: 'elf', style: 'stormcaller', height: 1.34 }
  },
  gal_w: {
    name: 'Galadhrim Warrior', side: 'good', pts: 9, base: 25,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 5, 3, 3, 5, 1, 1, 5, 5], mwf: null,
    melee: { type: 'hah', elven: 1 }, gear: 'Heavy armour, Elven-made hand-and-a-half weapon', rules: ['Woodland Creature'], flags: { woodland: 1 },
    must: 1,
    opts: [{ id: 'hornbow', naam: 'War horn and Elf bow', pts: 27, horn: 1, missile: 'elfbow' },
           { id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bow', naam: 'Elf bow', pts: 2, missile: 'elfbow' },
           { id: 'shsp', naam: 'Shield and Elven spear', pts: 2, shield: 1, spear: 1 },
           { id: 'sp', naam: 'Elven spear', pts: 1, spear: 1 },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'guard', naam: 'Lórien Guard', pts: 1, lorienGuard: 1, onlyWith: ['galadriel', 'celeborn'] }],
    look: { kind: 'elf', style: 'galadhrim', height: 1.34 }
  },
  lor_w: {
    name: 'Lothlórien Warrior', side: 'good', pts: 8, base: 25, cloak: 1,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 5, 3, 3, 3, 1, 1, 5, 6], mwf: null,
    melee: { type: 'hah', elven: 1 }, gear: 'Elven-made hand-and-a-half weapon, Elven cloak', rules: ['Woodland Creature'], flags: { woodland: 1 },
    must: 1,
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bow', naam: 'Elf bow', pts: 2, missile: 'elfbow' },
           { id: 'throw', naam: 'Elven throwing weapons', pts: 2, missile: 'tweapon' },
           { id: 'wsp', naam: 'Wood Elf spear', pts: 1, spear: 1, woodSpear: 1 }],
    look: { kind: 'elf', style: 'lorien', height: 1.33 }
  },
  guard_gc: {
    name: 'Guard of the Galadhrim Court', side: 'good', pts: 12, base: 25, pike: 1,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 6, 3, 3, 5, 1, 1, 4, 5], mwf: null,
    melee: { type: 'hand', elven: 1 }, gear: 'Heavy armour, Elven pike', rules: ['Woodland Creature', 'Pike', 'Caras Galadhon Fighting Style'], flags: { woodland: 1, pikeShield: 1 },
    opts: [{ id: 'banner', naam: 'Banner and Elven hand weapon instead of the pike', pts: 25, banner: 1, noPike: 1 }],
    look: { kind: 'elf', style: 'courtGuard', height: 1.35 }
  },
  gal_knight: {
    name: 'Galadhrim Knight', side: 'good', pts: 18, base: 25, cavalry: 'galadhrimSteed',
    kw: ['Elf', 'Lothlórien', 'Cavalry'], stats: [6, 5, 3, 3, 5, 1, 1, 5, 5], mwf: null,
    melee: { type: 'hah', elven: 1 }, gear: 'Heavy armour, Elven hand-and-a-half weapon, Galadhrim Steed', rules: ['Woodland Creature'], flags: { woodland: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bow', naam: 'Elf bow', pts: 2, missile: 'elfbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }],
    look: { kind: 'elf', style: 'galadhrimRider', height: 1.3 }
  },
  sentinel: {
    name: 'Wood Elf Sentinel', side: 'good', pts: 25, base: 25, missile: 'elfbow', cloak: 1,
    kw: ['Elf', 'Lothlórien', 'Infantry'], stats: [6, 5, 3, 3, 3, 2, 1, 5, 5], mwf: null,
    melee: { type: 'hand', elven: 1 }, gear: 'Elven hand weapon, Elf bow, Elven cloak', rules: ['Woodland Creature', 'Enchanting Song'], flags: { woodland: 1, song: 1 },
    opts: [], look: { kind: 'elf', style: 'sentinel', height: 1.33 }
  },
  /* ===== The Last Alliance (Armies of The Lord of the Rings 2024, checked against MESBG Army Tracker V7 and mesbgarmybook.com; Tabletop Admiral could not be reached) ===== */
  elendil: {
    name: 'Elendil, High King of Gondor and Arnor', side: 'good', hero: 1, unique: 1, pts: 175, base: 25,
    kw: ['Man', 'Númenor', 'Infantry'], stats: [6, 8, 4, 5, 7, 3, 3, 4, 4], mwf: [3, 3, 1],
    melee: { type: '2h', masterForged: 1, narsil: 1 }, gear: 'Heavy armour, Narsil',
    heroics: ['Heroic Challenge', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Resistant to Magic', 'High King of Gondor and Arnor', 'Narsil'],
    flags: { resistMagic: 1, standFast: 12, narsil: 1 },
    opts: [], look: { kind: 'man', style: 'elendil', height: 1.42 }
  },
  gilgalad: {
    name: 'Gil-galad, High King of the Elves', side: 'good', hero: 1, unique: 1, pts: 175, base: 25, spear: 1,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 9, 3, 4, 7, 3, 3, 3, 4], mwf: [3, 3, 1],
    melee: { type: 'hand', elven: 1, aiglos: 1 }, gear: 'Heavy armour, Aiglos',
    heroics: ['Heroic Challenge', 'Heroic Resolve', 'Heroic Strength'],
    rules: ['Terror', 'Woodland Creature', 'High King of the Elves', 'Lord of the West', 'Aiglos'],
    flags: { terror: 1, woodland: 1, standFast: 12, standFastKw: 'Elf', lordWest: 1 },
    opts: [], look: { kind: 'elf', style: 'gilgalad', height: 1.42 }
  },
  elrond: {
    name: 'Elrond, Master of Rivendell', side: 'good', hero: 1, unique: 1, pts: 170, base: 25,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 7, 3, 4, 7, 3, 3, 3, 3], mwf: [3, 3, 3],
    melee: { type: 'hah', elven: 1, hadhafang: 1 }, gear: 'Heavy armour, Hadhafang, Vilya',
    heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Expert Rider', 'Terror', 'Woodland Creature', 'Foresight of the Eldar', 'Lord of the West', 'Hadhafang', 'Vilya'],
    flags: { expertRider: 1, terror: 1, woodland: 1, foresight: 1, lordWest: 1, vilya: 1 },
    powers: [['renew', 12, 3], ['bruinen', 0, 4]],
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }],
    look: { kind: 'elf', style: 'elrond', height: 1.4 }
  },
  isildur: {
    name: 'Isildur, Prince of Númenor', side: 'good', hero: 1, unique: 1, pts: 130, base: 25,
    kw: ['Man', 'Númenor', 'Infantry'], stats: [6, 7, 4, 5, 7, 3, 3, 4, 5], mwf: [3, 2, 2],
    melee: { type: 'hah' }, gear: 'Heavy armour, hand-and-a-half sword',
    heroics: ['Heroic Challenge', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Resistant to Magic', 'The Shards of Narsil', 'The One Ring'],
    flags: { resistMagic: 1, shards: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }, { id: 'ring', naam: 'The One Ring', pts: 0, ring: 1, notWith: ['elendil', 'gilgalad'] }],
    look: { kind: 'man', style: 'isildur', height: 1.38 }
  },
  erestor: {
    name: 'Erestor, Chief Counsellor of Elrond', side: 'good', hero: 1, unique: 1, pts: 85, base: 25, legacy: 1, missile: 'tweapon',
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 6, 3, 4, 7, 2, 2, 4, 5], mwf: [2, 2, 2],
    melee: { type: 'hand', elven: 1, noldorin: 1 }, gear: 'Heavy armour, Noldorin daggers (Elven hand weapons that can be thrown)',
    heroics: ['Heroic Strike'], rules: ['Terror', 'Woodland Creature', 'Noldorin Daggers'],
    flags: { terror: 1, woodland: 1, noldorin: 1 },
    opts: [], look: { kind: 'elf', style: 'erestor', height: 1.37 }
  },
  cap_num: {
    name: 'Captain of Númenor', side: 'good', hero: 1, pts: 70, base: 25, shieldBase: 1,
    kw: ['Man', 'Númenor', 'Infantry'], stats: [6, 6, 4, 5, 6, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, shield, hand weapon (shield counted in Defence)',
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [], look: { kind: 'man', style: 'numenorCaptain', height: 1.34 }
  },
  riv_cap: {
    name: 'Rivendell Captain', side: 'good', hero: 1, pts: 70, base: 25,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 6, 3, 4, 6, 2, 2, 4, 4], mwf: [2, 1, 1],
    melee: { type: 'hah', elven: 1 }, gear: 'Heavy armour, Elven-made hand-and-a-half weapon',
    heroics: ['Heroic March'], rules: ['Expert Rider', 'Woodland Creature'], flags: { expertRider: 1, woodland: 1 },
    opts: [{ id: 'horse', naam: 'Horse, Elf bow and Elven lance', pts: 30, mount: 'horse', missile: 'elfbow', lance: 1 },
           { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }],
    look: { kind: 'elf', style: 'rivendellCaptain', height: 1.36 }
  },
  riv_w: {
    name: 'Rivendell Warrior', side: 'good', pts: 9, base: 25,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 5, 3, 3, 5, 1, 1, 5, 5], mwf: null,
    melee: { type: 'hah', elven: 1 }, gear: 'Heavy armour, Elven-made hand-and-a-half weapon', rules: ['Woodland Creature', 'King’s Guard'], flags: { woodland: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'bow', naam: 'Elf bow', pts: 2, missile: 'elfbow' },
           { id: 'shsp', naam: 'Shield and Elven spear', pts: 2, shield: 1, spear: 1 },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'kg', naam: 'King’s Guard', pts: 1, kingsGuard: 1, onlyWith: ['gilgalad'] }],
    look: { kind: 'elf', style: 'rivendell', height: 1.35 }
  },
  num_w: {
    name: 'Warrior of Númenor', side: 'good', pts: 9, base: 25, must: 1,
    kw: ['Man', 'Númenor', 'Infantry'], stats: [6, 5, 4, 4, 4, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: [], flags: {},
    opts: [{ id: 'shsp', naam: 'Shield and spear', pts: 2, shield: 1, spear: 1 },
           { id: 'bow', naam: 'Longbow', pts: 1, missile: 'longbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }],
    look: { kind: 'man', style: 'numenor', height: 1.33 }
  },
  /* ===== Rivendell and Lindon (Tabletop Admiral game data 2026.12.18; Erestor and the Rivendell Stormcaller are Legacy) ===== */
  glorfindel: {
    name: 'Glorfindel, Lord of the West', side: 'good', hero: 1, unique: 1, pts: 160, base: 25,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 8, 3, 4, 7, 3, 3, 3, 3], mwf: [3, 3, 3],
    melee: { type: 'hah', elven: 1, heroElves: 1 }, gear: 'Armour of Gondolin (heavy armour), Elven hand-and-a-half weapon',
    heroics: ['Heroic Challenge', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Resistant to Magic', 'Terror', 'Woodland Creature', 'Hero of the Elves', 'Lord of the West', 'Armour of Gondolin'],
    flags: { expertRider: 1, horseLord: 1, resistMagic: 1, terror: 1, woodland: 1, lordWest: 1, gondolin: 1 },
    opts: [{ id: 'asfaloth', naam: 'Asfaloth', pts: 20, mount: 'asfaloth', group: 'mount', notWith: ['arwen'] },
           { id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', group: 'mount' }],
    look: { kind: 'elf', style: 'glorfindel', height: 1.42 }
  },
  arwen: {
    name: 'Arwen Undómiel', side: 'good', hero: 1, unique: 1, pts: 70, base: 25,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 6, 3, 4, 4, 2, 2, 4, 4], mwf: [2, 4, 2],
    melee: { type: 'hand', elven: 1 }, gear: 'Elven hand weapon',
    heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Resolve'],
    rules: ['Expert Rider', 'Woodland Creature'], flags: { expertRider: 1, woodland: 1 },
    powers: [['renew', 12, 3], ['bruinen', 0, 4]],
    opts: [{ id: 'asfaloth', naam: 'Asfaloth', pts: 20, mount: 'asfaloth' }, { id: 'hadh', naam: 'Hadhafang', pts: 0, hadhafang: 1, hahGear: 1 }],
    look: { kind: 'elf', style: 'arwen', height: 1.36 }
  },
  lindir: {
    name: 'Lindir of Rivendell', side: 'good', hero: 1, unique: 1, pts: 70, base: 25,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 5, 3, 4, 4, 2, 2, 4, 5], mwf: [1, 3, 1],
    melee: { type: 'hand', elven: 1 }, gear: 'Elven hand weapon',
    heroics: ['Heroic Channelling'], rules: ['Woodland Creature', 'Songs of Elbereth', 'Wise Counsel'],
    flags: { woodland: 1, songs: 1, wiseCounsel: 1 },
    powers: [['foil', 6, 4], ['renew', 6, 4]],
    opts: [], look: { kind: 'elf', style: 'lindir', height: 1.36 }
  },
  cirdan: {
    name: 'Círdan of the Grey Havens', side: 'good', hero: 1, unique: 1, pts: 75, base: 25,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 5, 3, 4, 4, 1, 2, 4, 3], mwf: [1, 4, 1],
    melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed',
    heroics: ['Heroic Channelling', 'Heroic Resolve'],
    rules: ['Resistant to Magic', 'Terror', 'Woodland Creature', 'The Shipwright’s Power', 'Unarmed'],
    flags: { resistMagic: 1, terror: 1, woodland: 1, freeWill: 1, unarmed: 1 },
    powers: [['fog', 0, 3], ['blessing', 6, 4], ['winds', 12, 4], ['enchant', 6, 4], ['dismay', 0, 5]],
    opts: [], look: { kind: 'elf', style: 'cirdan', height: 1.42 }
  },
  riv_storm: {
    name: 'Rivendell Stormcaller', side: 'good', hero: 1, pts: 65, base: 25, legacy: 1,
    kw: ['Elf', 'Rivendell', 'Infantry'], stats: [6, 5, 3, 3, 4, 1, 2, 5, 5], mwf: [1, 3, 1],
    melee: { type: 'hand', elven: 1 }, gear: 'Armour, Elven hand weapons',
    heroics: ['Heroic Channelling'], rules: ['Woodland Creature', 'Powers of Nature'], flags: { woodland: 1, powersOfNature: 1 },
    powers: [['winds', 12, 3], ['foil', 12, 4], ['strengthen', 12, 3]],
    opts: [], look: { kind: 'elf', style: 'rivStormcaller', height: 1.34 }
  },
  bilbo_old: {
    name: 'Bilbo Baggins, Ageing Hobbit', side: 'good', hero: 1, unique: 1, pts: 45, base: 25,
    kw: ['Hobbit', 'Shire', 'Infantry'], stats: [4, 3, 3, 2, 2, 1, 2, 4, 5], mwf: [1, 3, 3],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon',
    heroics: ['Heroic Resolve'], rules: ['Resistant to Magic', 'Throw Stones (8", S1)', 'Slip Away', 'The One Ring', 'Sting', 'Mithril Coat'], flags: { resistMagic: 1, slipAway: 1 },
    opts: [{ id: 'sting', naam: 'Sting', pts: 5, sting: 1 },
           { id: 'mithril', naam: 'Mithril Coat', pts: 15, armour: 3, mithril: 1 },
           { id: 'ring', naam: 'The One Ring', pts: 0, ring: 1 }],
    look: { kind: 'hobbit', style: 'bilbo', height: 0.86 }
  },
  riv_knight: {
    name: 'Rivendell Knight', side: 'good', pts: 20, base: 25, cavalry: 'horse', missile: 'elfbow', lance: 1,
    kw: ['Elf', 'Rivendell', 'Cavalry'], stats: [6, 5, 3, 3, 5, 1, 1, 5, 5], mwf: null,
    melee: { type: 'hah', elven: 1 }, gear: 'Heavy armour, Elven lance, Elven-made hand-and-a-half weapon, Elf bow, Horse',
    rules: ['Woodland Creature', 'Expert Rider'], flags: { woodland: 1, expertRider: 1 },
    opts: [{ id: 'banner', naam: 'Banner instead of the Elven lance', pts: 25, banner: 1, noLance: 1 },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }],
    look: { kind: 'elf', style: 'rivendellKnight', height: 1.3 }
  },
  /* ===== Depths of Moria (Tabletop Admiral game data 2026.12.18, Legacy included) ===== */
  balrog: {
    name: 'The Balrog', side: 'evil', hero: 1, unique: 1, pts: 350, base: 60,
    kw: ['Spirit', 'Moria', 'Infantry', 'Monster'], stats: [8, 10, 3, 9, 9, 4, 10, 3, 5], mwf: [0, 10, 0],
    melee: { type: 'hand', flaming: 1 }, missile: 'lash', gear: 'Giant flaming hand weapon, Fiery Lash',
    heroics: [], rules: ['Dominant (10)', 'Fearless', 'Harbinger of Evil (18")', 'Large Target', 'Resistant to Magic', 'Terror', 'Goblin Mastery', 'Flame of Udun', 'Demon of the Ancient World', 'Shadow…', '…and Flame'],
    flags: { monster: 1, fearless: 1, harbinger: 18, largeTarget: 1, resistMagic: 1, terror: 1, goblinMastery: 1, udun: 1, demon: 1, fireImmune: 1, shadow: 1, andFlame: 1 },
    opts: [], look: { kind: 'balrog', height: 3.1 }
  },
  watcher: {
    name: 'The Watcher in the Water', side: 'evil', hero: 1, unique: 1, pts: 200, base: 130,
    kw: ['Kraken', 'Moria', 'Infantry', 'Monster'], stats: [4, 6, 3, 6, 6, 6, 6, 6, 7], mwf: [1, 5, 1],
    melee: { type: 'hand' }, missile: 'tentacles', gear: 'Tentacles (hand weapon)',
    heroics: [], rules: ['Dominant (6)', 'Harbinger of Evil (12")', 'Large Target', 'Resistant to Magic', 'Terror', 'Many Tentacles', 'Water Dweller', 'From the Deep', 'Grasping Tentacles', 'Dragged to the Depths'],
    flags: { monster: 1, harbinger: 12, largeTarget: 1, resistMagic: 1, terror: 1, manyTentacles: 1, fromTheDeep: 1, tentacles: 1, noWarband: 1 },
    opts: [], look: { kind: 'watcher', height: 1.6 }
  },
  gob_cap: {
    name: 'Moria Goblin Captain', side: 'evil', hero: 1, pts: 40, base: 25,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 3, 5, 4, 5, 2, 2, 7, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics: ['Heroic March'],
    rules: ['Cave Dweller'], flags: { caveDweller: 1 },
    opts: [{ id: 'bow', naam: 'Orc bow', pts: 5, missile: 'orcbow' }],
    look: { kind: 'goblin', style: 'captain', height: .95 }
  },
  gob_shaman: {
    name: 'Moria Goblin Shaman', side: 'evil', hero: 1, pts: 45, base: 25, spear: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 3, 5, 3, 4, 1, 2, 7, 7], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Armour, spear, hand weapon', heroics: ['Heroic Channelling'],
    rules: ['Cave Dweller'], flags: { caveDweller: 1 },
    powers: [['fury_moria', 0, 3], ['instill', 0, 4], ['transfix', 12, 5]],
    opts: [], look: { kind: 'goblin', style: 'shaman', height: .95 }
  },
  bs_cap: {
    name: 'Moria Blackshield Captain', side: 'evil', hero: 1, pts: 45, base: 25, legacy: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 3, 5, 4, 6, 2, 2, 6, 7], mwf: [2, 1, 1],
    melee: { type: '2h' }, gear: 'Heavy armour, two-handed weapon', heroics: ['Heroic March'],
    rules: ['Cave Dweller', 'Hatred (Dwarf)'], flags: { caveDweller: 1, hatred: 'Dwarf' },
    opts: [], look: { kind: 'goblin', style: 'blackshieldCaptain', height: 1 }
  },
  bs_shaman: {
    name: 'Moria Blackshield Shaman', side: 'evil', hero: 1, pts: 50, base: 25, legacy: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 4, 1, 2, 7, 7], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics: ['Heroic Channelling'],
    rules: ['Cave Dweller', 'Hatred (Dwarf)'], flags: { caveDweller: 1, hatred: 'Dwarf' },
    powers: [['collapse', 6, 4], ['tremor', 0, 5]],
    opts: [], look: { kind: 'goblin', style: 'blackshieldShaman', height: .97 }
  },
  gob_w: {
    name: 'Moria Goblin Warrior', side: 'evil', pts: 4, base: 25,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: ['Cave Dweller'], flags: { caveDweller: 1 },
    opts: [{ id: 'bow', naam: 'Orc bow', pts: 1, missile: 'orcbow' },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'goblin', height: .92 }
  },
  prowler: {
    name: 'Moria Goblin Prowler', side: 'evil', pts: 7, base: 25, missile: 'tweapon',
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 3, 4, 3, 4, 1, 1, 8, 7], mwf: null,
    melee: { type: '2h' }, gear: 'Armour, two-handed weapon, throwing weapons', rules: ['Cave Dweller', 'Backstabbers', 'Stalk Unseen'],
    flags: { caveDweller: 1, backstab: 1, stalk: 1 },
    opts: [], look: { kind: 'goblin', style: 'prowler', height: .9 }
  },
  cave_troll: {
    name: 'Cave Troll', side: 'evil', pts: 75, base: 50, missile: 'trollstones',
    kw: ['Troll', 'Moria', 'Infantry', 'Monster'], stats: [6, 6, 4, 6, 6, 3, 3, 6, 9], mwf: null,
    melee: { type: 'hand' }, gear: 'Troll chain', rules: ['Dominant (3)', 'Terror', 'Throw Stones (12", S8)', 'Troll Chain'],
    flags: { monster: 1, terror: 1, trollChain: 1 },
    opts: [{ id: 'tsp', naam: 'Troll spear', pts: 5, spear: 1, trollSpear: 1, group: 'a' },
           { id: 'ham', naam: 'Hand-and-a-half hammer', pts: 5, hammer: 1, group: 'a' }],
    look: { kind: 'troll', style: 'cave', height: 2.1 }
  },
  bs_w: {
    name: 'Moria Blackshield Warrior', side: 'evil', pts: 8, base: 25, legacy: 1, shieldBase: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 6, 1, 1, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, shield (counted in Defence)', rules: ['Cave Dweller', 'Hatred (Dwarf)'], flags: { caveDweller: 1, hatred: 'Dwarf' },
    opts: [{ id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'goblin', style: 'blackshield', height: .97 }
  },
  gob_drum: {
    name: 'Moria Goblin Drum', side: 'evil', pts: 75, base: 25, crew: ['drummer', 2], drumKind: 'goblin',
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Two Moria Goblin Drummers and the Drum (Heavy Object, Defence 10, 3 Wounds)',
    rules: ['Drums in the Deep', 'Take up the Drum', 'Destroying the Drum'], flags: {},
    opts: [], look: { kind: 'goblin', style: 'drummer', height: .92 }
  },
  drummer: {
    name: 'Moria Goblin Drummer', side: 'evil', pts: 0, base: 25, crewOnly: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: ['Cave Dweller', 'Take up the Drum'], flags: { caveDweller: 1, drummer: 1 },
    opts: [], look: { kind: 'goblin', style: 'drummer', height: .92 }
  },
  bs_drum: {
    name: 'Moria Blackshield Drum', side: 'evil', pts: 75, base: 25, legacy: 1, crew: ['bs_drummer', 2], drumKind: 'blackshield',
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 6, 1, 1, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'A Blackshield Drummer and Drum Bearer carrying the Drum',
    rules: ['Run and Drum', 'Take up the Drum (Blackshield)'], flags: {},
    opts: [], look: { kind: 'goblin', style: 'blackshield', height: .97 }
  },
  bs_drummer: {
    name: 'Moria Blackshield Drummer', side: 'evil', pts: 0, base: 25, legacy: 1, crewOnly: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 5, 1, 1, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, the Drum', rules: ['Cave Dweller', 'Hatred (Dwarf)', 'Run and Drum', 'Take up the Drum (Blackshield)'], flags: { caveDweller: 1, hatred: 'Dwarf', drummer: 1, runDrum: 1 },
    opts: [], look: { kind: 'goblin', style: 'blackshieldDrummer', height: .97 }
  },
  /* ===== Moria, Dragons of the North and Desolator of the North (Tabletop Admiral game data 2026.12.18) ===== */
  durburz: {
    name: 'Durbûrz, Goblin-King of Moria', side: 'evil', hero: 1, unique: 1, pts: 75, base: 25,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 4, 5, 4, 6, 2, 2, 6, 6], mwf: [3, 2, 2],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Cave Dweller', 'Iron Fist', 'Callous Leadership'], flags: { caveDweller: 1, standFast: 12, callous: 1, durburz: 1 },
    opts: [], look: { kind: 'goblin', style: 'durburz', height: 1.02 }
  },
  druzhag: {
    name: 'Drúzhag the Beastcaller', side: 'evil', hero: 1, unique: 1, pts: 80, base: 25,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 3, 5, 3, 4, 1, 2, 6, 6], mwf: [2, 5, 2],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics: ['Heroic Channelling', 'Heroic Defence'],
    rules: ['Cave Dweller', 'Master of the Dark Wild'], flags: { caveDweller: 1, darkWild: 1 },
    powers: [['enrage', 6, 3], ['fury_beast', 0, 3], ['vines', 0, 4]],
    opts: [], look: { kind: 'goblin', style: 'druzhag', height: .97 }
  },
  groblog: {
    name: 'Gróblog', side: 'evil', hero: 1, unique: 1, pts: 55, base: 25, legacy: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 4, 5, 4, 6, 2, 2, 7, 6], mwf: [2, 1, 3],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, the Mithril Crown', heroics: ['Heroic Defence', 'Heroic Strike'],
    rules: ['Cave Dweller', 'Mithril Crown'], flags: { caveDweller: 1, mithrilCrown: 1 },
    opts: [], look: { kind: 'goblin', style: 'groblog', height: 1 }
  },
  ashrak: {
    name: 'Ashrak', side: 'evil', hero: 1, unique: 1, pts: 60, base: 25, legacy: 1,
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Infantry'], stats: [5, 2, 5, 3, 4, 1, 2, 6, 6], mwf: [1, 4, 1],
    melee: { type: '2h' }, gear: 'Armour, two-handed weapon', heroics: ['Heroic Channelling'],
    rules: ['Cave Dweller', 'Death-touch', 'Spider-kin'], flags: { caveDweller: 1, deathTouch: 1, spiderKin: 1 },
    powers: [['fury_spider', 0, 3], ['compel', 12, 4]],
    opts: [], look: { kind: 'goblin', style: 'ashrak', height: .95 }
  },
  /* three Moria Goblin Warriors on one Warg: two with Orc bows, one with a shield */
  warg_marauder: {
    name: 'Warg Marauder', side: 'evil', pts: 35, base: 25, legacy: 1, cavalry: 'warg',
    kw: ['Goblin', 'Moria', 'Moria Goblin', 'Cavalry'], stats: [5, 2, 5, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, missile: 'orcbow', gear: 'Three Goblins (armour, hand weapons, two Orc bows, a shield) on a Warg',
    rules: ['Warg Marauder', 'On the Hunt', 'Lethal Union'], flags: { marauder: 1, nightEyes: 1 },   // nightEyes: its Goblins, not the Warg, are Cave Dwellers
    opts: [], look: { kind: 'goblin', height: .92 }
  },
  dweller: {
    name: 'Dweller in the Dark', side: 'evil', pts: 80, base: 60, legacy: 1,
    kw: ['Spirit', 'Moria', 'Infantry', 'Monster'], stats: [8, 7, 4, 5, 5, 3, 3, 3, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapons)', rules: ['Dominant (3)', 'Resistant to Magic', 'Terror', 'Murderous Power'],
    flags: { monster: 1, resistMagic: 1, terror: 1, murderous: 1 },
    opts: [], look: { kind: 'dweller', height: 1.7 }
  },
  /* The Dragon: Hero of Valour with up to two options in Moria, Hero of Legend in Dragons of the North (the General may take three) */
  dragon: {
    name: 'Dragon', side: 'evil', hero: 1, pts: 200, base: 130,
    kw: ['Dragon', 'Infantry', 'Monster'], stats: [6, 8, 2, 7, 7, 4, 7, 6, 5], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapons)', heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Resolve'],
    rules: ['Dominant (5)', 'Harbinger of Evil (12")', 'Large Target', 'Monstrous Charge', 'Resistant to Magic', 'Survival Instinct', 'Terror'],
    flags: { monster: 1, monstrousCharge: 1, harbinger: 12, largeTarget: 1, resistMagic: 1, survival: 1, terror: 1, dragonOpts: 1 },
    opts: [{ id: 'breath', naam: 'Breathe Fire', pts: 50, missile: 'dragonfire', up: { rules: ['Breathe Fire'] } },
           { id: 'fly', naam: 'Fly', pts: 50, up: { rules: ['Fly'], flags: { fly: 1 }, mv: 12 } },
           { id: 'intellect', naam: 'Superior Intellect', pts: 50, up: { rules: ['Superior Intellect'], flags: { intellect: 1 } } },
           { id: 'hide', naam: 'Tough Hide', pts: 50, up: { rules: ['Tough Hide'], d: 9, w: 9 } },
           { id: 'wyrm', naam: 'Wyrm Magic', pts: 50, up: { rules: ['Wyrm Magic'], flags: { freeWill: 1 }, powers: [['compel', 12, 3], ['transfix', 12, 3], ['foil', 12, 4]] } }],
    look: { kind: 'dragon', style: 'dragon', height: 3.1 }
  },
  cave_drake: {
    name: 'Cave Drake', side: 'evil', hero: 1, pts: 150, base: 100,
    kw: ['Drake', 'Infantry', 'Monster', 'Beast'], stats: [8, 7, 5, 7, 7, 4, 6, 6, 7], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapons)', heroics: ['Heroic Defence'],
    rules: ['Cave Dweller', 'Dominant (4)', 'Large Target', 'Monstrous Charge', 'Mountain Dweller', 'Resistant to Magic', 'Terror', 'Woodland Creature', 'Protect the Nest', 'Cornered Beast', 'Gaping Maw'],
    flags: { monster: 1, monstrousCharge: 1, largeTarget: 1, resistMagic: 1, terror: 1, woodland: 1, caveDweller: 1, mountain: 1, beast: 1, nest: 1, cornered: 1, maw: 1 },
    opts: [], look: { kind: 'dragon', style: 'drake', height: 1.8 }
  },
  /* Smaug stands on a 231x133mm oval base; the table only knows round bases, so he gets a round one of the same average size */
  smaug: {
    name: 'Smaug', side: 'evil', hero: 1, unique: 1, pts: 700, base: 182,
    kw: ['Dragon', 'Infantry', 'Monster'], stats: [12, 9, 2, 9, 9, 4, 20, 4, 4], mwf: [3, 6, 0],
    melee: { type: 'hand' }, missile: 'smaugfire', gear: 'Razor-sharp teeth and massive talons (hand weapons)', heroics: ['Heroic Challenge'],
    rules: ['Ancient Enemies (Dwarf)', 'Dominant (20)', 'Fearless', 'Fly', 'Harbinger of Evil (18")', 'Large Target', 'Monstrous Charge', 'Resistant to Magic', 'Terror',
      'Breathe Fire (Smaug)', 'Immovable Object', 'Missing Scale', 'Unstoppable Momentum', 'I am fire, I am death', 'Colossal Frame', 'Desolator of the North'],
    flags: { monster: 1, monstrousCharge: 1, fearless: 1, fly: 1, harbinger: 18, largeTarget: 1, resistMagic: 1, terror: 1, ancientEnemies: 'Dwarf', immovable: 1, missingScale: 1, momentum: 1, fireImmune: 1, colossal: 1, freeWill: 1, smaug: 1 },
    powers: [['compel', 12, 3], ['transfix', 12, 4], ['foil', 12, 5]],
    opts: [], look: { kind: 'dragon', style: 'smaug', height: 4 }
  },
  /* ===== Lurtz's Scouts and Uglúk's Scouts (Tabletop Admiral game data 2026.12.18, Mauhúr as Legacy) ===== */
  lurtz: {
    name: 'Lurtz, Uruk-hai Scout Captain', side: 'evil', hero: 1, unique: 1, pts: 100, base: 25,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 6, 3, 5, 6, 3, 3, 4, 5], mwf: [3, 3, 1],
    melee: { type: 'hand' }, missile: 'urukbow', gear: 'Armour, hand weapon, Uruk-hai bow',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Sharpshooter', 'Find the Halflings', 'Shield Throw', 'Oblivious to Pain'], flags: { sharpshooter: 1, shieldThrow: 1, oblivious: 1 },
    opts: [{ id: 'sh', naam: 'Shield', pts: 0, shield: 1 }], look: { kind: 'uruk', style: 'lurtz', height: 1.4 }
  },
  ugluk: {
    name: 'Uglúk, Uruk-hai Scout Captain', side: 'evil', hero: 1, unique: 1, pts: 75, base: 25,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 5, 4, 5, 5, 2, 2, 6, 6], mwf: [3, 1, 1],
    melee: { type: 'hand' }, missile: 'whip', gear: 'Armour, hand weapon, whip',
    heroics: ['Heroic March', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Head Taker', '“Looks like meat’s back on the menu, boys!”'], flags: { headTaker: 1, meatMenu: 1 },
    opts: [], look: { kind: 'uruk', style: 'ugluk', height: 1.38 }
  },
  mauhur: {
    name: 'Mauhúr', side: 'evil', hero: 1, unique: 1, pts: 65, base: 25, legacy: 1,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [8, 5, 3, 5, 5, 3, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapons',
    heroics: ['Heroic March', 'Heroic Strength'], rules: ['Unhinged Charge'], flags: { unhinged: 1 },
    opts: [], look: { kind: 'uruk', style: 'mauhur', height: 1.36 }
  },
  grishnakh: {
    name: 'Grishnákh, Orc Captain', side: 'evil', hero: 1, unique: 1, pts: 55, base: 25,
    kw: ['Orc', 'Isengard', 'Infantry'], stats: [6, 4, 5, 4, 5, 2, 2, 7, 5], mwf: [2, 2, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Strike'], rules: ['Backstabbers', '“Let’s put a maggot hole in your belly”'], flags: { backstab: 1, maggotHole: 1 },
    opts: [], look: { kind: 'orc', style: 'grishnakh', height: 1.12 }
  },
  snaga: {
    name: 'Snaga, Orc Captain', side: 'evil', hero: 1, unique: 1, pts: 50, base: 25,
    kw: ['Orc', 'Isengard', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 7, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Challenge'], rules: ['Cunning Mind'], flags: { cunningMind: 1 },
    opts: [], look: { kind: 'orc', style: 'snaga', height: 1.1 }
  },
  uruk_drummer: {
    name: 'Uruk-hai Drummer', side: 'evil', hero: 1, pts: 35, base: 25, drum: 1,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 4, 4, 4, 5, 1, 1, 6, 7], mwf: [0, 0, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, war drum (Uruk-hai)',
    heroics: [], rules: ['War drum (Uruk-hai)'], flags: { drumKw: 'Uruk-hai' },
    opts: [], look: { kind: 'uruk', style: 'drummer', height: 1.32 }
  },
  /* ===== The Beornings (Tabletop Admiral game data 2026.12.18) =====
     Beorn and Grimbeorn are one model each with two profiles: they change form with Skin-changer.
     The Bear profiles are never picked in the builder (formOf); the model keeps its Wounds, Might,
     Will and Fate when it changes, so the Bear profiles carry the same Might/Will/Fate store as the Man
     (Tabletop Admiral prints 0/0/0 on them for that reason) and the same 200 points for the NPC. */
  beorn: {
    name: 'Beorn', side: 'good', hero: 1, unique: 1, pts: 200, base: 25, form: 'beorn_bear',
    kw: ['Man', 'Beorning', 'Infantry'], stats: [6, 6, 4, 5, 5, 3, 3, 3, 4], mwf: [3, 3, 3],
    melee: { type: '2h' }, gear: 'Two-handed axe',
    heroics: ['Heroic Defence', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Burly', 'Dominant (2)', 'Fearless', 'Resistant to Magic', 'Woodland Creature', 'Skin-changer'],
    flags: { burly: 1, fearless: 1, resistMagic: 1, woodland: 1, skinChanger: 1 },
    opts: [], look: { kind: 'man', style: 'beorn', height: 1.5 }
  },
  beorn_bear: {
    name: 'Beorn the Bear', side: 'good', hero: 1, unique: 1, pts: 200, base: 60, formOf: 'beorn', form: 'beorn',
    kw: ['Bear', 'Beorning', 'Infantry', 'Monster'], stats: [8, 8, 4, 8, 8, 3, 3, 3, 6], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Teeth and claws',
    heroics: ['Heroic Defence', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Burly', 'Dominant (5)', 'Fearless', 'Monstrous Charge', 'Resistant to Magic', 'Terror', 'Woodland Creature', 'Skin-changer', 'Berserk', 'Crushing Strength'],
    flags: { burly: 1, fearless: 1, monster: 1, monstrousCharge: 1, resistMagic: 1, terror: 1, woodland: 1, skinChanger: 1, berserk: 1, crushing: 1 },
    opts: [], look: { kind: 'bear', style: 'beorn', height: 1.6 }
  },
  grimbeorn: {
    name: 'Grimbeorn', side: 'good', hero: 1, unique: 1, pts: 200, base: 25, form: 'grimbeorn_bear', missile: 'greatbow',
    kw: ['Man', 'Beorning', 'Infantry'], stats: [6, 6, 4, 5, 5, 3, 3, 4, 4], mwf: [3, 3, 3],
    melee: { type: '2h' }, gear: 'Two-handed weapon, great bow',
    heroics: ['Heroic Defence', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Burly', 'Dominant (2)', 'Fearless', 'Resistant to Magic', 'Woodland Creature', 'Skin-changer', 'Leader of the Beornings'],
    flags: { burly: 1, fearless: 1, resistMagic: 1, woodland: 1, skinChanger: 1, beorningLeader: 1 },
    opts: [], look: { kind: 'man', style: 'grimbeorn', height: 1.46 }
  },
  grimbeorn_bear: {
    name: 'Grimbeorn the Bear', side: 'good', hero: 1, unique: 1, pts: 200, base: 60, formOf: 'grimbeorn', form: 'grimbeorn',
    kw: ['Bear', 'Beorning', 'Infantry', 'Monster'], stats: [8, 7, 4, 8, 8, 3, 3, 3, 6], mwf: [3, 3, 3],
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapons)',
    heroics: ['Heroic Defence', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Burly', 'Dominant (5)', 'Fearless', 'Monstrous Charge', 'Resistant to Magic', 'Terror', 'Woodland Creature', 'Skin-changer', 'Leader of the Beornings', 'Crushing Strength'],
    flags: { burly: 1, fearless: 1, monster: 1, monstrousCharge: 1, resistMagic: 1, terror: 1, woodland: 1, skinChanger: 1, beorningLeader: 1, crushing: 1 },
    opts: [], look: { kind: 'bear', style: 'grimbeorn', height: 1.5, size: .94 }
  },
  beorning: {
    name: 'Beorning', side: 'good', pts: 20, base: 25,
    kw: ['Man', 'Beorning', 'Infantry'], stats: [6, 5, 4, 4, 4, 2, 2, 5, 5], mwf: null,
    melee: { type: 'hah' }, gear: 'Axe, hand-and-a-half axe', rules: ['Burly', 'Woodland Creature', 'Followers of the Bear'],
    flags: { burly: 1, woodland: 1, bearFollower: 1 },
    opts: [{ id: 'gbow', naam: 'Swap the hand-and-a-half axe for a great bow', pts: 0, missile: 'greatbow', noHah: 1 }],
    look: { kind: 'man', style: 'beorning', height: 1.38 }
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
  LL: {
    naam: 'Lothlórien', side: 'good', newModels: 1,
    heroes: { galadriel: 'legend', celeborn: 'valour', haldir: 'fortitude', gal_cap: 'fortitude', lor_cap: 'fortitude',
              rumil: 'fortitude', orophin: 'fortitude', stormcaller: 'fortitude' },
    warriors: ['gal_w', 'lor_w', 'guard_gc', 'gal_knight', 'sentinel'],
    regels: [
      ['“They say a great sorceress lives in these woods…”', 'Friendly Lothlórien models gain the Resistant to Magic special rule.'],
      ['“The Dwarf breathes so loud, we could have shot him in the dark”', 'Friendly Lothlórien models may re-roll To Hit rolls of a 1 when shooting at a target that cannot see them because of an Elven cloak.'],
      ['Lórien Guard', 'Galadhrim Warriors in the Warband of Galadriel or Celeborn may become Lórien Guard (+1 point): they re-roll To Wound rolls of a natural 1.']
    ]
  },
  LA: {
    naam: 'The Last Alliance', side: 'good',
    heroes: { elendil: 'legend', gilgalad: 'legend', elrond: 'valour', isildur: 'valour', erestor: 'fortitude', cap_num: 'fortitude', riv_cap: 'fortitude' },
    warriors: ['num_w', 'riv_w'],
    regels: [
      ['Whirl of Steel', 'When a friendly Rivendell Infantry model that is not Engaged is charged, roll a D6: on a 6 the charger suffers a Wound (a Cavalry charger: 1-3 the Mount, 4+ the rider).'],
      ['“There were some who resisted”', 'Friendly models may re-roll 1s on Courage Tests.'],
      ['Strength of Númenor', 'While supporting or supported by a friendly Rivendell model, friendly Númenor models re-roll natural 1s To Wound when making Strikes.'],
      ['Composition', 'The army must include a unique Númenor Hero (Elendil or Isildur) and a unique Rivendell Hero. Warriors of Númenor may only join Númenor Heroes, Rivendell Warriors only Rivendell Heroes. Rivendell Warriors with Gil-galad may become King’s Guard.']
    ]
  },
  RIV: {
    naam: 'Rivendell', side: 'good',
    heroes: { elrond: 'legend', glorfindel: 'valour', elladan: 'fortitude', arwen: 'fortitude', lindir: 'fortitude', riv_cap: 'fortitude',
              erestor: 'fortitude', riv_storm: 'minor', bilbo_old: 'independent' },
    warriors: ['riv_w', 'riv_knight', 'bilbo_old'],
    regels: [
      ['Protection of Imladris', 'Friendly models gain +1 to every Courage Test they take.'],
      ['Defensive Stance', 'Friendly Elf Warriors that did not move in the Move Phase re-roll To Wound rolls of a natural 1 when making Strikes.'],
      ['Invoke the Bruinen', 'Once per game, at the start of a Move Phase in which your army is Broken, while Elrond or Arwen is on the battlefield: place a marker within 12" and in sight of one of them. Roll a D6 for every enemy within 3" of it: on a score equal to or above its Strength, or a natural 6, it suffers a Strength 4 hit and, if it survives, is knocked Prone.'],
      ['Composition', 'With Elrond in the army, Rivendell Knights do not count towards the Bow Limit. Elladan and Elrohir may ride horses (+40 points for both).']
    ]
  },
  LIN: {
    naam: 'Lindon', side: 'good',
    heroes: { gilgalad: 'legend', elrond: 'valour', glorfindel: 'valour', cirdan: 'fortitude', riv_cap: 'fortitude', erestor: 'fortitude', riv_storm: 'minor' },
    warriors: ['riv_w', 'riv_knight'],
    regels: [
      ['“Tangado haid, leithio i philinn!”', 'Friendly Warriors within 3" of a friendly Hero may re-roll failed To Hit rolls when shooting, if they did not move in the Move Phase.'],
      ['The Power of the Noldor', 'Friendly models within 6" of Gil-galad gain the Resistant to Magic special rule.'],
      ['Composition', 'Gil-galad is compulsory and always the General. Rivendell Warriors in his warband may become King’s Guard.']
    ]
  },
  LS: {
    naam: 'Lurtz’s Scouts', side: 'evil', newModels: 1, breakAt: .66,
    heroes: { lurtz: 'valour', ugluk: 'fortitude', mauhur: 'fortitude', scout_cap: 'fortitude', uruk_shaman: 'minor', uruk_drummer: 'independent' },
    warriors: ['uruk_scout'],
    regels: [
      ['Relentless March', 'Friendly models have a Move of 8" and the Woodland Creature special rule.'],
      ['“You do not know pain, you do not know fear”', 'The army’s Break Point is 66% rather than 50%: it is Broken once more than two thirds of its models are lost.'],
      ['“Kill the others”', 'Lurtz gains General Hunter (he regains a Might point spent earlier when he slays the enemy General in a fight) and may declare a Heroic Combat every turn for free.'],
      ['Composition', 'The army must include Lurtz, who is always its General.']
    ]
  },
  US: {
    naam: 'Uglúk’s Scouts', side: 'evil', newModels: 1,
    heroes: { ugluk: 'valour', mauhur: 'fortitude', scout_cap: 'fortitude', grishnakh: 'fortitude', snaga: 'fortitude', orc_cap: 'fortitude', uruk_shaman: 'minor', orc_shaman: 'minor', uruk_drummer: 'independent' },
    warriors: ['uruk_scout', 'orc_w'],
    regels: [
      ['“Their pace has quickened”', 'Friendly Uruk-hai models have a Move of 8" and the Woodland Creature special rule.'],
      ['“Get a fire going”', 'Once per game, in a scenario with Objective Markers, Uglúk may choose an Objective Marker in base contact during his Move. While he is alive and on the battlefield, friendly models within range of it gain Dominant (2).'],
      ['Animosity', 'Friendly Orc models gain +1 To Wound in their Strikes if a friendly Uruk-hai model is Engaged in the same fight, and friendly Uruk-hai gain +1 To Wound if a friendly Orc model is Engaged in the same fight.'],
      ['Composition', 'The army must include Uglúk, who is always its General. Orc Warriors may only join the warband of an Orc Hero, Uruk-hai Warriors only that of an Uruk-hai Hero.']
    ]
  },
  DM: {
    naam: 'Depths of Moria', side: 'evil',
    heroes: { balrog: 'legend', watcher: 'independent', gob_cap: 'fortitude', bs_cap: 'fortitude', gob_shaman: 'minor', bs_shaman: 'minor' },
    warriors: ['gob_w', 'prowler', 'cave_troll', 'bs_w', 'gob_drum', 'bs_drum'],
    regels: [
      ['Drums in the Deep', 'Once per game, at the start of a Move Phase: until the End Phase, enemy models suffer -1 on Courage Tests and friendly Moria Goblins gain +1 and count as being in range of a banner.'],
      ['Dominion of the Balrog', 'Friendly Moria Goblins within 6" of the Balrog gain +1 Fight. While the Balrog has 6 or more Wounds left the army can never be Broken; at 5 or fewer it Breaks as normal, and if the Balrog is slain the army is Broken at once.'],
      ['Shadow…', 'Shooting attacks that target the Balrog only ever hit on a 5+.'],
      ['…and Flame', 'Once per game, at the start of a Shoot Phase, the Balrog sets one enemy within 3" Ablaze on a 2+. After that it loses Shadow….']
    ]
  },
  MO: {
    naam: 'Moria', side: 'evil',
    heroes: { durburz: 'valour', dragon: 'valour', druzhag: 'fortitude', gob_cap: 'fortitude', bs_cap: 'fortitude', groblog: 'fortitude',
              ashrak: 'fortitude', cave_drake: 'minor', gob_shaman: 'minor', bs_shaman: 'minor', watcher: 'independent' },
    warriors: ['gob_w', 'prowler', 'cave_troll', 'gob_drum', 'bs_w', 'bs_drum', 'dweller', 'warg_marauder'],
    regels: [
      ['“We cannot get out, they are coming.”', 'Friendly Moria Goblins Engaged in Combat with an enemy that would be Trapped gain +1 Fight for that Combat.'],
      ['Skittering Warriors', 'Friendly Moria Goblins gain Mountain Dweller: they move through rubble as if it were open ground and re-roll Jump, Leap and Climb Tests.'],
      ['Durbûrz’s Will', 'Once per game, at the start of his Activation, Durbûrz may give up his move: all friendly Moria Goblins gain +2 Move until the End Phase, and Moria Goblins within 6" of him automatically pass Courage Tests to charge a Terror model this turn.'],
      ['Composition', 'A Dragon here is a Hero of Valour and may take up to two options. Bat Swarms, Mirkwood Hunting Spiders, Fell Wargs and Isengard Wargs may only join Drúzhag’s warband. Ashrak and the Warg Marauder are Legacy models.']
    ]
  },
  DN: {
    naam: 'Dragons of the North', side: 'evil',
    heroes: { dragon: 'legend', cave_drake: 'minor' },
    warriors: [],
    regels: [
      ['The Dragon’s Hoard', 'Each time a friendly model slays an enemy in Combat, roll a D6: on a 6 it claims 1 gold. 1 gold: once per Fight it may re-roll one To Wound roll when making Strikes. 2-3 gold: once per Fight it may also re-roll one of its Duel dice. 4-5 gold: also Fearless. 6+ gold: also +1 Victory Point at the end (never above 20).'],
      ['Beast of Legend', 'The Dragon that is your General may take up to three options instead of two.'],
      ['Supreme Jealousy', 'Each Dragon must have a different combination of options (Dragons without options do not count).'],
      ['Composition', 'The army must include a Dragon as its General: the Dragon of the first Dragon warband.']
    ]
  },
  DS: {
    naam: 'Desolator of the North', side: 'evil',
    heroes: { smaug: 'legend' },
    warriors: [],
    regels: [
      ['Sheer Dominance', 'While Smaug is in range of an objective he holds it, and the enemy counts as having no models in range of it.'],
      ['Lust for Gold', 'When Smaug moves he must charge an enemy carrying a Gold Marker (or Objective Marker) if he can.'],
      ['“I will not part with a single coin!”', 'After deployment the enemy gives Gold Markers to three different models. Smaug reclaims a marker by slaying its carrier in Combat or by picking it up; a carrier slain any other way drops it, and another enemy may pick it up. At the end: all three reclaimed, Smaug +2 Victory Points; any marker still carried by an enemy, the enemy +2 (never above 20).'],
      ['Composition', 'The army is Smaug alone (700 points).']
    ]
  },
  BE: {
    naam: 'The Beornings', side: 'good',
    heroes: { beorn: 'legend', grimbeorn: 'valour' },
    warriors: ['beorning'],
    regels: [
      ['Great Resilience', 'Whenever a friendly Bear model suffers a Wound, roll a D6: on a natural 6 the Wound is ignored.'],
      ['Natural Resistance', 'Friendly models gain the Resistant to Magic special rule.'],
      ['Ursine Fury', 'At the start of each Move Phase, before Heroic Actions are declared, roll a D6 for each friendly Bear model on the battlefield. If any rolls a natural 6, enemy models suffer -1 on Courage Tests to charge a model with Terror this turn.'],
      ['Skin-changer', 'Beorn and Grimbeorn are deployed as Men. At the start of his Activation each may change into a Bear (or back): the new form is placed in base contact and keeps his Wounds, Might, Will and Fate.']
    ]
  },
  WH: {
    naam: 'Army of the White Hand', side: 'evil', newModels: 1,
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
  'High King of Gondor and Arnor': ['Elendil’s Stand Fast! reaches 12" instead of 6".', 1],
  'The One Ring': ['If taken: during his Activation the Ringbearer may put it on and becomes Invisible (he cannot be seen, shot or targeted by powers; a charger must pass an Intelligence Test at -1 per full inch; he has no Control Zone, gives no Stand Fast!, friends gain nothing from his Heroic Actions; no friend can Support him, and no enemy can Support a model that only fights him; with no friend in his fight he halves the Fight Value of the enemies he fights). A mounted Ringbearer loses his horse. At the start of each later Activation, Sauron’s Will: on a 1-2 the enemy moves him (here: into the nearest enemy). Taking it off needs a Courage Test. If he is the last model of his army while wearing it, he is lost.', 1],
  'King’s Guard': ['A Rivendell Warrior in Gil-galad’s warband may become King’s Guard (+1 point): Fight 6.', 1],
  'High King of the Elves': ['Gil-galad’s Stand Fast! reaches 12", and friendly Elf Heroes benefit from it too.', 1],
  'Lord of the West': ['Once per fight he may re-roll one of his Duel dice and one failed To Wound roll.', 1],
  'Foresight of the Eldar': ['At the start of the battle roll a D6: that many Foresight points. Each point spent adds 1 to your Priority roll (to at most 6).', 1],
  'The Shards of Narsil': ['With Elendil in the army: where Elendil falls, Narsil is left on the ground. Once Isildur moves into contact with it he gains +1 To Wound with Strikes for the rest of the game.', 1],
  'Narsil': ['Master-forged two-handed weapon (no -1 on the Duel roll). Elendil may declare a Heroic Combat each Fight Phase without spending Might.', 1],
  'Aiglos': ['Elven spear: +1 To Wound when making Strikes.', 1],
  'Hadhafang': ['Elven hand-and-a-half weapon: +1 To Wound when making Strikes against Spirit models.', 1],
  'Vilya': ['Elrond may re-roll failed Fate rolls.', 1],
  'Noldorin Daggers': ['Elven hand weapons that can also be thrown (6", S3). Re-roll To Wound rolls of 1 with them, in Strikes and when thrown.', 1],
  'Horse Lord': ['A Wound on his Mount is ignored on a natural 6, and he may spend his own Fate to save his Mount.', 1],
  'Hero of the Elves': ['Glorfindel gains +1 To Wound when making Strikes against Monsters.', 1],
  'Armour of Gondolin': ['Heavy armour. Enemy Monsters in a fight with Glorfindel cannot use Brutal Power Attacks.', 1],
  'Songs of Elbereth': ['Friendly Rivendell models within 3" of Lindir gain Resistant to Magic.', 1],
  'Wise Counsel': ['If Elrond is within 6" of Lindir at the start of a turn, Elrond gains a free Will point that turn (lost if not spent).', 1],
  'The Shipwright’s Power': ['Círdan gains a free Will point at the start of each turn; it is lost if not spent that turn.', 1],
  'Slip Away': ['While Bilbo wears the One Ring, enemies fighting him halve their Fight Value even if friends of Bilbo are in the same fight.', 1],
  'Sting': ['If taken: a Unique Elven hand weapon: +1 Strength when making Strikes.', 1],
  'Mithril Coat': ['If taken: Defence +3 (Bilbo: Defence 5). Rend cannot be used against him, and he re-rolls Fate rolls of a 1.', 1],
  'Iron Fist': ['Durbûrz’s Stand Fast! reaches 12" instead of 6".', 1],
  'Callous Leadership': ['Once per game, at the start of a Fight Phase: friendly Goblins within 6" of Durbûrz gain +1 To Wound with Strikes until the End Phase, but each other Goblin among them that loses a Duel (not a supporter) rolls a D6 after the Strikes and suffers a Wound on a 1.', 1],
  'Master of the Dark Wild': ['Friendly Beasts within 12" may use his Courage and Intelligence. When he suffers a Wound, before Fate, roll a D6: on a 2+ a friendly Beast within 2" may take the Wound instead.', 1],
  'Mithril Crown': ['Friendly Moria Goblins within 3" of Gróblog gain Dominant (2).', 1],
  'Murderous Power': ['Each time it slays a model with Strikes it regains a Wound at the end of the Combat (not with a Brutal Power Attack).', 1],
  'Dominant (5)': ['Counts as 5 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Dominant (20)': ['Counts as 20 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Survival Instinct': ['Every time it suffers a Wound that is not prevented it takes a Courage Test; if failed it flees and is removed as a casualty.', 1],
  'Breathe Fire': ['In the Shoot Phase, a bow shot of 12": the model hit suffers a Strength 10 hit and is slain by any Wound it does not prevent; every other model within 2" of it, friend or foe, is Set Ablaze. Fire.', 1],
  'Superior Intellect': ['Automatically passes Intelligence Tests. Each Might point it spends comes back on a 4+.', 1],
  'Tough Hide': ['Defence and Wounds 9.', 1],
  'Wyrm Magic': ['A free Will point every turn (lost if unspent). Compel (12", 3+), Transfix (12", 3+) and Foil Magic (12", 4+).', 1],
  'Mountain Dweller': ['Moves through rocky Difficult Terrain (rubble) as if it were open ground and re-rolls Jump, Leap and Climb Tests.', 1],
  'Protect the Nest': ['After deployment its player places a Nest Marker anywhere on the table (in War Table: during deployment, click the marker to move it). Within 3" of a friendly Nest the Cave Drake is Fearless.', 1],
  'Cornered Beast': ['If it loses a Duel while Trapped, after the Strikes it lashes out: every model, friend or foe, that was fighting it or is within 1" suffers a Strength 4 hit.', 1],
  'Gaping Maw': ['Brutal Power Attack: instead of Strikes, pick one enemy on a 25mm base in its fight and roll a D6. On a 2+ it suffers a Wound; if the Wound is not prevented it is swallowed whole (slain) and the Drake regains a Wound.', 1],
  'Ancient Enemies (Dwarf)': ['Re-rolls 1s To Wound in Combat against Dwarves.', 1],
  'Breathe Fire (Smaug)': ['In the Shoot Phase, a bow shot of 18": the model hit and every model within 2" of it suffer a Strength 10 hit; a Wound that is not prevented slays at once, and those hit but not slain are Set Ablaze. Fire.', 1],
  'Immovable Object': ['Never knocked Prone and never moved by enemy powers or special rules. When he loses a Duel he is not Trapped and does not Back Away: his opponents Back Away instead.', 1],
  'Missing Scale': ['A shot that hits him on a natural 6 and then wounds him inflicts as many Wounds as its Strength.', 1],
  'Unstoppable Momentum': ['Brutal Power Attack: instead of Strikes, one Strength 9 hit on every enemy he is Engaged with.', 1],
  'I am fire, I am death': ['Immune to fire-based attacks.', 1],
  'Colossal Frame': ['Enemies may shoot at him while he is Engaged in Combat, and then take no In The Way Test for the models he is fighting.', 1],
  'Desolator of the North': ['Smaug gains a free Will point at the start of each turn; it is lost if not spent that turn.', 1],
  'Death-touch': ['Any model that Wounds Ashrak in Combat, or is Wounded by him in Combat, rolls a D6: on a 4+ it is Paralysed (as the Magical Power), even if Ashrak later has no Will left or is slain.', 1],
  'Spider-kin': ['Only Spiders benefit from Ashrak’s Stand Fast and Heroic Actions. Within 3" of a friendly Spider he causes Terror.', 1],
  'Warg Marauder': ['A Cavalry model of three Moria Goblins (each 1 Wound) on one Warg. While the Goblin with the shield lives, rider and Warg gain +1 Defence. It counts as one model for the Bow Limit. If the Warg is slain, the Goblins left dismount as separate Goblin Warriors.', 1],
  'On the Hunt': ['In the Shoot Phase it shoots once with an Orc bow for every Goblin with a bow still on the Warg, even after a full move and even when Engaged in Combat.', 1],
  'Lethal Union': ['While the Goblins ride the Warg it causes Terror and has +1 on Courage Tests. In a fight it gains +1 Attack for each Goblin after the first still riding, if it did not shoot this turn.', 1],
  'Cave Dweller': ['+1 on Jump and Climb Tests; sees normally when fighting in the dark, where shots at it do not gain the +1 To Wound.', 1],
  'Hatred (Dwarf)': ['+1 To Wound when striking Dwarves.', 1],
  'Harbinger of Evil (18")': ['Enemy models within 18" suffer -1 on Courage Tests (not cumulative with similar rules).',1],
  'Harbinger of Evil (12")': ['Enemy models within 12" suffer -1 on Courage Tests (not cumulative with similar rules).',1],
  'Large Target': ['Shooting at it ignores models In The Way unless they are Monsters; shooting into its fight still takes the In The Way Test.',1],
  'Goblin Mastery': ['Friendly Moria Goblins within 6" of the Balrog automatically pass Courage Tests.',1],
  'Flame of Udun': ['Never Unarmed. At the end of its fight, every model it wounded (even if the Wound was prevented) that was not slain is Set Ablaze on a natural 6. Immune to fire.',1],
  'Demon of the Ancient World': ['May declare a Heroic Combat for free every turn. Rules that would slay it at once only inflict half its starting Wounds.', 1],
  'Shadow…': ['Shooting attacks that target the Balrog only ever hit on a 5+.',1],
  '…and Flame': ['Once per game, at the start of a Shoot Phase, one enemy within 3" is Set Ablaze on a 2+ (a Set Ablaze model suffers a Strength 5 hit in each End Phase until it lies down). The Balrog then loses Shadow….',1],
  'Many Tentacles': ['While it has 3 or fewer Wounds left, its Attacks drop to 3.',1],
  'Water Dweller': ['Moves freely through water; in a water feature its Move is 8" and it gains Monstrous Charge.', 0],
  'From the Deep': ['Never part of a warband and not deployed. In each Priority Phase you may call it: on a 3+ it is placed anywhere on the table, not within 1" of an enemy (this table has no water yet). It cannot charge the turn it arrives.', 1],
  'Grasping Tentacles': ['In the Shoot Phase: D6 shots, 6", Strength 3, no In The Way, even while in combat. A model hit and not slain is dragged into base contact with the Watcher.',1],
  'Dragged to the Depths': ['Within 6" of water, instead of striking: one enemy in the fight is slain on a 2+ unless the Wound is prevented; the Watcher then sinks and must come From the Deep again.', 0],
  'Backstabbers': ['+1 To Wound when striking a Trapped model.',1],
  'Stalk Unseen': ['Partly hidden by terrain, this Infantry model cannot be seen from more than 6" away.', 1],
  'Troll Chain': ['A 3" thrown weapon at Strength 5: used in the Shoot Phase when the Troll has moved (it throws stones when it stood still).', 1],
  'Drums in the Deep': ['The Drum plays if a Drummer started the turn touching it and is not in a fight: fights within 18" with a Moria Goblin may re-roll one Duel dice (not with a banner), Moria Goblins gain +1 Courage and enemies -1. The Drum is a Heavy Object and counts as two models.',1],
  'Take up the Drum': ['If a Drummer is slain, a Moria Goblin Warrior within 1" may take his place.',1],
  'Destroying the Drum': ['The Drum has Defence 10 and 3 Wounds and can be shot and struck. An enemy that spends a whole turn touching it, doing nothing but move, may destroy it in the End Phase.',1],
  'Run and Drum': ['The Drum plays while the Drummer and Drum Bearer touch each other and the Drummer is not in a fight; it may move.',1],
  'Take up the Drum (Blackshield)': ['If the Drummer or Drum Bearer is slain, a Blackshield Warrior within 1" may take his place.',1],
  'The Lady of Lórien': ['Galadriel gains a free Will point at the start of each turn; it is lost if not spent that turn.',1],
  'The Lord of Lórien': ['Celeborn gains a free Will point at the start of each turn; it is lost if not spent that turn.',1],
  'Nenya': ['Galadriel may re-roll her dice when using Fate points.',1],
  'Unarmed': ['-1 on Duel Rolls and -1 on To Wound rolls when making Strikes.',1],
  'Battle Wisdom': ['Friendly Lothlórien Warriors within 3" of Celeborn gain +1 To Wound when making Strikes.',1],
  'One Final Blow': ['If Haldir is slain in a fight, he makes one Strength 4 Strike on every enemy model in that fight (Might may be used).',1],
  'Swift Parry': ['Rúmil may force one enemy in his fight to re-roll one Duel dice, before other re-rolls and Might.',1],
  'Whirl of Blades': ['If Orophin rolls a natural 6 on his Duel Roll, he makes double his normal number of Strikes.',1],
  'Powers of Nature': ['On a natural 6 when casting, the model regains the Will points spent on that Casting Test.',1],
  'Caras Galadhon Fighting Style': ['May use Shielding with the Elven pike; a model that is Shielding cannot be supported.',1],
  'Enchanting Song': ['During its Activation, sing one song: Hymn of Elbereth (a friend within 12" passes all Courage Tests this turn), Lay of Gondolin (this model and friends within 3" gain Terror this turn) or Eldamar Madrigal (an unengaged enemy within 12" takes an Intelligence Test; if failed you move it, and it cannot activate later this turn).',1],
  'Mirror of Galadriel': ['A Heavy Object (40mm, Defence 8, 3 Wounds) deployed within 6" of Galadriel. Galadriel or Celeborn touching it add 1 to the Priority roll; in the End Phase one friendly Hero within 6" restores his Fate to its starting value. In War Table you place it during deployment (click it, then a spot); enemies touching it and not in a fight strike it in the Fight Phase.', 1],
  'Wood Elf spear': ['An Elven spear; the model may use Shielding without a shield.',1],
  'Mighty Hero': ['Gains a free Might point every turn, lost at the end of the turn.', 1],
  'Resistant to Magic': ['Gains an extra free dice on every Resist Test.', 1],
  'Stand, Men of the West': ['Friendly models treat Aragorn as a banner with a 6" range.', 1],
  'Andúril': ['Elven hand-and-a-half weapon: never needs worse than 4+ To Wound (3+ when used two-handed).', 1],
  'Ring of Barahir': ['After a failed Resist, roll a D6: on a natural 6 the power has no effect.', 1],
  'Dominant (4)': ['Counts as 4 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Dominant (3)': ['Counts as 3 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Dominant (10)': ['Counts as 10 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Dominant (6)': ['Counts as 6 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Fly': ['Flies 12" over models and terrain and ignores Control Zones; cannot land in woods.', 1],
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
  'Deadly Shot': ['Three shots per Shoot Phase, no -1 after moving on foot; may shoot while Engaged in Combat, also at the models he is fighting, without In The Way Tests against them.', 1],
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
  'A Traitor Within': ['Before deployment: he deploys with Saruman, or among the enemy with a Hero of theirs. There the enemy takes him for a friend: they cannot charge, shoot or strike him (Magical Powers can target him), Control Zones do not count between them and they move through each other. It ends when he charges, burns supplies, or Saruman suffers a Wound.', 1],
  'Keen Sight': ['Enemies within 12" gain no benefit from Stalk Unseen.', 1],
  'Cloud of Birds': ['Shots at Crebain only hit on a natural 6.', 1],
  'The Lineage of Númenor': ['Stand Fast range 12".', 1],
  '“Dol Amroth for Gondor!”': ['Other friendly Dol Amroth models treat Imrahil as a banner with a 6" range.', 1],
  'Pride of Dol Amroth': ['+1 Fight while within 3" of Prince Imrahil.', 1],
  'Unbreakable Bond': ['If his brother is slain he gains +1 Strength for the rest of the game (the forced charge is not yet in the engine).', 1],
  'Twin Elven Blades': ['On foot, each fight: 3 Attacks, or use the blades as Elven hand-and-a-half weapons, or parry (Shielding). Mounted he fights with plain Elven hand weapons.', 1],
  'Strength of Brotherhood': ['Within 3" of his brother: re-roll natural 1s To Wound, and Dominant (2) near objectives.', 1],
  'Bodyguard': ['Guards the General; passes Courage Tests while that Hero lives (in this list Aragorn already makes everyone pass).', 1],
  'An Unlikely Friendship': ['Within 3" of Pippin: re-roll failed To Wound rolls.', 1],
  'Pike': ['Supports like a spear, and may also support a friend who is supporting with a pike (two ranks).', 1],
  'Two-handed weapon': ['May fight two-handed: -1 on the Duel roll (unless a natural 6), +1 To Wound.', 1],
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
  'War drum (Isengard)': ['In the Declare Heroic Actions step of each Move Phase it may declare a Heroic March for free (War Drum), without Might. It then always calls At the Double! when it Activates: 12" range, only for friendly Isengard models that have not yet moved; they move 3" further (5" when mounted), must end within 12" of it and cannot charge.', 1],
  'War drum (Uruk-hai)': ['In the Declare Heroic Actions step of each Move Phase he may declare a Heroic March for free (War Drum), without Might. He then always calls At the Double! when he Activates: 12" range, only for friendly Uruk-hai models that have not yet moved; they move 3" further (5" when mounted), must end within 12" of him and cannot charge. He leads no warband of his own.', 1],
  'Find the Halflings': ['In scenarios with Maelstrom of Battle (Hold Ground) his Warband does not roll to arrive: Lurtz chooses the result.', 1],
  'Shield Throw': ['If he carries a shield: once per game he may throw it (6", S4, the To Hit roll may be re-rolled); a model on a 25mm base that is hit is knocked Prone. He keeps the +1 Defence of the shield afterwards.', 1],
  'Head Taker': ['While his army is Broken, at the start of his Activation he may slay a friendly Warrior within 2" instead of taking his Courage Test: he passes it, and his Stand Fast! reaches 12" and holds Heroes and Warriors alike.', 1],
  '“Looks like meat’s back on the menu, boys!”': ['At the start of his Activation Uglúk may slay a friendly Orc Warrior within 2": friendly Uruk-hai within 6" become Fearless and gain +1 To Wound in their Strikes until the end of the turn. In a turn his army is Broken this also counts as Head Taker.', 1],
  'Unhinged Charge': ['At the start of a fight in which he charged, Mauhúr may take -1 on his Duel dice; if his side then wins, he re-rolls failed To Wound rolls.', 1],
  '“Let’s put a maggot hole in your belly”': ['If Grishnákh wins a Duel with no friend in the fight (supporters included), he picks one enemy on a 25mm base from the fight: on a 4+ it is knocked Prone before the Strikes.', 1],
  'Cunning Mind': ['When he gains from another friendly Hero’s Heroic Action (here: being moved by a Heroic Move or March, or by a successful Heroic Combat), a 5+ gives back a spent Might point. He may ignore a friend’s Heroic March or Move and act as normal (charging does that).', 1],
  'Burly': ['No -1 on the Duel roll for using a two-handed weapon, and full Move while carrying a Heavy Object.', 1],
  'Dominant (2)': ['Counts as 2 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Dominant (5)': ['Counts as 5 models when working out who controls an objective or supplies (not used in To the Death!).', 1],
  'Skin-changer': ['At the start of his Activation he may change form, Man to Bear or Bear to Man: the new form is placed in base contact (not if there is no room), then he carries on with his Activation and may still charge. Wounds, Might, Will and Fate stay the same. On the model card: Change into a Bear / Change into a Man.', 1],
  'Berserk': ['If Beorn the Bear can charge an enemy at the start of his Activation, he cannot change form and must charge. He gains nothing from other friends’ Heroic Actions except those of Bear models, and only Beorning models gain from his Heroic Actions and Stand Fast!.', 1],
  'Crushing Strength': ['Brutal Power Attack: after winning the Duel, instead of striking, one enemy in the fight suffers a Strength 10 hit; each time the To Wound roll succeeds (even if the Wound is then prevented) it suffers another, until a roll fails or the model is slain.', 1],
  'Leader of the Beornings': ['Only Bear and Beorning models gain from Grimbeorn’s Heroic Actions and Stand Fast!.', 1],
  'Followers of the Bear': ['Treats friendly Bear models as a banner (3″).', 1],
  'General Hunter': ['If he slays the enemy General in a fight, he regains a Might point spent earlier.', 1]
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
  blessing:    { naam: 'Blessing of the Valar', dur: 'i', friend: 1, tekst: 'The target regains 1 Fate point spent earlier in the battle.' },
  fog:         { naam: 'Fog of Disarray',     dur: 'e', self: 1, tekst: 'Enemies within 6" suffer -1 on Intelligence Tests.' },
  enchant:     { naam: 'Enchant Blades',      dur: 't', friend: 1, tekst: 'In the coming Fight Phase the target re-rolls failed To Wound rolls.' },
  vines:       { naam: 'Writhing Vines',      dur: 't', self: 1, tekst: 'A Vine Marker within 3" of the caster: enemies treat everything within 3" of it as Difficult Terrain until the End Phase.' },
  winds:       { naam: 'Call Winds',          dur: 'i', enemy: 1, tekst: 'The target is blown D3+3" straight away from the caster (also out of a fight) and knocked Prone.' },
  fury_moria:  { naam: 'Fury (Moria Goblin)', dur: 'e', self: 1, kw: 'Moria Goblin', tekst: 'Friendly Moria Goblins within 6" automatically pass Courage Tests.' },
  instill:     { naam: 'Instill Fear',        dur: 't', self: 1, tekst: 'Enemy models within 6" of the caster are Fearful until the End Phase.' },
  collapse:    { naam: 'Collapse Rocks',      dur: 'i', enemy: 1, tekst: 'An enemy in a ruin or among rocks suffers one Strength 7 hit and is knocked Prone (a rider is Knocked Flying).' },
  tremor:      { naam: 'Tremor',              dur: 'i', self: 1, tekst: 'A line D3+3" long from the caster: every model under it (friend or foe, and everyone in their fights) suffers a Strength 4 hit and is knocked Prone.' },
  renew:       { naam: 'Renew',               dur: 'i', friend: 1, tekst: 'The target regains one Wound lost earlier in the battle.' },
  bruinen:     { naam: 'Wrath of Bruinen',    dur: 'i', self: 1, tekst: 'Every enemy within 3" of the caster suffers a Strength 2 hit and is knocked Prone (Cavalry are Knocked Flying: the rider also suffers a Strength 3 hit).' },
  fury_spider: { naam: 'Fury (Spider)',      dur: 'e', self: 1, kw: 'Spider', tekst: 'Friendly Spiders within 6" of the caster automatically pass Courage Tests.' },
  fury_beast:  { naam: 'Fury (Beast)',        dur: 'e', self: 1, kw: 'Beast', tekst: 'Friendly Beasts within 6" of the caster automatically pass Courage Tests.' },
  enrage:      { naam: 'Enrage Beast',        dur: 't', friend: 1, beast: 1, tekst: 'A friendly Beast gains +2 Fight, Strength and Attacks and is Fearless until the End Phase, then suffers 1 Wound.' }
};

/* What already works and what will follow – shown in the menu. */
const STATUS = {
  klaar: [
    'Priority: the winner of the roll chooses who has Priority; on a tie the other player chooses. Palantír.',
    'Move Phase with Activations per model; Control Zones, charges only with Line of Sight, Terror and Fearful.',
    'Difficult terrain (woods), Jump and Climb Tests for walls, hedges, barricades and ledges, standing up, flying.',
    'Defended positions: a barrier, a ledge or a doorway gives its defender a 4+ against every Strike, and he does not have to Back Away. Making Way.',
    'Heroic Actions: Move (With Me), March (At the Double), Resolve, Channelling, Accuracy, Shoot (Loose!), Combat, Strike, Strength, Defence.',
    'Might on Duel, To Hit and To Wound rolls, Fate and Courage; Will for casting, resisting and Courage. Mighty Hero, Staff of Power.',
    'Magic of Gandalf and Saruman, Resist Tests, Fortify Spirit, Resistant to Magic, Ring of Barahir, Saruman’s Deceit, Voice of Saruman.',
    'Shooting: -1 after moving, bows at most half a move, Good never shoots past friends or into fights, Evil may (4+), In The Way, shooting past friends.',
    'Pairing off fights, spear support, banners, two-handed and hand-and-a-half weapons, Shielding, Elven weapons, Shieldwall, Trapped and Prone models.',
    'Cavalry: Mount values, Extra Attack and Knock to the Ground after charging (Rules Manual p.73), rider or Mount hits, Thrown Rider, Dismounting. Throwing weapons during a charge.',
    'Monsters: Monstrous Charge and the Brutal Power Attacks Rend, Barge and Hurl. Large Target, free Strikes at the supporters of a slain model. Broken armies, Stand Fast, Last Stand, war horns.',
    'Scenarios To the Death!, Domination, Destroy the Supplies, Hold Ground, Reconnoitre and Lead from the Front with Victory Points, Dominant (X) and The Final Stand.',
    'Invisible models walk through others, the enemy player steers a Ringbearer under Sauron’s Will, and Gríma can hide in the enemy army.',
    'NPC opponent that learns from every game and from training against itself.',
    'All heroes and warriors of Men of the West and the Army of the White Hand, Legacy models included, checked against Tabletop Admiral (game data 2026.12.10): Dol Amroth, Elladan and Elrohir, Beregond, the Dunlendings, Vraskû, the Shamans, Feral Uruk-hai and the Isengard Troll.',
    'Twin Elven Blades, pikes in two ranks, Mighty Blow, Oblivious to Pain, Expert Shot, crossbows, war drum, Fury, Bladewrath and Enrage Beast.',
    'Lothlórien (Tabletop Admiral game data 2026.12.18, Legacy included): Galadriel and the Mirror, Celeborn, Haldir, Rúmil, Orophin, the Stormcaller, captains, Galadhrim, Lothlórien Warriors, the Court Guard, Galadhrim Knights and Wood Elf Sentinels with their songs; Stalk Unseen for Elven cloaks, Unarmed, Lórien Guard, heavy armour and the powers Call Winds, Enchant Blades, Writhing Vines, Blessing of the Valar and Fog of Disarray.',
    'Depths of Moria (Tabletop Admiral game data 2026.12.18, Legacy included): the Balrog with Shadow and Flame, Flame of Udûn, Fiery Lash and a free Heroic Combat; the Watcher in the Water rising From the Deep with Grasping Tentacles (no water features yet); Goblin and Blackshield captains and shamans (Fury, Instill Fear, Collapse Rocks, Tremor); Goblin Warriors, Prowlers, Blackshields, Cave Trolls with chain, spear or hammer, and the Goblin and Blackshield Drums with their crews; Set Ablaze, Drums in the Deep and Dominion of the Balrog.',
    'The Last Alliance (Armies of The Lord of the Rings 2024, Erestor as Legacy): Elendil with Narsil and his free Heroic Combat, Gil-galad with Aiglos, Elrond with Hadhafang, Vilya, Foresight of the Eldar and the powers Renew and Wrath of Bruinen, Isildur and the Shards of Narsil, Erestor and his Noldorin Daggers, the captains, Warriors of Númenor and Rivendell Warriors; Lord of the West, 12″ Stand Fast for the High Kings, King’s Guard, the One Ring for Isildur (Invisible, Sauron’s Will), Heroic Challenge for every army, Whirl of Steel, “There were some who resisted” and Strength of Númenor.',
    'Moria, Dragons of the North and Desolator of the North (Tabletop Admiral game data 2026.12.18, Legacy included): Durbûrz with Iron Fist, Callous Leadership and Durbûrz’s Will, Drúzhag the Beastcaller (Master of the Dark Wild, Fury (Beast)), Gróblog’s Mithril Crown, the Dweller in the Dark (Murderous Power), Ashrak (Death-touch, Paralysis, Spider-kin) and the Warg Marauder (On the Hunt, Lethal Union, three Goblins who dismount when the Warg falls); the Dragon with Breathe Fire, Fly, Superior Intellect, Tough Hide or Wyrm Magic and Survival Instinct; the Cave Drake with its Nest, Gaping Maw and Cornered Beast; the Dragon’s Hoard, Beast of Legend and Supreme Jealousy; Smaug with Breathe Fire, Immovable Object, Missing Scale, Colossal Frame and Unstoppable Momentum, his Gold Markers, Lust for Gold and Sheer Dominance; Skittering Warriors and “We cannot get out, they are coming.”',
    'Lurtz’s Scouts and Uglúk’s Scouts (Tabletop Admiral game data 2026.12.18, Mauhúr as Legacy): Lurtz with Shield Throw, Sharpshooter and Oblivious to Pain, Uglúk with his whip, Head Taker and “Looks like meat’s back on the menu, boys!”, Mauhúr’s Unhinged Charge, Grishnákh’s maggot hole and Backstabbers, Snaga’s Cunning Mind and the Uruk-hai Drummer; Relentless March, the 66% Break Point, “Kill the others” with General Hunter, “Their pace has quickened”, “Get a fire going” and Animosity.',
    'Rivendell and Lindon (Tabletop Admiral game data 2026.12.18, Legacy included): Glorfindel on foot, on a horse or on Asfaloth (Hero of the Elves, Armour of Gondolin), Arwen, Lindir (Songs of Elbereth, Wise Counsel), Círdan (the Shipwright’s Power), the Rivendell Stormcaller, Bilbo the Ageing Hobbit with Sting, the Mithril Coat and the One Ring (Slip Away), Elladan and Elrohir on horseback, Rivendell Knights with lance and bow; Protection of Imladris, Defensive Stance, Invoke the Bruinen, “Tangado haid!” and the Power of the Noldor.',
    'The Beornings (Tabletop Admiral game data 2026.12.18): Beorn and Grimbeorn who change between Man and Bear with Skin-changer, Beorn the Bear’s Berserk, Crushing Strength, Leader of the Beornings, Beornings with hand-and-a-half axes or great bows, Burly, Followers of the Bear; Great Resilience, Natural Resistance and Ursine Fury.'
  ],
  later: [
    'Unbreakable Bond forcing a charge, choosing whom a Bodyguard protects.',
    'Fog of War, the other scenarios and army lists.'
  ]
};
