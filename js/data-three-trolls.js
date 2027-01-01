/* War Table – The Three Trolls (TT). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.28), compared unit by unit.
   The twelve upgrades of A Troll's Hoard are options on Bill (hoard: the key) and count for all three; buildArmies (02) keeps them on the side, G.sides[side].hoard.
   The rules are in js/game/04d-trolls-and-wolves.js, with hooks in 02 (flag, S), 03 (sheer, objCount, the deployment), 05 (night), 06 (woundRoll, wound) and 12 (the Combat). */
Object.assign(MISSILES, { trollthrow: { naam: 'Stones as throwing weapons', r: 12, s: 8, thrown: 1 } });
Object.assign(UNITS, {
  bill_troll: {
    name: 'Bill the Troll', side: 'evil', hero: 1, unique: 1, pts: 150, base: 60,
    kw: ['Troll', 'Trollshaws', 'Infantry', 'Monster'], stats: [6, 8, 4, 7, 7, 3, 3, 6, 7], mwf: [3, 1, 1],
    melee: { type: 'hand' }, missile: 'trollstones', gear: 'Club or fork (counts as a dagger)',
    heroics: ['Heroic Challenge', 'Heroic Strike'],
    rules: ['Dominant (5)', 'Large Target', 'Terror', 'Throw Stones (12", S8)', 'Mince ’em Fine', 'Keep ’em for Later'],
    flags: { monster: 1, terror: 1, largeTarget: 1, campTroll: 1, bagEnemy: 1, mince: 1 },
    opts: [
      { id: 'bellies', naam: 'Full Bellies', pts: 50, hoard: 1 },
      { id: 'endurance', naam: 'Stone Troll Endurance', pts: 50, hoard: 1 },
      { id: 'warmfire', naam: 'Nothing like a warm fire', pts: 50, hoard: 1 },
      { id: 'momentum', naam: 'Rumbling Momentum', pts: 50, hoard: 1 },
      { id: 'bowl', naam: 'Bowl them over', pts: 50, hoard: 1 },
      { id: 'presence', naam: 'Dominant presence', pts: 50, hoard: 1 },
      { id: 'savvy', naam: 'Savvy Fighters', pts: 50, hoard: 1 },
      { id: 'livestock', naam: 'Tasty Livestock', pts: 50, hoard: 1 },
      { id: 'dark', naam: 'Cover of Darkness', pts: 50, hoard: 1 },
      { id: 'cunning', naam: 'Troll Cunning', pts: 50, hoard: 1 },
      { id: 'utensils', naam: 'Kitchen Utensils', pts: 50, hoard: 1 },
      { id: 'mine', naam: 'That’s Mine That Is!', pts: 50, hoard: 1 }
    ],
    look: { kind: 'troll', height: 2.75 }
  },
  bert_troll: {
    name: 'Bert the Troll', side: 'evil', hero: 1, unique: 1, pts: 130, base: 60,
    kw: ['Troll', 'Trollshaws', 'Infantry', 'Monster'], stats: [6, 7, 4, 7, 7, 3, 3, 6, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, missile: 'trollstones', gear: 'Hand weapon',
    heroics: ['Heroic Defence', 'Heroic Strength'],
    rules: ['Dominant (3)', 'Large Target', 'Terror', 'Throw Stones (12", S8)', 'Roast ’em Slowly', 'Keep ’em for Later'],
    flags: { monster: 1, terror: 1, largeTarget: 1, campTroll: 1, bagEnemy: 1, roast: 1 },
    opts: [], look: { kind: 'troll', height: 2.75 }
  },
  tom_troll: {
    name: 'Tom the Troll', side: 'evil', hero: 1, unique: 1, pts: 120, base: 60,
    kw: ['Troll', 'Trollshaws', 'Infantry', 'Monster'], stats: [6, 7, 4, 6, 6, 3, 3, 7, 8], mwf: [1, 3, 1],
    melee: { type: 'hand' }, missile: 'trollstones', gear: 'Hand weapon',
    heroics: ['Heroic Defence'],
    rules: ['Dominant (3)', 'Large Target', 'Terror', 'Throw Stones (12", S8)', 'Keep ’em for Later', 'Lingering Cold', 'Squash ’em to Jelly'],
    flags: { monster: 1, terror: 1, largeTarget: 1, campTroll: 1, bagEnemy: 1, lingeringCold: 1, squash: 1 },
    opts: [], look: { kind: 'troll', height: 2.75 }
  }
});
Object.assign(RULE_TEXT, {
  'Keep ’em for Later': ['If he wins the Duel, he may stuff one enemy on a 25 mm base into a bag instead of making Strikes or a Brutal Power Attack: it is Paralysed. If it is still Paralysed when the battle ends, it counts as slain.', 1],
  'Mince ’em Fine': ['Instead of his Strikes, Bill and one enemy in the Combat each roll a D6 and add their Strength. The enemy suffers as many Wounds as the two totals differ.', 1],
  'Roast ’em Slowly': ['Brutal Power Attack: if Bert is within 6" of the Campfire, one enemy in the Combat is placed in base contact with the fire and Set Ablaze.', 1],
  'Lingering Cold': ['At the start of a Combat Tom may spend a Will Point: one enemy he is Engaged with halves its Fight Value until the end of the turn.', 1],
  'Squash ’em to Jelly': ['Brutal Power Attack: every enemy Engaged with Tom suffers a Strength 6 hit and, if it survives, is knocked Prone.', 1]
});
Object.assign(OPEN_LISTS, { the_three_trolls: 'TT' });
Object.assign(ARMY, {
  TT: {
    naam: 'The Three Trolls', side: 'evil',
    heroes: { bill_troll: 'valour', bert_troll: 'fortitude', tom_troll: 'valour' },
    warriors: ['bert_troll', 'tom_troll'], tiers: { bert_troll: 'fortitude', tom_troll: 'valour' },
    regels: [
      ['The Campfire', 'After both armies have deployed, the Campfire (80 mm) is placed anywhere outside the enemy deployment zone. Friendly Trolls within 6" of it treat it as a banner, are Resistant to Magic and have +1 on Courage Tests.'],
      ['A Troll’s Hoard', 'Bill may buy any of twelve special rules, for 50 points each. They count for all three Trolls.'],
      ['Full Bellies', 'The Trolls start with 3 Might, 3 Will and 3 Fate each.'],
      ['Stone Troll Endurance', 'Each Wound a Troll suffers is ignored on a natural 6.'],
      ['Nothing like a warm fire', 'The Campfire works within 18". If no enemy is in base contact with it when the battle ends, it counts as a banner for Victory Points.'],
      ['Rumbling Momentum', 'A Troll has 4 Attacks in a turn in which he Charges.'],
      ['Bowl them over', 'The Trolls use their stones as throwing weapons (12", Strength 8), and may re-roll the distance of a Hurl.'],
      ['Dominant presence', 'While a Troll is within 3" of an objective his side holds it, and the enemy counts as having no models there.'],
      ['Savvy Fighters', 'The Trolls may all declare a Heroic Strike. When an enemy in Combat with a Troll declares one, the Troll declares one for free on a 4+.'],
      ['Tasty Livestock', 'After deployment four Livestock Markers are placed: not within 3" of an enemy or an objective, nor within 6" of a table edge or each other. In his Activation a Troll within 3" of one may eat it and regain a Wound.'],
      ['Cover of Darkness', 'You may choose to fight the battle at night, and the Trolls are Cave Dwellers.'],
      ['Troll Cunning', 'A standing Troll is never Trapped, and the Trolls re-roll failed To Wound rolls in Strikes against a Trapped model.'],
      ['Kitchen Utensils', 'The Trolls re-roll To Wound rolls of a natural 1 in Strikes.'],
      ['That’s Mine That Is!', 'At the start of his Activation a Troll may put down a Stash Marker in base contact, one for each Troll at a time. It counts as one friendly Warrior for an objective in range. An enemy that touches it in the End Phase, and did nothing but move, takes it away.'],
      ['Composition', 'Bill, Bert and Tom must all be included, and Bill is always the General.']
    ]
  }
});
