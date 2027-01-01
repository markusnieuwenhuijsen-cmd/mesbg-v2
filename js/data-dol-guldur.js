/* War Table – Pits of Dol Guldur (PDG) and Rise of the Necromancer (RN). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.28),
   compared unit by unit. Azog and the Gundabad Orcs are in data-gundabad.js, the Hunter Orcs and the White Warg in data-azogs-hunters.js, the Spiders and the
   Fell Warg in data-assault-on-lothlorien.js. The rules of both armies and of their Heroes are in js/game/04d-dol-guldur.js. */
UNITS.azog.opts.find(o => o.id === 'whitewarg').onlyIn.push('PDG');
const DG_NAZGUL = (name, o) => Object.assign({
  name, side: 'evil', hero: 1, unique: 1, pts: 80, base: 25,
  kw: ['Spirit', 'Ringwraith', 'Dol Guldur', 'Infantry'], stats: [6, 5, 4, 4, 6, 2, 1, 4, 5], mwf: [1, 1, 0],
  melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics: ['Heroic Strike'], opts: [], look: { kind: 'wraith', style: 'ringwraith', height: 1.5 }
}, o, {
  rules: ['Dominant (2)', 'Harbinger of Evil (12")', 'Terror', 'One of Nine', 'Unholy Resurrection'].concat(o.rules || []),
  flags: Object.assign({ harbinger: 12, terror: 1, oneOfNine: 1, unholy: 1 }, o.flags)
});
Object.assign(UNITS, {
  thrain_broken: {
    name: 'Thráin the Broken', side: 'evil', hero: 1, unique: 1, pts: 10, base: 25,
    kw: ['Dwarf', 'Erebor', 'Infantry'], stats: [6, 4, 4, 2, 4, 1, 2, 6, 6], mwf: [0, 0, 1],
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: [], rules: ['Shattered Spirit', 'Gandalf’s Intervention'], flags: { shattered: 1 },
    opts: [], look: { kind: 'dwarf', style: 'plain', height: 1.05 }
  },
  dungeon_keeper: {
    name: 'The Keeper of the Dungeons', side: 'evil', hero: 1, unique: 1, pts: 80, base: 25,
    kw: ['Orc', 'Dol Guldur', 'Infantry'], stats: [6, 5, 5, 5, 6, 3, 2, 5, 6], mwf: [3, 3, 0],
    melee: { type: '2h' }, gear: 'Heavy armour, two-handed weapon',
    heroics: ['Heroic Challenge', 'Heroic Strength', 'Heroic Strike'], rules: ['Burly', 'Torturer', '“You have something my master wants!”'], flags: { burly: 1, torturer: 1, masterWants: 1 },
    opts: [], look: { kind: 'orc', style: 'captain', height: 1.45 }
  },
  castellan: {
    name: 'Castellan of Dol Guldur', side: 'evil', hero: 1, legacy: 1, pts: 50, base: 25, morgulBlade: 1,
    kw: ['Spirit', 'Dol Guldur', 'Infantry'], stats: [6, 5, 4, 5, 6, 2, 1, 4, 7], mwf: [0, 10, 0],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, Morgul Blade',
    heroics: [], rules: ['Terror', 'Will of Evil', 'Automatons', 'Will of the Necromancer', 'Bound in Shadow'],
    flags: { terror: 1, willOfEvil: 1, automatons: 1, eternalWill: 'Will of the Necromancer', boundShadow: 1 },
    opts: [], look: { kind: 'wraith', style: 'ringwraith', height: 1.5 }
  },
  necromancer: {
    name: 'Sauron, the Necromancer', side: 'evil', hero: 1, unique: 1, pts: 200, base: 40,
    kw: ['Spirit', 'Dol Guldur', 'Infantry'], stats: [6, 7, 6, 6, 8, 2, 1, 4, 3], mwf: [3, 25, 0],
    melee: { type: 'hand' }, gear: 'Spectral hands (hand weapons)',
    heroics: ['Heroic Challenge', 'Heroic Channelling', 'Heroic Strength'],
    rules: ['Dominant (5)', 'Harbinger of Evil (18")', 'Spectral Walk', 'Terror', 'Will of Evil', 'He cannot yet take physical form', 'Drain Soul', 'Master of the Nazgûl'],
    flags: { harbinger: 18, spectralWalk: 1, terror: 1, willOfEvil: 1, eternalWill: 'He cannot yet take physical form', drainSoul: 1, nazgulMaster: 1 },
    powers: [['compel', 12, 3], ['drain', 12, 3], ['transfix', 12, 3], ['curse', 12, 4], ['fog', 0, 4], ['instill', 0, 4], ['wither', 12, 4], ['chill', 12, 5], ['staffbroken', 12, 5]],
    opts: [], look: { kind: 'wraith', style: 'witchking', height: 2.1 }
  },
  dg_witchking: DG_NAZGUL('The Witch-king (Nazgûl of Dol Guldur)', { stats: [6, 6, 4, 4, 6, 2, 1, 4, 5], mwf: [3, 1, 0], rules: ['Angmar Arise'] }),
  dg_khamul: DG_NAZGUL('Khamûl (Nazgûl of Dol Guldur)', { stats: [6, 5, 4, 4, 6, 3, 1, 4, 5], melee: { type: '2h' }, gear: 'Armour, two-handed weapon', rules: ['Rhûnish Fury'] }),
  dg_headsman: DG_NAZGUL('The Dark Headsman (Nazgûl of Dol Guldur)', { rules: ['Executioner'], flags: { executioner: 1 } }),
  dg_forsaken: DG_NAZGUL('The Forsaken (Nazgûl of Dol Guldur)', { spear: 1, gear: 'Armour, spear', rules: ['Bane of Kings'], flags: { baneKings: 1 } }),
  dg_shadow: DG_NAZGUL('The Lingering Shadow (Nazgûl of Dol Guldur)', { rules: ['Unnatural Speed'], flags: { unnaturalSpeed: 1 } }),
  dg_abyssal: DG_NAZGUL('The Abyssal Knight (Nazgûl of Dol Guldur)', { unique: 0, limit: 2, melee: { type: 'hah', elven: 1 }, gear: 'Armour, Elven hand-and-a-half weapon', rules: ['Spiritual Displacement'], flags: { displacement: 1 } }),
  dg_slayer: DG_NAZGUL('The Slayer of Men (Nazgûl of Dol Guldur)', { unique: 0, limit: 2, melee: { type: '2h' }, gear: 'Armour, two-handed weapon', rules: ['Angmar Arise (Slayer of Men)'], flags: { slayerOfMen: 1 } })
});
Object.assign(RULE_TEXT, {
  'Shattered Spirit': ['At the start of each Move Phase Thráin takes an Intelligence Test. Passed: he acts as normal; passed on a double, he has 3 Attacks, Strength 4 and is Fearless until the end of the turn. Failed: the opponent controls him this turn as one of their models, and nobody can shoot at him or aim a Magical Power at him.', 1],
  'Gandalf’s Intervention': ['Only matters in an army with Gandalf the Grey.', 1],
  'Torturer': ['Counts the enemies he kills in Combat. From 1: he re-rolls To Wound rolls of a natural 1 in his Strikes. From 3: he causes Terror. From 5: he re-rolls all failed To Wound rolls in his Strikes.', 1],
  '“You have something my master wants!”': ['+1 To Wound with Strikes against a model that carries Narya, Nenya, Vilya, the Ring of Durin or the One Ring.', 1],
  'Automatons': ['His Stand Fast! never helps nearby Warriors.', 1],
  'Will of the Necromancer': ['He may spend Will Points as if they were Fate Points (not his last one: Will of Evil).', 1],
  'Bound in Shadow': ['Within 6" of Sauron or a friendly Ringwraith he passes every Courage Test.', 1],
  'He cannot yet take physical form': ['The Necromancer may spend Will Points as if they were Fate Points (not his last one: Will of Evil).', 1],
  'Drain Soul': ['A model that suffers a Wound from his Strikes that is not prevented loses all its Wounds.', 1],
  'Master of the Nazgûl': ['Friendly Nazgûl of Dol Guldur in range have +1 on their Unholy Resurrection rolls, and he may spend Will Points to improve such a roll by 1 each. Range: 18" with 20 or more Will, 12" with 10 to 19, 6" with 9 or fewer.', 1],
  'One of Nine': ['An army has at most nine Ringwraiths. A Hero who wears the Ring is not Invisible to them.', 1],
  'Unholy Resurrection': ['When he is slain a Marker takes his place, which no model may stand on. In the next Priority Phase, after the roll for Priority, he rolls a D6: on a 3+ he returns within 3" of the Marker, not touching it; on a 1-2 he is gone for good. -1 if a Magical Power or an Elven weapon slew him. Spent Might and Will stay spent. Until the roll he does not count as a casualty.', 1],
  'Angmar Arise': ['Fight 6 and 3 Might, already in his profile.', 1],
  'Rhûnish Fury': ['3 Attacks, already in his profile.', 1],
  'Executioner': ['If he rolls a natural 6 in a Duel, his Strikes in that Combat have Mighty Blow: 2 Wounds instead of 1.', 1],
  'Unnatural Speed': ['At the start of the Move Phase he may be placed anywhere within 3" of where he stands, not touching an enemy. This is not a Move.', 1],
  'Spiritual Displacement': ['At the start of the Move Phase one Abyssal Knight may be placed within 3" of the other, not touching an enemy. This is not a Move.', 1],
  'Angmar Arise (Slayer of Men)': ['He re-rolls failed To Wound rolls in his Strikes against Heroes, and is Burly within 1" of the other Slayer of Men.', 1]
});
const DG_NINE = ['dg_witchking', 'dg_khamul', 'dg_headsman', 'dg_forsaken', 'dg_shadow', 'dg_abyssal', 'dg_slayer'];
Object.assign(OPEN_LISTS, { pits_of_dol_guldur: 'PDG', rise_of_the_necromancer: 'RN' });
Object.assign(ARMY, {
  PDG: {
    naam: 'Pits of Dol Guldur', side: 'evil',
    heroes: { azog: 'legend', dungeon_keeper: 'valour', hunter_orc_captain: 'fortitude', gundabad_orc_captain: 'fortitude', thrain_broken: 'independent' }, tiers: { thrain_broken: 'independent' },
    warriors: ['hunter_orc_warrior', 'hunter_orc_warg_rider', 'gundabad_orc_warrior', 'fell_warg', 'giant_spider', 'hunting_spider', 'thrain_broken'],
    regels: [
      ['Surprise Attack', 'Once per game, at the start of a Priority Phase while Azog is on the battlefield, this army may win the roll for Priority without rolling. It then has Priority, and enemy models cannot declare a Heroic Move that turn.'],
      ['Magical Void', 'Friendly models are Resistant to Magic.'],
      ['Thráin’s Imprisonment', 'If Thráin fails his Shattered Spirit test within 6" of the Keeper of the Dungeons, he counts as having passed it (not on a double).'],
      ['Wizard Hunters', 'Friendly Orc Warriors have +1 To Wound with Strikes against enemies that can cast Magical Powers.'],
      ['Composition', 'Azog must be included, and he is always the General.']
    ]
  },
  RN: {
    naam: 'Rise of the Necromancer', side: 'evil',
    heroes: Object.assign({ necromancer: 'legend' }, Object.fromEntries(DG_NINE.map(k => [k, 'valour'])), { dungeon_keeper: 'valour', hunter_orc_captain: 'fortitude', castellan: 'independent' }),
    tiers: Object.assign({ necromancer: 'legend', dungeon_keeper: 'valour', castellan: 'independent' }, Object.fromEntries(DG_NINE.map(k => [k, 'valour']))),
    warriors: ['hunter_orc_warrior', 'hunter_orc_warg_rider', 'fell_warg', 'giant_spider', 'hunting_spider', 'castellan', 'necromancer', ...DG_NINE, 'dungeon_keeper'],
    regels: [
      ['Power of the Necromancer', 'Friendly models are Resistant to Magic. When the Necromancer Activates he may try to cast two Magical Powers: not the same power twice, and not both at the same enemy.'],
      ['“His spirit has lost none of its potency”', 'Each time the Necromancer spends Will to cast, he adds one free dice to the Casting Test.'],
      ['Composition', 'An army of only Heroes, without Hunter Orc Captains, may put them together in one Warband.']
    ]
  }
});
