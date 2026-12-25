/* War Table – The Fellowship (data only). Profiles, points, options, Heroic tiers and special-rule names from
   Tabletop Admiral (game data 2026.12.23.00, faction "The Fellowship"). Rule texts are TTA's own definitions.
   Open to players (OPEN_LISTS: the_fellowship).
   Stats are [Move, Fight, Shoot, Strength, Defence, Attacks, Wounds, Courage, Intelligence]; mwf = [Might, Will, Fate]. */

Object.assign(UNITS, {
  // Aragorn (Strider): not the same unit as Aragorn, King Elessar (js/data.js)
  aragorn_strider: { name: 'Aragorn (Strider)', side: 'good', hero: 1, unique: 1, pts: 160, base: 25, noModel: 1,
    kw: ['Man', 'Dunedain', 'Fellowship', 'Infantry', 'Unique'], stats: [6, 7, 3, 4, 5, 3, 3, 4, 3], mwf: [3, 3, 3],
    melee: { type: 'hah' }, gear: 'Hand-and-a-half weapon, Ring of Barahir',
    heroicTier: 'Hero of Valour', heroics: ['Heroic Accuracy', 'Heroic Challenge', 'Heroic Defence', 'Heroic March', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Horse Lord', 'Mighty Hero', 'Resistant to Magic', 'Ring of Barahir'],
    flags: { mightyHero: 1, resistMagic: 1, barahir: 1, horseLord: 1 },
    opts: [{ id: 'bow', naam: 'Bow', pts: 5, missile: 'bow', onlyIn: ['FP', 'RH'] }, { id: 'brego', naam: 'Brego', pts: 20, mount: 'brego', onlyIn: ['RH', 'RO'] }, { id: 'arm', naam: 'Armour', pts: 5, armour: 1, onlyIn: ['RO'] }, { id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1, onlyIn: ['RH'] }] },
  boromir: { name: 'Boromir of Gondor', side: 'good', hero: 1, unique: 1, pts: 95, base: 25, noModel: 1,
    kw: ['Man', 'Fellowship', 'Infantry', 'Unique'], stats: [6, 7, 4, 4, 5, 3, 3, 4, 5], mwf: [6, 1, 0],
    melee: { type: 'hand' }, gear: 'Hand weapon, armour, Horn of Gondor',
    heroicTier: 'Hero of Valour', heroics: ['Heroic Defence', 'Heroic March', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Protect the little ones!', 'Horn of Gondor'], flags: { hornOfGondor: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }, { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }] },
  frodo: { name: 'Frodo Baggins', side: 'good', hero: 1, unique: 1, pts: 55, base: 25, noModel: 1,
    kw: ['Hobbit', 'Fellowship', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 1, 2, 4, 5], mwf: [2, 3, 3],
    melee: { type: 'hand' }, missile: 'stones', ring: 1, gear: 'Hand weapon, The One Ring',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Defence'],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)', 'The One Ring'], flags: { resistMagic: 1 },
    opts: [{ id: 'sting', naam: 'Sting', pts: 5, sting: 1 }, { id: 'mithril', naam: 'Mithril Coat', pts: 15, mithril: 1, armour: 3 }] },
  sam: { name: 'Samwise Gamgee', side: 'good', hero: 1, unique: 1, pts: 40, base: 25, noModel: 1,
    kw: ['Hobbit', 'Fellowship', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 2, 2, 4, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon, frying pan',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)', "Let him go or I'll have you, Longshanks!", 'Frying Pan'],
    flags: { letgo: 1, resistMagic: 1, fryingPan: 1 }, opts: [] },
  bill: { name: 'Bill the Pony', side: 'good', hero: 1, unique: 1, pts: 25, base: 40, noModel: 1,
    kw: ['Pony', 'Fellowship', 'Beast', 'Infantry', 'Unique'], stats: [8, 2, 6, 3, 4, 1, 2, 6, 7], mwf: [0, 1, 2],
    melee: { type: 'hand' }, gear: 'Iron-shod hooves (hand weapon)',
    heroicTier: 'Independent Hero', heroics: [],
    rules: ['Fearful', 'Official Meals', 'Second Breakfast', 'Only a Pony'],
    flags: { onlyAPony: 1, fearful: 1 }, opts: [] },
  /* The Fellowship versions of Merry and Pippin (TTA, 10 pts). Their profiles differ from the Men of the West versions above. */
  merry_fp: { name: 'Meriadoc Brandybuck', side: 'good', hero: 1, unique: 1, pts: 10, base: 25,
    kw: ['Hobbit', 'Fellowship', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 1, 1, 6, 6], mwf: [0, 0, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon',
    heroicTier: 'Independent Hero', heroics: [],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)', 'For the Shire!'],
    flags: { resistMagic: 1, forTheShire: 1 }, opts: [], look: UNITS.merry.look },
  pippin_fp: { name: 'Peregrin Took', side: 'good', hero: 1, unique: 1, pts: 10, base: 25,
    kw: ['Hobbit', 'Fellowship', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 1, 1, 6, 7], mwf: [0, 0, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon',
    heroicTier: 'Independent Hero', heroics: [],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)', 'For the Shire!'],
    flags: { resistMagic: 1, forTheShire: 1 }, opts: [], look: UNITS.pippin.look },
  gandalf_grey: { name: 'Gandalf the Grey', side: 'good', hero: 1, unique: 1, pts: 170, base: 25, noModel: 1,
    kw: ['Wizard', 'Fellowship', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 5, 2, 3, 3, 3], mwf: [3, 6, 3],
    melee: { type: 'hah', elven: 1, glamdring: 1 }, gear: 'Glamdring, Narya, Staff of Power',
    heroicTier: 'Hero of Legend', heroics: ['Heroic Channelling', 'Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Glamdring', 'Narya', 'Staff of Power'], flags: { narya: 1, wizard: 1, staffOfPower: 1 },
    powers: [['protection', 6, 3], ['terrifying', 0, 3], ['blinding', 0, 4], ['strengthen', 12, 4], ['transfix', 12, 4],
             ['collapse', 12, 5], ['foil', 12, 5], ['blast', 12, 5]],
    opts: [] }
});

/* The Fellowship army bonuses (TTA text) */
const FELLOWSHIP_BONUSES = {
  'You have my sword': 'So long as Frodo is alive and on the battlefield, friendly Fellowship models gain Fearless. This army can never be considered Broken whilst Frodo is alive.',
  'The Bond of Fellowship': 'Friendly models within 3" of another friendly Fellowship model may re-roll a single failed To Wound roll when making Strikes.',
  'Traverse the Wilderness': 'Friendly Fellowship models gain the Woodland Creature and Mountain Dweller special rules.'
};

/* Heroes and tiers from TTA. Bill, Merry and Pippin are Independent Heroes: they may also be a follower in a Hero's list. */
Object.assign(ARMY, {
  FP: {
    naam: 'The Fellowship', side: 'good',
    heroes: { aragorn_strider: 'valour', gimli: 'valour', legolas: 'valour', boromir: 'valour', frodo: 'fortitude', sam: 'fortitude',
              merry_fp: 'independent', pippin_fp: 'independent', bill: 'independent', gandalf_grey: 'legend' },
    warriors: ['bill', 'merry_fp', 'pippin_fp'],
    regels: [
      ['“You have my sword”', FELLOWSHIP_BONUSES['You have my sword']],
      ['The Bond of Fellowship', FELLOWSHIP_BONUSES['The Bond of Fellowship']],
      ['Traverse the Wilderness', FELLOWSHIP_BONUSES['Traverse the Wilderness']],
      ['Composition', 'The Fellowship is always deployed as a single Warband.']
    ]
  }
});

Object.assign(POWERS, {
  protection:  { naam: 'Protection of the Valar', dur: 't', friend: 1, tekst: 'Until the End Phase the target cannot be chosen as the target of an enemy Magical Power or special rule, and enemy shots at it suffer -1 To Hit.' }
});

Object.assign(RULE_TEXT, {
  'Horn of Gondor': ['At the start of a Combat in which Boromir is outnumbered he may blow the Horn: one enemy in the Combat, chosen by its own player, takes a Courage Test. If it fails, no Duel Roll is made and Boromir automatically wins the Combat.', 1],
  'Frying Pan': ['Instead of making Strikes when he wins a Duel, Sam may hit one enemy Infantry model in the Combat (not a Monster): on a 4+ it cannot Move during the following turn, but may otherwise act normally.', 1],
  'Staff of Power': ['A hand-and-a-half weapon that gives a free Will Point at the start of each turn, lost at the end of the turn.', 1],
  'Fearful': ['Must pass a Courage Test to Charge; if it fails, it may not Move that turn but may otherwise act normally.', 1],
  'Official Meals': ['Friendly Fellowship models treat Bill the Pony as a banner.', 1],
  'Second Breakfast': ['Once per turn, a friendly Fellowship model that ends its Activation in base contact with Bill rolls a D6: on a 5+ it regains a point of Might, Will or Fate spent earlier in the battle.', 1],
  'Only a Pony': ['Bill never provides a Stand Fast, but may benefit from that of other Fellowship models.', 1],
  'Protect the little ones!': ['Within 3" of a friendly Fellowship Hobbit, Boromir is Fearless and re-rolls failed To Wound rolls when making Strikes.', 1]
});
