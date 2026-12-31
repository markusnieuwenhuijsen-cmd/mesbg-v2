/* War Table – The Easterlings (EAS). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.31), compared unit by unit.
   Most of its units are in data-harad.js and data-mordor.js; new here are the Dragon Cult Acolyte and the War Drake of Rhûn.
   The army rules are in js/game: No quarter was asked... (06, courageBonus; 04b, noQuarter), Press the advantage and Raze the White City (02, flag).
   Slow-acting Venom is in 06 (woundRoll) and 02 (S), Supreme Agility in 09 and 12 (pastBarrier). */
Object.assign(UNITS, {
  dragon_acolyte: {
    name: 'Dragon Cult Acolyte', side: 'evil', pts: 11, base: 25,
    kw: ['Man', 'Easterling', 'Black Dragon', 'Infantry'], stats: [6, 4, 4, 3, 4, 2, 1, 6, 6], mwf: null,
    melee: { type: 'hand' }, missile: 'tweapon', gear: 'Armour, hand weapons, throwing weapons',
    heroics: [], rules: ['Unyielding Combat Stance', 'Supreme Agility', 'Warrior of the Dragon Cult'], flags: { unyielding: 1, supremeAgility: 1, cultWarrior: 1 },
    opts: [], look: { kind: 'man', style: 'dragonKnight', height: 1.34, gear: { dualBlade: 1 } }
  },
  war_drake: {
    name: 'War Drake of Rhûn', side: 'evil', pts: 20, base: 40,
    kw: ['Drake', 'Easterling', 'Infantry', 'Beast'], stats: [6, 4, 6, 4, 5, 2, 2, 6, 9], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, claws and teeth (hand weapons)',
    heroics: [], rules: ['Dominant (2)', 'Terror', 'Venom', 'Slow-acting Venom'], flags: { terror: 1, venom: 1, slowVenom: 1, beast: 1 },
    opts: [], look: { kind: 'wildWarg', height: 1.1 }
  }
});
Object.assign(RULE_TEXT, {
  'Supreme Agility': ['+2 to Climb, Jump and Leap Tests. Its Strikes always get past the barrier or doorway that an enemy defends.', 1],
  'Slow-acting Venom': ['A model that is Wounded by this model and not slain has 1 Fight and 1 Attack less for the rest of the battle (at least 1 is left). A model can only suffer this once.', 1]
});
Object.assign(OPEN_LISTS, { the_easterlings: 'EAS' });
Object.assign(ARMY, {
  EAS: {
    naam: 'The Easterlings', side: 'evil',
    heroes: { amdur: 'valour', khamul: 'valour', kata_captain: 'fortitude', east_captain: 'fortitude', east_priest: 'fortitude', dragon_knight: 'minor' },
    warriors: ['east_warrior', 'east_kataphrakt', 'black_dragon', 'dragon_acolyte', 'war_drake'],
    regels: [
      ['No quarter was asked...', 'Once this army is Broken, friendly Easterlings gain +1 to their Courage Tests. Once per game, in a scenario where a dice decides whether the battle ends, that dice may be re-rolled if the battle would end before you wish it to.'],
      ['Press the advantage', 'While the enemy army is Broken, friendly Easterling Heroes are Fearless.'],
      ['Raze the White City', 'Friendly models have Ancient Enemies (Gondor): they re-roll To Wound rolls of 1 in Strikes against Gondor models.'],
      ['Composition', 'Amdûr must be included, and he is always the General. Black Dragon Warriors and Dragon Cult Acolytes may only join the warband of Amdûr or a Dragon Knight. A Dragon Knight leads no other Warriors.']
    ]
  }
});
