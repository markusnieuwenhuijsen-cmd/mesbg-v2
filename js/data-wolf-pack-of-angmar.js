/* War Table – Wolf Pack of Angmar (WPA). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.28), compared unit by unit.
   New here are the Wild Warg and the Werewolf; the Wild Warg Chieftain and the Fell Warg are in data-assault-on-lothlorien.js.
   In js/game: Leader of the Pack (02, buildArmies), Feral Charge (04d, feralCharging; 12, resolveDuel), Protect the Alpha (02, flag bannerRange; 12, bannerFor),
   Howl of the Wolf Pack (04d, wolfHowl; 02, S; 06, woundRoll), Werewolves and the Packlord (09, heroicFor). */
Object.assign(UNITS, {
  wild_warg: {
    name: 'Wild Warg', side: 'evil', pts: 7, base: 40,
    kw: ['Warg', 'Angmar', 'Infantry', 'Beast'], stats: [10, 3, 6, 4, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapon)',
    heroics: [], rules: [], flags: { beast: 1 },
    opts: [], look: { kind: 'loneWarg', height: 1.2 }
  },
  werewolf: {
    name: 'Werewolf', side: 'evil', pts: 25, base: 50,
    kw: ['Spirit', 'Angmar', 'Infantry', 'Beast'], stats: [10, 5, 6, 5, 5, 2, 2, 5, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapon)',
    heroics: [], rules: ['Fell Sight', 'Terror', 'Feral Charge'], flags: { fellSight: 1, terror: 1, feralCharge: 1, beast: 1 },
    opts: [], look: { kind: 'wildWarg', height: 1.95 }
  }
});
Object.assign(RULE_TEXT, {
  'Feral Charge': ['When it Charges enemy Infantry and wins the Duel, it Knocks them to the Ground as Cavalry does. This is lost if enemy Cavalry Charges it afterwards.', 1]
});
Object.assign(OPEN_LISTS, { wolf_pack_of_angmar: 'WPA' });
Object.assign(ARMY, {
  WPA: {
    naam: 'Wolf Pack of Angmar', side: 'evil',
    heroes: { wild_warg_chieftain: 'valour' },
    warriors: ['wild_warg', 'fell_warg', 'werewolf'],
    regels: [
      ['Leader of the Pack', 'The General gains 1 extra Might, Will and Fate.'],
      ['Feral Charge', 'When a friendly Warg Charges enemy Infantry and wins the Duel, it Knocks them to the Ground as Cavalry does. It does not gain the Extra Attack. The bonus is lost if enemy Cavalry Charges it afterwards.'],
      ['Protect the Alpha', 'Once the General has suffered a Wound, friendly models treat him as a banner with a range of 6".'],
      ['Howl of the Wolf Pack', 'Once per game, at the start of a Fight Phase, the General may howl. Until the End Phase friendly models have +1 Fight and re-roll To Wound rolls of a natural 1 in Strikes.'],
      ['The pack', 'Werewolves benefit from the Heroic Actions and Stand Fast! of a Wild Warg Chieftain as Wargs do, and friendly models may pick up Objective Markers although they are Beasts.'],
      ['Composition', 'A Wild Warg Chieftain must be included, and is always the General.']
    ]
  }
});
