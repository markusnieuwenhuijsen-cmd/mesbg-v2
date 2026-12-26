/* War Table – Thorin, King Under the Mountain, and the twelve Champions of Erebor, shared by the lists Erebor Reclaimed, Army of Erebor, Defenders of Erebor,
   Reclamation of Moria, The Battle of Five Armies and Assault on Ravenhill. Profiles, points, options and rules from Tabletop Admiral (game data 2026.12.23).
   They are not the Dwarves of Thorin's Company (data-thorins-company.js, loaded before this file): their profiles differ, and their rules help Erebor Heroes.
   A list opens a unit by naming it in its own ARMY entry. `familyTies: 1` in that entry switches Family Ties on. */
const champion = (name, pts, stats, mwf, heroics, more) => Object.assign({
  name: name + ' the Dwarf, Champion of Erebor', side: 'good', hero: 1, unique: 1, pts, base: 25, kw: ['Dwarf', 'Erebor', 'Infantry', 'Unique'], stats, mwf,
  melee: { type: 'hand' }, heroics, opts: [], look: { kind: 'dwarf', height: 1.02 }
}, more, {
  rules: [...(more.rules || []), 'Sworn Protector (Thorin)'], flags: Object.assign({ sworn: 'thorin_king' }, more.flags)
});
/* a flag that is a word names the Heroes the rule is for (circleOf in js/game/04-army-specials.js) */
Object.assign(UNITS, {
  thorin_king: {
    name: 'Thorin Oakenshield, King Under the Mountain', side: 'good', hero: 1, unique: 1, pts: 130, base: 25,
    kw: ['Dwarf', 'Erebor', 'Infantry', 'Unique'], stats: [5, 7, 4, 4, 8, 3, 3, 4, 5], mwf: [3, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy Dwarf armour, hand weapon',
    heroics: ['Heroic Challenge', 'Heroic March', 'Heroic Strength', 'Heroic Strike'],
    rules: ['Fearless', 'Hatred (Gundabad)', 'Du Bekar', 'Ancestral Fury'], flags: { fearless: 1, hatred: 'Gundabad', duBekar: 1, ancestralFury: 1 },
    opts: [{ id: 'orcrist', naam: 'Orcrist', pts: 10, orcrist: 1, onlyIn: ['ER', 'BFA'] }], look: { kind: 'dwarf', height: 1.05 }
  },
  balin_ch: champion('Balin', 60, [5, 4, 4, 4, 8, 2, 2, 4, 4], [1, 3, 2], ['Heroic Defence', 'Heroic Resolve'], {
    melee: { type: '2h' }, gear: 'Heavy Dwarf armour, two-handed weapon', rules: ['Longbeard'], flags: { longbeard: 1 } }),
  dwalin_ch: champion('Dwalin', 110, [5, 6, 4, 5, 8, 2, 2, 4, 5], [3, 2, 2], ['Heroic Strength', 'Heroic Strike'], {
    melee: { type: 'hah' }, grasper: 1, gear: 'Heavy Dwarf armour, Grasper & Keeper, two-handed weapon',
    rules: ['Burly', 'Fearless', 'Weapon Master', 'Grasper & Keeper', 'The King’s Axemen'], flags: { burly: 1, fearless: 1, weaponMaster: 1, kingsAxemen: 'thorin_king' } }),
  fili_ch: champion('Fili', 70, [5, 5, 3, 4, 8, 2, 2, 5, 6], [3, 2, 1], ['Heroic Strength', 'Heroic Strike'], {
    gear: 'Heavy Dwarf armour, hand weapon', rules: ['Combat Synergy'], flags: { synergy: 'kili_ch' } }),
  kili_ch: champion('Kili', 70, [5, 5, 3, 4, 8, 2, 2, 5, 6], [3, 2, 1], ['Heroic Challenge', 'Heroic Strike'], {
    gear: 'Heavy Dwarf armour, hand weapon', rules: ['Combat Synergy'], flags: { synergy: 'fili_ch' } }),
  bifur_ch: champion('Bifur', 65, [5, 5, 3, 4, 8, 2, 2, 5, 7], [1, 2, 2], ['Heroic Strength'], {
    melee: { type: '2h' }, missile: 'stones2', gear: 'Heavy Dwarf armour, two-handed weapon', rules: ['Throw Stones (8", S2)', 'Embedded Axe'], flags: { embeddedAxe: 1 } }),
  bofur_ch: champion('Bofur', 65, [5, 5, 4, 4, 8, 2, 2, 5, 6], [2, 1, 2], ['Heroic Resolve'], {
    melee: { type: '2h' }, missile: 'tweapon', gear: 'Heavy Dwarf armour, two-handed weapon, throwing weapons', rules: ['Steadfast'], flags: { steadfast: 'Erebor' },
    opts: [{ id: 'brute', naam: 'Troll Brute', pts: 100, warBeast: 'bofur_brute', onlyIn: ['ER', 'DE', 'BFA'] }] }),
  bombur_ch: champion('Bombur', 60, [5, 4, 4, 4, 7, 2, 3, 6, 6], [1, 3, 2], ['Heroic Defence'], {
    melee: { type: 'hah' }, gear: 'Heavy Dwarf armour, flail (a hand-and-a-half weapon)', rules: ['Dominant (2)', 'Lumbering', 'Raising Spirits', 'Flail'],
    flags: { lumbering: 1, raisingSpirits: 'Erebor', sweep: 1 }, look: { kind: 'dwarf', height: 1.02, broad: 1 } }),
  ori_ch: champion('Ori', 50, [5, 4, 3, 3, 7, 2, 2, 6, 6], [2, 2, 2], ['Heroic Defence'], {
    melee: { type: '2h' }, missile: 'tweapon', gear: 'Heavy Dwarf armour, two-handed weapon, throwing weapons',
    rules: ['Chronicler', 'Protect the Young'], flags: { chronicler: 'Erebor', protectYoung: 'Erebor' } }),
  nori_ch: champion('Nori', 75, [5, 5, 4, 4, 9, 3, 2, 5, 5], [2, 2, 2], ['Heroic Strike'], {
    shieldBase: 1, missile: 'tweapon', gear: 'Heavy Dwarf armour, hand weapon, shield, throwing weapons',
    rules: ['Weapon Master', '“Just a couple of keepsakes”'], flags: { weaponMaster: 1, keepsakes: 1 } }),
  dori_ch: champion('Dori', 75, [5, 5, 4, 4, 8, 2, 2, 5, 5], [2, 2, 2], ['Heroic Resolve', 'Heroic Strength'], {
    melee: { type: '2h' }, gear: 'Heavy Dwarf armour, two-handed weapon', rules: ['A Good Sort'], flags: { goodSort: 1 } }),
  oin_ch: champion('Oin', 60, [5, 4, 4, 4, 8, 2, 2, 4, 6], [1, 5, 1], ['Heroic Defence'], {
    shieldBase: 1, gear: 'Heavy Dwarf armour, shield, hand weapon, Hearing Trumpet', rules: ['Healing Herbs', 'Reading the Portents', 'Hearing Trumpet'],
    flags: { healingHerbs: 'Erebor', portents: 'Erebor', hearingTrumpet: 1 } }),
  gloin_ch: champion('Gloin', 100, [5, 6, 4, 4, 8, 3, 2, 4, 5], [3, 2, 3], ['Heroic Strength', 'Heroic Strike'], {
    melee: { type: '2h' }, gear: 'Heavy Dwarf armour, two-handed weapon', rules: ['Axe Mastery'], flags: { axeMastery: 1 } }),
  /* the Troll Brute that Bofur rides: the War Beast of Gundabad (data-gundabad.js) with Bofur as its Commander. Its keywords stay those of Tabletop Admiral */
  bofur_brute: Object.assign({}, UNITS.gund_brute, { name: 'Bofur’s Troll Brute', side: 'good', val: 100 })
});
/* Family Ties: the same families, as Champions */
for (const f of FAMILIES) f.push(...f.map(id => id + '_ch'));
Object.assign(RULE_TEXT, {
  'Sworn Protector (Thorin)': ['While Thorin Oakenshield is alive and on the battlefield, this model passes every Courage Test.', 1],
  'Du Bekar': ['Friendly Dwarves treat Thorin as a banner (3″).', 1],
  'Ancestral Fury': ['On a turn in which he Charged on foot, Thorin may declare a Heroic Combat for free in the Fight Phase.', 1],
  'The King’s Axemen': ['At the beginning of a Combat, within 3″ of Thorin, Dwalin may choose this: if he wins the Duel he has +1 Strength for his Strikes; if he loses it, his Defence is D3 lower until the end of the Combat.', 1],
  'Protect the Young': ['Other friendly Erebor Heroes within 6″ of Ori do not suffer the -1 on their Duel Roll for a two-handed weapon.', 1],
  'Flail': ['A hand-and-a-half weapon. If he wins the Duel he may make a single Strike against each enemy model that was in the Combat, instead of his normal Strikes.', 1],
  // the rules that a Dwarf of Thorin's Company and a Champion of Erebor both have
  'Steadfast': ['When a friendly Hero of his own people (Thorin’s Company, or Erebor for a Champion of Erebor) within 3″ of Bofur is affected by an enemy Magical Power or special rule he rolls a D6: on a 3+ he ignores it. Resist Tests come first.', 1],
  'Raising Spirits': ['Once per turn, during his Activation: a friendly Hero of his own people (Thorin’s Company, or Erebor for a Champion of Erebor) within 3″ regains a Will Point on a 4+.', 1],
  'Chronicler': ['When a friendly Hero of his own people (Thorin’s Company, or Erebor for a Champion of Erebor) within 6″ and sight of Ori slays an enemy Hero or Monster, he regains a point of Might, Will or Fate. If his stores are full, another such Hero within 6″ and sight of Ori regains it.', 1],
  'Healing Herbs': ['Once per turn, during his Activation: a friendly Hero of his own people (Thorin’s Company, or Erebor for a Champion of Erebor) in base contact regains a Wound on a 4+.', 1],
  'Reading the Portents': ['In the Fight Phase Oin may spend a Will Point: a friendly Hero of his own people (Thorin’s Company, or Erebor for a Champion of Erebor) within 6″ re-rolls one dice of his Duel Roll. He may do this as often as he has Will.', 1]
});
