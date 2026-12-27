/* War Table – Survivors of Lake-town (SL), with the Lake-town Militia, their Captain, Percy and Hilda-Bianca, whom The Battle of Five Armies also has. Profiles,
   points, options, Heroic tiers and army rules from Tabletop Admiral (game data 2026.12.23), compared unit by unit.
   Bard, his Family and Alfrid are in data-lake-town.js, Bilbo, Master Burglar in data-assault-on-ravenhill.js and Gandalf the Grey in data-fellowship.js.
   The army rules are in js/game: Saviour of Lake-town (04, saviourOf; 12, LORD_BANNERS), Heir of Dale (02, flag), Hold the Streets (06, woundRoll). */
Object.assign(UNITS, {
  militia_captain: {
    name: 'Lake-town Militia Captain', side: 'good', hero: 1, pts: 50, base: 25, shieldBase: 1, spear: 1,
    kw: ['Man', 'Lake-town', 'Infantry'], stats: [6, 3, 4, 4, 6, 2, 2, 6, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, shield, spear, hand weapon',
    heroics: ['Heroic March'], rules: [], flags: {},
    opts: [], look: { kind: 'man', style: 'gondorCaptain', shield: 1, height: 1.3 }
  },
  percy: {
    name: 'Percy, Lake-town Archer', side: 'good', hero: 1, unique: 1, pts: 50, base: 25,
    kw: ['Man', 'Lake-town', 'Infantry', 'Unique'], stats: [6, 3, 3, 4, 4, 2, 2, 6, 7], mwf: [2, 2, 2],
    melee: { type: 'hand' }, missile: 'bow', gear: 'Hand weapon, bow',
    heroics: ['Heroic Accuracy'], rules: ['Archers, this way!'], flags: { archersThisWay: 6 },
    opts: [], look: { kind: 'man', style: 'gondorCaptain', height: 1.3 }
  },
  hilda: {
    name: 'Hilda-Bianca', side: 'good', hero: 1, unique: 1, pts: 35, base: 25, spear: 1,
    kw: ['Man', 'Lake-town', 'Infantry', 'Unique'], stats: [6, 3, 4, 3, 3, 1, 2, 5, 6], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Spear',
    heroics: ['Heroic Strength'], rules: ['Stand by our Men!'], flags: { standByMen: 3 },
    opts: [], look: { kind: 'man', style: 'gondor', height: 1.3 }
  },
  lake_militia: {
    name: 'Lake-town Militia', side: 'good', pts: 5, base: 25, must: 1,   // each of them takes one of the three
    kw: ['Man', 'Lake-town', 'Infantry'], stats: [6, 2, 4, 3, 3, 1, 1, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Light armour, hand weapon', heroics: [], rules: ['Onwards Men of Esgaroth'], flags: { onwards: 3 },
    opts: [{ id: 'lsh', naam: 'Light shield', pts: 1, lightShield: 1 },
           { id: 'sp', naam: 'Spear', pts: 1, spear: 1 },
           { id: 'bow', naam: 'Bow', pts: 1, missile: 'bow' }],
    look: { kind: 'man', style: 'gondor', height: 1.3 }
  }
});
/* Options that only this list gives to a shared Hero (The Battle of Five Armies has them too) */
UNITS.gandalf_grey.opts = UNITS.gandalf_grey.opts.concat({ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse', onlyIn: ['SL'] });   // a new list: Gandalf of Thorin's Company shares the old one
UNITS.bard.opts.push({ id: 'armhorse', naam: 'Exchange great bow for armour and horse', pts: 20, mount: 'horse', armour: 1, noMissile: 1, onlyIn: ['SL'] });
UNITS.bard.mustMount = Object.assign({}, UNITS.bard.mustMount, { SL: ['armhorse'] });   // compulsory in this list
Object.assign(OPEN_LISTS, { survivors_of_lake_town: 'SL' });
Object.assign(ARMY, {
  SL: {
    naam: 'Survivors of Lake-town', side: 'good',
    heroes: { bard: 'legend', gandalf_grey: 'valour', militia_captain: 'fortitude', percy: 'fortitude', hilda: 'fortitude', bilbo_mb: 'independent', alfrid: 'independent' },
    // Bilbo and Alfrid may also join the Warband of another Hero
    tiers: { bilbo_mb: 'independent', alfrid: 'independent', bain: 'independent', sigrid: 'independent', tilda: 'independent' },
    warriors: ['lake_militia', 'bards_family', 'bilbo_mb', 'alfrid'],
    regels: [
      ['Saviour of Lake-town', 'Other friendly Lake-town models within 6″ of Bard have +1 Fight and treat him as a banner with a range of 6″. Alfrid does not benefit from this.'],
      ['Heir of Dale', 'Bard is a Mighty Hero (a free Might Point every turn) and Fearless.'],
      ['Hold the Streets', 'Friendly Warriors within range of an Objective Marker may re-roll To Wound rolls of a natural 1 when making Strikes.'],
      ['Master Burglar', 'While Bilbo wears the Ring and Moves through an enemy who holds an Objective Marker, he takes it from him on a 2+. No scenario in the game has Objectives that are carried yet.'],
      ['Composition', 'Bard is compulsory, always the General, and has exchanged his great bow for armour and a horse. His Family only joins his own Warband.']
    ]
  }
});
Object.assign(RULE_TEXT, {
  'Archers, this way!': ['Friendly Lake-town models within 6″ and sight of Percy may re-roll To Hit rolls of a natural 1 when making Shooting Attacks.', 1],
  'Stand by our Men!': ['When she has Charged, Hilda-Bianca and friendly Lake-town Warriors within 3″ of her have +1 To Wound when making Strikes in the Fight Phase that follows.', 1],
  'Onwards Men of Esgaroth': ['Within 3″ of a friendly Lake-town Hero who is Engaged in Combat, he passes the Courage Tests for a Broken army by himself.', 1]
});
