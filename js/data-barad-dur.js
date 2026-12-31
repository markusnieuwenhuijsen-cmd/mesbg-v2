/* War Table – Barad-dûr (BD). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.31), compared unit by unit.
   Most of its units are in data-mordor.js; new here are the Dark Lord Sauron and the 120 point profile of the Witch-king.
   The army rules are in js/game: "The power of the Ring could not be undone" (07, brokenNow), Victory is at hand (06, courageBonus) and Teeming with Orcs
   (folMax in the ARMY entry, js/builder.js). The One Ring is in 06 (wound), Unstoppable and The Flames of Evil in 12 (lordOfBattle), Chill Soul in 10. */
Object.assign(POWERS, { chill: { naam: 'Chill Soul', dur: 'i', enemy: 1, tekst: 'The target suffers 1 Wound, without a To Wound roll. Against Cavalry the caster chooses the rider or the Mount.' } });
Object.assign(UNITS, {
  dark_lord_sauron: {
    name: 'The Dark Lord Sauron', side: 'evil', hero: 1, unique: 1, pts: 400, base: 40,
    kw: ['Spirit', 'Mordor', 'Infantry', 'Monster'], stats: [6, 9, 4, 8, 10, 4, 5, 3, 3], mwf: [3, 6, 0],
    melee: { type: 'hand' }, gear: 'Heavy armour, mace, the One Ring',
    heroics: ['Heroic Challenge', 'Heroic Channelling', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Dominant (10)', 'Harbinger of Evil (18")', 'Resistant to Magic', 'Terror', 'The Lord of the Rings', 'Unstoppable', 'The Flames of Evil', 'The One Ring (Sauron)'],
    flags: { monster: 1, harbinger: 18, resistMagic: 1, terror: 1, freeWill: 1, lordRing: 1, darkLord: 1 },
    powers: [['compel', 18, 3], ['fog', 0, 3], ['transfix', 18, 3], ['chill', 12, 4], ['drain', 18, 4], ['instill', 0, 5]],
    opts: [], look: { kind: 'wraith', style: 'witchking', height: 2.35 }
  },
  witchking_b: Object.assign({}, UNITS.witchking, {
    pts: 120, mustMount: null, stats: [6, 6, 4, 4, 8, 2, 1, 4, 4], mwf: [2, 14, 2], rules: UNITS.witchking.rules.slice(), flags: Object.assign({}, UNITS.witchking.flags),
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', group: 'a' }, { id: 'mblade', naam: 'Morgul Blade', pts: 10, morgulBlade: 1 }]
  })
});
Object.assign(RULE_TEXT, {
  'Dominant (10)': ['Counts as ten models for objectives and for the models in an area.', 1],
  'Harbinger of Evil (18")': ['Enemy models within 18" suffer -1 on Courage Tests (not cumulative with similar rules). Models with Harbinger of Evil are unaffected by enemy Harbingers.', 1],
  'The Lord of the Rings': ['Sauron has a free Will Point each turn.', 1],
  'Unstoppable': ['Instead of making Strikes, Sauron may inflict one Strength 8 hit on every other model in the Combat, friend and foe, and on every model that Supports it.', 1],
  'The Flames of Evil': ['Instead of making Strikes, Sauron may choose one enemy in the Combat: it suffers one Strength 10 hit and, if it survives, is Set Ablaze and knocked Prone.', 1],
  'The One Ring (Sauron)': ['Each time Sauron would lose his last Wound, roll a D6: on a 2+ he stays in the battle with 1 Wound. He may use Might on the roll.', 1]
});
Object.assign(OPEN_LISTS, { barad_du_r: 'BD' });
Object.assign(ARMY, {
  BD: {
    naam: 'Barad-dûr', side: 'evil', folMax: { dark_lord_sauron: 24 },
    heroes: { dark_lord_sauron: 'legend', witchking_b: 'valour', wraith_b: 'fortitude', bn_marshal: 'fortitude', troll_chief: 'fortitude', mordor_cap: 'fortitude', mordor_shaman: 'minor',
              catapult: 'minor', siege_bow: 'minor', mordor_drummer: 'independent' },
    warriors: ['mordor_orc', 'mordor_warg', 'orc_tracker', 'bn_warrior', 'bn_knight', 'mordor_troll', 'mordor_drummer'],
    regels: [
      ['The power of the Ring could not be undone', 'While Sauron has at least 3 Wounds, this army never counts as Broken. With 2 Wounds or fewer it breaks as normal. If Sauron is removed as a casualty, the army is Broken at once.'],
      ['Teeming with Orcs', 'Sauron’s warband may hold 24 models instead of 18.'],
      ['Victory is at hand', 'While Sauron is alive and on the battlefield, friendly Orc models gain +1 to their Courage Tests.'],
      ['Composition', 'The Dark Lord Sauron must be included, and he is always the General.']
    ]
  }
});
