/* War Table – Reclamation of Moria (RM), a Legacy list. Profiles, points, tiers, wargear and rules from Tabletop Admiral, compared unit by unit on 2026-12-26.
   The other Dwarves are shared: js/data-khazad-dum.js, js/data-dwarves.js and js/data-champions.js. The engine side is in js/game (search for Reclamation of Moria). */
Object.assign(UNITS, {
  balin_moria: {
    name: 'Balin the Dwarf, King of Moria', side: 'good', hero: 1, unique: 1, pts: 110, base: 25, legacy: 1,
    kw: ['Dwarf', 'Khazad-dûm', 'Infantry'], stats: [5, 6, 4, 4, 8, 2, 2, 4, 4], mwf: [3, 3, 1],
    melee: { type: '2h', masterForged: 1 }, gear: 'Heavy Dwarf armour, Durin’s Axe',
    heroics: ['Heroic Defence', 'Heroic March', 'Heroic Resolve', 'Heroic Strike'],
    rules: ['Leader (Khazad Guard)', 'Longbeard', 'Durin’s Axe'], flags: { leaderKhazad: 1, longbeard: 1, durinsAxe: 1 },
    opts: [], look: { kind: 'dwarf', height: 1.0 }
  },
  floi: {
    name: 'Flói Stonehand', side: 'good', hero: 1, unique: 1, pts: 75, base: 25, legacy: 1,
    kw: ['Dwarf', 'Khazad-dûm', 'Infantry'], stats: [5, 4, 4, 4, 6, 2, 2, 5, 4], mwf: [1, 3, 1],
    melee: { type: 'hand' }, gear: 'Armour, hand weapon',
    heroics: ['Heroic Resolve'], rules: ['Loremaster', 'The Living Lore'], flags: { loremaster: 1, livingLore: 1 },
    opts: [], look: { kind: 'dwarf', height: 1.0 }
  }
});
/* here Ori and Óin have the Khazad-dûm keyword besides Erebor */
for (const k of ['ori_ch', 'oin_ch']) UNITS[k].factionIn = { RM: 'Khazad-dûm' };
Object.assign(ARMY, {
  RM: {
    naam: 'Reclamation of Moria', side: 'good',
    heroes: { balin_moria: 'legend', dwarf_king: 'valour', floi: 'fortitude', kings_champion: 'fortitude', dwarf_captain: 'fortitude', ori_ch: 'fortitude', oin_ch: 'fortitude', dwarf_shieldbearer: 'minor' },
    warriors: ['dwarf_warrior', 'khazad_guard', 'iron_guard', 'dwarf_ranger'],
    regels: [
      ['Composition', 'The army must include Balin, who is always the General. Only he may lead Khazad Guard. Ori and Óin have the Khazad-dûm keyword as well as Erebor.'],
      ['Reclaim Moria', 'If you control more Objective Markers than the enemy when the battle ends, you score 2 more Victory Points (never above 20). In Destroy the Supplies the Supply Markers still standing count.'],
      ['A Desperate Defence', 'While this army is Broken, friendly models have +1 To Wound when making Strikes.'],
      ['Balin’s Last Stand', 'At the start of the Fight Phase a friendly Dwarf Hero who would be Trapped may declare a Heroic Defence for free, even if he could not normally declare one.']
    ]
  }
});
Object.assign(OPEN_LISTS, { reclamation_of_moria: 'RM' });
Object.assign(RULE_TEXT, {
  'Loremaster': ['Once in his Activation he may spend a Will point to choose an enemy within 12″ that he can see. For the rest of the turn friendly models within 6″ of him have +1 To Wound against it, with Strikes and with shots.', 1],
  'The Living Lore': ['Whenever a friendly model slays an enemy Hero or Monster that Flói can see, he regains a Will point he has spent.', 1]
});
