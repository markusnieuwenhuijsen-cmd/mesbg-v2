/* War Table – Wolves of Isengard (WI). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.31), compared unit by unit.
   Only Sharkû is new; the Captain, the Shaman and the Warg Rider are in data.js, the Isengard Warg in data-assault-on-lothlorien.js.
   In js/game: Leader of the Pack (07, freeCombat), Savage Charge (12, cavCharging), Warg Scouts (04b, wargScouts), Ambush (04b and 07),
   Fury of the Pack (02, S), Riding Dagger (12, ridingDagger). */
UNITS.orc_cap.opts.push({ id: 'warg', naam: 'Warg', pts: 20, mount: 'warg', onlyIn: ['WI'] });
UNITS.orc_shaman.opts.find(o => o.id === 'warg').onlyIn.push('WI');
UNITS.orc_cap.mustMount = Object.assign({}, UNITS.orc_cap.mustMount, { WI: ['warg'] });
UNITS.orc_shaman.mustMount = Object.assign({}, UNITS.orc_shaman.mustMount, { WI: ['warg'] });
Object.assign(UNITS, {
  sharku: {
    name: 'Sharkû, Warg Rider Captain', side: 'evil', hero: 1, unique: 1, pts: 70, base: 25, cavalry: 'warg',
    kw: ['Orc', 'Isengard', 'Cavalry'], stats: [6, 4, 5, 4, 5, 2, 2, 6, 6], mwf: [3, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon, riding dagger, Warg',
    heroics: ['Heroic March', 'Heroic Strike'], rules: ['Expert Rider', 'Fury of the Pack', 'Riding Dagger'], flags: { expertRider: 1, packFury: 1, ridingDagger: 1 },
    opts: [], look: { kind: 'orc', style: 'captain', height: 1.2 }
  }
});
Object.assign(RULE_TEXT, {
  'Fury of the Pack': ['When Sharkû Charges on his Warg, he has Fight 5 and 3 Attacks until the End Phase.', 1],
  'Riding Dagger': ['Each enemy Strike against Sharkû (not against his Warg) that fails To Wound earns the attacker a Strength 4 hit.', 1]
});
Object.assign(OPEN_LISTS, { wolves_of_isengard: 'WI' });
Object.assign(ARMY, {
  WI: {
    naam: 'Wolves of Isengard', side: 'evil',
    heroes: { sharku: 'valour', orc_cap: 'fortitude', orc_shaman: 'minor' },
    warriors: ['warg_rider', 'isengard_warg'],
    regels: [
      ['Leader of the Pack', 'Each turn Sharkû may declare a Heroic Combat without spending Might.'],
      ['Savage Charge', 'Friendly Cavalry keep the Extra Attack of a Charge against enemy Cavalry, also when enemy Cavalry Charges them afterwards. Knock to the Ground is not changed.'],
      ['Warg Scouts', 'After deployment, before the first Priority, up to D6 friendly Warriors may make a free Move (no Charge, not within 1" of an enemy) and shoot. In scenarios where Warbands arrive during the battle, they come on before the first turn, as if they had rolled a 6.'],
      ['Ambush', 'In the Maelstrom of Battle scenarios this army wins the first Priority roll, and its models may Charge on the turn they arrive, without a Courage Test for Terror.'],
      ['Throwing weapons', 'Up to half of the Warriors may carry throwing weapons.'],
      ['Composition', 'Sharkû must be included, and he is always the General. Every other Hero must ride a Warg.']
    ]
  }
});
