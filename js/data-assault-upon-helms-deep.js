/* War Table – Assault Upon Helm's Deep (AUH). List, Heroic tiers, army rules and its own units from Tabletop Admiral (game data 2026.12.18), compared unit by
   unit. The Captain, Warrior and Berserker are in data-isengard.js, the Shaman and the Isengard Troll in data.js.
   Its own units: the Isengard Assault Ballista with its crew, and the Demolition Team with its Demolition Charge (js/game/08, "Demolition Charge").
   The army rules in js/game: breakAt (07, brokenNow), Commander of the Uruk-hai (02, S and buildArmies), Break the Walls (08, doSiegeShot and goOff). */
(function () {
  const KW = ['Uruk-hai', 'Isengard', 'Infantry'], uruk = style => ({ kind: 'uruk', style, height: 1.32 });   // drawn only while the sculpted model loads (js/figs/helms-deep.js)
  // the three models of a Demolition Team: the Warrior and the Berserker as they are, but their points are in the team (val: what the NPC counts them for)
  const team = (uid, more) => Object.assign({}, UNITS[uid], { pts: 0, val: UNITS[uid].pts, teamOnly: 1, must: 0, opts: [] }, more);
  Object.assign(UNITS, {
    /* the Siege Engine: the builder entry is the Siege Veteran (as in js/data-mordor.js) */
    isengard_ballista: {
      name: 'Uruk-hai Siege Veteran', side: 'evil', hero: 1, pts: 75, base: 25,
      entry: 'Isengard Assault Ballista', siege: { engine: 'ballista', unit: 'uruk_ballista', crew: [['uruk_siege_crew', 2]] },
      kw: KW, stats: [6, 4, 4, 4, 5, 1, 1, 7, 7], mwf: [1, 1, 1],
      melee: { type: 'hand' }, gear: 'Armour, hand weapon', heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 },
      opts: [], look: uruk('captain')
    },
    // its base is an oval of 105 mm; the game measures from round bases, so it stands on a round one with nearly the same surface
    uruk_ballista: {
      name: 'Isengard Assault Ballista', side: 'evil', pts: 0, base: 88, engineOnly: 1,
      kw: ['Siege Engine', 'Isengard'], stats: [0, 0, 0, 9, 10, 0, 4, 0, 0], mwf: null,
      melee: { type: 'none', unarmed: 1 }, gear: 'Range 12"-60", Strength 9 (Large Siege Engine)',
      rules: ['Siege Engine (Large)', 'Direct Shot', 'Accurate', 'Piercing Shot (Isengard)', 'Raise the Ladders!'], flags: { siegeEngine: 1, immovable: 1 },
      engine: { s: 9, min: 12, max: 60, large: 1, direct: 1, accurate: 1, piercing: 1 },
      missile: 'isenballista', opts: [], look: { kind: 'siegeBow', height: 1.9 }
    },
    uruk_siege_crew: {
      name: 'Uruk-hai Crew', side: 'evil', pts: 0, base: 25, crewOnly: 1,
      kw: KW, stats: [6, 4, 4, 4, 5, 1, 1, 7, 7], mwf: null,
      melee: { type: 'hand' }, gear: 'Armour, hand weapon', rules: [], flags: {}, opts: [], look: uruk('scout')
    },
    // charge: the Heavy Object the team brings, a model of its own that belongs to them (m.demo)
    demo_team: {
      name: 'Uruk-hai Demolition Team', side: 'evil', pts: 80, base: 25, team: ['demo_warrior', 'demo_warrior', 'demo_berserker'], charge: 'demo_charge',
      kw: KW, stats: UNITS.uruk_warrior.stats, mwf: null, melee: { type: 'hand' }, gear: 'Two Uruk-hai Warriors, an Uruk-hai Berserker with a flaming torch, and a Demolition Charge',
      rules: ['Moving the Charge', 'Detonating the Charge', 'Attacking the Charge'], flags: {}, opts: [], look: uruk('scout')
    },
    demo_warrior: team('uruk_warrior'),
    demo_berserker: team('uruk_berserker', { name: 'Uruk-hai Berserker (torch)', gear: 'Light armour, Berserker Blade, flaming torch', flags: Object.assign({ torch: 1 }, UNITS.uruk_berserker.flags), rules: UNITS.uruk_berserker.rules.concat('Detonating the Charge') }),
    demo_charge: {
      name: 'Demolition Charge', side: 'evil', pts: 0, val: 24, base: 25, engineOnly: 1,
      kw: ['Heavy Object', 'Isengard'], stats: [0, 0, 0, 6, 7, 0, 3, 0, 0], mwf: null,
      melee: { type: 'none', unarmed: 1 }, gear: 'Heavy Object', rules: ['Moving the Charge', 'Detonating the Charge', 'Attacking the Charge'], flags: { immovable: 1 },
      engine: { charge: 1, large: 0 }, opts: [], look: { kind: 'bombBarrel', height: .8 }
    }
  });
})();
Object.assign(MISSILES, { isenballista: { naam: 'Isengard Assault Ballista', r: 60, s: 9, siege: 1 } });
Object.assign(RULE_TEXT, {
  'Piercing Shot (Isengard)': ['As Piercing Shot: a model of Strength 5 or less that is hit is flung back D6″. Models it passes over suffer a Strength 5 hit and are knocked Prone. Striking terrain or a Strength 6+ model stops it and both suffer a Strength 6 hit. It lands Prone.', 1],
  'Raise the Ladders!': ['Only for siege games with walls: the Ballista can shoot a ladder up instead of a bolt. No War Table scenario is a siege, so it has no effect here.', 1],
  'Moving the Charge': ['A Heavy Object. A model on foot that touches it, or reaches it during his Move, may carry it at half Move and sets it down touching him. Two models that both touch it before either Activates may carry it together at full Move; then neither can Charge. It moves once per Move Phase.', 1],
  'Detonating the Charge': ['In the Fight Phase, after the Heroic Combats, a model with a torch that touches it and is not Engaged may take a Courage Test to set it off, if a Siege Target or at least two enemies are within 2″. Detonation Table: 1 a dud, removed; 2-5 every model within 2″, friend or foe, suffers D6 Wounds (a rider and his Mount both); 6 they suffer 2D6. Each Wound may be saved on its own.', 1],
  'Attacking the Charge': ['Defence 7, 3 Wounds. It can be shot and struck. For every Wound it suffers roll a D6: on a 6 (4+ when another Charge did it) it goes off at once. Without Wounds left it breaks apart. An enemy who touches it in the End Phase and did nothing but Move this turn disables it.', 1]
});
Object.assign(OPEN_LISTS, { assault_upon_helm_s_deep: 'AUH' });
Object.assign(ARMY, {
  AUH: {
    naam: 'Assault Upon Helm’s Deep', side: 'evil', breakAt: .66,
    heroes: { uruk_captain: 'fortitude', uruk_shaman: 'minor', isengard_ballista: 'minor' },
    warriors: ['uruk_warrior', 'uruk_berserker', 'demo_team', 'troll'],
    regels: [
      ['“You do not know pain, you do not know fear”', 'The army’s Break Point is 66% rather than 50%: it is Broken once more than two thirds of its models are lost.'],
      ['Commander of the Uruk-hai', 'The Uruk-hai Captain who is the General has 3 Attacks and 3 Wounds.'],
      ['Break the Walls', 'Friendly Isengard Assault Ballistae may re-roll To Hit rolls and Scatter rolls of a 1. When a friendly Demolition Charge goes off, roll two dice on the Detonation Table and choose either.'],
      ['Composition', 'Must include an Uruk-hai Captain, who is always the General.']
    ]
  }
});
