/* War Table – The Fellowship (data only). Profiles, points, options, Heroic tiers and special-rule names from
   Tabletop Admiral (game data 2026.12.23.00, faction "The Fellowship"). Rule texts are TTA's own definitions.
   Not yet registered as an army: OPEN_LISTS has no Fellowship entry, so the builder does not offer it.
   Stats are [Move, Fight, Shoot, Strength, Defence, Attacks, Wounds, Courage, Intelligence]; mwf = [Might, Will, Fate]. */

Object.assign(UNITS, {
  boromir: { name: 'Boromir of Gondor', side: 'good', hero: 1, unique: 1, pts: 95, base: 25, noModel: 1,
    kw: ['Man', 'Gondor', 'Infantry', 'Unique'], stats: [6, 7, 4, 4, 5, 3, 3, 4, 5], mwf: [6, 1, 0],
    melee: { type: 'hand' }, gear: 'Hand weapon, armour, Horn of Gondor',
    heroicTier: 'Hero of Valour', heroics: ['Heroic Defence', 'Heroic March', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Protect the little ones!'], flags: {},
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }, { id: 'cloak', naam: 'Elven Cloak', pts: 5 }, { id: 'sh', naam: 'Shield', pts: 5, shield: 1 }] },
  frodo: { name: 'Frodo Baggins', side: 'good', hero: 1, unique: 1, pts: 55, base: 25, noModel: 1,
    kw: ['Hobbit', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 1, 2, 4, 5], mwf: [2, 3, 3],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon, The One Ring',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Defence'],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)'], flags: {},
    opts: [{ id: 'sting', naam: 'Sting', pts: 5, sting: 1 }, { id: 'mithril', naam: 'Mithril Coat', pts: 15, mithril: 1 },
           { id: 'ring', naam: 'The One Ring', pts: 0, ring: 1 }] },
  sam: { name: 'Samwise Gamgee', side: 'good', hero: 1, unique: 1, pts: 40, base: 25, noModel: 1,
    kw: ['Hobbit', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 2, 2, 4, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon, frying pan',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Strength', 'Heroic Strike'],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)', "Let him go or I'll have you, Longshanks!"],
    pending: "Volgt nog: Let him go or I'll have you (gratis Heroic Combat en een zet in Frodo's gevecht) vraagt een nieuwe Fight-fase-route in game.js", flags: {}, opts: [] },
  bill: { name: 'Bill the Pony', side: 'good', hero: 1, unique: 1, pts: 25, base: 40, noModel: 1,
    kw: ['Pony', 'Beast', 'Infantry', 'Unique'], stats: [8, 2, 6, 3, 4, 1, 2, 6, 7], mwf: [0, 1, 2],
    melee: { type: 'hand' }, gear: 'Iron-shod hooves (hand weapon)',
    heroicTier: 'Independent Hero', heroics: [],
    rules: ['Fearful', 'Official Meals', 'Second Breakfast', 'Only a Pony'],
    pending: 'Volgt nog: Official Meals (Bill als banner) en Second Breakfast (eindeactivatie-wurp) zijn nog niet gebouwd', flags: { onlyAPony: 1 }, opts: [] },
  /* The Fellowship versions of Merry and Pippin (TTA, 10 pts). Their profiles differ from the Men of the West versions above. */
  merry_fp: { name: 'Meriadoc Brandybuck', side: 'good', hero: 1, unique: 1, pts: 10, base: 25,
    kw: ['Hobbit', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 1, 1, 6, 6], mwf: [0, 0, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon',
    heroicTier: 'Independent Hero', heroics: [],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)', 'For the Shire!'],
    pending: 'Volgt nog: For the Shire! (Boromirs Might delen binnen 3") is nog niet gebouwd',
    flags: { resistMagic: 1 }, opts: [], look: UNITS.merry.look },
  pippin_fp: { name: 'Peregrin Took', side: 'good', hero: 1, unique: 1, pts: 10, base: 25,
    kw: ['Hobbit', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 1, 1, 6, 7], mwf: [0, 0, 2],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon',
    heroicTier: 'Independent Hero', heroics: [],
    rules: ['Resistant to Magic', 'Throw Stones (range 8", Strength 1)', 'For the Shire!'],
    pending: 'Volgt nog: For the Shire! (Boromirs Might delen binnen 3") is nog niet gebouwd',
    flags: { resistMagic: 1 }, opts: [], look: UNITS.pippin.look },
  gandalf_grey: { name: 'Gandalf the Grey', side: 'good', hero: 1, unique: 1, pts: 170, base: 25, noModel: 1,
    kw: ['Wizard', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 5, 2, 3, 3, 3], mwf: [3, 6, 3],
    melee: { type: 'hand' }, gear: 'Glamdring, Narya, Staff of Power',
    heroicTier: 'Hero of Legend', heroics: ['Heroic Channeling', 'Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: [], flags: {},
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }] }
});

/* The Fellowship army bonuses (TTA text). Not built yet: "You have my sword", The Bond of Fellowship, Traverse the Wilderness. */
const FELLOWSHIP_BONUSES = {
  'You have my sword': 'So long as Frodo is alive and on the battlefield, friendly Fellowship models gain Fearless. This army can never be considered Broken whilst Frodo is alive.',
  'The Bond of Fellowship': 'Friendly models within 3" of another friendly Fellowship model may re-roll a single failed To Wound roll when making Strikes.',
  'Traverse the Wilderness': 'Friendly Fellowship models gain the Woodland Creature and Mountain Dweller special rules.'
};

/* Registration (not open: OPEN_LISTS has no FP, so the builder does not offer the army yet).
   Heroes and tiers from TTA; units that already have a model (Aragorn, Gimli, Legolas, Merry, Pippin, Gandalf the White's
   counterpart is not used) are reused. Boromir, Frodo, Sam, Bill and Gandalf the Grey have no model yet. */
Object.assign(ARMY, {
  FP: {
    naam: 'The Fellowship', side: 'good',
    heroes: { aragorn: 'valour', gimli: 'valour', legolas: 'valour', boromir: 'valour', frodo: 'fortitude', sam: 'fortitude',
              merry_fp: 'independent', pippin_fp: 'independent', gandalf_grey: 'legend' },
    warriors: ['bill'],
    regels: [
      ['“You have my sword”', FELLOWSHIP_BONUSES['You have my sword']],
      ['The Bond of Fellowship', FELLOWSHIP_BONUSES['The Bond of Fellowship']],
      ['Traverse the Wilderness', FELLOWSHIP_BONUSES['Traverse the Wilderness']],
      ['Composition', 'The Fellowship is always deployed as a single Warband. (Not built yet.)']
    ]
  }
});
