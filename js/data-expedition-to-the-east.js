/* War Table – Expedition to the East (EE), a Legacy list. Profiles, points, tiers, wargear and rules from Tabletop Admiral (game data 2026.12.23),
   compared unit by unit on 2026-12-26. Only the Ranger of Gondor is new; the others are shared: Múrin and Drár (js/data-iron-hills.js), Cirion and the
   Knights (js/data-minas-tirith.js), the Captain and the Warriors of Minas Tirith (js/data.js), the Dwarf Warriors and Rangers (js/data-khazad-dum.js).
   The engine side is in js/game (search for Expedition to the East). */
Object.assign(UNITS, {
  ranger_gondor: {
    name: 'Ranger of Gondor', side: 'good', pts: 8, base: 25,
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 4, 3, 3, 4, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, missile: 'bow', gear: 'Armour, bow, hand weapon', rules: ['Woodland Creature'], flags: { woodland: 1 },
    opts: [{ id: 'banner', naam: 'Banner', pts: 25, banner: 1 }, { id: 'horn', naam: 'War horn', pts: 25, horn: 1 }, { id: 'spear', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'man', style: 'rangerGondor', height: 1.3 }
  }
});
Object.assign(ARMY, {
  EE: {
    naam: 'Expedition to the East', side: 'good',
    heroes: { murin: 'fortitude', drar: 'fortitude', cirion: 'fortitude', cap_mt: 'fortitude' },
    warriors: ['dwarf_warrior', 'dwarf_ranger', 'w_mt', 'knight_mt', 'ranger_gondor'],
    regels: [
      ['Composition', 'The General is always a unique Hero: Múrin, Drár or Cirion. Dwarf Warriors and Rangers only join a Dwarf Hero, the Warriors of Gondor only a Gondor Hero. Drár only comes along with Múrin.'],
      ['Campaign in Rhûn', 'Friendly models have Hatred (Easterling): +1 To Wound with Strikes against Easterlings.'],
      ['Unlikely Allies', 'Friendly Dwarves within 1″ of a friendly Gondor model, and friendly Gondor models within 1″ of a friendly Dwarf, re-roll To Wound rolls of a natural 1.'],
      ['Spoils of War', 'Before either army deploys, your opponent secretly hides a treasure in a piece of terrain. A friendly model that ends its Activation touching a piece of terrain, and is not Engaged in Combat, may search it. The model that finds the treasure leaves with it: it is no casualty, and you score 2 more Victory Points at the end of the battle (never above 20).']
    ]
  }
});
Object.assign(OPEN_LISTS, { expedition_to_the_east: 'EE' });
