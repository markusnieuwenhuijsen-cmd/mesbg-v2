/* War Table – The Iron Hills (IH), open for players. Profiles, points, wargear and rules from Tabletop Admiral (list "The Iron Hills", game data
   2026.12.18), compared unit by unit. Units that other Dwarf lists use too are in data-dwarves.js, loaded before this file. The rules of Chariots
   (Rules Manual 2024, p.98-101) and of the Ballista are in js/game/08-engines-beasts-eye.js. */
Object.assign(OPEN_LISTS, { the_iron_hills: 'IH' });

const IRON_HILLS_CHARIOT = {
  side: 'good', base: 138, wide: 105, chariot: 1,   // its base is an oval of 170x105 mm; the table only knows round bases, so it gets one of the same average size. `wide` is the room it needs between walls
  impact: [3, 6], missile: 'rapidbolt', melee: { type: 'hand' }, opts: [], look: { kind: 'dwarf', height: 2.4 }
};
Object.assign(UNITS, {
  murin: {
    name: 'Múrin', side: 'good', hero: 1, unique: 1, pts: 140, base: 25, shieldBase: 1,
    kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 5, 4, 4, 8, 2, 2, 5, 6], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Dwarf armour, shield, Kalazâl',
    heroics: ['Heroic Strike'], rules: ['Mountain Dweller', 'Kalazâl'], flags: { mountain: 1, hatred: ['Orc', 'Goblin', 'Uruk-hai'] },
    opts: [], look: { kind: 'dwarf', height: 1.0 }
  },
  /* he costs nothing, but only comes along with Múrin (`with`) */
  drar: {
    name: 'Drár', side: 'good', hero: 1, unique: 1, pts: 0, base: 25, with: 'murin',
    kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 5, 4, 4, 7, 2, 2, 5, 5], mwf: [2, 2, 2],
    melee: { type: 'hand' }, missile: 'dwarfbow', gear: 'Dwarf armour, Dwarf bow, hand weapon',
    heroics: ['Heroic Accuracy'], rules: ['Expert Shot', 'Mountain Dweller', 'Sharpshooter'], flags: { expertShot: 1, mountain: 1, sharpshooter: 1 },
    opts: [], look: { kind: 'dwarf', height: 1.0 }
  },
  iron_hills_chariot: Object.assign({}, IRON_HILLS_CHARIOT, {
    name: 'Iron Hills Chariot', pts: 170,
    kw: ['Dwarf', 'Iron Hills', 'Chariot'], stats: [8, 4, 4, 4, 8, 2, 4, 6, 6], mwf: null,
    gear: 'Heavy armour, hand weapon, Rapid-fire Bolt Thrower', heroics: [],
    rules: ['Dominant (4)', 'Chariot', 'Chariot Charge', 'Dwarven Crew', 'Rapid-fire Bolt Thrower'], flags: { chariot: 1, immovable: 1 }
  }),
  /* the Captain's option: one model with the Chariot's Wounds, his Fight, Courage and Intelligence and his Attacks added. When the Chariot is wrecked he goes on
     on foot (m.foot, chariotWrecked) */
  iron_hills_captain_chariot: Object.assign({}, IRON_HILLS_CHARIOT, {
    name: 'Iron Hills Captain (Chariot)', hero: 1, pts: 250, formOnly: 1,
    kw: ['Dwarf', 'Iron Hills', 'Chariot'], stats: [8, 5, 4, 4, 8, 4, 4, 5, 5], mwf: [2, 1, 1],
    gear: 'Heavy armour, hand weapons, Rapid-fire Bolt Thrower', heroics: ['Heroic March'],
    rules: ['Dominant (4)', 'Chariot', 'Chariot Charge', 'Dwarven Crew', 'Rapid-fire Bolt Thrower', 'Master of Battle (5+)'], flags: { chariot: 1, immovable: 1, masterBattle: 5 }
  }),
  iron_hills_ballista: {
    name: 'Iron Hills Siege Veteran (Ballista)', side: 'good', hero: 1, pts: 130, base: 25,
    entry: 'Iron Hills Ballista', siege: { engine: 'ballista', unit: 'ih_ballista', crew: [['ih_siege_crew', 3]] },
    kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 4, 4, 4, 6, 1, 1, 6, 6], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 }, opts: [], look: { kind: 'dwarf', height: 1.0 }
  },
  ih_ballista: {
    name: 'Iron Hills Ballista', side: 'good', pts: 0, base: 100, engineOnly: 1,
    kw: ['Siege Engine', 'Iron Hills'], stats: [0, 0, 0, 8, 10, 0, 4, 0, 0], mwf: null,
    melee: { type: 'none', unarmed: 1 }, gear: 'Range 12"-60", Strength 8',
    rules: ['Arcing Shot', 'Area Effect', 'Accurate', 'The Old Twirly Whirlies'], flags: { siegeEngine: 1, immovable: 1, twirly: 1 },
    engine: { s: 8, min: 12, max: 60, large: 0, arcing: 1, area: 1, accurate: 1 },
    missile: 'ihballista', opts: [], look: { kind: 'siegeBow', height: 2.4 }
  },
  ih_siege_crew: {
    name: 'Iron Hills Siege Crew', side: 'good', pts: 0, base: 25, crewOnly: 1,
    kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 4, 4, 4, 6, 1, 1, 6, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', heroics: [], rules: [], flags: {},
    opts: [], look: { kind: 'dwarf', height: 1.0 }
  }
});
Object.assign(MISSILES, {
  dwarfbow: { naam: 'Dwarf bow', r: 18, s: 3, bow: 1 },
  rapidbolt: { naam: 'Rapid-fire Bolt Thrower', r: 24, s: 4, bow: 1, rapidBolt: 1 },
  ihballista: { naam: 'Iron Hills Ballista', r: 60, s: 8, siege: 1 }
});
Object.assign(ARMY, {
  IH: {
    naam: 'The Iron Hills', side: 'good',
    heroes: { dain: 'legend', dwarf_king: 'valour', murin: 'fortitude', drar: 'fortitude', iron_hills_captain: 'fortitude', iron_hills_ballista: 'minor' },
    warriors: ['iron_hills_warrior', 'iron_hills_goat_rider', 'iron_hills_chariot'],
    regels: [
      ['“Ironfoot has come!”', 'In a Scenario in which you roll for your Warbands to arrive, or for the part of the board where they deploy, you may change each roll by 1. None of the Scenarios in War Table has such a roll.'],
      ['Yanad Durinul', 'Friendly Infantry models re-roll natural 1s To Wound when making Strikes while in base contact with two or more other friendly Infantry models.'],
      ['Long March from the Iron Hills', 'Friendly models gain Mountain Dweller.'],
      ['“I’ve always found Thorin the more reasonable of the two...”', 'Dáin gains Master of Battle (5+).']
    ]
  }
});
Object.assign(RULE_TEXT, {
  'Kalazâl': ['Múrin’s blade: +1 To Wound with Strikes against Orcs, Goblins and Uruk-hai.', 1],
  'Chariot': ['One model with one profile. It passes the Courage Test of a Broken army, is never knocked Prone, Hurled, Barged or Trapped, and never Backs Away: its opponents do. If it Charged it has +1 Attack, and if it then wins the Combat every enemy Infantry and Cavalry model in it (no Monsters) is knocked Prone. A Hero who rides it gives it his better Fight, Strength, Courage and Intelligence and adds his Attacks; his Might works on its rolls (not on Impact Hits), and his Fate on its Wounds. When it is wrecked he is thrown off: Prone, and a Strength 3 hit.', 1],
  'Chariot Charge': ['It must Move if it can. It pivots up to 45° and drives straight ahead up to 8″; after each full 4″ it may pivot again. Every model it touches suffers 3 Strength 6 hits (Cavalry: rider and Mount); a survivor stops it, and it counts as Charging. Difficult Terrain halves its Move, and on a 1 on a D6 it loses a Wound. Driving into an Obstacle costs it three Strength 6 hits. It may instead stand still and turn to face any way.', 1],
  'Dwarven Crew': ['An Iron Hills Warrior who ends his Activation in base contact with the Chariot may join its crew: he is removed as a casualty and the Chariot regains one Wound.', 1],
  'Rapid-fire Bolt Thrower': ['A crossbow (24″, Strength 4) that shoots D6 times a turn, at targets up to 45° left or right of straight ahead. No penalty for moving. It may shoot while Engaged in Combat, without In The Way Tests for the models it is fighting.', 1],
  'The Old Twirly Whirlies': ['It counts as declaring a Heroic Shoot every turn, for free. When it hits, a line is drawn from the Ballista to its target until the end of the turn. No shot of Strength 6 or lower, friend or foe, may cross that line or aim at a model within 3″ of it; one of Strength 7 or higher is cancelled on a 5+.', 1]
});
