/* War Table – Kingdom of Rohan (data only, step 1). Profiles, points, options, Heroic tiers and special-rule names
   from Tabletop Admiral (game data 2026.12.23.00, faction "Kingdom of Rohan"). Rule texts are TTA's own definitions.
   Registered in UNITS and OPEN_LISTS (kingdom_of_rohan) once every unit has a checked model.
   Stats are [Move, Fight, Shoot, Strength, Defence, Attacks, Wounds, Courage, Intelligence]; mwf = [Might, Will, Fate]. */

/* Registration (open to players: listed in OPEN_LISTS as kingdom_of_rohan) */
Object.assign(ARMY, {
  KR: {
    naam: 'Kingdom of Rohan', side: 'good',
    heroes: { eomer: 'valour', cap_rohan: 'fortitude', theoden: 'legend', theodred: 'valour', deorwine: 'fortitude', elfhelm: 'fortitude',
              gamling: 'fortitude', hama: 'fortitude', grimbold: 'fortitude', king_huntsman: 'minor', erkenbrand: 'fortitude', eowyn: 'minor' },
    warriors: ['w_rohan', 'rohan_outrider', 'rider_rohan', 'rohan_guard'],
    regels: [
      ['“Ride for ruin and the world’s ending”', 'Friendly Rohan Cavalry gain +1 Strength on a turn in which they Charge.'],
      ['Home of the Horse Lords', 'When rolling for their Horse Lord special rule, friendly models pass on a natural 5+ rather than a 6.'],
      ['Composition', 'Riders of Rohan do not count towards the Bow Limit.']
    ]
  }
});

