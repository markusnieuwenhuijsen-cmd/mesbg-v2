/* War Table – Dwarf units that several army lists share. Profiles, points and rules from Tabletop Admiral (game data 2026.12.18).
   A list opens a unit by naming it in its own ARMY entry. */
Object.assign(UNITS, {
  /* Dwarven Lords: his Faction is that of most Dwarves in his army. factionIn gives it per list (read in kwHas); what each Faction adds is in flag(),
     both in js/game/02-state-setup.js. For Khazad-dûm it is the compulsory option with the throwing weapons. */
  dwarf_king: {
    name: 'Dwarf King', side: 'good', hero: 1, pts: 85, base: 25,
    kw: ['Dwarf', 'Infantry'], factionIn: { IH: 'Iron Hills', KD: 'Khazad-dûm', AT: 'Erebor' }, stats: [5, 6, 4, 4, 8, 2, 2, 4, 4], mwf: [2, 2, 2],
    melee: { type: 'hah' }, gear: 'Heavy Dwarf armour, hand-and-a-half weapon',
    heroics: ['Heroic March', 'Heroic Resolve'], rules: ['Dwarven Lords'], flags: {},
    mustMount: { KD: ['tw'] },
    opts: [{ id: 'tw', naam: 'Throwing weapons', pts: 0, missile: 'tweapon', onlyIn: ['KD'] }],
    look: { kind: 'dwarf', height: 1.0 }
  }
});
Object.assign(RULE_TEXT, {
  'Dwarven Lords': ['He has the Faction of most Dwarves in his army, and a rule with it: Erebor – Ancient Enemies (Orc), he re-rolls 1s To Wound in Combat against Orcs; Iron Hills – Fearless; Khazad-dûm – throwing weapons.', 1]
});
