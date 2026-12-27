/* War Table – The Battle of Five Armies (BFA). List, Heroic tiers, options and army rules from Tabletop Admiral (game data 2026.12.23), compared unit by unit.
   It has no unit of its own. The Dwarves are in data-dwarves.js and data-champions.js, the people of Lake-town in data-lake-town.js and
   data-survivors-of-lake-town.js, the Elves in data-mirkwood.js and data-assault-on-ravenhill.js (with Bilbo), Radagast in data-radagasts-alliance.js,
   Gandalf the Grey in data-fellowship.js, the Eagles in data.js and data-eagles.js and Beorn in data.js.
   The army rule is standTogether in js/game/12-fighting.js; who may join whose warband is bfaLegal in js/builder.js. */
Object.assign(OPEN_LISTS, { the_battle_of_five_armies: 'BFA' });
/* options that this list shares with others; those of Dáin, Thorin, Bofur, Legolas and Tauriel name it where they are defined */
for (const [uid, id] of [['gandalf_grey', 'horse'], ['bard', 'armhorse'], ['radagast', 'eagle']]) UNITS[uid].opts.find(o => o.id === id).onlyIn.push('BFA');
/* compulsory here: Bard rides in armour without his great bow, Radagast rides a Great Eagle without his staff */
for (const [uid, id] of [['bard', 'armhorse'], ['radagast', 'eagle']]) UNITS[uid].mustMount = Object.assign({}, UNITS[uid].mustMount, { BFA: [id] });
Object.assign(ARMY, {
  BFA: {
    naam: 'The Battle of Five Armies', side: 'good',
    heroes: {
      dain: 'legend', thorin_king: 'legend', thranduil: 'legend', bard: 'legend', gandalf_grey: 'legend', radagast: 'legend',
      dwalin_ch: 'valour', balin_ch: 'valour', fili_ch: 'valour', kili_ch: 'valour', legolas_mw: 'valour', gwaihir: 'valour', beorn: 'valour',
      iron_hills_captain: 'fortitude', gloin_ch: 'fortitude', oin_ch: 'fortitude', ori_ch: 'fortitude', nori_ch: 'fortitude', dori_ch: 'fortitude', bifur_ch: 'fortitude',
      bofur_ch: 'fortitude', bombur_ch: 'fortitude', tauriel: 'fortitude', mirkwood_captain: 'fortitude', bilbo_mb: 'fortitude', militia_captain: 'fortitude',
      percy: 'fortitude', hilda: 'fortitude', alfrid: 'independent'
    },
    // Alfrid may also join the Warband of another Hero
    tiers: { alfrid: 'independent', bain: 'independent', sigrid: 'independent', tilda: 'independent' },
    warriors: ['iron_hills_warrior', 'iron_hills_goat_rider', 'mirkwood_warrior', 'mirkwood_knight', 'lake_militia', 'great_eagle', 'fledgeling', 'bards_family', 'alfrid'],
    regels: [
      ['We stand together', 'Friendly models may re-roll To Wound rolls of a natural 1 when making Strikes if they are in a Combat together with a friendly model of another race (Dwarf, Elf, Man, Hobbit, Wizard, Eagle, Bear or Troll). Models that only Support are not in the Combat.'],
      ['Composition', 'Elf Warriors join the warband of an Elf Hero, Dwarf Warriors that of a Dwarf Hero, Lake-town Warriors that of a Lake-town Hero, Gandalf or Bilbo, and Eagles that of Gwaihir, Radagast or Beorn. Bard’s Family only joins Bard. No more Fledgeling Great Eagles than Great Eagles.'],
      ['Compulsory options', 'Bard has exchanged his great bow for armour and a horse, and Radagast his Staff of Power for a Great Eagle.'],
      ['Orcrist', 'There is only one: Thorin or Legolas may carry it, not both.']
    ]
  }
});
