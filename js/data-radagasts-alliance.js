/* War Table – Radagast's Alliance (army list). Units, options, Heroic tiers and army rules from Tabletop Admiral (faction "Radagast's Alliance").
   Gwaihir and the Great Eagle are the units of Men of the West, the Fledgeling Great Eagle that of The Eagles, Beorn that of The Beornings: the
   same profiles and figures. Radagast is new, and so is his Great Eagle mount. */
Object.assign(MOUNTS, {
  // unit: the profile it stands on the table with once it has lost its rider and stays (Separated Mounts, Rules Manual p.70)
  greatEagle: { naam: 'Great Eagle', mv: 12, f: 7, s: 6, d: 8, a: 2, w: 3, c: 4, base: 60, look: 'eagle', dominant: 3, monster: 1, eagle: 1, unit: 'great_eagle',
    flags: { fly: 1, largeTarget: 1, monstrousCharge: 1, terror: 1 } }
});
Object.assign(UNITS, {
  radagast: { name: 'Radagast the Brown', side: 'good', hero: 1, unique: 1, pts: 145, base: 25, noModel: 1,
    kw: ['Wizard', 'Infantry', 'Unique'], stats: [6, 5, 4, 4, 5, 2, 3, 3, 4], mwf: [3, 6, 3],
    melee: { type: 'hah' }, gear: 'Hand weapon, Staff of Power, Sebastian',
    heroicTier: 'Hero of Legend', heroics: ['Heroic Channelling', 'Heroic Defence'],
    rules: ['Mountain Dweller', 'Stalk Unseen', 'Woodland Creature', 'Master of Birds', 'Staff of Power', 'Sebastian'],
    flags: { wizard: 1, mountain: 1, stalk: 1, woodland: 1, masterOfBirds: 1, staffOfPower: 1, sebastian: 1 },
    powers: [['panic', 12, 3], ['terrifying', 0, 3], ['renew', 12, 4], ['transfix', 12, 4], ['dismay', 0, 5], ['naturesWrath', 3, 5], ['vines', 0, 5]],
    opts: [{ id: 'eagle', naam: 'Exchange Staff of Power for Great Eagle', pts: 55, mount: 'greatEagle', noStaff: 1, noHah: 1, onlyIn: ['RA'] }] }
});
Object.assign(ARMY, {
  RA: {
    naam: 'Radagast’s Alliance', side: 'good',
    heroes: { radagast: 'legend', gwaihir: 'valour', beorn: 'valour' },
    warriors: ['great_eagle', 'fledgeling'],
    regels: [
      ['“The Eagles are Coming!”', 'Friendly Eagles gain +1 Strength on a turn in which they Charge.'],
      ['Beorn’s Fury', 'If Beorn is involved in a Combat and kills every model he was Engaged in Combat with, he may declare a Heroic Move for free in the following turn.'],
      ['Composition', 'Radagast is compulsory and always the General. The army may not include more Fledgeling Great Eagles than Great Eagles.']
    ]
  }
});
Object.assign(POWERS, {
  naturesWrath: { naam: 'Nature’s Wrath', dur: 'i', self: 1, tekst: 'Every enemy within 3" is knocked Prone, seen or not; Cavalry are Knocked Flying.' }
});
Object.assign(RULE_TEXT, {
  'Master of Birds': ['Radagast always has Line of Sight to any point on the battlefield. Eagles within 12" of him gain Resistant to Magic.', 1],
  'Sebastian': ['In a Combat Radagast rolls one more D6 in his Duel Roll, which Might cannot change. If he wins, Sebastian makes one more Strike at Strength 1.', 1]
});
