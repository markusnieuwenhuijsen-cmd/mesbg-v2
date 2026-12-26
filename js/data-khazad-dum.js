/* War Table – the Kingdom of Khazad-dûm (KD), open for players. Profiles, points, tiers, wargear and rules from Tabletop Admiral
   (game data 2026.12.23, list "Kingdom of Khazad-dum"), compared unit by unit on 2026-12-26. The engine side is in js/game (search for Khazad-dûm).
   Two entries hold more than one model: the King's Champion Group (`group`: the Hero and the models he brings) and the Vault Warden Team
   (`team`: the models one choice puts on the table). Both work for any army. */

(() => {
  const KW = ['Dwarf', 'Khazad-dûm', 'Infantry'], look = { kind: 'dwarf', height: 1.0 };
  Object.assign(UNITS, {
    durin: {
      name: 'Durin, King of Khazad-dûm', side: 'good', hero: 1, unique: 1, pts: 170, base: 25,
      kw: KW, stats: [5, 7, 4, 4, 9, 3, 3, 4, 4], mwf: [3, 3, 1],
      melee: { type: '2h', masterForged: 1 }, horn: 1, ringDurin: 1, gear: 'Exquisite Mithril Armour, Durin’s Axe, the Ring of Durin, the Crown of Kings, the Horn of Zirakzigil',
      heroics: ['Heroic Challenge', 'Heroic Defence', 'Heroic Strike'],
      rules: ['Fearless', 'Leader (Khazad Guard)', 'Terror', 'Durin’s Axe', 'The Ring of Durin', 'The Crown of Kings', 'The Horn of Zirakzigil'],
      flags: { fearless: 1, terror: 1, leaderKhazad: 1, durinsAxe: 1, crownKings: 1 },
      opts: [], look: { kind: 'dwarf', height: 1.05 }
    },
    mardin: {
      name: 'Mardin, the King’s Ward', side: 'good', hero: 1, unique: 1, pts: 80, base: 25,
      kw: KW, stats: [5, 5, 4, 4, 8, 2, 2, 5, 5], mwf: [2, 2, 2],
      melee: { type: 'hand' }, spear: 1, gear: 'Heavy Dwarf armour, Torozul (a Foe Spear)',
      heroics: ['Heroic Strength', 'Heroic Strike'], rules: ['Sworn Protector (Durin)', 'Durin’s Protector', 'Torozul'],
      flags: { sworn: 'durin', durinsProtector: 1, foeSpear: 1, monsterBane: 1, bane: 'Troll' },
      opts: [], look
    },
    dwarf_shieldbearer: {
      name: 'Dwarf Shieldbearer', side: 'good', hero: 1, pts: 60, base: 25, shieldBase: 1, legacy: 1,
      kw: KW, stats: [5, 5, 4, 4, 8, 2, 2, 6, 6], mwf: [1, 0, 0],
      melee: { type: 'hand' }, gear: 'Dwarf armour, shield, hand weapon',
      heroics: [], rules: ['In Defence of the King (Shieldbearer)'], flags: { defenceKing: 1 },
      opts: [], look
    },
    kings_champion: {
      name: 'King’s Champion', side: 'good', hero: 1, pts: 140, base: 25, legacy: 1,
      entry: 'King’s Champion Group', group: ['kings_herald', 'kings_herald'],
      kw: KW, stats: [5, 6, 4, 5, 7, 3, 2, 5, 6], mwf: [2, 1, 1],
      melee: { type: 'hand' }, gear: 'Dwarf armour, hand weapons',
      heroics: ['Heroic Strength', 'Heroic Strike'], rules: ['The Herald’s Duty'], flags: { heraldsDuty: 1 },
      opts: [], look
    },
    kings_herald: {
      name: 'Herald', side: 'good', hero: 1, pts: 0, val: 32, base: 25, shieldBase: 1, banner: 1, legacy: 1, groupOnly: 1,
      kw: KW, stats: [5, 4, 4, 4, 7, 1, 1, 6, 6], mwf: [0, 1, 2],
      melee: { type: 'hand' }, gear: 'Dwarf armour, shield, hand weapon, banner',
      heroics: [], rules: ['The Herald’s Duty', 'The Life Guard'], flags: { heraldsDuty: 1, lifeGuard: 1 },
      opts: [], look
    },
    dwarf_captain: {
      name: 'Dwarf Captain', side: 'good', hero: 1, pts: 65, base: 25, shieldBase: 1,
      kw: KW, stats: [5, 5, 4, 4, 8, 2, 2, 5, 5], mwf: [2, 1, 1],
      melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
      heroics: ['Heroic March'], rules: [], flags: {},
      opts: [], look
    },
    /* the Siege Engine: the builder entry is the Siege Veteran (as in js/data-mordor.js). Tabletop Admiral gives him the Iron Hills keyword */
    dwarf_ballista: {
      name: 'Dwarf Siege Veteran', side: 'good', hero: 1, pts: 70, base: 25,
      entry: 'Dwarven Ballista', siege: { engine: 'ballista', unit: 'kd_ballista', crew: [['dwarf_siege_crew', 1]] },
      kw: ['Dwarf', 'Iron Hills', 'Infantry'], stats: [5, 4, 4, 4, 6, 1, 1, 6, 6], mwf: [1, 1, 1],
      melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
      heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 },
      opts: [], look
    },
    kd_ballista: {
      name: 'Dwarven Ballista', side: 'good', pts: 0, base: 40, engineOnly: 1,
      kw: ['Siege Engine', 'Khazad-dûm'], stats: [0, 0, 0, 9, 10, 0, 3, 0, 0], mwf: null,
      melee: { type: 'none', unarmed: 1 }, gear: 'Range 6"-48", Strength 9 (Small Siege Engine)',
      rules: ['Siege Engine (Small)', 'Direct Shot', 'Accurate', 'Piercing Shot'],
      flags: { siegeEngine: 1, immovable: 1 },
      engine: { s: 9, min: 6, max: 48, large: 0, direct: 1, accurate: 1, piercing: 1 },
      missile: 'dwarfballista', opts: [], look: { kind: 'siegeBow', height: 1.2 }
    },
    dwarf_siege_crew: {
      name: 'Dwarf Siege Crew', side: 'good', pts: 0, base: 25, crewOnly: 1,
      kw: KW, stats: [5, 4, 4, 4, 6, 1, 1, 6, 6], mwf: null,
      melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: [], flags: {},
      opts: [], look
    },
    /* hahGear: he keeps his axe, so he chooses in every fight whether to use the two-handed weapon */
    dwarf_warrior: {
      name: 'Dwarf Warrior', side: 'good', pts: 8, base: 25, must: 1,
      kw: KW, stats: [5, 4, 4, 3, 6, 1, 1, 6, 6], mwf: null,
      melee: { type: 'hand' }, gear: 'Dwarf armour, axe',
      heroics: [], rules: [], flags: {},
      opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 }, { id: 'horn', naam: 'War horn', pts: 25, horn: 1 }, { id: 'bow', naam: 'Dwarf bow', pts: 1, missile: 'dwarfbow' },
             { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }, { id: '2h', naam: 'Two-handed weapon', pts: 1, hahGear: 1 }],
      look
    },
    khazad_guard: {
      name: 'Khazad Guard', side: 'good', pts: 12, base: 25,
      kw: [...KW, 'Elite'], stats: [5, 5, 4, 4, 7, 1, 1, 6, 6], mwf: null,
      melee: { type: 'hah' }, gear: 'Heavy Dwarf armour, two-handed weapon, hand weapon',
      heroics: [], rules: ['Bodyguard'], flags: { bodyguard: 1 },
      opts: [{ id: 'hg', naam: 'Hearthguard', pts: 2, burly: 1, withHero: 'durin' }],
      look
    },
    iron_guard: {
      name: 'Iron Guard', side: 'good', pts: 15, base: 25,
      kw: KW, stats: [5, 4, 4, 4, 6, 2, 1, 6, 6], mwf: null,
      melee: { type: 'hand' }, missile: 'tweapon', gear: 'Heavy armour, hand weapons, throwing weapons',
      heroics: [], rules: ['Mountain Dweller'], flags: { mountain: 1 },
      opts: [], look
    },
    dwarf_ranger: {
      name: 'Dwarf Ranger', side: 'good', pts: 8, base: 25, must: 1,
      kw: KW, stats: [5, 4, 3, 3, 5, 1, 1, 6, 6], mwf: null,
      melee: { type: 'hand' }, gear: 'Armour, hand weapon',
      heroics: [], rules: ['Mountain Dweller', 'Mountain Fighters'], flags: { mountain: 1, mountainFighter: 1 },
      opts: [{ id: 'lbow', naam: 'Dwarf longbow', pts: 1, missile: 'dwarflongbow' }, { id: 'tw', naam: 'Throwing weapons', pts: 1, missile: 'tweapon' },
             { id: '2h', naam: 'Two-handed weapon', pts: 1, hahGear: 1 }],
      look
    },
    /* the Vault Warden Team: 25 points for two models, who are separate models in every way once the battle starts */
    vault_warden_team: {
      name: 'Vault Warden Team', side: 'good', pts: 25, base: 25, team: ['iron_shield_bearer', 'foe_spear_wielder'],
      kw: KW, stats: [5, 4, 4, 4, 9, 1, 1, 6, 6], mwf: null,
      melee: { type: 'hand' }, gear: 'An Iron Shield Bearer and a Foe Spear Wielder',
      heroics: [], rules: ['Iron Shield', 'Foe Spear'], flags: {}, opts: [], look
    },
    iron_shield_bearer: {
      name: 'Iron Shield Bearer', side: 'good', pts: 0, val: 14, base: 25, shieldBase: 1, teamOnly: 1,
      kw: KW, stats: [5, 4, 4, 4, 9, 1, 1, 6, 6], mwf: null,
      melee: { type: 'hand' }, gear: 'Heavy armour, Iron Shield, hand weapon',
      heroics: [], rules: ['Iron Shield'], flags: { ironShield: 1 }, opts: [], look
    },
    foe_spear_wielder: {
      name: 'Foe Spear Wielder', side: 'good', pts: 0, val: 11, base: 25, spear: 1, teamOnly: 1,
      kw: KW, stats: [5, 4, 4, 4, 6, 1, 1, 6, 6], mwf: null,
      melee: { type: 'hand' }, gear: 'Heavy armour, Foe Spear',
      heroics: [], rules: ['Foe Spear'], flags: { foeSpear: 1 }, opts: [], look
    }
  });
})();