/* The Rohan units in the engine format (UNITS). Éomer, the Captain of Rohan and the Warrior of Rohan are in js/data.js. */
Object.assign(UNITS, {
  theoden: { name: 'Théoden, King of Rohan', side: 'good', hero: 1, unique: 1, pts: 75, base: 25, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 5, 2, 2, 5, 5], mwf: [3, 3, 1],
    melee: { type: 'hand', herugrim: 1 }, gear: 'Armour, Herugrim',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Herugrim', 'Forth, and Fear no Darkness', 'The will of men is easily corrupted'],
    flags: { expertRider: 1, horseLord: 1, standFast: 12, corrupted: 1 },
    opts: [{ id: 'snow', naam: 'Snowmane with Armour', pts: 25, mount: 'snowmaneArmour', group: 'm' }, { id: 'snow2', naam: 'Snowmane', pts: 20, mount: 'snowmane', group: 'm' },
           { id: 'heavy', naam: 'Exchange armour for heavy armour', pts: 5, armour: 1 }, { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }] },
  theodred: { name: 'Théodred, Prince of Rohan', side: 'good', hero: 1, unique: 1, pts: 85, base: 25, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 6, 4, 4, 6, 3, 2, 5, 6], mwf: [3, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', heroics: ['Heroic Strike', 'Heroic Challenge'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Reckless Charge'], flags: { expertRider: 1, horseLord: 1, recklessCharge: 1 },
    opts: [{ id: 'brego', naam: 'Brego', pts: 20, mount: 'brego' }, { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }] },
  deorwine: { name: "Déorwine, Chief of the King's Knights", side: 'good', hero: 1, unique: 1, pts: 70, base: 25, shieldBase: 1, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon', heroics: ['Heroic March', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Sworn Protector (Théoden)', 'For Théoden!'], flags: { expertRider: 1, horseLord: 1, sworn: 'theoden', forTheoden: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }] },
  elfhelm: { name: 'Elfhelm, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 60, base: 25, shieldBase: 1, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 4, 3, 4, 6, 3, 2, 6, 6], mwf: [2, 1, 2],
    melee: { type: 'hand' }, missile: 'tspear', gear: 'Armour, shield, hand weapon, throwing spears', heroics: ['Heroic Accuracy', 'Heroic Defence', 'Heroic March'],
    rules: ['Expert Rider', 'Horse Lord', 'Pinpoint Accuracy'], flags: { expertRider: 1, horseLord: 1, pinpointSpears: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }] },
  gamling: { name: 'Gamling, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 55, base: 25, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 5], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', heroics: ['Heroic Defence', 'Heroic March'],
    rules: ['Expert Rider', 'Horse Lord', 'Leader (Rohan Royal Guard)', 'Sworn Protector (Theoden)'], flags: { expertRider: 1, horseLord: 1, sworn: 'theoden', noBannerPen: 1, standard: 6 },
    opts: [{ id: 'standard', naam: 'Royal Standard of Rohan', pts: 40, banner: 1 }, { id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }] },
  hama: { name: 'Hama, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 60, base: 25, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', heroics: ['Heroic Defence'],
    rules: ['Leader (Rohan Royal Guard)', 'Sworn Protector (Theoden)', 'Doorward of Meduseld'], flags: { sworn: 'theoden', doorward: 1 }, opts: [] },
  grimbold: { name: 'Grimbold of Grimslade', side: 'good', hero: 1, unique: 1, pts: 65, base: 25, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 5, 2, 2, 6, 6], mwf: [2, 2, 1],
    melee: { type: '2h' }, gear: 'Armour, two-handed weapon', heroics: ['Heroic Strength'],
    rules: ['Mighty Blow'], flags: { mightyBlow: 1 }, opts: [] },
  king_huntsman: { name: "King's Huntsman", side: 'good', hero: 1, pts: 55, base: 25, legacy: 1, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry'], stats: [6, 3, 3, 4, 5, 1, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, missile: 'longbow', gear: 'Armour, hand weapon, longbow', heroics: ['Heroic Accuracy'],
    rules: ['Sharpshooter', 'Master Archer'], flags: { sharpshooter: 1, masterArcher: 1 }, opts: [] },
  rider_rohan: { name: 'Rider of Rohan', side: 'good', pts: 14, base: 25, shieldBase: 1, noModel: 1,
    kw: ['Man', 'Rohan', 'Warrior', 'Cavalry'], stats: [6, 3, 4, 3, 5, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, missile: 'bow', gear: 'Armour, shield, hand weapon, bow, horse', cavalry: 'horse',
    rules: ['Expert Rider', 'Spear Mastery', 'Arise, Riders of Rohan!'], flags: { expertRider: 1, spearMastery: 1, arise: 1, shieldBow: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 }, { id: 'ts', naam: 'Throwing spears', pts: 2, missile2: 'tspear' },
           // Westfold Redshields treat Erkenbrand as a banner; only in his warband
           { id: 'red', naam: 'Westfold Redshield', pts: 1, redshield: 1, withHero: 'erkenbrand' }, { id: 'tsred', naam: 'Throwing spears, Westfold Redshield', pts: 3, missile2: 'tspear', redshield: 1, withHero: 'erkenbrand' },
           { id: 'bannerred', naam: 'Banner, Westfold Redshield', pts: 26, banner: 1, redshield: 1, withHero: 'erkenbrand' }] },
  rohan_outrider: { name: 'Rohan Outrider', side: 'good', pts: 8, base: 25, legacy: 1, noModel: 1,
    kw: ['Man', 'Rohan', 'Warrior', 'Infantry'], stats: [6, 3, 3, 3, 4, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, missile: 'bow', gear: 'Armour, hand weapon, bow',
    rules: ['Expert Rider', 'Vanguard'], flags: { expertRider: 1, vanguard: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 5, mount: 'horse' }] },
  erkenbrand: { name: 'Erkenbrand, Captain of Rohan', side: 'good', hero: 1, unique: 1, pts: 90, base: 25, legacy: 1, noModel: 1, shieldBase: 1, cavalry: 'horse', horn: 1,
    kw: ['Man', 'Rohan', 'Cavalry', 'Unique'], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, shield, horse, Horn of the Hammerhand', heroics: ['Heroic March', 'Heroic Strength'],
    rules: ['Expert Rider', 'Horse Lord', 'Horn of the Hammerhand (Erkenbrand)'], flags: { expertRider: 1, horseLord: 1, hammerhand: 1 }, opts: [] },
  eowyn: { name: 'Éowyn, Shieldmaiden of Rohan', side: 'good', hero: 1, unique: 1, pts: 60, base: 25, noModel: 1,
    kw: ['Man', 'Rohan', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 4, 2, 2, 4, 5], mwf: [2, 2, 3],
    melee: { type: 'hand' }, gear: 'Hand weapon', heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Expert Rider', 'Horse Lord', 'I shall kill you if you touch him'], flags: { expertRider: 1, horseLord: 1, touchHim: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }, { id: 'arm', naam: 'Armour', pts: 5, armour: 1 },
           { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }, { id: 'ts', naam: 'Throwing spears', pts: 5, missile: 'tspear' }] },
  // Leader (Rohan Royal Guard): only in the warband of a Hero with that rule (ROYAL_GUARD_HEROES, checked by the builder)
  rohan_guard: { name: 'Rohan Royal Guard', side: 'good', pts: 11, base: 25, noModel: 1, shieldBase: 1,
    kw: ['Man', 'Rohan', 'Warrior', 'Infantry', 'Elite'], stats: [6, 4, 4, 3, 6, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
    rules: ['Bodyguard', 'Expert Rider', 'Spear Mastery', 'Arise, Riders of Rohan!'], flags: { bodyguard: 1, expertRider: 1, spearMastery: 1, arise: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 5, mount: 'horse' }, { id: 'ts', naam: 'Throwing spears', pts: 2, missile: 'tspear' },
           { id: 'hts', naam: 'Horse and throwing spears', pts: 7, mount: 'horse', missile: 'tspear' }] }
});

