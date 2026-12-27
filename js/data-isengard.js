/* War Table – the armoured Uruk-hai of Isengard, shared by Muster of Isengard and Assault Upon Helm's Deep: Captain, Warrior and Berserker.
   Profiles, points and wargear from Tabletop Admiral (game data 2026.12.23). Only units: the lists have files of their own.
   Berserker Blade: the flag berserkerBlade (js/game/12-fighting.js, sweeps). The 66% Break Point of both lists is breakAt in the ARMY entry (js/game/07-turn-sequence.js). */
Object.assign(UNITS, {
  uruk_captain: {
    name: 'Uruk-hai Captain', side: 'evil', hero: 1, pts: 65, base: 25, shieldBase: 1,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 5, 4, 5, 7, 2, 2, 6, 6], mwf: [2, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon',
    heroics: ['Heroic March'], rules: ['Shieldwall'], flags: { shieldwall: 1 },
    opts: [], look: { kind: 'uruk', style: 'captain', height: 1.35 }
  },
  uruk_warrior: {
    name: 'Uruk-hai Warrior', side: 'evil', pts: 9, base: 25, must: 1,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 4, 4, 4, 5, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['Shieldwall'], flags: { shieldwall: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 },
           { id: 'xbow', naam: 'Crossbow', pts: 2, missile: 'crossbow' },
           { id: 'pike', naam: 'Pike', pts: 1, pike: 1 },
           { id: 'sh', naam: 'Shield', pts: 1, shield: 1 }],
    look: { kind: 'uruk', style: 'scout', height: 1.32 }
  },
  uruk_berserker: {
    name: 'Uruk-hai Berserker', side: 'evil', pts: 15, base: 25,
    kw: ['Uruk-hai', 'Isengard', 'Infantry'], stats: [6, 5, 4, 4, 5, 2, 1, 3, 8], mwf: null,
    melee: { type: 'hah' }, gear: 'Light armour, Berserker Blade', rules: ['Oblivious to Pain', 'Berserker Blade'], flags: { oblivious: 1, berserkerBlade: 1 },
    opts: [], look: { kind: 'uruk', style: 'feral', height: 1.32 }
  }
});
Object.assign(RULE_TEXT, {
  'Berserker Blade': ['A hand-and-a-half weapon. If he wins the Combat while using it as a two-handed weapon, he may make a single Strike against every enemy model he was Engaged in Combat with, instead of his normal Strikes.', 1]
});