Object.assign(MISSILES, {
  dwarfbow: { naam: 'Dwarf bow', r: 18, s: 3, bow: 1 },
  dwarflongbow: { naam: 'Dwarf longbow', r: 24, s: 3, bow: 1 },
  dwarfballista: { naam: 'Ballista', r: 48, s: 9, siege: 1 }
});

Object.assign(ARMY, {
  KD: {
    naam: 'Kingdom of Khazad-dûm', side: 'good',
    heroes: { durin: 'legend', mardin: 'valour', dwarf_king: 'valour', kings_champion: 'fortitude', dwarf_captain: 'fortitude', dwarf_shieldbearer: 'fortitude', dwarf_ballista: 'minor' },
    warriors: ['dwarf_warrior', 'khazad_guard', 'iron_guard', 'dwarf_ranger', 'vault_warden_team'],
    regels: [
      ['“The wealth of Moria lay not in gold or jewels, but in Mithril”', 'Friendly models may re-roll To Wound rolls of a natural 1 when making Strikes.'],
      ['Steadfast Warriors', 'Friendly Dwarf Captains, Dwarf Warriors and Dwarf Rangers have Dominant (2).'],
      ['The Stubbornness of Dwarves', 'If the enemy rolls more dice in a Duel Roll (Supporting models included), one friendly Khazad-dûm model may re-roll a single D6, before any other re-roll.'],
      ['Dwarven Mirrors', 'Once both sides have deployed you set down two 40mm mirrors, anywhere but in the enemy deployment zone. Enemies shooting at a friendly model within 6″ of a mirror have -1 To Hit. Orcs, Goblins and Cave Dwellers within 6″ have -1 on Courage Tests. An enemy that did nothing but move this turn and touches a mirror in the End Phase removes it.'],
      ['Khazad Guard', 'Only Durin may lead them, or a Dwarf King who is your General. Hearthguard belong to Durin’s warband.']
    ]
  }
});
Object.assign(OPEN_LISTS, { kingdom_of_khazad_dum: 'KD' });

