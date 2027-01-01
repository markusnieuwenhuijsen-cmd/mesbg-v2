/* War Table – the Hill Tribes of the days of Helm Hammerhand: Usurpers of Edoras (UE) and Besiegers of the Hornburg (BH).
   Lists, profiles, points, Heroic tiers and rules from Tabletop Admiral (game data 2026.12.28), compared unit by unit.
   Crebain are in data.js, the War Mûmak and the Haradrim Warriors in data-harad.js.
   In js/game: Whipped into a frenzy, Loot the Bodies and Tasty Fingers (06, wound), Claim the Throne (06, kill; 12, bannerFor), the To Wound bonuses (06, hillMod),
   Dunlending Commander (07), Wulf's Revenge (07, 09), Call ‘the Beast’ (04, callBeast), The Usurper King (06 and 12), Fight bonuses and Horned Charge (02, S),
   the quarrel of Dunland and Mordor (04, mistrust). Who may lead whom is unitLegal in js/builder.js. */
Object.assign(OPEN_LISTS, { usurpers_of_edoras: 'UE', besiegers_of_the_hornburg: 'BH' });
Object.assign(UNITS, {
  freca: {
    name: 'Freca, Lord of the West March', side: 'evil', hero: 1, unique: 1, pts: 80, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 6], mwf: [3, 2, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: ['Heroic Challenge', 'Heroic Strength'], rules: ['Hatred (Rohan)', 'Dunlending Heritage', 'Claim the Throne'], flags: { hatred: 'Rohan', heritage: 1, claimThrone: 1 },
    opts: [], look: { kind: 'man', style: 'dunlandChief', height: 1.34 }
  },
  wulf: {
    name: 'Wulf, High Lord of the Hill Tribes', side: 'evil', hero: 1, unique: 1, pts: 110, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 6, 3, 4, 5, 3, 3, 5, 5], mwf: [3, 3, 2],
    melee: { type: 'hand' }, gear: 'Armour, hand weapons',
    heroics: ['Heroic Challenge', 'Heroic Strength', 'Heroic Strike'], rules: ['General Hunter', 'Hatred (Rohan)', 'The Usurper King'], flags: { generalHunter: 1, hatred: 'Rohan', usurperKing: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }],
    look: { kind: 'man', style: 'dunlandChief', height: 1.34 }
  },
  targg: {
    name: 'General Targg', side: 'evil', hero: 1, unique: 1, pts: 80, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 5, 4, 4, 5, 2, 2, 6, 4], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Defence', 'Heroic March'], rules: ['Hatred (Rohan)', 'Master of Battle (4+)', 'Dunlending Commander'], flags: { hatred: 'Rohan', masterBattle: 4, dunCommander: 1 },
    opts: [{ id: 'horse', naam: 'Horse', pts: 20, mount: 'horse' }],
    look: { kind: 'man', style: 'dunlandChief', height: 1.34 }
  },
  thorne: {
    name: 'Lord Thorne of the Wold', side: 'evil', hero: 1, unique: 1, pts: 70, base: 25,
    kw: ['Man', 'Rohan', 'Infantry'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 6], mwf: [2, 2, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon',
    heroics: ['Heroic Challenge'], rules: ['Hatred (Rohan)', 'Traitor of Rohan', 'Edoras Shall Fall'], flags: { hatred: 'Rohan', edorasFall: 1 },
    opts: [], look: { kind: 'man', style: 'rohanCaptain', height: 1.34 }
  },
  hill_chieftain: {
    name: 'Hill Tribes Chieftain', side: 'evil', hero: 1, pts: 40, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 4, 4, 4, 4, 2, 2, 6, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: ['Heroic March'], rules: ['Hatred (Rohan)'], flags: { hatred: 'Rohan' },
    opts: [{ id: 'ls', naam: 'Light shield', pts: 5, lightShield: 1 }, { id: '2h', naam: 'Two-handed weapon', pts: 5, twoH: 1 }],
    look: { kind: 'man', style: 'dunlandChief', height: 1.32 }
  },
  hill_tribesman: {
    name: 'Hill Tribesman', side: 'evil', pts: 5, base: 25,
    kw: ['Man', 'Dunland', 'Infantry'], stats: [6, 3, 4, 3, 3, 1, 1, 7, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: [], rules: ['Hatred (Rohan)'], flags: { hatred: 'Rohan' },
    opts: UNITS.wildman.opts.map(o => Object.assign({}, o, o.id === '2h' ? { naam: 'Two-handed weapon' } : {})),
    look: { kind: 'man', style: 'dunland', height: 1.3, banner: 'hillTribes' }
  },
  rohirrim_traitor: {
    name: 'Rohirrim Traitor', side: 'evil', pts: 6, base: 25,
    kw: ['Man', 'Rohan', 'Infantry'], stats: [6, 3, 4, 3, 4, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: [], rules: ['Hatred (Rohan)', 'Spear Mastery'], flags: { hatred: 'Rohan', spearMastery: 1 },
    opts: UNITS.w_rohan.opts.map(o => Object.assign({}, o)),
    look: { kind: 'man', style: 'rohan', height: 1.3 }
  },
  /* Shank is the builder entry; Wrot and the Snow Troll come with him, and nobody else joins their Warband (noFol) */
  shank: {
    name: 'Shank', side: 'evil', hero: 1, unique: 1, pts: 150, base: 25, entry: 'Shank & Wrot, Orc Scavengers', group: ['wrot', 'snow_troll'], noFol: 1,
    kw: ['Orc', 'Mordor', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 7, 7], mwf: [2, 3, 1],
    melee: { type: 'hah' }, gear: 'Armour, Orcish halberd (a hand-and-a-half weapon)',
    heroics: ['Heroic Strike'], rules: ['Loot the Bodies', 'Call ‘the Beast’'], flags: { loot: 1, callBeast: 1 },
    opts: [], look: { kind: 'orc', style: 'captain', height: 1.2 }
  },
  wrot: {
    name: 'Wrot', side: 'evil', hero: 1, unique: 1, pts: 0, base: 25,
    kw: ['Orc', 'Mordor', 'Infantry'], stats: [6, 4, 5, 4, 5, 3, 2, 6, 9], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Strength'], rules: ['Loot the Bodies', 'Tasty Fingers'], flags: { loot: 1, tastyFingers: 1 },
    opts: [], look: { kind: 'orc', style: 'captain', height: 1.15 }
  },
  snow_troll: {
    name: 'Snow Troll', side: 'evil', pts: 0, base: 50,
    kw: ['Troll', 'Mordor', 'Infantry', 'Monster'], stats: [6, 6, 4, 6, 7, 3, 3, 5, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Claws (hand weapons)',
    heroics: [], rules: ['Dominant (3)', 'Mountain Dweller', 'Terror', 'Horned Charge'],
    flags: { monster: 1, terror: 1, mountain: 1, hornedCharge: 1 },
    opts: [], look: { kind: 'troll', style: 'cave', height: 2.2 }
  }
});
/* Usurpers of Edoras does not offer these upgrades */
for (const [uid, ids] of [['war_mumak', ['gnarled', 'mahud']], ['harad_warrior', ['banner', 'horn']]]) for (const o of UNITS[uid].opts) if (ids.includes(o.id)) o.notIn = (o.notIn || []).concat('UE');
Object.assign(ARMY, {
  UE: {
    naam: 'Usurpers of Edoras', side: 'evil',
    heroes: { freca: 'valour', wulf: 'valour', targg: 'fortitude', thorne: 'fortitude', hill_chieftain: 'fortitude', war_mumak: 'minor' },
    warriors: ['hill_tribesman', 'crebain', 'rohirrim_traitor', 'harad_warrior'],
    regels: [
      ['Whipped into a frenzy', 'Whenever a friendly Hill Tribesman or Hill Tribes Chieftain suffers a Wound, roll a D6: on a natural 6 it is ignored.'],
      ['Barbarous Killers', 'Friendly Dunland models have +1 To Wound when making Strikes against enemy Hero models.'],
      ['Composition', 'If the army includes Freca, he must be the General, and it cannot include a War Mûmak of Harad. Rohirrim Traitors only join the Warband of Lord Thorne, and nobody else does. Haradrim Warriors only serve as the crew of a War Mûmak.']
    ]
  },
  BH: {
    naam: 'Besiegers of the Hornburg', side: 'evil',
    heroes: { wulf: 'legend', targg: 'fortitude', hill_chieftain: 'fortitude', shank: 'minor' },
    warriors: ['hill_tribesman', 'crebain'],
    regels: [
      ['Wulf’s Revenge', 'Whenever Wulf Moves he must Charge an enemy if possible. Once per game he may declare a Heroic Challenge for free, which must target the enemy General, even if the General has a lower Heroic Tier.'],
      ['The Promise of Wealth', 'Friendly Dunland Warrior models within range of an Objective Marker have +1 To Wound when making Strikes.'],
      ['Shank & Wrot', 'Friendly Mordor models do not benefit from the Heroic Actions or Stand Fast! of friendly Dunland models, and the other way round.'],
      ['Composition', 'Wulf must be included and is always the General. Shank & Wrot bring their Snow Troll and lead nobody else.']
    ]
  }
});
Object.assign(RULE_TEXT, {
  'Dunlending Heritage': ['Friendly Dunland Warrior models within 6" have +1 Fight.', 1],
  'Claim the Throne': ['If the enemy General is removed as a casualty while within 6" of Freca, friendly Dunland models treat Freca as a banner with a range of 6" for the rest of the battle.', 1],
  'The Usurper King': ['While Engaged with an enemy Hero he may re-roll one dice of his Duel Roll, and he re-rolls natural 1s To Wound when making Strikes against an enemy Hero.', 1],
  'Master of Battle (4+)': ['When an enemy Hero within 6" declares a Heroic Action, roll a D6: on a 4+ he may declare one of the same kind for free, even without Might or the action on his profile.', 1],
  'Dunlending Commander': ['While he is on the battlefield: if you win the roll for Priority and give it to your opponent, friendly Dunland Warrior models within 6" re-roll To Wound rolls of 1 when making Strikes until the end of the turn.', 1],
  'Traitor of Rohan': ['Only Rohirrim Traitors may join his Warband.', 1],
  'Edoras Shall Fall': ['In the Fight Phase friendly Rohirrim Traitors within 6" have +1 Fight.', 1],
  'Loot the Bodies': ['Whenever he slays a model in Combat, roll a D6: on a natural 6 he finds a trinket. If Shank or Wrot is alive at the end of the battle, each trinket is worth 1 Victory Point, 5 at most.', 1],
  'Call ‘the Beast’': ['At the start of his Activation he may spend a Will Point if the Snow Troll is within 6" and not Engaged: this turn it must Charge if possible, is Fearless and re-rolls failed To Wound rolls in Strikes.', 1],
  'Tasty Fingers': ['Whenever he slays an enemy in Combat, roll a D6: on a 4+ he regains a Wound or a Fate Point lost earlier.', 1],
  'Horned Charge': ['On a turn in which it Charges it has +1 Attack and +1 Fight.', 1]
});
