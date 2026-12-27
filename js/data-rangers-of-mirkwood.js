/* War Table – Rangers of Mirkwood (army list RMW). List, Heroic tiers, compulsory wargear and army rules from Tabletop Admiral (game data 2026.12.18), compared unit by
   unit. It has no unit of its own: Legolas and Tauriel are in data-assault-on-ravenhill.js, the Mirkwood Rangers in data-mirkwood.js and the Dwarves and Bilbo in
   data-thorins-company.js. Here the Dwarves and Bilbo are not followers of Thorin: each leads a Warband of his own, without the army rules of Thorin's Company.
   The army rules are in js/game: 02 (who has Knife Fighter and Shielding, Hatred), 04 (mistrust, moreBlades, kiliLost), 06 (natural 1s To Wound, Fate), 09 (heroicFor) and 12 (Shielding). */
Object.assign(OPEN_LISTS, { rangers_of_mirkwood: 'RMW' });
Object.assign(ARMY, {
  RMW: {
    naam: 'Rangers of Mirkwood', side: 'good',
    heroes: {
      legolas_mw: 'valour', tauriel: 'valour', mirkwood_ranger_captain: 'fortitude',
      thorin: 'valour', dwalin: 'valour', kili: 'valour', fili: 'valour', balin: 'valour',
      bifur: 'fortitude', bofur: 'fortitude', bombur: 'fortitude', ori: 'fortitude', nori: 'fortitude', dori: 'fortitude', oin: 'fortitude', gloin: 'fortitude', bilbo_tc: 'fortitude'
    },
    warriors: ['mirkwood_ranger'],
    regels: [
      ['Knife Mastery', 'Friendly Elves may re-roll a natural 1 To Wound when making Strikes. They may also use Shielding, but not in the same turn as Knife Fighter or Blade Mistress.'],
      ['The Prince of Mirkwood', 'Legolas has Knife Fighter.'],
      ['Dwarven Resilience', 'Friendly Dwarves may re-roll failed Fate rolls.'],
      ['Clear the Nests', 'Friendly models have Hatred (Spider): +1 To Wound when making Strikes against Spiders.'],
      ['“If you think I’m giving you a weapon Dwarf, you are sorely mistaken”', 'Dwarves gain nothing from the Heroic Actions and Stand Fast! of friendly Elves, nor Elves from those of friendly Dwarves. Tauriel’s Vengeful Fury does not apply in this army.'],
      ['Composition', 'The army must include Legolas or Tauriel. Legolas is always the General, or Tauriel if he is not there. Mirkwood Rangers only join the Warband of a Mirkwood Hero, and do not count towards the Bow Limit. Thorin always carries Orcrist; Bilbo always has Sting and the One Ring.']
    ]
  }
});
/* compulsory wargear in this list. Bilbo has it as one choice, so his two options apart are not offered here */
UNITS.thorin.mustMount = Object.assign({}, UNITS.thorin.mustMount, { RMW: ['orcrist'] });
UNITS.bilbo_tc.mustMount = Object.assign({}, UNITS.bilbo_tc.mustMount, { RMW: ['stingring'] });
for (const o of UNITS.bilbo_tc.opts) if (o.id !== 'stingring') o.onlyIn = ['TC'];