Object.assign(RULE_TEXT, {
  'Leader (Khazad Guard)': ['This Hero may lead Khazad Guard in his warband.', 1],
  'Durin’s Axe': ['A master-forged two-handed weapon: +1 To Wound without the -1 on his Duel Roll. Durin may also re-roll a single D6 of his Duel Roll.', 1],
  'The Ring of Durin': ['Once per game, after the roll for Priority, Durin may re-roll the Priority roll of his side.', 1],
  'The Crown of Kings': ['Each time Durin suffers a Wound he rolls a D6: on a natural 6 the Wound is prevented.', 1],
  'The Horn of Zirakzigil': ['A war horn that also gives Durin Terror.', 1],
  'Sworn Protector (Durin)': ['While Durin is alive and on the battlefield, this model passes every Courage Test.', 1],
  'Durin’s Protector': ['If Durin is in a fight within 6″ of him, and not in the same one, Mardin may declare a free Heroic Combat. If it succeeds he must move to join Durin’s fight, or as close to him as he can.', 1],
  'In Defence of the King (Shieldbearer)': ['If a friendly Dwarf General is in a fight within 6″, and not in the same one, this model may declare a free Heroic Combat. If it succeeds he must move to join the General’s fight, or as close to him as he can.', 1],
  'Torozul': ['A Foe Spear with Trollbane (D3 Wounds against Trolls) that gives Mardin +1 To Wound with Strikes against Monsters.', 1],
  'The Herald’s Duty': ['+1 Defence for each other friendly model of the same King’s Champion Group that touches this one.', 1],
  'The Life Guard': ['If the King’s Champion of his group is Wounded while this Herald touches him, the Herald may spend his own Fate points for him.', 1],
  'Mountain Fighters': ['+1 To Wound with Strikes against a model within Difficult Terrain.', 1],
  'Iron Shield': ['A shield that gives +3 Defence (counted in the profile). Its bearer has -1 on his Duel Roll unless a model with a Foe Spear Supports him.', 1],
  'Foe Spear': ['A spear. When it Supports a model with an Iron Shield, +1 To Wound with Strikes against Monsters.', 1]
});
