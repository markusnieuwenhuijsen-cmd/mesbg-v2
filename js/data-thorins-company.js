/* War Table – Thorin's Company (army list). Units, options and army rules from Tabletop Admiral (faction "Thorin's Company").
   Gwaihir and the Great Eagle are the units of Men of the West; Gandalf and Radagast have the profile of the Gandalf the Grey and the Radagast that are
   in the game already, with the keyword of this army. The "Champions of Erebor" of other lists are other profiles. */
Object.assign(MISSILES, {
  dwarfbow: { naam: 'Dwarf bow',    r: 18, s: 3, bow: 1 },
  stones2:  { naam: 'Throw Stones', r: 8,  s: 2, stones: 1 },
  sling:    { naam: 'Sling',        r: 12, s: 1, sling: 1 }   // Rules Manual p.108: two shots if he did not Move
});
/* a Dwarf of the Company */
const companyDwarf = (name, pts, stats, mwf, heroics, more) => Object.assign({
  name, side: 'good', hero: 1, unique: 1, pts, base: 25, kw: ['Dwarf', 'Thorin’s Company', 'Infantry', 'Unique'], stats, mwf,
  melee: { type: 'hand' }, heroics, rules: [], flags: {}, opts: [], look: { kind: 'dwarf', height: 1.02 }
}, more);
Object.assign(UNITS, {
  thorin: companyDwarf('Thorin Oakenshield', 100, [5, 6, 4, 4, 7, 3, 3, 4, 5], [3, 3, 3],
    ['Heroic Defence', 'Heroic March', 'Heroic Strength', 'Heroic Strike'], {
      gear: 'Heavy armour, hand weapon', rules: ['“Loyalty, honour, a willing heart”'],
      flags: { willingHeart: 1, standFastKw: 'Thorin’s Company' },
      opts: [{ id: 'orcrist', naam: 'Orcrist', pts: 10, orcrist: 1 }, { id: 'oak', naam: 'The Oakenshield', pts: 5, shield: 1, oakenshield: 1 }] }),
  balin: companyDwarf('Balin the Dwarf', 40, [5, 4, 4, 4, 5, 1, 2, 4, 4], [1, 3, 2], ['Heroic Defence', 'Heroic Resolve'], {
    melee: { type: 'hah' }, gear: 'Armour, hand-and-a-half weapon', rules: ['Longbeard'], flags: { longbeard: 1 } }),
  dwalin: companyDwarf('Dwalin the Dwarf', 95, [5, 6, 4, 5, 6, 2, 2, 4, 5], [2, 2, 2], ['Heroic Strength', 'Heroic Strike'], {
    melee: { type: 'hah' }, grasper: 1, gear: 'Armour, Grasper & Keeper, two-handed weapon', rules: ['Burly', 'Fearless', 'Weapon Master', 'Grasper & Keeper'], flags: { burly: 1, fearless: 1, weaponMaster: 1 } }),
  fili: companyDwarf('Fili the Dwarf', 50, [5, 5, 3, 4, 5, 2, 2, 5, 6], [2, 1, 2], ['Heroic Strength', 'Heroic Strike'], {
    missile: 'tweapon', gear: 'Light armour, hand weapons, throwing weapons', rules: ['Combat Synergy'], flags: { synergy: 'kili' } }),
  kili: companyDwarf('Kili the Dwarf', 50, [5, 5, 3, 4, 5, 2, 2, 5, 6], [2, 1, 2], ['Heroic Accuracy', 'Heroic Strike'], {
    missile: 'dwarfbow', gear: 'Light armour, hand weapon, Dwarf bow', rules: ['Combat Synergy'], flags: { synergy: 'fili' } }),
  bifur: companyDwarf('Bifur the Dwarf', 45, [5, 4, 3, 4, 5, 2, 2, 5, 7], [1, 1, 2], ['Heroic Strength'], {
    melee: { type: 'hah' }, spear: 1, missile: 'stones2', gear: 'Light armour, hand weapon, Boar Spear (a spear or a two-handed weapon)',
    rules: ['Throw Stones (8", S2)', 'Embedded Axe'], flags: { embeddedAxe: 1 } }),
  bofur: companyDwarf('Bofur the Dwarf', 45, [5, 4, 4, 4, 5, 2, 2, 5, 6], [2, 1, 2], ['Heroic Resolve'], {
    melee: { type: '2h', mattock: 1 }, gear: 'Light armour, mattock', rules: ['Steadfast', 'Mattock'], flags: { steadfast: 1 } }),
  bombur: companyDwarf('Bombur the Dwarf', 45, [5, 4, 4, 4, 4, 2, 3, 6, 6], [1, 3, 2], ['Heroic Defence'], {
    gear: 'Cleaver (hand weapon)', rules: ['Dominant (2)', 'Lumbering', 'Raising Spirits'], flags: { lumbering: 1, raisingSpirits: 1 }, look: { kind: 'dwarf', height: 1.02, broad: 1 } }),
  ori: companyDwarf('Ori the Dwarf', 40, [5, 3, 3, 3, 4, 1, 2, 6, 6], [1, 2, 2], ['Heroic Accuracy'], {
    missile: 'sling', gear: 'Hand weapon, sling', rules: ['Sharpshooter', 'Chronicler', 'Deadeye'], flags: { sharpshooter: 1, chronicler: 1, deadeye: 1 } }),
  nori: companyDwarf('Nori the Dwarf', 55, [5, 5, 4, 4, 5, 2, 2, 5, 5], [2, 1, 2], ['Heroic Strike'], {
    melee: { type: 'hah' }, gear: 'Light armour, hand weapon, two-handed weapon', rules: ['Weapon Master', '“Just a couple of keepsakes”'], flags: { weaponMaster: 1, keepsakes: 1 } }),
  dori: companyDwarf('Dori the Dwarf', 55, [5, 5, 4, 4, 5, 2, 2, 5, 5], [2, 2, 2], ['Heroic Resolve'], {
    gear: 'Light armour, hand weapons', rules: ['A Good Sort'], flags: { goodSort: 1 } }),
  oin: companyDwarf('Oin the Dwarf', 50, [5, 4, 4, 4, 4, 1, 2, 4, 6], [1, 5, 1], ['Heroic Defence'], {
    melee: { type: 'hah' }, gear: 'Hand-and-a-half weapon, Hearing Trumpet', rules: ['Healing Herbs', 'Reading the Portents', 'Hearing Trumpet'],
    flags: { healingHerbs: 1, portents: 1, hearingTrumpet: 1 } }),
  gloin: companyDwarf('Gloin the Dwarf', 85, [5, 6, 4, 4, 7, 3, 2, 4, 5], [2, 2, 2], ['Heroic Strength', 'Heroic Strike'], {
    missile: 'tweapon', gear: 'Heavy armour, hand weapons, throwing weapons', rules: ['Axe Mastery'], flags: { axeMastery: 1 } }),
  bilbo_tc: { name: 'Bilbo Baggins', side: 'good', hero: 1, unique: 1, pts: 55, base: 25,
    kw: ['Hobbit', 'Thorin’s Company', 'Infantry', 'Unique'], stats: [4, 3, 3, 2, 3, 1, 2, 4, 4], mwf: [2, 3, 3],
    melee: { type: 'hand' }, missile: 'stones', gear: 'Hand weapon', heroics: ['Heroic Defence', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Resistant to Magic', 'Throw Stones (8", S1)', 'It has not yet Awoken'], flags: { resistMagic: 1, notAwoken: 1 },
    // a follower makes one equipment choice, so his two options together are a choice of their own
    opts: [{ id: 'sting', naam: 'Sting', pts: 5, sting: 1 }, { id: 'ring', naam: 'The One Ring', pts: 0, ring: 1 },
           { id: 'stingring', naam: 'Sting and The One Ring', pts: 5, sting: 1, ring: 1 }],
    look: { kind: 'hobbit', style: 'bilbo', height: 0.86 } },
  gandalf_tc: Object.assign({}, UNITS.gandalf_grey, { kw: ['Wizard', 'Thorin’s Company', 'Infantry', 'Unique'] }),
  radagast_tc: Object.assign({}, UNITS.radagast, { kw: ['Wizard', 'Thorin’s Company', 'Infantry', 'Unique'], opts: [{ id: 'sleigh', naam: 'Sleigh', pts: 35, chariot: 'radagast_sleigh' }] }),
  /* Radagast on his Sleigh: one model that joins the two profiles (Rules Manual 2024, p.101). The Sleigh gives Move, Defence and Wounds (its own: 10, 2, 6, 3, 3, 2, 4, 8, 8),
     he gives his better Fight, Strength, Courage and Intelligence and adds his Attacks. Its base is an oval of 120x92 mm; the table only knows round ones */
  radagast_sleigh: Object.assign({}, UNITS.radagast, { name: 'Radagast the Brown (Sleigh)', formOnly: 1, pts: 180, base: 106, wide: 92, chariot: 1, impact: [2, 4],
    kw: ['Wizard', 'Thorin’s Company', 'Chariot', 'Unique'], stats: [10, 5, 4, 4, 3, 4, 4, 3, 4], melee: { type: 'hand' }, opts: [], gear: 'Sleigh, hand weapon, Staff of Power, Sebastian',
    rules: ['Dominant (3)', 'Chariot', 'Chariot Charge (Sleigh)', 'Woodland Creature', 'Master of Birds', 'Staff of Power', 'Sebastian'],
    flags: { chariot: 1, immovable: 1, wizard: 1, woodland: 1, masterOfBirds: 1, staffOfPower: 1, sebastian: 1 }, look: { kind: 'dwarf', height: 1.6 } })
});
Object.assign(ARMY, {
  TC: {
    naam: 'Thorin’s Company', side: 'good', familyTies: 1,
    heroes: { thorin: 'legend', gwaihir: 'valour' },
    // the other Heroes only join Thorin's Warband. Tabletop Admiral names no Heroic tier for them in this list, so they have the tiers of its other lists
    // with the same profiles (Rangers of Mirkwood; The Fellowship and Radagast's Alliance for the two Wizards)
    tiers: { balin: 'valour', dwalin: 'valour', fili: 'valour', kili: 'valour', bifur: 'fortitude', bofur: 'fortitude', bombur: 'fortitude', ori: 'fortitude',
             nori: 'fortitude', dori: 'fortitude', oin: 'fortitude', gloin: 'fortitude', bilbo_tc: 'fortitude', gandalf_tc: 'legend', radagast_tc: 'legend' },
    warriors: ['balin', 'dwalin', 'fili', 'kili', 'bifur', 'bofur', 'bombur', 'ori', 'nori', 'dori', 'oin', 'gloin', 'bilbo_tc', 'gandalf_tc', 'radagast_tc', 'great_eagle'],
    regels: [
      ['March to the Lonely Mountain', 'If the army has only Thorin’s Company models, friendly Dwarves may spend a Will Point instead of a Might Point to declare a Heroic March, even when they cannot normally declare one.'],
      ['“We’re making a long-term deposit”', 'At the beginning of the game choose one Objective Marker. Friendly Dwarves within range of it count as 2 models.'],
      ['Family Ties', 'Balin and Dwalin; Kili and Fili; Bifur, Bofur and Bombur; Ori, Nori and Dori; Oin and Gloin. Within 3" of a Hero of his own family a Dwarf may spend that Hero’s Might, Will and Fate as if they were his own.'],
      ['Composition', 'Thorin is compulsory and always the General. All Thorin’s Company models join his Warband. The Eagles only come if Gandalf the Grey is in the army, and Great Eagles only join Gwaihir.']
    ]
  }
});
/* Family Ties */
const FAMILIES = [['balin', 'dwalin'], ['kili', 'fili'], ['bifur', 'bofur', 'bombur'], ['ori', 'nori', 'dori'], ['oin', 'gloin']];
Object.assign(OPEN_LISTS, { thorin_s_company: 'TC' });
Object.assign(RULE_TEXT, {
  'Chariot Charge (Sleigh)': ['The Sleigh must Move if it can. It pivots up to 45° and drives straight ahead up to 10″; after each full 4″ it may pivot again. Every model it touches suffers 2 Strength 4 hits (Cavalry: rider and Mount); a survivor stops it, and it counts as Charging. Difficult Terrain (not a wood) halves its Move, and on a 1 on a D6 it loses a Wound. Driving into an Obstacle costs it three Strength 6 hits. It may instead stand still and turn to face any way.', 1],
  'Throw Stones (8", S2)': ['If the model did not move it may throw a stone (8", S2).', 1],
  '“Loyalty, honour, a willing heart”': ['Friendly Thorin’s Company models within 6" re-roll a natural 1 To Wound when making Strikes. Thorin’s Company Heroes also benefit from his Stand Fast.', 1],
  'Combat Synergy': ['At the start of any phase, before Heroic Actions, Kili and Fili may swap places when they are within 1" of each other. On a turn in which they did, each may re-roll one D6 of a Duel Roll in the Fight Phase.', 1],
  'Embedded Axe': ['When he wins a Duel, Bifur may headbutt one enemy in the Combat instead of making Strikes: one Strength 4 Strike, not doubled against a Trapped model. If it Wounds, the axe comes free: at the start of each later Move Phase he may take an Intelligence Test, and if he passes he may declare a Heroic Move for free that turn.', 1],
  'Steadfast': ['When a friendly Thorin’s Company Hero within 3" of Bofur is affected by an enemy Magical Power or special rule he rolls a D6: on a 3+ he ignores it. Resist Tests come first.', 1],
  'Lumbering': ['Bombur never declares a Heroic Move, and re-rolls a natural 6 on a Jump, Climb, Leap or Swim Test.', 1],
  'Raising Spirits': ['Once per turn, during his Activation: a friendly Thorin’s Company Hero within 3" regains a Will Point on a 4+.', 1],
  'Chronicler': ['When a friendly Thorin’s Company model within 6" and sight of Ori slays an enemy Hero or Monster, it regains a point of Might, Will or Fate. If its stores are full, another friendly Hero of the Company within 6" and sight of Ori regains it.', 1],
  'Deadeye': ['A natural 6 To Hit needs no In The Way Tests and no To Wound roll: the target suffers a single Wound.', 1],
  '“Just a couple of keepsakes”': ['While he carries an Objective Nori re-rolls all failed To Wound rolls in Strikes. He never hands an Objective to a friend. No scenario in the game has Objectives that are carried yet.', 0],
  'A Good Sort': ['Within 3" of Ori or Nori, Dori has 3 Attacks and re-rolls any 1 in his Duel Rolls.', 1],
  'Healing Herbs': ['Once per turn, during his Activation: a friendly Thorin’s Company Hero in base contact regains a Wound on a 4+.', 1],
  'Reading the Portents': ['In the Fight Phase Oin may spend a Will Point: a friendly Thorin’s Company Hero within 6" re-rolls one dice of his Duel Roll. He may do this as often as he has Will.', 1],
  'Hearing Trumpet': ['When an enemy Hero within 6" declares a Heroic Action Oin may roll a D6: on a 5+ he declares the same one for free. On a natural 1 he loses a Will Point, or cannot Move this turn if he has none.', 1],
  'Axe Mastery': ['While he is outnumbered in a Combat, Gloin has 4 Attacks.', 1],
  'It has not yet Awoken': ['Bilbo ignores the Sauron’s Will section of the One Ring. If he is the last model of his army and wears the Ring, he is not removed as a casualty.', 1]
});
