/* War Table – Army of Lake-town (army list ALT): the Master of Lake-town (`master_laketown`), Braga (`braga`), the Lake-town Guard Captain (`guard_captain`) and the
   Lake-town Guard (`laketown_guard`). Profiles, points, options, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.23).
   Bard, his Family and Alfrid are in js/data-lake-town.js, Tauriel in js/data-assault-on-ravenhill.js, Kili, Fili, Bofur and Oin in js/data-thorins-company.js.
   Tabletop Admiral names no tier for Bard's Family; here they are independent, as in Survivors of Lake-town. */
const guardHero = (name, pts, mwf, heroics, more) => Object.assign({
  name, side: 'good', hero: 1, pts, base: 25, kw: ['Man', 'Lake-town', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 7, 7], mwf,
  melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics, rules: [], flags: {}, opts: [], look: { kind: 'man', style: 'gondorCaptain', height: 1.3 }
}, more);
Object.assign(UNITS, {
  master_laketown: guardHero('Master of Lake-town', 70, [2, 4, 2], ['Heroic Defence'], {
    unique: 1, kw: ['Man', 'Lake-town', 'Infantry', 'Unique'], stats: [6, 3, 5, 3, 4, 1, 2, 8, 7], melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed',
    rules: ['Fearful', 'Moneybags', 'Price of Greed', 'Save the Gold!'], flags: { unarmed: 1, fearful: 1, moneybags: 1, holdBack: 1 } }),
  braga: guardHero('Braga, Captain of the Guard', 55, [2, 2, 1], ['Heroic Defence', 'Heroic March'], {
    unique: 1, kw: ['Man', 'Lake-town', 'Infantry', 'Unique'], rules: ['The Master’s Puppet', 'Captain of the Guard'], flags: { puppet: 1, guardCaptain: 1 } }),
  guard_captain: guardHero('Lake-town Guard Captain', 45, [2, 1, 1], ['Heroic March'], { rules: ['Everyone has a Price'], flags: { hasPrice: 1 } }),
  laketown_guard: {
    name: 'Lake-town Guard', side: 'good', pts: 7, base: 25, kw: ['Man', 'Lake-town', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics: [], rules: ['Everyone has a Price'], flags: { hasPrice: 1 },
    opts: [{ id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' }, { id: 'sp', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'man', style: 'gondor', height: 1.3 }
  }
});
UNITS.bard.opts.push({ id: 'windlance', naam: 'Windlance', pts: 50, siegeUnit: 'dale_windlance', onlyIn: ['ALT'] });
UNITS.tauriel.opts.push({ id: 'elfbow', naam: 'Elf bow', pts: 5, missile: 'elfbow', onlyIn: ['ALT'] });
Object.assign(OPEN_LISTS, { army_of_lake_town: 'ALT' });
Object.assign(ARMY, {
  ALT: {
    naam: 'Army of Lake-town', side: 'good',
    heroes: { master_laketown: 'valour', bard: 'fortitude', braga: 'fortitude', guard_captain: 'fortitude', alfrid: 'fortitude', tauriel: 'fortitude', fili: 'fortitude', kili: 'fortitude', oin: 'fortitude', bofur: 'fortitude' },
    // the four Dwarves may lead a Warband of their own or join Tauriel's
    tiers: { fili: 'fortitude', kili: 'fortitude', oin: 'fortitude', bofur: 'fortitude' },
    warriors: ['laketown_guard', 'bards_family', 'fili', 'kili', 'oin', 'bofur'],
    regels: [
      ['The Master’s Coin', 'At the end of the Master of Lake-town’s Activation, if he is within 3″ of Braga, he may spend a Will Point. If he does, Braga regains a Will Point he spent earlier.'],
      ['Air of Self-importance', 'The Master of Lake-town, Alfrid and Braga take no part in a Heroic Action declared by Bard or a member of his Family.'],
      ['“I Shall Protect You”', 'Tauriel may lead Kili, Fili, Bofur and Oin in her Warband. Within 3″ of a friendly Dwarf who is Engaged in Combat she has +1 To Wound when making Strikes.'],
      ['Stubborn to a Fault', 'Friendly Dwarves re-roll failed To Wound rolls when Shooting and when making Strikes.'],
      ['Composition', 'Bard’s Family needs Bard in the army and joins his Warband or that of Tauriel. Lake-town Guard only follow a Lake-town Hero.']
    ]
  }
});
Object.assign(RULE_TEXT, {
  'Moneybags': ['At the start of the Fight Phase, before Heroic Actions, he may spend a Will Point: Braga and all friendly Lake-town Guard Captains and Lake-town Guard within 6″ have +1 Fight and treat him as a banner until the end of the turn.', 1],
  'Price of Greed': ['When the battle begins the enemy names one of his Heroes, who bears a great sum of gold. If that Hero Moves into base contact with the Master, the Master must take a Courage Test at once. If he fails it he flees and is removed as a casualty.', 1],
  'Save the Gold!': ['When an enemy Hero within 3″ of him is removed as a casualty he regains a Will Point. In the End Phase he also regains one if he is in base contact with an Objective Marker.', 1],
  'The Master’s Puppet': ['Within 6″ and sight of a friendly Master of Lake-town who has Will Points left, he passes every Courage Test and re-rolls all failed To Wound rolls when making Strikes.', 1],
  'Captain of the Guard': ['While Braga has a Will Point left, friendly Lake-town Guard Captains and Lake-town Guard within 3″ of him have Dominant (2).', 1],
  'Everyone has a Price': ['Within 6″ and sight of a friendly Master of Lake-town who has Will Points left, he re-rolls To Wound rolls of a natural 1 when making Strikes.', 1]
});
