/* War Table – Azog's Hunters (AH). Profiles, points, tiers and rules from Tabletop Admiral (game data 2026.12.31), compared unit by unit.
   Azog and Bolg are in data-gundabad.js, the Fell Warg in data-assault-on-lothlorien.js.
   In js/game: Morgul Arrows (06, woundRoll; 12, morgulArrows), Relentless Hunters (02, flag; 05, atHome), The Pale Orc's Demands (06, courageBonus),
   Savage Hunters and Hunt Master (02, S; 05), Lethal Aim (06, askMight), The Price of Failure (12, openCombat), Hero Mounts (02, mountPts). */
Object.assign(MOUNTS, {
  // a Hero Mount: rider and Mount spend each other's Might, Will and Fate (Rules Manual, Hero Mounts). Fearless and Pack Master only count once it stands on its own (UNITS.white_warg)
  whiteWarg: { naam: 'The White Warg', mv: 10, f: 5, s: 5, d: 5, a: 2, w: 2, c: 6, base: 50, height: 2.2, look: 'warg', mwf: [2, 1, 1], unit: 'white_warg', flags: { fellSight: 1, terror: 1 } }
});
UNITS.azog.opts.find(o => o.id === 'harm').onlyIn = ['GUN'];
UNITS.azog.opts.find(o => o.id === 'flail').onlyIn = ['GUN'];
UNITS.azog.opts.push({ id: 'whitewarg', naam: 'The White Warg', pts: 50, mount: 'whiteWarg', onlyIn: ['AH'] });
Object.assign(UNITS, {
  white_warg: {
    name: 'The White Warg', side: 'evil', hero: 1, unique: 1, pts: 50, base: 50, tier: 'independent',
    kw: ['Warg', 'Gundabad', 'Infantry'], stats: [10, 5, 6, 5, 5, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Claws and teeth (hand weapons)',
    heroics: [], rules: ['Fearless', 'Fell Sight', 'Terror', 'Pack Master'], flags: { fearless: 1, fellSight: 1, terror: 1, packlord: 1 },
    opts: [], look: { kind: 'wildWarg', height: 1.5 }
  },
  yazneg: {
    name: 'Yazneg, Hunter Orc Captain', side: 'evil', hero: 1, unique: 1, pts: 55, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 5, 5, 4, 5, 2, 2, 6, 6], mwf: [3, 1, 1],
    melee: { type: '2h' }, gear: 'Armour, two-handed weapon',
    heroics: ['Heroic Strike'], rules: ['Expert Rider', 'The Price of Failure'], flags: { expertRider: 1, priceFailure: 1 },
    opts: [{ id: 'fellwarg', naam: 'Fell Warg and lance', pts: 25, mount: 'fellwarg', lance: 1 }],
    look: { kind: 'orc', style: 'captain', height: 1.3 }
  },
  narzug: {
    name: 'Narzug, Hunter Orc Captain', side: 'evil', hero: 1, unique: 1, pts: 55, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 4, 3, 4, 4, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, missile: 'orcbow', gear: 'Light armour, hand weapon, Orc bow',
    heroics: ['Heroic Accuracy'], rules: ['Expert Shot', 'Poisoned Attacks (Orc Bow)', 'Lethal Aim (Narzug)'], flags: { expertShot: 1, poisoned: 'bow', lethalAim: 1 },
    opts: [], look: { kind: 'orc', style: 'captain', height: 1.25 }
  },
  fimbul: {
    name: 'Fimbul, Hunter Orc Captain', side: 'evil', hero: 1, unique: 1, pts: 50, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 4, 5, 4, 5, 2, 2, 6, 7], mwf: [2, 2, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Strength'], rules: ['Expert Rider', 'Hunt Master'], flags: { expertRider: 1, huntMaster: 1 },
    opts: [{ id: 'fellwarg', naam: 'Fell Warg', pts: 20, mount: 'fellwarg' }],
    look: { kind: 'orc', style: 'captain', height: 1.3 }
  },
  hunter_orc_captain: {
    name: 'Hunter Orc Captain', side: 'evil', hero: 1, pts: 45, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 4, 4, 4, 5, 2, 2, 7, 7], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic March'], rules: ['Savage Hunters'], flags: { savageHunters: 1 },
    opts: [{ id: 'fellwarg', naam: 'Fell Warg', pts: 20, mount: 'fellwarg' }, { id: 'bow', naam: 'Orc Bow', pts: 5, missile: 'orcbow' }, { id: '2h', naam: 'Two-handed weapon', pts: 5, twoH: 1 }],
    look: { kind: 'orc', style: 'captain', height: 1.3 }
  },
  hunter_orc_warrior: {
    name: 'Hunter Orc Warrior', side: 'evil', pts: 8, base: 25,
    kw: ['Orc', 'Gundabad', 'Infantry'], stats: [6, 3, 4, 4, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon',
    heroics: [], rules: ['Savage Hunters'], flags: { savageHunters: 1 },
    opts: [{ id: 'bow', naam: 'Orc bow', pts: 1, missile: 'orcbow' }, { id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'orc', style: 'orcWarrior', height: 1.2 }
  },
  hunter_orc_warg_rider: {
    name: 'Hunter Orc Warg Rider', side: 'evil', pts: 15, base: 25, cavalry: 'fellwarg',
    kw: ['Orc', 'Gundabad', 'Cavalry'], stats: [6, 3, 4, 4, 4, 1, 1, 8, 8], mwf: null,
    melee: { type: 'hand' }, gear: 'Hand weapon, Fell Warg',
    heroics: [], rules: ['Savage Hunters'], flags: { savageHunters: 1 },
    opts: [{ id: 'bow', naam: 'Orc bow', pts: 1, missile: 'orcbow' }, { id: '2h', naam: 'Two-handed weapon', pts: 1, twoH: 1 }],
    look: { kind: 'orc', style: 'rider', height: 1.15 }
  }
});
Object.assign(RULE_TEXT, {
  'Fell Sight': ['It may Charge an enemy it cannot see, also one with Stalk Unseen. A rider on a Mount with this rule may do so too.', 1],
  'Pack Master': ['Once the White Warg fights without Azog, only friendly Warg models gain from its Heroic Actions and its Stand Fast!', 1],
  'The Price of Failure': ['At the start of a Combat within 3" of Azog, Yazneg may declare this before the Duel Roll: he re-rolls any of his Duel dice, but if he then loses the Duel he suffers a Wound.', 1],
  'Poisoned Attacks (Orc Bow)': ['This model re-rolls To Wound rolls of a natural 1 with its Orc bow.', 1],
  'Lethal Aim (Narzug)': ['Each turn Narzug has a free Might Point, only for the To Hit roll, the To Wound roll or the In The Way Test of a shot.', 1],
  'Hunt Master': ['While mounted, Fimbul is not slowed by Difficult Terrain and keeps his Charge bonuses in it, and he has +1 Fight on a turn he Charges.', 1],
  'Savage Hunters': ['+1 Attack on a turn it Charges.', 1]
});
Object.assign(OPEN_LISTS, { azog_s_hunters: 'AH' });
Object.assign(ARMY, {
  AH: {
    naam: 'Azog’s Hunters', side: 'evil',
    heroes: { azog: 'legend', bolg: 'valour', yazneg: 'fortitude', narzug: 'fortitude', fimbul: 'fortitude', hunter_orc_captain: 'fortitude' },
    warriors: ['hunter_orc_warrior', 'hunter_orc_warg_rider', 'fell_warg'],
    regels: [
      ['Morgul Arrows', 'An enemy that suffers a Wound from a friendly shooting attack rolls a D6 in the End Phase of that turn and of every later turn: on a 1 it suffers another Wound.'],
      ['“They Strike in the wee small hours when everyone’s asleep”', 'Up to half of the Warriors may carry bows.'],
      ['Relentless Hunters', 'Friendly models are Woodland Creatures and Mountain Dwellers.'],
      ['The Pale Orc’s Demands', 'Orc Warriors within 6" of a friendly Hero have +1 on Courage Tests to Charge a model with Terror.']
    ]
  }
});