/* the Heroes who may lead the Royal Guard, by army list (Tabletop Admiral, availableIn) */
const ROYAL_GUARD_HEROES = { KR: ['theoden', 'eomer', 'theodred', 'deorwine', 'gamling', 'hama'] };
// the Captain of Rohan may ride in this list (not in Men of the West)
UNITS.cap_rohan.opts.push({ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', onlyIn: ['KR', 'FI', 'RE', 'RT', 'RH', 'RO'] });

// mounts of the Rohan Heroes (TTA gear list); flags of a Mount count for its rider
Object.assign(MOUNTS, {
  snowmane:       { naam: 'Snowmane',          mv: 10, f: 2, s: 3, d: 4, a: 0, w: 1, c: 7, base: 40, look: 'horse', white: 1, flags: { faithful: 1 } },
  snowmaneArmour: { naam: 'Snowmane (armour)', mv: 10, f: 2, s: 3, d: 5, a: 0, w: 1, c: 7, base: 40, look: 'horse', white: 1, barded: 1, flags: { faithful: 1 } },
  brego:          { naam: 'Brego',             mv: 10, f: 2, s: 3, d: 4, a: 0, w: 1, c: 6, base: 40, look: 'horse', flags: { sureFooted: 1 } }
});

Object.assign(RULE_TEXT, {
  'Herugrim': ['In a drawn Combat that is tied at Théoden’s own Fight Value, his side wins without a roll-off.', 1],
  'Forth, and Fear no Darkness': ['The range of Théoden’s Stand Fast is 12" rather than 6".', 1],
  'The will of men is easily corrupted': ['Within 6" of Gríma Wormtongue, Théoden has Fight Value 3, cannot declare Heroic Actions and cannot spend Will Points.', 1],
  'Reckless Charge': ['When Théodred Moves he must Charge an enemy if possible; on a turn in which he Charges he re-rolls failed To Wound rolls in Strikes. Rides Brego: if he would be knocked Prone while Brego lives, a 6 keeps him in the saddle.', 1],
  'The Price of Grief': ['Once Théoden or Éowyn is removed as a casualty, Éomer re-rolls failed To Wound rolls in Strikes for the rest of the game, and must Charge an enemy if possible when he Moves.', 1],
  'Sworn Protector (Théoden)': ['While Théoden is alive and on the battlefield, this model passes every Courage Test.', 1],
  'Sworn Protector (Theoden)': ['While Théoden is alive and on the battlefield, this model passes every Courage Test.', 1],
  'For Théoden!': ['In the Fight Phase, if Théoden is Engaged within 6" and Déorwine is in another Combat, Déorwine may declare a free Heroic Combat; if it succeeds he must move to join Théoden’s Combat, or as close to him as he can.', 1],
  'Pinpoint Accuracy': ['With his throwing spears Elfhelm never suffers -1 for Moving and may re-roll failed To Hit, To Wound and In The Way rolls.', 1],
  'Royal Standard of Rohan': ['A banner with a range of 6", without the -1 to Gamling’s Duel Roll. When a friendly Rohan Hero within 6" spends a Might Point, a natural 6 on a D6 makes it free.', 1],
  'Doorward of Meduseld': ['While Théoden is alive and on the battlefield, Háma and any Rohan Royal Guard within 6" of him count as Dominant (2).', 1],
  'Leader (Rohan Royal Guard)': ['This Hero may take Rohan Royal Guard in his warband.', 1],
  'Master Archer': ['Only fails an In The Way Test on a natural 1; slaying an enemy Hero or Monster with a shot restores his Might to its starting value.', 1],
  'Horn of the Hammerhand (Erkenbrand)': ['A war horn. Once per game, at the start of a Move Phase: until the End Phase, enemies within 24" of Erkenbrand suffer -1 on Courage Tests.', 1],
  'I shall kill you if you touch him': ['Within 3" of Théoden, Éowyn re-rolls To Wound rolls of 1 in Strikes. Once Théoden is slain she is Fearless and re-rolls all failed To Wound rolls in Strikes against the model that slew him.', 1],
  'Arise, Riders of Rohan!': ['Cavalry within 12" of a Rohan General: +1 Fight on a turn in which it Charges.', 1],
  'Spear Mastery': ['May use its throwing spears as a spear in the Fight Phase, unless it shot with them that turn.', 1],
  'Vanguard': ['May benefit from a friendly Hero’s Stand Fast regardless of range.', 1]
});

/* The Price of Grief (Éomer): if Théoden or Éowyn is removed as a casualty, Éomer re-rolls failed To Wound rolls in Strikes for the rest
   of the game (engine: game.js kill + woundRoll). From then on he must also Charge an enemy, if possible, when he Moves (forcedCharges). */
Object.assign(UNITS.eomer.flags, { priceGrief: 1 });
UNITS.eomer.rules.push('The Price of Grief');
