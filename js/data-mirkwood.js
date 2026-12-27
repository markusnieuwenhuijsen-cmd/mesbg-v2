/* War Table – the Elves of Mirkwood, shared by Halls of Thranduil (HT), Rangers of Mirkwood (RMW) and The Battle of Five Armies (BFA): Thranduil (`thranduil`),
   the Mirkwood Elf Captain, Warrior and Knight (`mirkwood_captain`, `mirkwood_warrior`, `mirkwood_knight`), the Mirkwood Ranger and his Captain (`mirkwood_ranger`,
   `mirkwood_ranger_captain`) and the Palace Guard and their Captain (`palace_guard`, `palace_guard_captain`). Profiles, points, options, Heroic tiers and rules from
   Tabletop Admiral (game data 2026.12.23), compared unit by unit. Legolas (`legolas_mw`) and Tauriel (`tauriel`) are in data-assault-on-ravenhill.js; the options
   that only these three lists give them are at the end of this file. A list opens a unit by naming it in its own ARMY entry. */
Object.assign(MOUNTS, {
  greatElk: { naam: 'Great Elk', mv: 10, f: 4, s: 4, d: 5, a: 0, w: 2, c: 6, base: 50, look: 'horse', woodland: 1, majestic: 1 }
});
const mirkwoodElf = (name, pts, stats, more) => Object.assign({
  name, side: 'good', pts, base: 25, kw: ['Elf', 'Mirkwood', 'Infantry'], stats, mwf: null, melee: { type: 'hah', elven: 1 },
  heroics: [], opts: [], look: { kind: 'elf', height: 1.34 }
}, more);
const mirkwoodCaptain = (name, pts, stats, more) => mirkwoodElf(name, pts, stats, Object.assign({ hero: 1, mwf: [2, 1, 1], heroics: ['Heroic March'] }, more));
Object.assign(UNITS, {
  thranduil: mirkwoodCaptain('Thranduil, King of the Woodland Realm', 130, [6, 7, 3, 4, 4, 3, 3, 4, 4], {
    unique: 1, kw: ['Elf', 'Mirkwood', 'Infantry', 'Unique'], mwf: [3, 3, 3], gear: 'Elven hand-and-a-half weapons',
    heroics: ['Heroic Resolve', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Expert Rider', 'Leader (Palace Guard)', 'Woodland Creature', 'Bladelord', 'Fury of the Elvenking', 'Do not talk to me of Dragon fire', 'Majestic Steed (Great Elk)'],
    flags: { expertRider: 1, leaderPalace: 1, woodland: 1, bladelord: 1, elvenkingFury: 1, dragonFire: 1 },
    opts: [{ id: 'harm', naam: 'Heavy armour', pts: 10, armour: 2 }, { id: 'elk', naam: 'Great Elk', pts: 30, mount: 'greatElk' }], look: { kind: 'elf', height: 1.4 }
  }),
  mirkwood_captain: mirkwoodCaptain('Mirkwood Elf Captain', 75, [6, 6, 3, 4, 6, 2, 2, 4, 5], {
    spear: 1, glaive: 1, melee: { type: 'hand', elven: 1 }, gear: 'Heavy armour, Elven glaive', rules: ['Woodland Creature', 'Elven glaive'], flags: { woodland: 1 }
  }),
  mirkwood_ranger_captain: mirkwoodCaptain('Mirkwood Ranger Captain', 75, [6, 6, 3, 4, 4, 2, 2, 4, 5], {
    missile: 'elfbow', cloak: 1, melee: { type: 'hand', elven: 1 }, gear: 'Elven hand weapon, Elf bow, Elven cloak',
    heroics: ['Heroic Accuracy'], rules: ['Sharpshooter', 'Woodland Creature', 'Knife Fighter'], flags: { sharpshooter: 1, woodland: 1, knifeFighter: 1 }
  }),
  palace_guard_captain: mirkwoodCaptain('Palace Guard Captain', 80, [6, 6, 3, 4, 6, 2, 2, 4, 4], {
    gear: 'Heavy armour, Elven-made hand-and-a-half sword', rules: ['Bodyguard', 'Leader (Palace Guard)', 'Woodland Creature', 'The King’s Guard'],
    flags: { bodyguard: 1, leaderPalace: 1, woodland: 1, theKingsGuard: 1 }, opts: [{ id: 'sh', naam: 'Shield', pts: 5, shield: 1, onlyIn: ['HT'] }]
  }),
  mirkwood_warrior: mirkwoodElf('Mirkwood Elf Warrior', 9, [6, 5, 3, 3, 5, 1, 1, 5, 6], {
    must: 1, gear: 'Heavy armour, Elven-made hand-and-a-half weapon', rules: ['Woodland Creature'], flags: { woodland: 1 },
    opts: [{ id: 'gl', naam: 'Elven glaive', pts: 2, spear: 1, glaive: 1 }, { id: 'bow', naam: 'Elf bow', pts: 2, missile: 'elfbow' }, { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }]
  }),
  mirkwood_knight: mirkwoodElf('Mirkwood Elf Knight', 16, [6, 5, 3, 3, 5, 1, 1, 5, 6], {
    cavalry: 'horse', kw: ['Elf', 'Mirkwood', 'Cavalry'], gear: 'Heavy armour, Elven hand-and-a-half weapon, Horse',
    rules: ['Woodland Creature', 'Expert Rider', 'King’s Knights'], flags: { woodland: 1, expertRider: 1, kingsKnights: 1 }, look: { kind: 'elf', height: 1.3 }
  }),
  mirkwood_ranger: mirkwoodElf('Mirkwood Ranger', 14, [6, 5, 3, 3, 3, 1, 1, 5, 6], {
    missile: 'elfbow', cloak: 1, melee: { type: 'hand', elven: 1 }, gear: 'Elven hand weapon, Elf bow, Elven cloak',
    rules: ['Sharpshooter', 'Woodland Creature', 'Knife Fighter'], flags: { sharpshooter: 1, woodland: 1, knifeFighter: 1 }
  }),
  /* only in the Warband of a Hero with Leader (Palace Guard): Thranduil, Legolas or their own Captain */
  palace_guard: mirkwoodElf('Palace Guard', 12, [6, 5, 3, 3, 5, 1, 1, 5, 5], {
    must: 1, kw: ['Elf', 'Mirkwood', 'Infantry', 'Elite'], gear: 'Heavy armour, Elven hand-and-a-half weapon',
    rules: ['Bodyguard', 'Woodland Creature', 'The King’s Guard'], flags: { bodyguard: 1, woodland: 1, theKingsGuard: 1 },
    opts: [{ id: 'shsp', naam: 'Shield and Elven spear', pts: 2, shield: 1, spear: 1 }, { id: 'sp', naam: 'Elven spear', pts: 1, spear: 1 }, { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }]
  })
});
/* Legolas and Tauriel: the options of these lists (in Assault on Ravenhill Orcrist is free and compulsory, with the id `orcrist`) */
UNITS.legolas_mw.flags.leaderPalace = 1;
UNITS.legolas_mw.opts.push(
  { id: 'cloak', naam: 'Elven cloak', pts: 5, cloak: 1, onlyIn: ['HT', 'RMW', 'BFA'] },
  { id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', onlyIn: ['HT', 'BFA'] },
  { id: 'orcrist10', naam: 'Orcrist', pts: 10, orcrist: 1, onlyIn: ['HT', 'BFA'] });
UNITS.tauriel.opts.find(o => o.id === 'elfbow').onlyIn.push('HT', 'RMW', 'BFA');
Object.assign(RULE_TEXT, {
  'Leader (Palace Guard)': ['May include Palace Guard in his Warband.', 1],
  'Knife Fighter': ['While he is outnumbered in a Combat, he has one more Attack for each enemy he is Engaged with after the first, up to 3 more. The bonus lasts until the Combat ends.', 1],
  'Elven glaive': ['An Elven spear. When its bearer is Engaged in Combat and nobody Supports him, he chooses before the Duel Roll: +1 Attack for the Duel Roll, or +1 Attack when making Strikes.', 1],
  'The King’s Guard': ['+1 Fight while within 3″ of Thranduil.', 1],
  'King’s Knights': ['While mounted, +1 Fight and +1 Defence within 6″ of Thranduil.', 1],
  'Bladelord': ['When he is outnumbered in a Combat, Thranduil re-rolls To Wound rolls of a natural 1 when making Strikes. On foot he re-rolls all failed To Wound rolls instead.', 1],
  'Fury of the Elvenking': ['If Thranduil is outnumbered in a Combat and kills every enemy he was Engaged with, he may declare a Heroic Combat for free in the following turn.', 1],
  'Do not talk to me of Dragon fire': ['At the start of his Activation Thranduil may spend a Will Point: he causes Terror until the end of the turn. On foot, every enemy within 3″ that is not Engaged in Combat must also pass a Courage Test or Move directly away from him, up to its Move, and then cannot Move again this turn.', 1],
  'Majestic Steed (Great Elk)': ['In a turn in which Thranduil Charges on his Great Elk his Strikes have Strength 5. Each Charge also inflicts one Strength 4 hit on a model he Charged (on rider and Mount alike). If nobody is left in base contact, he may go on with his Move.', 1]
});
