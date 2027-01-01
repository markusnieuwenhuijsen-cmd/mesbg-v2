/* War Table – menus, army builder, NPC journal and training */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-label="locked"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/* Sample armies of about 500 points */
const PRESETS = {
  AUH: [
    { hero: 'uruk_captain', opts: [], f: [['uruk_warrior', 'sh', 4], ['uruk_warrior', 'pike', 2], ['uruk_warrior', 'banner', 1], ['uruk_berserker', '', 2], ['demo_team', '', 1]] },
    { hero: 'uruk_shaman', opts: ['armour'], f: [['uruk_berserker', '', 3], ['uruk_warrior', 'xbow', 3]] },
    { hero: 'isengard_ballista', opts: [], f: [] }
  ],
  GD: [
    { hero: 'girion', opts: ['windlance'], f: [['dale_warrior', 'shsp', 9], ['dale_warrior', 'bow', 5], ['dale_knight', '', 4]] },
    { hero: 'dale_captain', opts: [], f: [['dale_warrior', 'shsp', 5], ['dale_warrior', 'bow', 3]] },
    { hero: 'windlance', opts: [], f: [] }
  ],
  DE: [
    { hero: 'dain_king', opts: [], f: [['iron_hills_warrior', 'shsp', 7], ['iron_hills_warrior', 'mattock', 1]] },
    { hero: 'brand', opts: [], f: [['dale_warrior', 'shsp', 7], ['dale_warrior', 'bow', 5], ['dale_knight', '', 4]] }
  ],
  IH: [
    { hero: 'dain', opts: [], f: [['iron_hills_warrior', 'shsp', 8], ['iron_hills_warrior', 'mattock', 4]] },
    { hero: 'iron_hills_captain', opts: [], f: [['iron_hills_goat_rider', '', 4], ['iron_hills_warrior', 'xbow', 3]] }
  ],
  MOTW: [
    { hero: 'aragorn', opts: [], f: [['w_mt', 'shsp', 7], ['w_rohan', 'sh', 8]] },
    { hero: 'eomer', opts: ['ff', 'sh'], f: [['w_rohan', 'sh', 1]] }
  ],
  KR: [
    { hero: 'eomer', opts: ['ff'], f: [['w_rohan', 'sh', 4]] },
    { hero: 'cap_rohan', opts: ['heavy', 'sh'], f: [['w_rohan', 'sh', 2]] },
    { hero: 'theoden', opts: [], f: [['rohan_outrider', '', 4], ['rider_rohan', '', 3]] },
    { hero: 'deorwine', opts: [], f: [['w_rohan', 'sh', 6]] }
  ],
  FI: [
    { hero: 'theodred', opts: ['brego', 'sh'], f: [['rider_rohan', '', 6]] },
    { hero: 'elfhelm', opts: ['horse'], f: [['w_rohan', 'shts', 5], ['w_rohan', 'sh', 3], ['w_rohan', 'bow', 1]] },
    { hero: 'grimbold', opts: [], f: [['w_rohan', 'sh', 10], ['w_rohan', 'bow', 2]] }
  ],
  RE: [
    { hero: 'eomer', opts: ['ffa', 'sh'], f: [['rider_rohan', '', 12]] },
    { hero: 'cap_rohan', opts: ['horse', 'heavy', 'sh'], f: [['rider_rohan', '', 8]] }
  ],
  RT: [
    { hero: 'theoden', opts: ['snow', 'heavy', 'sh'], f: [['rider_rohan', '', 9]] },
    { hero: 'eowyn', opts: ['horse', 'arm', 'merry'], f: [['rider_rohan', '', 6]] },
    { hero: 'cap_rohan', opts: ['horse'], f: [] }
  ],
  RO: [
    { hero: 'theoden', opts: ['snow', 'heavy', 'sh'], f: [['rider_rohan', '', 8]] },
    { hero: 'aragorn_strider', opts: ['arm', 'brego'], f: [['rider_rohan', '', 6]] }
  ],
  RH: [
    { hero: 'theoden', opts: ['snow2'], f: [['rider_rohan', '', 8]] },
    { hero: 'legolas', opts: ['horse'], f: [] },
    { hero: 'gimli', opts: [], f: [] },
    { hero: 'cap_rohan', opts: ['horse'], f: [] }
  ],
  BF: [
    { hero: 'aragorn_strider', opts: [], f: [['frodo', 'mithril', 1], ['boromir', '', 1], ['merry_fp', '', 1], ['pippin_fp', '', 1]] },
    { hero: 'haldir', opts: ['bow'], f: [['lor_w', 'wsp', 5], ['lor_w', 'bow', 3]] }
  ],
  FP: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'gandalf_grey', opts: [], f: [] },
    { hero: 'boromir', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] },
    { hero: 'merry_fp', opts: [], f: [] },
    { hero: 'pippin_fp', opts: [], f: [] }
  ],
  RA: [
    { hero: 'radagast', opts: ['eagle'], f: [['great_eagle', '', 1]] },
    { hero: 'gwaihir', opts: [], f: [] }
  ],
  TC: [
    { hero: 'thorin', opts: ['orcrist', 'oak'], f: [['balin', '', 1], ['dwalin', '', 1], ['gloin', '', 1], ['fili', '', 1], ['kili', '', 1], ['bofur', '', 1]] }
  ],
  // Army of Lake-town: the Master and Braga with the Guard, and Tauriel with two Dwarves; lists with Bard did worse in games of the NPC against itself
  ALT: [
    { hero: 'master_laketown', opts: [], f: [['laketown_guard', '', 6], ['laketown_guard', 'sp', 6]] },
    { hero: 'braga', opts: [], f: [['laketown_guard', '', 5], ['laketown_guard', 'sp', 4], ['laketown_guard', 'bow', 3]] },
    { hero: 'tauriel', opts: [], f: [['kili', '', 1], ['oin', '', 1]] }
  ],
  // Halls of Thranduil: Thranduil on foot in the middle of his Palace Guard, a Captain with glaives and bows beside him
  HT: [
    { hero: 'thranduil', opts: ['harm'], f: [['palace_guard', 'shsp', 5], ['palace_guard', 'sh', 6]] },
    { hero: 'mirkwood_captain', opts: [], f: [['mirkwood_warrior', 'sh', 3], ['mirkwood_warrior', 'gl', 4], ['mirkwood_warrior', 'bow', 4]] }
  ],
  // Assault on Ravenhill: one Warband, all of it Heroes
  AR: [
    { hero: 'thorin_king', opts: [], f: [['dwalin_ch', '', 1], ['fili_ch', '', 1], ['kili_ch', '', 1], ['legolas_mw', 'orcrist', 1]] }
  ],
  RMW: [
    { hero: 'legolas_mw', opts: ['cloak'], f: [['mirkwood_ranger', '', 11]] },
    { hero: 'tauriel', opts: ['elfbow'], f: [['mirkwood_ranger', '', 10]] }
  ],
  SL: [
    { hero: 'bard', opts: ['armhorse'], f: [['bards_family', '', 1], ['lake_militia', 'lsh', 8], ['lake_militia', 'sp', 4]] },
    { hero: 'militia_captain', opts: [], f: [['lake_militia', 'lsh', 6], ['lake_militia', 'sp', 6]] },
    { hero: 'percy', opts: [], f: [['lake_militia', 'bow', 7]] }
  ],
  // The Battle of Five Armies: Dáin's Dwarves, the Elves of Mirkwood and a few of the Militia, so that different peoples stand in one Combat
  BFA: [
    { hero: 'dain', opts: [], f: [['iron_hills_warrior', 'shsp', 9]] },
    { hero: 'mirkwood_captain', opts: [], f: [['mirkwood_warrior', 'sh', 6], ['mirkwood_warrior', 'bow', 4]] },
    { hero: 'hilda', opts: [], f: [['lake_militia', 'lsh', 3]] }
  ],
  ER: [
    { hero: 'thorin_king', opts: ['orcrist'], f: [] },
    { hero: 'dwalin_ch', opts: [], f: [] },
    { hero: 'balin_ch', opts: [], f: [] },
    { hero: 'fili_ch', opts: [], f: [] },
    { hero: 'kili_ch', opts: [], f: [] },
    { hero: 'ori_ch', opts: [], f: [] }
  ],
  FC: [
    { hero: 'eorl', opts: [], f: [['son_eorl', '', 4], ['rider_rohan', '', 4]] },
    { hero: 'king_men', opts: ['horse', 'heavy', 'lance', 'sh'], f: [['w_mt', 'sh', 6], ['w_mt', 'shsp', 6]] }
  ],
  GE: [
    { hero: 'eomer', opts: ['ffa', 'sh'], f: [['rider_rohan', '', 4], ['w_rohan', 'sh', 5]] },
    { hero: 'cap_da', opts: ['ahorse'], f: [['knight_da', 'ahorse', 8]] }
  ],
  AE: [
    { hero: 'dain_king', opts: [], f: [['iron_hills_warrior', 'shsp', 12]] },
    { hero: 'thorin3', opts: [], f: [['iron_hills_warrior', 'shsp', 9]] }
  ],
  AOD: [
    { hero: 'brand', opts: [], f: [['dale_warrior', 'shsp', 9], ['dale_warrior', 'bow', 4], ['dale_knight', '', 4]] },
    { hero: 'bard2', opts: [], f: [['dale_warrior', 'bow', 3], ['dale_knight', '', 2]] },
    { hero: 'windlance', opts: [], f: [] }
  ],
  ED: [
    { hero: 'thror', opts: [], f: [['erebor_w', 'shsp', 8], ['grim_w', '', 6]] },
    { hero: 'girion', opts: [], f: [['dale_warrior', 'shsp', 8], ['dale_warrior', 'bow', 6]] }
  ],
  AT: [
    { hero: 'thror', opts: [], f: [['grim_w', 'guardian', 4], ['erebor_w', 'shsp', 8], ['erebor_w', 'sh', 3]] },
    { hero: 'erebor_cap', opts: [], f: [['grim_w', '', 8], ['erebor_w', 'sh', 4]] }
  ],
  NUM: [
    // One Hero of legend and as many Warriors as fit: with Elendil and Isildur both, the line was too thin
    { hero: 'elendil', opts: [], f: [['num_w', 'shsp', 6], ['num_w', 'sh', 5], ['num_w', 'bow', 2]] },
    { hero: 'cap_num', opts: [], f: [['num_w', 'shsp', 6], ['num_w', 'sh', 4], ['num_w', 'bow', 1]] }
  ],
  EG: [
    { hero: 'gwaihir', opts: [], f: [['great_eagle', '', 3]] }
  ],
  LL: [
    // The three brothers, who all fight. Galadriel (125 points, unarmed) made the army too small.
    { hero: 'haldir', opts: ['bow', 'harm'], f: [['gal_w', 'shsp', 5], ['gal_w', 'bow', 5]] },
    { hero: 'orophin', opts: [], f: [['guard_gc', null, 6], ['gal_w', 'sh', 5]] },
    { hero: 'rumil', opts: [], f: [['gal_w', 'shsp', 1]] }
  ],
  LA: [
    { hero: 'elendil', opts: [], f: [['num_w', 'shsp', 6], ['num_w', 'bow', 2]] },
    { hero: 'elrond', opts: [], f: [['riv_w', 'shsp', 4], ['riv_w', 'bow', 2]] }
  ],
  RIV: [
    { hero: 'elrond', opts: [], f: [['riv_w', 'shsp', 4], ['riv_w', 'bow', 2], ['riv_knight', null, 2]] },
    { hero: 'glorfindel', opts: [], f: [['riv_w', 'shsp', 4], ['riv_w', 'sh', 2]] }
  ],
  LIN: [
    { hero: 'gilgalad', opts: [], f: [['riv_w', 'kg', 6], ['riv_w', 'sh', 1], ['riv_w', 'bow', 3]] },
    { hero: 'cirdan', opts: [], f: [['riv_w', 'shsp', 6], ['riv_w', 'bow', 2], ['riv_w', 'sh', 4]] }
  ],
  MO: [
    { hero: 'durburz', opts: [], f: [['gob_w', 'sh', 6], ['gob_w', 'sp', 4], ['gob_w', null, 2], ['prowler', null, 2]] },
    { hero: 'dragon', opts: ['breath'], f: [] },
    { hero: 'gob_cap', opts: [], f: [['gob_w', 'sh', 4], ['gob_w', 'bow', 3], ['gob_w', 'sp', 4], ['gob_w', null, 1]] }
  ],
  DN: [
    { hero: 'dragon', opts: ['breath', 'fly', 'hide'], f: [] },
    { hero: 'cave_drake', opts: [], f: [] }
  ],
  DS: [
    { hero: 'smaug', opts: [], f: [] }
  ],
  // Corsair Fleets: spears behind shields, crossbows with Pavises, Reavers near a Bo'sun, and a Ballista that opens the battle
  COR: [
    { hero: 'corsair_captain', opts: [], f: [['corsair_of_umbar', 'lstw', 5], ['corsair_of_umbar', 'sp', 5]] },
    { hero: 'corsair_bosun', opts: [], f: [['corsair_reaver', null, 6], ['corsair_crossbowman', null, 6]] },
    { hero: 'delgamar', opts: [], f: [['corsair_of_umbar', 'bow', 2], ['corsair_of_umbar', 'sp', 2]] },
    { hero: 'corsair_ballista', opts: [], f: [] }
  ],
  DM: [
    { hero: 'balrog', opts: [], f: [['gob_w', 'sh', 6], ['gob_w', 'sp', 4], ['gob_w', null, 3]] },
    { hero: 'gob_shaman', opts: [], f: [['gob_w', 'bow', 2], ['gob_w', 'sh', 1], ['gob_w', null, 3]] }
  ],
  LS: [
    { hero: 'lurtz', opts: ['sh'], f: [['uruk_scout', 'sh', 10], ['uruk_scout', 'bow', 4], ['uruk_scout', 'banner', 1]] },
    { hero: 'ugluk', opts: [], f: [['uruk_scout', 'sh', 8], ['uruk_scout', 'bow', 2], ['uruk_scout', 'banner', 1], ['uruk_scout', null, 1]] },
    { hero: 'uruk_drummer', opts: [], f: [] }
  ],
  US: [
    { hero: 'ugluk', opts: [], f: [['uruk_scout', 'sh', 11], ['uruk_scout', 'bow', 3], ['uruk_scout', 'banner', 1]] },
    { hero: 'grishnakh', opts: [], f: [['orc_w', 'sh', 5], ['orc_w', 'sp', 4], ['orc_w', 'bow', 3]] },
    { hero: 'snaga', opts: [], f: [['orc_w', 'sh', 5], ['orc_w', 'sp', 4], ['orc_w', 'bow', 3]] }
  ],
  BE: [
    { hero: 'beorn', opts: [], f: [['beorning', null, 3], ['beorning', 'gbow', 1]] },
    { hero: 'grimbeorn', opts: [], f: [['beorning', null, 1]] }
  ],
  MM: [
    // A Mordor Troll in place of the second Ringwraith, who was slain in nine out of ten test games
    { hero: 'witchking', opts: ['crown'], f: [['mordor_troll', null, 1], ['mordor_orc', 'sh', 8], ['mordor_orc', 'sp', 3]] },
    { hero: 'mordor_cap', opts: [], f: [['spectre', null, 4], ['mordor_orc', 'sh', 6], ['mordor_orc', 'sp', 2]] }
  ],
  BG: [
    { hero: 'troll_chief', opts: [], f: [['morannon_orc', 'shsp', 4], ['mordor_orc', 'sh', 4]] },
    { hero: 'mouth', opts: [], f: [['morannon_orc', 'sh', 4], ['mordor_orc', 'sp', 3], ['mordor_orc', 'bow', 2], ['mordor_orc', 'sh', 4]] },
    { hero: 'taskmaster', opts: [], f: [['mordor_orc', 'sh', 6], ['mordor_orc', 'sp', 4]] }
  ],
  // Army of the Great Eye: a Ringwraith who can fight, Gothmog, and a line of Morannon Orcs with shields and spears
  AGE: [
    { hero: 'wraith_c', opts: [], f: [['morannon_orc', 'shsp', 4], ['mordor_orc', 'sh', 5], ['mordor_orc', 'bow', 4]] },
    { hero: 'gothmog', opts: [], f: [['morannon_orc', 'shsp', 4], ['morannon_orc', 'sh', 1], ['mordor_orc', 'sh', 5]] },
    { hero: 'mordor_cap', opts: [], f: [['mordor_orc', 'sp', 6]] }
  ],
  // Cirith Ungol: Shagrat's Uruk-hai and Gorbag's Orcs, who fight best side by side, and Shelob hunting on her own
  CU: [
    { hero: 'shagrat', opts: [], f: [['mordor_uruk', null, 10], ['mordor_uruk', '2h', 5]] },
    { hero: 'gorbag', opts: [], f: [['mordor_orc', 'sh', 7], ['mordor_orc', 'sp', 5], ['mordor_orc', 'banner', 1]] },
    { hero: 'shelob', opts: [], f: [] }
  ],
  // Assault on Lothlórien: a line of Orcs with spears behind, and Drúzhag on the flank with his Goblins, Spiders and bats
  ASL: [
    { hero: 'muzgur', opts: [], f: [['mordor_orc', 'sh', 7], ['mordor_orc', 'sp', 4], ['mordor_orc', 'banner', 1], ['orc_tracker', null, 2]] },
    { hero: 'druzhag', opts: [], f: [['giant_spider', null, 2], ['hunting_spider', null, 2], ['bat_swarm', null, 1], ['gob_w', 'sh', 4], ['gob_w', 'sp', 2]] },
    { hero: 'mordor_cap', opts: [], f: [['mordor_orc', 'sh', 4], ['mordor_orc', 'sp', 4]] }
  ],
  // Army of Gothmog: Gothmog in the middle of his Morannon Orcs, his Enforcer beside him, and a Troll to break the line
  AOG: [
    { hero: 'gothmog', opts: ['sh'], f: [['morannon_orc', 'shsp', 8], ['morannon_orc', 'sh', 6], ['mordor_orc', 'sh', 3], ['mordor_troll', null, 1]] },
    { hero: 'enforcer', opts: [], f: [['mordor_orc', 'sh', 6], ['mordor_orc', 'sp', 4], ['mordor_orc', 'bow', 2]] }
  ],
  // The Easterlings: Amdûr with the Dragon Cult, a War Priest and his line of shields and halberds, and two War Drakes
  EAS: [
    { hero: 'amdur', opts: [], f: [['black_dragon', '', 6], ['black_dragon', 'halberd', 4], ['dragon_acolyte', '', 2], ['war_drake', '', 2]] },
    { hero: 'east_priest', opts: [], f: [['east_warrior', 'sh', 5], ['east_warrior', 'halsh', 3], ['east_warrior', 'bow', 3], ['war_drake', '', 1]] }
  ],
  // Goblin-town: the Goblin King in the middle of his horde
  GT: [
    { hero: 'goblin_king', opts: [], f: [['goblin_warrior', '', 12], ['goblin_warrior', '2h', 8]] },
    { hero: 'grinnah', opts: [], f: [['goblin_warrior', '', 8], ['goblin_warrior', '2h', 8]] },
    { hero: 'goblin_captain', opts: [], f: [['goblin_warrior', '', 8], ['goblin_warrior', '2h', 4]] }
  ],
  // Azog's Hunters: Azog on the White Warg with riders, and bowmen in the woods
  AH: [
    { hero: 'azog', opts: ['whitewarg'], f: [['hunter_orc_warg_rider', '', 7], ['fell_warg', '', 2]] },
    { hero: 'narzug', opts: [], f: [['hunter_orc_warrior', 'bow', 6], ['hunter_orc_warrior', '2h', 2], ['hunter_orc_warrior', '', 3]] }
  ],
  // Wolves of Isengard: everyone rides
  WI: [
    { hero: 'sharku', opts: [], f: [['warg_rider', 'shts', 7], ['warg_rider', 'sh', 4], ['isengard_warg', '', 3]] },
    { hero: 'orc_shaman', opts: ['warg'], f: [] },
    { hero: 'orc_cap', opts: ['warg'], f: [['warg_rider', 'shts', 4], ['warg_rider', 'bow', 4], ['warg_rider', 'sh', 2], ['isengard_warg', '', 1]] }
  ],
  // The Three Trolls: all of them in one Warband, with more Might, Will and Fate, and a thicker hide
  TT: [
    { hero: 'bill_troll', opts: ['bellies', 'endurance'], f: [['bert_troll', '', 1], ['tom_troll', '', 1]] }
  ],
  // Wolf Pack of Angmar: Werewolves to break the line, Wargs around them
  WPA: [
    { hero: 'wild_warg_chieftain', opts: [], f: [['werewolf', '', 4], ['wild_warg', '', 10], ['fell_warg', '', 1]] },
    { hero: 'wild_warg_chieftain', opts: [], f: [['werewolf', '', 3], ['wild_warg', '', 9], ['fell_warg', '', 3]] }
  ],
  // Pits of Dol Guldur: Azog on the White Warg, the Keeper with his prisoner, and spears behind shields
  PDG: [
    { hero: 'azog', opts: ['whitewarg'], f: [['gundabad_orc_warrior', 'sh', 8], ['gundabad_orc_warrior', 'sp', 4], ['giant_spider', '', 1]] },
    { hero: 'dungeon_keeper', opts: [], f: [['hunter_orc_warrior', 'bow', 3], ['hunter_orc_warrior', '', 2], ['thrain_broken', '', 1]] }
  ],
  // Rise of the Necromancer: Sauron with two of the Nine, and the Hunter Orcs and Spiders of Mirkwood
  RN: [
    { hero: 'necromancer', opts: [], f: [['hunter_orc_warrior', '', 4], ['hunter_orc_warrior', 'bow', 3]] },
    { hero: 'dg_khamul', opts: [], f: [['hunting_spider', '', 2]] },
    { hero: 'dg_witchking', opts: [], f: [['giant_spider', '', 2]] }
  ],
  // Usurpers of Edoras: Freca with the mass of the Hill Tribes, Targg on his horse, Lord Thorne and his traitors
  UE: [
    { hero: 'freca', opts: [], f: [['hill_tribesman', 'bannerls', 1], ['hill_tribesman', 'lsfb', 3], ['hill_tribesman', 'ls', 4], ['hill_tribesman', 'sp', 4], ['hill_tribesman', 'bow', 3]] },
    { hero: 'targg', opts: ['horse'], f: [['hill_tribesman', '2h', 3], ['hill_tribesman', 'ls', 3], ['hill_tribesman', 'sp', 3], ['crebain', '', 1]] },
    { hero: 'thorne', opts: [], f: [['rohirrim_traitor', 'shts', 3], ['rohirrim_traitor', 'bow', 2], ['rohirrim_traitor', 'sh', 2]] }
  ],
  // Besiegers of the Hornburg: Wulf at the head of the Hill Tribes, with Shank, Wrot and their Snow Troll
  BH: [
    { hero: 'wulf', opts: ['horse'], f: [['hill_tribesman', 'bannerls', 1], ['hill_tribesman', 'ls', 4], ['hill_tribesman', 'sp', 4], ['hill_tribesman', 'bow', 3]] },
    { hero: 'hill_chieftain', opts: ['2h'], f: [['hill_tribesman', 'ls', 6], ['hill_tribesman', 'sp', 4], ['hill_tribesman', '2h', 2]] },
    { hero: 'shank', opts: [], f: [] }
  ],
  // Barad-dûr: the Dark Lord himself at the head of a horde of Orcs
  BD: [
    { hero: 'dark_lord_sauron', opts: [], f: [['mordor_orc', 'sh', 9], ['mordor_orc', 'sp', 7]] }
  ],
  // The Black Riders: the Witch-king and three Ringwraiths, each with a Morgul Blade
  BR: [
    { hero: 'witchking_b', opts: ['horse', 'mblade'], f: [] },
    ...[1, 2, 3].map(() => ({ hero: 'wraith_b', opts: ['horse15', 'mblade'], f: [] }))
  ],
  // Wraiths on Wings: the Witch-king with his Crown and a Ringwraith, both on Armoured Fell Beasts
  WOW: [
    { hero: 'witchking_b', opts: ['afb', 'crown', 'mblade'], f: [] },
    { hero: 'wraith_c', opts: ['afb', 'mblade'], f: [] }
  ],
  // Legions of Mordor: a War Mûmak with eight Haradrim in its Howdah, Suladân and his spearmen, a Taskmaster to whip the Heroes on
  LOM: [
    { hero: 'war_mumak', opts: [], f: [['harad_warrior', 'bow', 4], ['harad_warrior', 'sp', 4]] },
    { hero: 'suladan', opts: [], f: [['harad_warrior', 'sp', 4]] },
    { hero: 'harad_taskmaster', opts: [], f: [] }
  ],
  WH: [
    { hero: 'saruman', opts: [], f: [['uruk_scout', 'sh', 4]] },
    { hero: 'grima', opts: [], f: [] },
    { hero: 'scout_cap', opts: [], f: [['uruk_scout', 'sh', 3], ['uruk_scout', 'bow', 2], ['uruk_scout', 'banner', 1]] },
    { hero: 'chieftain', opts: [], f: [['wildman', 'lsfb', 2], ['wildman', 'sp', 2], ['wildman', '2h', 2], ['warg_rider', 'shts', 1]] },
    { hero: 'orc_cap', opts: [], f: [] }
  ],
  // Muster of Isengard: Saruman behind a wall of shields and pikes, a Captain with Berserkers and crossbows
  MI: [
    { hero: 'saruman', opts: [], f: [['uruk_warrior', 'sh', 6], ['uruk_warrior', 'pike', 4], ['uruk_warrior', 'banner', 1]] },
    { hero: 'uruk_captain', opts: [], f: [['uruk_warrior', 'sh', 5], ['uruk_berserker', '', 3], ['uruk_warrior', 'xbow', 3]] }
  ],
  // Army of Dunland: Huscarls behind a line of shields round their War Chief, Frída with more shields and the bowmen, and a Chieftain
  DUN: [
    { hero: 'thrydan', opts: [], f: [['dun_huscarl', '', 6], ['dun_war', 'sh', 8], ['dun_war', 'banner', 1]] },
    { hero: 'frida', opts: [], f: [['dun_huscarl', '', 3], ['dun_war', 'sh', 6], ['dun_war', 'bow', 3]] },
    { hero: 'dun_chief', opts: [], f: [['dun_war', 'sh', 2]] }
  ],
  HAR: [
    { hero: 'war_mumak', opts: [], f: [['harad_warrior', 'sp', 6]] },
    { hero: 'harad_taskmaster', opts: [], f: [['harad_warrior', 'bow', 3], ['harad_warrior', 'sp', 3]] },
    { hero: 'harad_chieftain', opts: [], f: [['harad_warrior', 'banner', 1], ['harad_warrior', 'sp', 5]] }
  ],
  // The Serpent Horde: Suladân with his riders and bodyguard, Raza with a wall of Serpent spears, a Chieftain with the bowmen
  SH: [
    { hero: 'suladan', opts: ['ahorse'], f: [['serpent_rider', '', 4], ['serpent_guard', '', 4]] },
    { hero: 'raza', opts: [], f: [['serpent_guard', '', 8]] },
    { hero: 'harad_chieftain', opts: [], f: [['harad_warrior', 'bow', 6], ['harad_warrior', 'sp', 5]] }
  ],
  // Umbar: Dalamyr with Corsairs, the Black Númenóreans as the wall, and a Hasharin near the General with more Corsairs
  UMB: [
    { hero: 'dalamyr', opts: [], f: [['corsair_of_umbar', 'lstw', 6], ['corsair_of_umbar', 'sp', 6]] },
    { hero: 'hasharin', opts: [], f: [['corsair_of_umbar', 'bow', 5], ['corsair_of_umbar', 'sp', 3]] },
    { hero: 'bn_marshal', opts: [], f: [['bn_warrior', '', 7]] }
  ],
  // Minas Tirith sample list (Tabletop Admiral profiles and points): the Captain's warband, Irolas with the Citadel Guard,
  // Ingold with bowmen, and Hurin with Knights of Minas Tirith.
  MT: [
    { hero: 'cap_mt', opts: [], f: [['w_mt', 'sh', 8], ['w_mt', 'shsp', 2]] },
    { hero: 'irolas', opts: [], f: [['citadel_guard', '', 4]] },
    { hero: 'ingold', opts: [], f: [['w_mt', 'bow', 5]] },
    { hero: 'hurin', opts: [], f: [['knight_mt', '', 3]] }
  ],
  // Kingdom of Khazad-dûm: Durin with his Hearthguard, a Captain with Vault Wardens in the middle of a line of shields
  KD: [
    { hero: 'durin', opts: [], f: [['khazad_guard', 'hg', 6], ['dwarf_warrior', 'banner', 1], ['dwarf_warrior', 'sh', 1]] },
    { hero: 'dwarf_captain', opts: [], f: [['vault_warden_team', '', 2], ['dwarf_warrior', 'sh', 4], ['dwarf_warrior', 'bow', 2], ['dwarf_warrior', '2h', 2]] }
  ],
  // Reclamation of Moria: Balin with his Khazad Guard, Flói beside them, and a Captain with a line of shields
  RM: [
    { hero: 'balin_moria', opts: [], f: [['khazad_guard', '', 6], ['dwarf_warrior', 'banner', 1], ['dwarf_warrior', 'sh', 3]] },
    { hero: 'floi', opts: [], f: [['iron_guard', '', 3], ['dwarf_ranger', 'lbow', 3]] },
    { hero: 'dwarf_captain', opts: [], f: [['dwarf_warrior', 'sh', 3], ['dwarf_warrior', '2h', 2]] }
  ],
  // Expedition to the East: the two Dwarves with a wall of shields, Cirion with the men of Gondor beside them
  EE: [
    { hero: 'murin', opts: [], f: [['dwarf_warrior', 'sh', 8], ['dwarf_warrior', '2h', 2]] },
    { hero: 'drar', opts: [], f: [['dwarf_ranger', 'lbow', 4], ['dwarf_warrior', 'sh', 4]] },
    { hero: 'cirion', opts: [], f: [['w_mt', 'banner', 1], ['ranger_gondor', '', 4], ['w_mt', 'shsp', 4], ['w_mt', 'sh', 3]] }
  ],
  // Gundabad: a second Hero, and two Ogres instead of one Troll
  GUN: [
    { hero: 'azog', opts: ['harm'], f: [['gundabad_ogre', null, 2], ['gundabad_orc_warrior', 'sh', 5], ['gundabad_orc_warrior', 'bsh', 1]] },
    { hero: 'gundabad_orc_captain', opts: [], f: [['gundabad_orc_warrior', 'sh', 5]] }
  ]
};
let R;
const preset = k => JSON.parse(JSON.stringify(PRESETS[k])).map(w => ({ hero: w.hero, opts: w.opts, f: w.f.map(([uid, opt, n]) => ({ uid, opt, n })) }));
const fresh = () => ({ legacy: true, limit: 500, scenario: 'to_the_death', mode: 'npc', you: 'good', lists: { good: 'MOTW', evil: 'WH' }, sides: { good: preset('MOTW'), evil: preset('WH') } });
const optHere = (o, key) => (!o.onlyIn || o.onlyIn.includes(key)) && !(o.notIn || []).includes(key); // some options only exist in some army lists
/* the equipment a follower may choose here: some only exist in some lists (onlyIn) or in the warband of one Hero (withHero), and some lists make a choice
   compulsory (mustIn) */
const gearChoices = (uid, key, hero) => { const fu = UNITS[uid], must = fu.must || (fu.mustIn || []).includes(key), opts = fu.opts.filter(o => optHere(o, key) && (!o.withHero || o.withHero === hero)); return (must ? [] : [{ id: '', naam: opts.length ? 'No extra gear' : 'Standard', pts: 0 }]).concat(opts); };
/* the army setup as this browser keeps it; read again when the account brings a newer one (js/account.js) */
function loadRoster() {
  R = null; try { R = JSON.parse(localStorage.getItem('wartable-roster')); } catch (e) { }
  if (!R || !R.sides) R = fresh();
  R.mode = R.mode || 'npc'; R.you = R.you || 'good'; if (!R.map || (R.map !== 'random' && !MAPS[R.map])) R.map = 'classic'; if (R.legacy == null) R.legacy = true;
  // The Fellowship once listed King Elessar in place of Aragorn (Strider): put a saved army right
  for (const side of ['good', 'evil']) if (R.lists[side] === 'FP') for (const w of R.sides[side] || []) if (w.hero === 'aragorn') w.hero = 'aragorn_strider';
  for (const side of ['good', 'evil']) R.sides[side] = tidy(R.lists[side], R.sides[side]);
  R.from = R.from || {};   // the saved army (js/armies.js) that each side was opened from
}
/* drop units and options that are no longer in the lists (e.g. after a rules correction) */
function tidy(key, wbs) {
  return (wbs || []).filter(w => UNITS[w.hero]).map(w => {
    w.opts = (w.opts || []).filter(id => UNITS[w.hero].opts.some(o => o.id === id && optHere(o, key)));
    w.f = (w.f || []).filter(f => UNITS[f.uid]).map(f => { const ch = gearChoices(f.uid, key, w.hero); if (!ch.some(o => o.id === (f.opt || ''))) f.opt = ch[0].id; return f; });
    return w;
  });
}
loadRoster();

/* ------- the player's own saved armies (js/armies.js) ------- */
const savedWbs = a => tidy(a.key, WTARMIES.plain(a.wbs).filter(w => ARMY[a.key].heroes[w.hero]));
const savedOf = side => WTARMIES.all().filter(a => a.side === side && ARMY[a.key]).sort((a, b) => a.name.localeCompare(b.name));
/* the saved army this side was opened from */
const fromOf = side => { const a = R.from[side] && WTARMIES.get(R.from[side]); return a && a.key === R.lists[side] ? a : null; };
/* what the player typed as a name, and what went wrong with the last save: both only until the army changes */
const draft = {}, saveNote = {};
function openSaved(side, id) {
  const a = WTARMIES.get(id); if (!a || !ARMY[a.key]) return;
  R.lists[side] = a.key; R.sides[side] = savedWbs(a); R.from[side] = id; openWb[side].clear(); delete draft[side]; delete saveNote[side];
  if (a.key === 'DS' && R.limit < 700) R.limit = 700;
}
/* an army of the rules, with its sample list */
function openList(side, k) {
  if (R.lists[side] === k && !fromOf(side)) return;
  R.lists[side] = k; R.sides[side] = preset(k); delete R.from[side]; openWb[side].clear(); delete draft[side]; delete saveNote[side];
  if (k === 'DS' && R.limit < 700) R.limit = 700;
}
function storeArmy(side, asNew) {
  const from = asNew ? null : fromOf(side), key = R.lists[side];
  const a = WTARMIES.save({ id: from && from.id, name: nameIn(side), key, side, wbs: R.sides[side] });
  if (a) { R.from[side] = a.id; delete draft[side]; delete saveNote[side]; } else saveNote[side] = 'This army could not be saved: there is no room left in this browser.';
}
const nameIn = side => (draft[side] == null ? '' : draft[side]).trim().slice(0, 40) || (fromOf(side) || {}).name || ARMY[R.lists[side]].naam;
const isSaved = (side, a) => !!a && nameIn(side) === a.name && JSON.stringify(WTARMIES.plain(R.sides[side])) === JSON.stringify(WTARMIES.plain(savedWbs(a)));
/* the bar in the builder: open a saved army, or save this one */
function savedBar(side) {
  const a = fromOf(side), mine = savedOf(side), same = isSaved(side, a), at = `data-side="${side}"`;
  return `<div class="mybar">${mine.length ? `<select data-act="openmine" ${at} aria-label="Open a saved army"><option value="">Open a saved army…</option>${mine.map(x => `<option value="${esc(x.id)}" ${a && a.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}
    <input type="text" data-name="${side}" maxlength="40" value="${esc(draft[side] != null ? draft[side] : a ? a.name : '')}" placeholder="Name this army" aria-label="Name of this army" autocomplete="off" spellcheck="false">
    <button data-act="savemine" ${at} ${same ? 'disabled' : ''}>${same ? 'Saved' : a ? 'Save changes' : 'Save army'}</button>
    ${a ? `<button data-act="savenew" ${at}>Save as new</button><button class="ghost" data-act="dropmine" ${at}>Delete</button>` : ''}
    ${saveNote[side] ? `<p class="over" role="alert">${esc(saveNote[side])}</p>` : ''}</div>`;
}
/* the saved armies as cards, above the armies of the rules */
function savedCards(side) {
  const mine = savedOf(side), from = fromOf(side); if (!mine.length) return '';
  return `<section class="theme mine"><h4>Your saved armies</h4><div class="armies">${mine.map(a => {
    const look = armyLook(a.key), wbs = savedWbs(a), pts = check(side, { [side]: wbs }, { [side]: a.key }, R.limit).pts, pk = !!from && from.id === a.id, heroes = wbs.map(w => hName(w.hero)), A = ARMY[a.key];
    return `<button class="tile open army ${pk ? 'pick' : ''}" data-act="openmine" data-saved="${esc(a.id)}" data-side="${side}" data-find="${esc(plain([a.name, A.naam, look.group, ...heroes].join(' ')))}" aria-pressed="${pk}" title="${esc(heroes.join(', '))}" style="--ac:${look.color}">
      <span class="crest">${look.svg}</span><span class="ai"><b>${esc(a.name)}</b><span class="heroes">${esc(A.naam)}</span><span class="nm ${pts > R.limit ? 'over' : ''}">${pts} points</span></span><span class="check" aria-hidden="true">✓</span></button>`; }).join('')}</div></section>`;
}

const save = () => { try { localStorage.setItem('wartable-roster', JSON.stringify(R)); } catch (e) { } };

function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id);
  if (window.WTBACK) WTBACK.at(id || 'table');
  if (id === 'scrArmies') drawLists(); if (id === 'scrBuild') drawBuild(); if (id === 'scrOnline' && window.WTNET) WTNET.open(); if (id === 'scrRules') drawRules(); if (id === 'scrNpc') drawNpc(); if (id === 'scrRecord') drawRecord(); if (id === 'scrMenu') drawMenu(); if (id === 'scrLearn') WTLEARN.draw();
}
window.showScreen = show;
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => show(b.dataset.go));
$('mNpc').onclick = () => { R.mode = 'npc'; save(); show('scrArmies'); };
$('mHot').onclick = () => { R.mode = 'hotseat'; save(); show('scrArmies'); };
$('mOnline').onclick = () => show('scrOnline');
$('mMulti').onclick = () => { const m = $('multiMenu'); m.hidden = !m.hidden; $('mMulti').setAttribute('aria-expanded', String(!m.hidden)); };
$('mHow').onclick = () => show('scrHow');
$('mLearn').onclick = $('howLearn').onclick = () => show('scrLearn');

$('mTrain').onclick = () => show('scrNpc');
$('mJournal').onclick = () => show('scrNpc');
$('mRules').onclick = () => show('scrRules');
$('mApp').onclick = () => show('scrApp');
$('mApp').hidden = !!window.WT_SHELL;   // this is the app already
if (/Android/.test(navigator.userAgent)) $('appWin').before($('appAnd'));   // your own device first
$('mRecord').onclick = () => show('scrRecord');
for (const ev of ['wt-record', 'wt-record-state']) window.addEventListener(ev, () => { if (!$('scrRecord').hidden && recTab === 'mine') drawRecord(); });
$('mResume').onclick = () => {
  if (resumeKind() === 'seat') { show('scrOnline'); return WTNET.rejoin(); }
  if (window.WTSAVE && WTSAVE.info()) { show(null); resumeGame(); }
};
/* what Continue opens: the battle on this screen or saved in this browser, or your place in an online game */
function resumeKind() {
  const b = window.WTSAVE && WTSAVE.info(), s = window.WTNET && WTNET.seat();
  if (!s || (window.WTSAVE && WTSAVE.live)) return b ? 'battle' : '';
  if (!b) return 'seat';
  let tab = null; try { tab = sessionStorage.getItem('wartable-tab'); } catch (e) { }
  return tab || (s.at > b.at ? 'seat' : 'battle');
}
window.refreshResume = () => {
  const k = resumeKind(), b = k === 'battle' ? WTSAVE.info() : null;
  $('mResume').disabled = !k;
  $('mResumeNote').textContent = b ? `${b.turn ? 'Turn ' + b.turn : 'Deployment'} · ${b.good} against ${b.evil}${b.online ? ' · online' : ''}` : k === 'seat' ? `Rejoin online game ${WTNET.seat().code}` : 'No battle in progress';
};
function drawMenu() {
  window.refreshResume(); if (window.WTACC) WTACC.sync();
  const b = window.AI && AI.brain;
  $('menuNpc').textContent = b ? `The NPC: generation ${b.gen} · ${b.vsHuman.w}–${b.vsHuman.l}–${b.vsHuman.d} against you · ${b.selfGames} training battles` : '';
}
window.addEventListener('npc-brain', () => { if (!$('scrMenu').hidden) drawMenu(); if (!$('scrNpc').hidden) drawNpc(); });

/* ------- army lists ------- */
function drawLists() {
  $('ptsLimit').value = String(R.limit);
  $('scenario').innerHTML = SCENARIOS.map(s => `<option value="${esc(s.id)}" ${s.open ? '' : 'disabled'}>${esc(s.name)}${s.open ? '' : ' – coming'}</option>`).join('');
  $('scenario').value = R.scenario; { const sc = SCENARIOS.find(x => x.id === R.scenario); const a = $('scenAbout'); if (a) a.textContent = sc && sc.about || ''; }
  $('battlefield').innerHTML = mapOptions(); $('battlefield').value = R.map; mapAbout();
  $('npcRow').hidden = R.mode !== 'npc';
  $('youSide').value = R.you; levelPick();
  $('armiesTitle').textContent = R.mode === 'npc' ? 'Choose the armies – against the NPC' : 'Choose the armies – two players';
  for (const side of ['good', 'evil']) {
    const open = LISTS.filter(l => l.side === side && OPEN_LISTS[l.id]);
    $(side === 'good' ? 'listsGood' : 'listsEvil').innerHTML = savedCards(side) + armyThemes(side, open);
    $(side === 'good' ? 'futureGood' : 'futureEvil').innerHTML = Object.entries(BOOKS).map(([bk, bn]) => {
      const ls = LISTS.filter(l => l.side === side && l.book === bk && !OPEN_LISTS[l.id]);
      return ls.length ? `<p class="book">${esc(bn)}</p><div class="tiles">${ls.map(l => `<span class="tile locked" title="Not yet worked out"><span>${esc(l.name)}${l.book === 'legacy' ? ' <em class="lg">Legacy</em>' : ''}</span>${LOCK}</span>`).join('')}</div>` : '';
    }).join('');
  }
  const nFuture = LISTS.filter(l => !OPEN_LISTS[l.id]).length;
  $('futureLists').hidden = !showFuture;
  $('futureTog').setAttribute('aria-expanded', String(showFuture));
  $('futureTog').textContent = showFuture ? 'Hide future armies' : `Show future armies (${nFuture})`;
  document.querySelectorAll('.tile.open').forEach(b => b.onclick = () => { const sd = b.dataset.side; if (b.dataset.saved) openSaved(sd, b.dataset.saved); else openList(sd, b.dataset.list); save(); drawLists(); });
const pick = side => { const look = armyLook(R.lists[side]); return `<span class="apick" style="--ac:${look.color}"><span class="crest">${look.svg}</span>${esc(ARMY[R.lists[side]].naam)}</span>`; };
  $('armyPick').innerHTML = `${pick('good')}<span class="muted">against</span>${pick('evil')}<span class="muted">${R.limit} points${R.mode === 'npc' ? ` · you play ${R.you === 'good' ? 'Good' : 'Evil'}` : ''}</span>`;
  document.querySelectorAll('.armybar [data-aside]').forEach(b => { b.lastElementChild.textContent = ARMY[R.lists[b.dataset.aside]].naam; });
  showArmySide($('scrArmies').dataset.aside); findArmies();
}
/* the playable armies of one side, grouped by people (ARMY_LOOK in look.js) */
function armyThemes(side, lists) {
  const by = {}; for (const l of lists) (by[armyLook(OPEN_LISTS[l.id]).group] = by[armyLook(OPEN_LISTS[l.id]).group] || []).push(l);
  return ARMY_GROUPS.filter(g => by[g]).map(g => `<section class="theme"><h4>${esc(g)}</h4><div class="armies">${by[g].map(l => armyCard(side, l)).join('')}</div></section>`).join('');
}
/* a card for an army that can be played: emblem, name and its best-known Heroes */
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'");
function armyCard(side, l) {
  const k = OPEN_LISTS[l.id], A = ARMY[k], pk = R.lists[side] === k && !fromOf(side), look = armyLook(k);
  const heroes = Object.entries(A.heroes).filter(([h]) => !UNITS[h].companionOnly).sort((a, b) => TIERS[b[1]].rank - TIERS[a[1]].rank).map(([h]) => hName(h));
  const names = heroes.slice(0, 3).map(n => n.split(',')[0]);
  return `<button class="tile open army ${pk ? 'pick' : ''}" data-act="pickarmy" data-list="${k}" data-side="${side}" data-find="${esc(plain([A.naam, look.group, ...heroes].join(' ')))}" aria-pressed="${pk}" title="${esc(heroes.join(', '))}" style="--ac:${look.color}">
    <span class="crest">${look.svg}</span>
    <span class="ai"><b>${esc(A.naam)}${l.book === 'legacy' ? ' <em class="lg">Legacy</em>' : ''}</b>
      <span class="heroes">${esc(names.join(', '))}</span>${A.newModels ? '<span class="nm">(updated models)</span>' : ''}</span>
    <span class="check" aria-hidden="true">✓</span></button>`;
}
/* the search box: shows only the armies whose name, people or Heroes match */
function findArmies() {
  const words = plain($('armyFind').value).split(/\s+/).filter(Boolean);
  for (const id of ['listsGood', 'listsEvil']) {
    let n = 0;
    $(id).querySelectorAll('.theme').forEach(t => { let some = 0; t.querySelectorAll('.army').forEach(b => { b.hidden = !words.every(w => b.dataset.find.includes(w)); if (!b.hidden) some++; }); t.hidden = !some; n += some; });
    let none = $(id).querySelector('.noarmy'); if (!none) { none = document.createElement('p'); none.className = 'muted noarmy'; none.textContent = 'No army of this side matches.'; $(id).append(none); }
    none.hidden = n > 0;
  }
}
$('armyFind').oninput = findArmies;
/* on a phone one side shows at a time */
function showArmySide(side) { $('scrArmies').dataset.aside = side; document.querySelectorAll('.armybar [data-aside]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.aside === side))); }
document.querySelectorAll('.armybar [data-aside]').forEach(b => b.onclick = () => showArmySide(b.dataset.aside));
let showFuture = false;
$('futureTog').onclick = () => { showFuture = !showFuture; drawLists(); };
$('ptsLimit').onchange = e => { R.limit = +e.target.value; save(); drawLists(); };
$('scenario').onchange = e => { R.scenario = e.target.value; save(); const sc = SCENARIOS.find(x => x.id === R.scenario); const a = $('scenAbout'); if (a) a.textContent = sc && sc.about || ''; };
/* the battlefields of js/maps.js, and a random one */
function mapOptions() { return MAP_ORDER.map(k => `<option value="${esc(k)}">${esc(MAPS[k].name)}</option>`).join('') + '<option value="random">A random battlefield</option>'; }
function mapAbout() { const a = $('mapAbout'); if (a) a.textContent = R.map === 'random' ? 'One of the battlefields, chosen when the battle starts.' : MAPS[R.map].about; }
$('battlefield').onchange = e => { R.map = e.target.value; save(); mapAbout(); };
$('youSide').onchange = e => { R.you = e.target.value; save(); drawLists(); };
/* the four levels of the NPC (LEVELS in js/ai.js) */
const levelOptions = () => window.AI ? Object.keys(AI.LEVELS).map(k => `<option value="${k}">${esc(AI.levelName(k))}</option>`).join('') : '';
function levelPick() { if (!window.AI) return; const L = AI.LEVELS[AI.brain.level]; $('npcLevel').innerHTML = levelOptions(); $('npcLevel').value = AI.brain.level; $('npcAbout').textContent = `${L.name}: ${L.about}.`; }
$('npcLevel').onchange = e => { if (window.AI) { AI.setLevel(e.target.value); levelPick(); } };
levelPick();
$('toBuild').onclick = () => show('scrBuild');

/* ------- points and checks ------- */
/* how many models one choice puts on the table: a Drum with its crew, a team of two */
const crewN = uid => UNITS[uid].crew ? UNITS[uid].crew[1] : UNITS[uid].team ? UNITS[uid].team.length : 1;
/* the name a hero entry has in the list: a War Beast or a Siege Engine is named after the beast or engine, not its Commander or Veteran */
const hName = uid => UNITS[uid].entry || UNITS[uid].name;
/* extra models that come with a hero entry: the War Beast under its Commander, the crew of a Siege Engine, the others of a group */
const beastIn = w => UNITS[w.hero].warBeast || (w.opts.map(id => optOf(w.hero, id)).find(o => o && o.warBeast) || {}).warBeast;   // his entry, or an option of his (Bofur)
const entryModels = w => { const u = UNITS[w.hero]; return (beastIn(w) ? 1 : 0) + (u.group ? u.group.length : 0) + (u.siege ? u.siege.crew.reduce((s, c) => s + c[1], 0) : 0); };
/* followers a Hero may lead: none for a Siege Veteran, whose warband holds only the engine and its crew;
   the others of a group take a place each; an army may name another maximum (folMax: Teeming with Orcs) or add to it (folPlus: Goblin-town) */
const maxFol = (uid, tier, key) => UNITS[uid].siege || UNITS[uid].noFol ? 0 : ((ARMY[key] || {}).folMax || {})[uid] || TIERS[tier].max + (((ARMY[key] || {}).folPlus || {})[uid] || 0) - (UNITS[uid].group ? UNITS[uid].group.length : 0);
const optOf = (uid, id) => UNITS[uid].opts.find(o => o.id === id);
/* some options are only available in certain army lists (Tabletop Admiral: availableIn) */
const heroPts = w => UNITS[w.hero].pts + w.opts.reduce((s, id) => s + (optOf(w.hero, id) || { pts: 0 }).pts, 0);
const folPts = f => (UNITS[f.uid].pts + (f.opt ? optOf(f.uid, f.opt).pts : 0)) * f.n;
/* the General of Rangers of Mirkwood: Legolas, or Tauriel when he is not there */
const princeOrRanger = wbs => wbs.find(w => w.hero === 'legolas_mw') || wbs.find(w => w.hero === 'tauriel') || null;
function check(side, sides = R.sides, lists = R.lists, limit = R.limit) {
  const key = lists[side], A = ARMY[key], wbs = sides[side];
  const err = [], warn = [];
  let pts = 0, models = 0, warriors = 0, bows = 0, throws = 0, cav = 0, eagles = 0;
  const seen = {};
  // lists whose General is fixed: Minas Morgul (the Witch-king), The Black Gate (a Mordor Troll Chieftain, a Hero of Valour)
  const FIXED_GEN = { MM: 'witchking', BG: 'troll_chief', BF: 'aragorn_strider', RA: 'radagast', FC: 'eorl', GE: 'eomer', TC: 'thorin', IH: 'dain', RM: 'balin_moria', AR: 'thorin_king', GD: 'girion', AOD: 'brand', DUN: 'thrydan', SL: 'bard', AOG: 'gothmog', CU: 'shagrat', MI: 'saruman', AUH: 'uruk_captain', ASL: 'muzgur', BD: 'dark_lord_sauron', EAS: 'amdur', GT: 'goblin_king', WI: 'sharku', BR: 'witchking_b', SH: 'suladan', TT: 'bill_troll', WPA: 'wild_warg_chieftain', BH: 'wulf', UE: 'freca', PDG: 'azog' }, fixedGen = FIXED_GEN[key] ? wbs.find(w => w.hero === FIXED_GEN[key]) : null;
  wbs.forEach(w => {
    const u = UNITS[w.hero], tier = (A.genTier && w === fixedGen && A.genTier[w.hero]) || A.heroes[w.hero];
    pts += heroPts(w); models += 1 + entryModels(w);
    if (u.unique) { if (seen[w.hero]) err.push(`${hName(w.hero)} may only be taken once.`); seen[w.hero] = 1; }
    if (w.opts.some(id => optOf(w.hero, id).mount)) cav++;
    for (const id of w.opts) { const o = optOf(w.hero, id); if (o && !optHere(o, key)) err.push(`${u.name.split(',')[0]} cannot take ${o.naam} in ${A.naam}.`); }
    if (u.flags.eagle) eagles++;
    if (w.opts.includes('merry')) models++;
    if (w.opts.includes('pippin')) { models++; if (!w.opts.includes('sfax')) err.push('Pippin can only come along if Gandalf rides Shadowfax.'); }
    if (u.companion) { models++; seen[u.companion] = 1; }
    for (const id of w.opts) { const o = optOf(w.hero, id); if (o && o.notWith && wbs.some(x => o.notWith.includes(x.hero))) err.push(`${u.name.split(',')[0]} cannot take ${o.naam} if the army includes ${o.notWith.map(h => UNITS[h].name.split(',')[0]).join(' or ')}.`); }
    if (u.with && !wbs.some(x => x.hero === u.with)) err.push(`${hName(w.hero)} may only be taken together with ${hName(u.with)}.`);
    if (u.legacy && !R.legacy) err.push(`${hName(w.hero)} is a Legacy model; switch on Legacy models or remove ${u.siege || u.warBeast ? 'it' : 'him'}.`);
    const n = w.f.reduce((s, f) => s + f.n * crewN(f.uid), 0), max = maxFol(w.hero, tier, key);
    if (u.howdahCrew && !u.outside && n > 12) err.push(`The Howdah of ${hName(w.hero)} holds at most 12 Haradrim Warriors.`);
    if (u.siege && n) err.push(`The warband of ${hName(w.hero)} holds only the engine and its crew.`);
    else if (n > max) err.push(`${u.name} (${TIERS[tier].naam}) may lead at most ${max} followers, now ${n}.`);
    for (const f of w.f) {
      const fu = UNITS[f.uid], o = f.opt ? optOf(f.uid, f.opt) : null;
      if (fu.unique) { if (seen[f.uid] || f.n > 1) err.push(`${fu.name} may only be taken once.`); seen[f.uid] = 1; }
      if (fu.legacy && !R.legacy) err.push(`${fu.name} is a Legacy model; switch on Legacy models or remove them.`);
      pts += folPts(f); models += f.n * crewN(f.uid); if (!fu.hero) warriors += f.n * crewN(f.uid);   // a Hero in another Hero's Warband is not a Warrior: he plays no part in the Bow Limit
      if ((fu.must || (fu.mustIn || []).includes(key)) && !o) err.push(`${fu.name} must choose an equipment option.`);
      if (o && !gearChoices(f.uid, key, w.hero).includes(o)) err.push(`${fu.name} cannot take ${o.naam} ${o.withHero ? 'outside the warband of ' + hName(o.withHero) : 'in ' + A.naam}.`);
      const mis = (o && o.missile) || fu.missile;
      // Rivendell: with Elrond in the army, Rivendell Knights do not count towards the Bow Limit
      // Rangers of Mirkwood (TTA Composition): Mirkwood Rangers do not count towards the Bow Limit
      // Kingdom of Rohan, Riders of Éomer and Riders of Théoden (TTA Composition): Riders of Rohan do not count towards the Bow Limit
      if (mis && MISSILES[mis].bow && !fu.hero && !(key === 'RIV' && f.uid === 'riv_knight' && wbs.some(x => x.hero === 'elrond')) && !(['KR', 'RE', 'RT', 'RH', 'RO'].includes(key) && f.uid === 'rider_rohan') && !(key === 'RMW' && f.uid === 'mirkwood_ranger')) bows += f.n;
      if (!fu.hero && [o && o.missile, o && o.missile2, ['AT', 'ED', 'ASL', 'EAS'].includes(key) && fu.missile].some(k => k && MISSILES[k].thrown && !MISSILES[k].web)) throws += f.n;   // a Grim Hammer, a Moria Goblin Prowler and a Dragon Cult Acolyte always carry throwing weapons; Spider Webs are a special rule, not wargear
      if (fu.cavalry) cav += f.n;
      if (fu.flags.eagle) eagles += f.n;
      if (key === 'MOTW' && f.uid === 'great_eagle' && w.hero !== 'gwaihir') err.push('Great Eagles may only join Gwaihir’s warband.');
      if (o && o.onlyWith && !o.onlyWith.includes(w.hero)) err.push(`${o.naam} is only possible in the warband of ${o.onlyWith.map(h => UNITS[h].name.split(',')[0]).join(' or ')}.`);
      if (key === 'MOTW' && w.hero === 'gwaihir' && f.uid !== 'great_eagle') err.push('Gwaihir may only take Great Eagles.');
      if (u.flags && u.flags.dragonCult && !fu.flags.cultWarrior) err.push(`${hName(w.hero)} may only lead Black Dragon Warriors${key === 'EAS' ? ' and Dragon Cult Acolytes' : ''} (Leader of the Dragon Cult).`);
      if (key === 'EAS' && fu.flags.cultWarrior && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of a Black Dragon Hero.`);
      if (key === 'LA' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of a ${kwOf(f.uid)} Hero.`);
      if ((key === 'US' || key === 'CU') && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of an ${raceOf(f.uid)} Hero.`);
      if (f.uid === 'rohan_guard' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of a Hero with Leader (Rohan Royal Guard).`);
      if (key === 'BF' && !unitLegal(key, w.hero, f.uid)) err.push(f.uid === 'lor_w' ? 'Lothlórien Warriors may only join Haldir’s warband.' : `${fu.name} may only join Aragorn’s warband.`);
      if (key === 'TC' && !unitLegal(key, w.hero, f.uid)) err.push(f.uid === 'great_eagle' ? 'Great Eagles may only join Gwaihir’s warband.' : `${fu.name} may only join Thorin’s warband.`);
      if ((key === 'FC' || key === 'GE') && !unitLegal(key, w.hero, f.uid)) err.push(f.uid === 'son_eorl' ? 'Sons of Eorl may only join Eorl’s warband.' : f.uid === 'citadel_guard' && UNITS[w.hero].kw.includes('Gondor') ? 'Citadel Guard may only join the warband of the King of Men.' : `${fu.name} may only join the warband of a ${allyKw(f.uid)} Hero.`);
      if (f.uid === 'bards_family' && !unitLegal(key, w.hero, f.uid)) err.push(`Bard’s Family may only join the warband of Bard${key === 'ALT' ? ' or Tauriel' : ''}.`);
      if (f.uid === 'bards_family' && !wbs.some(x => x.hero === 'bard')) err.push('Bard’s Family may only be taken together with Bard.');
      if (key === 'ALT' && f.uid !== 'bards_family' && !unitLegal(key, w.hero, f.uid)) err.push(fu.hero ? `${fu.name} may only join Tauriel’s warband, or lead his own.` : `${fu.name} may only join the warband of a Lake-town Hero.`);
      if (key === 'RMW' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of a Mirkwood Hero.`);
      if (key === 'EE' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of a ${UNITS[f.uid].kw.includes('Dwarf') ? 'Dwarf' : 'Gondor'} Hero.`);
      if ((key === 'DE' || key === 'ED') && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of ${UNITS[f.uid].kw.includes('Dale') ? 'a Dale' : 'an Erebor'} Hero.`);
      if (key === 'BFA' && f.uid !== 'bards_family' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of ${bfaFolk(f.uid)[1]}.`);
      if (key === 'LOM' && !unitLegal(key, w.hero, f.uid)) err.push(lomWhy(w.hero, f.uid));
      if (key === 'SH' && !unitLegal(key, w.hero, f.uid)) err.push(shWhy(w.hero, f.uid));
      if (f.uid === 'dun_huscarl' && !unitLegal(key, w.hero, f.uid)) err.push('Dunlending Huscarls may only join the warband of a Hero with Leader (Dunlending Huscarl).');
      if (f.uid === 'palace_guard' && !unitLegal(key, w.hero, f.uid)) err.push('Palace Guard may only join the warband of a Hero with Leader (Palace Guard).');
      if (key === 'ASL' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join the warband of Drúzhag${f.uid === 'isengard_warg' ? '' : ' or Ashrak'}.`);
      if (key === 'UE' && !unitLegal(key, w.hero, f.uid)) err.push(f.uid === 'rohirrim_traitor' ? 'Rohirrim Traitors may only join Lord Thorne’s warband.' : f.uid === 'harad_warrior' ? 'Haradrim Warriors may only be the crew of a War Mûmak.' : w.hero === 'thorne' ? 'Only Rohirrim Traitors may join Lord Thorne’s warband.' : `The Howdah of ${hName(w.hero)} holds only Haradrim Warriors.`);
      if (key === 'MO' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join Drúzhag’s warband.`);
      if (key === 'AGE' && !unitLegal(key, w.hero, f.uid)) err.push(`${fu.name} may only join Razgush’s warband.`);
      if (key === 'MT' && !unitLegal(key, w.hero, f.uid)) err.push(mtWhy(w.hero, f.uid));
      if (key === 'RM' && !unitLegal(key, w.hero, f.uid)) err.push('Khazad Guard may only join Balin’s warband.');
      if (key === 'KD' && f.uid === 'khazad_guard' && w.hero !== 'durin' && w !== kdKing(wbs)) err.push('Khazad Guard may only join the warband of Durin, or of a Dwarf King who is your General.');
    }
  });
  // a unit that is not unique but limited: two Abyssal Knights, two Slayers of Men
  for (const uid of Object.keys(A.heroes)) if (UNITS[uid].limit && countOf(wbs, uid) > UNITS[uid].limit) err.push(`${UNITS[uid].name} may be taken at most ${UNITS[uid].limit} times.`);
  if (key === 'RN' && wbs.some(w => w.f.some(f => UNITS[f.uid].hero && !rnFollower(f.uid, wbs)))) err.push('Heroes may only join another Warband if the army holds nothing but Heroes, and no Hunter Orc Captain (the Castellan may always join one).');
  // Harad and The Serpent Horde: up to half of the warriors may carry bows (Tabletop Admiral adjustLimits, bow 50%)
  // Erebor & Dale: up to half of the Dale Warriors may have a bow, and up to half of the Erebor Warriors throwing weapons
  const folk = kw => wbs.reduce((s, w) => s + w.f.reduce((a, f) => a + (!UNITS[f.uid].hero && UNITS[f.uid].kw.includes(kw) ? f.n : 0), 0), 0);
  const bowLimit = key === 'ED' ? Math.ceil(folk('Dale') / 2) : Math.ceil(warriors * (['HAR', 'AH', 'SH'].includes(key) ? 1 / 2 : 1 / 3));
  const thrLimit = key === 'ED' ? Math.ceil(folk('Erebor') / 2) : Math.ceil(warriors / (['FI', 'AT', 'WI'].includes(key) ? 2 : 3));   // Fords of Isen, Army of Thrór and Wolves of Isengard: up to half may carry throwing weapons
  if (bows > bowLimit) err.push(`Too many bows: ${bows}, at most ${bowLimit} (${key === 'ED' ? 'half of the Dale Warriors' : (['HAR', 'AH', 'SH'].includes(key) ? 'half' : 'a third') + ' of the warriors'}).`);
  if (throws > thrLimit) err.push(`Too many throwing weapons: ${throws}, at most ${thrLimit}${key === 'ED' ? ' (half of the Erebor Warriors)' : ''}.`);
  if (pts > limit) err.push(`${pts} points is more than the limit of ${limit}.`);
  if (!wbs.length) err.push('Add at least one warband.');
  if (key === 'MOTW') { if (!wbs.some(w => w.hero === 'aragorn')) err.push('Men of the West must include Aragorn, King Elessar.'); if (cav && eagles) err.push('Cavalry and Eagles cannot be combined in this army.'); }
  if (key === 'LA') {
    const uq = k => wbs.some(w => UNITS[w.hero].unique && UNITS[w.hero].kw.includes(k));
    if (!uq('Númenor')) err.push('The Last Alliance must include Elendil or Isildur.');
    if (!uq('Rivendell')) err.push('The Last Alliance must include a unique Rivendell Hero (Gil-galad, Elrond or Erestor).');
  }
  if (key === 'ASL') {
    if (!fixedGen) err.push('Assault on Lothlórien must include Muzgûr, who is always the General.');
    if (!wbs.some(w => SPIDER_LORDS.includes(w.hero))) err.push('Assault on Lothlórien must include a unique Goblin Hero (Drúzhag or Ashrak).');
    const n = kw => folk(kw) + wbs.filter(w => UNITS[w.hero].kw.includes(kw)).length;
    if (n('Goblin') > n('Orc')) err.push(`Assault on Lothlórien may not include more Goblin models (${n('Goblin')}) than Orc models (${n('Orc')}).`);
  }
  if (key === 'TT' && !['bill_troll', 'bert_troll', 'tom_troll'].every(t => wbs.some(w => w.hero === t || w.f.some(f => f.uid === t)))) err.push('The Three Trolls must include Bill, Bert and Tom; Bill is always the General.');
  if (key === 'WPA' && !fixedGen) err.push('Wolf Pack of Angmar must include a Wild Warg Chieftain, who is always the General.');
  if (key === 'UMB' && !wbs.some(w => w.hero === 'hasharin')) err.push('Umbar must include at least one Hasharin.');
  // Usurpers of Edoras: Freca is the General if he is there, and then no War Mûmak comes
  if (key === 'UE' && fixedGen && wbs.some(w => w.hero === 'war_mumak')) err.push('Usurpers of Edoras cannot include both Freca and a War Mûmak of Harad.');
  if (['BD', 'EAS', 'GT', 'WI', 'BH', 'SH', 'PDG', 'BR'].includes(key) && !fixedGen) err.push(`${A.naam} must include ${UNITS[FIXED_GEN[key]].name}, who is always the General.`);
  if (key === 'BR' || key === 'WOW') { const n = wbs.filter(w => w.hero !== 'witchking_b').length; if (n > 8) err.push(`${A.naam} may include at most 8 Ringwraiths beside the Witch-king, now ${n}.`); }
  if (key === 'GD' && !wbs.some(w => w.hero === 'girion')) err.push('Garrison of Dale must include Girion, Lord of Dale, who is always the General.');
  if (key === 'AUH' && !fixedGen) err.push('Assault Upon Helm’s Deep must include an Uruk-hai Captain, who is always the General.');
  if (key === 'ED') {
    if (!wbs.some(w => w.hero === 'girion')) err.push('Erebor & Dale must include Girion, Lord of Dale.');
    if (!wbs.some(w => UNITS[w.hero].unique && UNITS[w.hero].kw.includes('Erebor'))) err.push('Erebor & Dale must include a unique Erebor Hero (Thrór, Thráin, or the young Thorin, Balin or Dwalin).');
  }
  if (key === 'DE') {
    const uq = dale => wbs.some(w => UNITS[w.hero].unique && UNITS[w.hero].kw.includes('Dale') === dale);
    if (!uq(false)) err.push('Defenders of Erebor must include a unique Erebor Hero (such as Dáin or Thorin).');
    if (!uq(true)) err.push('Defenders of Erebor must include Brand or Bard.');
  }
  if (key === 'LIN' && !wbs.some(w => w.hero === 'gilgalad')) err.push('Lindon must include Gil-galad, who is always the General.');
  if (key === 'COR' && !['dalamyr', 'corsair_captain'].some(h => wbs.some(w => w.hero === h))) err.push('A Corsair Fleets army must include a Corsair Captain, who is always the General (unless Dalamyr is taken).');
  if (['RT', 'RH', 'RO'].includes(key) && !wbs.some(w => w.hero === 'theoden')) err.push(A.naam + ' must include Théoden, who is always the General.');
  if (key === 'RE' && !wbs.some(w => w.hero === 'eomer')) err.push('Riders of Éomer must include Éomer, who is always the General.');
  if (key === 'FI' && !wbs.some(w => w.hero === 'theodred')) err.push('Fords of Isen must include Théodred, who is always the General.');
  if (key === 'BFA' && wbs.filter(w => w.opts.some(id => (optOf(w.hero, id) || {}).orcrist)).length > 1) err.push('There is only one Orcrist: Thorin or Legolas may carry it, not both.');
  if (key === 'EG' || key === 'RA' || key === 'BFA') {
    const n = uid => wbs.reduce((s, w) => s + w.f.reduce((a, f) => a + (f.uid === uid ? f.n : 0), 0), 0);
    if (n('fledgeling') > n('great_eagle')) err.push(A.naam + ' may not include more Fledgeling Great Eagles than Great Eagles.');
  }
  if (key === 'DN' && !wbs.some(w => w.hero === 'dragon')) err.push('Dragons of the North must include a Dragon as its General.');
  if (key === 'DS' && !wbs.some(w => w.hero === 'smaug')) err.push('Desolator of the North must include Smaug.');
  if (key === 'DN') { // Supreme Jealousy
    const combos = wbs.filter(w => w.hero === 'dragon' && w.opts.length).map(w => w.opts.slice().sort().join('+'));
    if (new Set(combos).size < combos.length) err.push('Supreme Jealousy: each Dragon must have a different combination of options.');
  }
  if (key === 'LS' && !wbs.some(w => w.hero === 'lurtz')) err.push('Lurtz’s Scouts must include Lurtz, who is always the General.');
  if (key === 'US' && !wbs.some(w => w.hero === 'ugluk')) err.push('Uglúk’s Scouts must include Uglúk, who is always the General.');
  if (key === 'RA' && !fixedGen) err.push('Radagast’s Alliance must include Radagast, who is always the General.');
  if (key === 'GE' && !fixedGen) err.push('The Grief of Éomer must include Éomer, who is always the General.');
  if (key === 'TC') {
    if (!fixedGen) err.push('Thorin’s Company must include Thorin Oakenshield, who is always the General.');
    if (eagles && !wbs.some(w => w.f.some(f => f.uid === 'gandalf_tc'))) err.push('The Eagles only join Thorin’s Company if the army includes Gandalf the Grey.');
  }
  if (key === 'FC') {
    if (!fixedGen) err.push('Fields of Celebrant must include Eorl the Young, who is always the General.');
    if (wbs.filter(w => w.hero === 'king_men').length !== 1) err.push('Fields of Celebrant must include exactly one King of Men (Gondor).');
  }
  if (key === 'RM' && !fixedGen) err.push('Reclamation of Moria must include Balin, who is always the General.');
  if (key === 'AR' && !fixedGen) err.push('Assault on Ravenhill must include Thorin, who is always the General.');
  if (key === 'DUN' && !fixedGen) err.push('The Army of Dunland must include Thrydan Wolfsbane, who is always the General.');
  if (key === 'AOD' && !fixedGen) err.push('The Army of Dale must include Brand, King of Dale, who is always the General.');
  if (key === 'AOG' && !fixedGen) err.push('The Army of Gothmog must include Gothmog, who is always the General.');
  if (key === 'RMW' && !princeOrRanger(wbs)) err.push('Rangers of Mirkwood must include Legolas or Tauriel, who is always the General.');
  if (key === 'CU') {
    if (!fixedGen) err.push('Cirith Ungol must include Shagrat, who is always the General.');
    if (!wbs.some(w => w.hero === 'gorbag')) err.push('Cirith Ungol must include Gorbag.');
  }
  if (key === 'SL' && !fixedGen) err.push('Survivors of Lake-town must include Bard the Bowman, who is always the General.');
  if (key === 'MI' && !fixedGen) err.push('Muster of Isengard must include Saruman, who is always the General.');
  if (key === 'IH' && !fixedGen) err.push('The Iron Hills must include Dáin Ironfoot, who is always the General.');
  if (key === 'EE' && wbs.length && !wbs.some(w => UNITS[w.hero].unique)) err.push('Expedition to the East must include a unique Hero (Múrin, Drár or Cirion) as its General.');
  if ((key === 'IH' || key === 'EE') && wbs.some(w => w.hero === 'murin') && !wbs.some(w => w.hero === 'drar')) warn.push('Drár comes along with Múrin for free: add him as a warband of his own.');
  if (key === 'BF' && !fixedGen) err.push('Breaking of the Fellowship must include Aragorn (Strider), who is always the General.');
  if (key === 'MM' && !fixedGen) err.push('Minas Morgul must include the Witch-king of Angmar, who is always the General.');
  // Army of the Great Eye: the General must be a Ringwraith (the highest Heroic Tier among them)
  const wraithGen = key === 'AGE' ? wbs.filter(w => UNITS[w.hero].kw.includes('Ringwraith')).sort((a, b) => TIERS[A.heroes[b.hero]].rank - TIERS[A.heroes[a.hero]].rank)[0] : null;
  if (key === 'AGE' && !wraithGen) err.push('The Army of the Great Eye must include a Ringwraith as its General.');
  if (key === 'BG') {
    if (!fixedGen) err.push('The Black Gate must include a Mordor Troll Chieftain, who is always the General.');
    if (!wbs.some(w => w.hero === 'mouth')) err.push('The Black Gate must include the Mouth of Sauron.');
  }
  for (const w of wbs) for (const id of (UNITS[w.hero].mustMount && UNITS[w.hero].mustMount[key]) || []) if (!id.split('|').some(k => w.opts.includes(k))) err.push(`${UNITS[w.hero].name.split(',')[0]} must take the ${id.split('|').map(k => optOf(w.hero, k).naam).join(' or the ')} in ${A.naam}.`);
  if (key === 'WH' && wbs.some(w => w.hero === 'grima') && !wbs.some(w => w.hero === 'saruman')) warn.push('Without Saruman, Gríma deploys among the enemy (A Traitor Within).');
  let gen = null;
  if (key === 'MOTW') gen = wbs.find(w => w.hero === 'aragorn');
  if (key === 'MT' && wbs.some(w => w.hero === 'denethor')) gen = wbs.find(w => w.hero === 'denethor');   // he must be the General
  if (key === 'LIN') gen = wbs.find(w => w.hero === 'gilgalad');
  if (key === 'COR' && !wbs.some(w => w.hero === 'dalamyr')) gen = wbs.find(w => w.hero === 'corsair_captain') || null;
  if (['RT', 'RH', 'RO'].includes(key)) gen = wbs.find(w => w.hero === 'theoden');
  if (key === 'RE') gen = wbs.find(w => w.hero === 'eomer');
  if (key === 'FI') gen = wbs.find(w => w.hero === 'theodred');
  if (key === 'LS') gen = wbs.find(w => w.hero === 'lurtz');
  if (key === 'US') gen = wbs.find(w => w.hero === 'ugluk');
  if (key === 'RMW') gen = princeOrRanger(wbs);
  if (key === 'EE') gen = wbs.find(w => UNITS[w.hero].unique) || null;
  if (fixedGen) gen = fixedGen;
  if (key === 'KD') gen = kdKing(wbs);   // a Dwarf King who leads Khazad Guard has to be the General
  if (wraithGen) gen = wraithGen;
  if (!gen) { let b = -1; for (const w of wbs) { const r = TIERS[A.heroes[w.hero]].rank; if (r > b && w.hero !== 'grima') { b = r; gen = w; } } }
  // a Dragon may take up to two options; Beast of Legend lets the General of Dragons of the North take three
  for (const w of wbs) if (UNITS[w.hero].flags.dragonOpts) { const max = key === 'DN' && w === gen ? 3 : 2; if (w.opts.length > max) err.push(`${w === gen && key === 'DN' ? 'The Dragon that is your General' : 'A Dragon'} may take at most ${max} options, now ${w.opts.length}.`); }
  return { pts, models, warriors, bows, bowLimit, throws, thrLimit, err, warn, gen: gen ? UNITS[gen.hero].name : '–', bp: A.breakAt ? Math.floor(models * A.breakAt) : models / 2 };
}

/* how many of this unit the army has, as leaders and as followers */
const countOf = (wbs, uid) => wbs.reduce((s, w) => s + (w.hero === uid ? 1 : 0) + w.f.reduce((a, f) => a + (f.uid === uid ? f.n : 0), 0), 0);
/* Rise of the Necromancer: an army of only Heroes without Hunter Orc Captains may be one Warband, so its Heroes may follow another Hero */
const rnFollower = (uid, wbs) => uid === 'castellan' || wbs.every(w => w.hero !== 'hunter_orc_captain' && w.f.every(f => UNITS[f.uid].hero));
/* ------- builder ------- */
const online = () => R.mode === 'online' && window.WTNET && WTNET.active;
function drawBuild() {
  $('legacyTog').checked = !!R.legacy;
  document.querySelector('#scrBuild .tabs').hidden = online();
  if (online()) {
    const me = WTNET.side; document.querySelector('.build').dataset.tab = me;
    for (const side of ['good', 'evil']) { if (side === me) drawSide(side); else $(side === 'good' ? 'buildGood' : 'buildEvil').innerHTML = WTNET.otherHTML(); }
    $('scrBuild').classList.toggle('locked', WTNET.ready);
    const ok = !check(me).err.length;
    $('toBattle').textContent = WTNET.ready ? 'Change my army' : 'Ready for battle';
    $('toBattle').disabled = !ok && !WTNET.ready;
    $('buildState').textContent = ok || WTNET.ready ? WTNET.status() : 'First solve the red points.';
    drawTotals([me]); drawPortraits();
    return;
  }
  $('scrBuild').classList.remove('locked'); $('toBattle').textContent = 'To the battlefield';
  for (const side of ['good', 'evil']) drawSide(side);
  const ok = ['good', 'evil'].every(s => !check(s).err.length);
  $('toBattle').disabled = !ok;
  drawTotals(['good', 'evil']); drawPortraits();
  $('buildState').textContent = ok ? (R.mode === 'npc' ? `Ready. You lead ${R.you === 'good' ? 'Good' : 'Evil'}; the NPC leads the other army.` : 'Both armies are ready for battle.') : 'First solve the red points.';
}
/* the points of each army stay in view in the bar at the bottom */
function drawTotals(sides) {
  $('buildTotals').innerHTML = sides.map(sd => { const c = check(sd), bad = c.err.length > 0;
    return `<span class="tot ${sd} ${bad ? 'bad' : ''}" title="${esc(ARMY[R.lists[sd]].naam)}"><span class="tn">${esc(ARMY[R.lists[sd]].naam)}</span> <b>${c.pts}</b>/${R.limit}${meter(c.pts, R.limit)}</span>`; }).join('');
}
function drawSide(side) {
  const key = R.lists[side], A = ARMY[key], wbs = R.sides[side], c = check(side);
  const box = $(side === 'good' ? 'buildGood' : 'buildEvil');
  const taken = new Set(wbs.flatMap(w => [w.hero, UNITS[w.hero].companion, ...w.f.map(f => f.uid)]));
  const heroOpts = Object.entries(A.heroes).filter(([h]) => !UNITS[h].companionOnly && !(UNITS[h].unique && taken.has(h)) && !(UNITS[h].limit && countOf(wbs, h) >= UNITS[h].limit) && (!UNITS[h].with || taken.has(UNITS[h].with)) && (R.legacy || !UNITS[h].legacy))
    .map(([h, t]) => `<option value="${h}">${esc(hName(h))}${UNITS[h].companion ? ' & ' + esc(UNITS[UNITS[h].companion].name) : ''} – ${UNITS[h].pts} pts (${TIERS[t].naam})${UNITS[h].legacy ? ' · Legacy' : ''}</option>`).join('');
  const who = online() ? 'You' : R.mode === 'npc' ? (R.you === side ? 'You' : 'The NPC') : side === 'good' ? 'Player 1' : 'Player 2';
  const look = armyLook(key);
  const chooser = online() && !WTNET.ready ? `<section class="onarmies"><h3 class="${side}">Choose your army</h3>${savedCards(side)}${armyThemes(side, LISTS.filter(l => l.side === side && OPEN_LISTS[l.id]))}</section>` : '';
  box.innerHTML = chooser + `
    <div class="colhead" style="--ac:${look.color}"><span class="crest">${look.svg}</span>
      <div class="cht"><h3 class="${side}">${esc(A.naam)} <small>· ${who}</small></h3>
      <div class="ptsline"><span class="pts"><b class="${c.pts > R.limit ? 'over' : ''}">${c.pts}</b> / ${R.limit} pts</span>${meter(c.pts, R.limit)}</div></div></div>
    <div class="sumrow"><span><b>${c.models}</b> models</span>
      <span>Break Point <b>${c.bp}</b></span><span>bows <b>${c.bows}</b>/${c.bowLimit}</span><span>throwing <b>${c.throws}</b>/${c.thrLimit}</span><span>General: ${esc(c.gen)}</span></div>
    <ul class="issues">${c.err.map(e => `<li>${esc(e)}</li>`).join('')}${c.warn.map(e => `<li>${esc(e)}</li>`).join('')}${!c.err.length ? '<li class="ok">This army follows the rules.</li>' : ''}</ul>
    ${savedBar(side)}
    ${wbs.map((w, i) => wbHTML(side, w, i)).join('')}
    <div class="addrow"><select id="addHero_${side}"><option value="">New warband: choose a Hero…</option>${heroOpts}</select>
      <button data-act="addwb" data-side="${side}">Add</button>
      <button data-act="preset" data-side="${side}">Sample army</button><button data-act="clear" data-side="${side}">Clear</button></div>
    <div class="armyrules">${A.regels.map(([n, t]) => `<p><b>${esc(n)}</b> – ${esc(t)}</p>`).join('')}</div>`;
}
const gearSelect = (uid, cur, attrs, key, hero) => `<select ${attrs} aria-label="Gear">${gearChoices(uid, key, hero).map(o => `<option value="${o.id}" ${o.id === cur ? 'selected' : ''}>${esc(o.naam)}${o.pts ? ` (+${o.pts} pts)` : ''}</option>`).join('')}</select>`;
const kwOf = uid => UNITS[uid].kw.includes('Númenor') ? 'Númenor' : UNITS[uid].kw.includes('Rivendell') ? 'Rivendell' : '';
const raceOf = uid => UNITS[uid].kw.includes('Uruk-hai') ? 'Uruk-hai' : UNITS[uid].kw.includes('Orc') ? 'Orc' : '';
/* Legions of Mordor: a Warrior joins only a Hero of its own faction (Mordor, Harad, Easterling); the Dragon Cult keeps to itself;
   a War Mûmak's warband is the crew of its Howdah */
const LOM_FACTIONS = ['Mordor', 'Harad', 'Easterling'];
const factionOf = uid => LOM_FACTIONS.find(k => UNITS[uid].kw.includes(k)) || '';
function lomLegal(hero, uid) {
  const h = UNITS[hero], u = UNITS[uid];
  if (h.howdahCrew && !h.outside && !h.howdahCrew.includes(uid)) return false;
  if (h.flags.dragonCult && !u.flags.cultWarrior) return false;
  if (u.flags.cultWarrior && !h.kw.includes('Black Dragon')) return false;
  return h.kw.includes(factionOf(uid));
}
const lomWhy = (hero, uid) => { const h = UNITS[hero], u = UNITS[uid];
  if (h.howdahCrew && !h.outside && !h.howdahCrew.includes(uid)) return `The Howdah of ${hName(hero)} holds only Haradrim Warriors.`;
  if (h.flags.dragonCult && !u.flags.cultWarrior) return `${h.name} may only lead Black Dragon Warriors.`;
  if (u.flags.cultWarrior && !h.kw.includes('Black Dragon')) return `${u.name} may only join the warband of a Black Dragon Hero.`;
  return `${u.name} may only join the warband of a ${factionOf(uid)} Hero.`; };
/* The Serpent Horde: Serpent Guard and Serpent Riders need a Hero with their Leader rule (flags.leads); a War Mûmak's warband is the crew of its Howdah */
const SERPENTS = ['serpent_guard', 'serpent_rider'];
const shLegal = (hero, uid) => UNITS[hero].howdahCrew ? UNITS[hero].howdahCrew.includes(uid) : !SERPENTS.includes(uid) || (UNITS[hero].flags.leads || []).includes(uid);
const shWhy = (hero, uid) => UNITS[hero].howdahCrew ? `The Howdah of ${hName(hero)} holds only Haradrim Warriors.` : uid === 'serpent_guard' ? 'Serpent Guard may only join the warband of Suladân or Raza.' : 'Serpent Riders may only join the warband of Suladân.';
/* Minas Tirith: Leader (Citadel Guard) and Leader (Guard of the Fountain Court) heroes may include those Warriors; other Warriors are free */
const mtLegal = (hero, uid) => uid === 'citadel_guard' ? !!UNITS[hero].flags.leaderCitadel : uid === 'fountain_guard' ? !!UNITS[hero].flags.leaderFountain : true;
const mtWhy = (hero, uid) => uid === 'citadel_guard' ? `${UNITS[uid].name} may only join the warband of a Leader (Citadel Guard) Hero.` : `${UNITS[uid].name} may only join the warband of a Leader (Guard of the Fountain Court) Hero.`;
/* Fields of Celebrant and The Grief of Éomer: Rohan Warriors join a Rohan Hero, Gondor Warriors a Gondor Hero; Sons of Eorl and Citadel Guard need their Leader */
const allyKw = uid => UNITS[uid].kw.includes('Rohan') ? 'Rohan' : 'Gondor';
const allyLegal = (hero, uid) => uid === 'son_eorl' ? !!UNITS[hero].flags.leaderEorl : uid === 'citadel_guard' ? !!UNITS[hero].flags.leaderCitadel : allyKw(uid) === allyKw(hero);
/* Khazad-dûm: without Durin a Dwarf King can be the General, and then he leads Khazad Guard. The King who has them is the one meant */
const kdKing = wbs => wbs.some(w => w.hero === 'durin') ? null : wbs.find(w => w.hero === 'dwarf_king' && w.f.some(f => f.uid === 'khazad_guard')) || null;
/* The Battle of Five Armies: Warriors join a Hero of their own people; Lake-town Warriors also Gandalf or Bilbo, Eagles also Radagast or Beorn */
const BFA_FOLK = [['Elf', 'an Elf Hero'], ['Dwarf', 'a Dwarf Hero'], ['Lake-town', 'a Lake-town Hero, Gandalf or Bilbo', 'gandalf_grey', 'bilbo_mb'], ['Eagle', 'an Eagle Hero, Radagast or Beorn', 'radagast', 'beorn']];
const bfaFolk = uid => BFA_FOLK.find(([k]) => UNITS[uid].kw.includes(k)) || [];
const bfaLegal = (hero, uid) => { const [kw, , ...also] = bfaFolk(uid); return !!UNITS[uid].hero || UNITS[hero].kw.includes(kw) || also.includes(hero); };
/* Assault on Lothlórien: the Heroes who may lead Spiders */
const SPIDER_LORDS = ['druzhag', 'ashrak'];
/* Usurpers of Edoras: Lord Thorne leads Rohirrim Traitors and nobody else does, a War Mûmak only its Haradrim crew */
const ueLegal = (hero, uid) => (uid === 'rohirrim_traitor') === (hero === 'thorne') && (uid === 'harad_warrior') === (hero === 'war_mumak');
/* Moria: Beast Warriors only with Drúzhag; Army of the Great Eye: only with Razgush. The Isengard Warg always needs Drúzhag there */
const unitLegal = (key, hero, uid) => UNITS[hero] && UNITS[hero].noFol ? false : key === 'UE' ? ueLegal(hero, uid) : key === 'TT' ? hero === 'bill_troll' : key === 'MO' || key === 'AGE' ? !UNITS[uid].kw.includes('Beast') || hero === (key === 'MO' ? 'druzhag' : 'razgush') : key === 'ASL' ? uid === 'isengard_warg' ? hero === 'druzhag' : !UNITS[uid].kw.includes('Spider') || SPIDER_LORDS.includes(hero) : uid === 'palace_guard' ? !!UNITS[hero].flags.leaderPalace : uid === 'dun_huscarl' ? !!UNITS[hero].flags.leaderHuscarl : uid === 'bards_family' ? hero === 'bard' || (key === 'ALT' && hero === 'tauriel') : key === 'BFA' ? bfaLegal(hero, uid) : key === 'ALT' ? (UNITS[uid].hero ? hero === 'tauriel' : UNITS[hero].kw.includes('Lake-town')) : uid === 'khazad_guard' ? key === 'RM' ? hero === 'balin_moria' : hero === 'durin' || hero === 'dwarf_king' : UNITS[hero] && UNITS[hero].flags && UNITS[hero].flags.dragonCult ? !!UNITS[uid].flags.cultWarrior : key === 'EAS' ? !UNITS[uid].flags.cultWarrior || UNITS[hero].kw.includes('Black Dragon') : key === 'LOM' ? lomLegal(hero, uid) : key === 'SH' ? shLegal(hero, uid) : key === 'MT' ? mtLegal(hero, uid) : key === 'FC' || key === 'GE' ? allyLegal(hero, uid) : key === 'BF' ? (uid === 'lor_w') === (hero === 'haldir') : key === 'TC' ? (uid === 'great_eagle') === (hero === 'gwaihir') : uid === 'rohan_guard' ? (ROYAL_GUARD_HEROES[key] || []).includes(hero) : key === 'DE' || key === 'ED' ? UNITS[uid].kw.includes('Dale') === UNITS[hero].kw.includes('Dale') : key === 'RMW' ? UNITS[hero].kw.includes('Mirkwood') : key === 'EE' ? UNITS[uid].kw.includes('Dwarf') === UNITS[hero].kw.includes('Dwarf') : key === 'LA' ? kwOf(uid) === kwOf(hero) : key === 'US' || key === 'CU' ? raceOf(uid) === raceOf(hero) : !(key === 'MOTW' && ((uid === 'great_eagle') !== (hero === 'gwaihir')));
const meter = (v, max) => `<span class="meter ${v > max ? 'over' : ''}" aria-hidden="true"><i style="width:${Math.min(100, v / max * 100).toFixed(1)}%"></i></span>`;
/* which warband cards are open, by side and position */
const openWb = { good: new Set(), evil: new Set() };
const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function wbHTML(side, w, i) {
  const key = R.lists[side], A = ARMY[key], u = UNITS[w.hero], tier = A.heroes[w.hero];
  const n = w.f.reduce((s, f) => s + f.n * crewN(f.uid), 0), max = maxFol(w.hero, tier, key);
  const pts = heroPts(w) + w.f.reduce((s, f) => s + folPts(f), 0), models = 1 + (u.companion ? 1 : 0) + entryModels(w) + n, open = openWb[side].has(i);
  const options = u.opts.filter(o => optHere(o, key)).map(o => `<label><input type="checkbox" data-act="hopt" data-side="${side}" data-i="${i}" data-o="${o.id}" ${w.opts.includes(o.id) ? 'checked' : ''}> ${esc(o.naam)} (${o.pts})</label>`).join('');
  const here = R.sides[side], units = A.warriors.filter(uid => unitLegal(key, w.hero, uid) && (R.legacy || !UNITS[uid].legacy) && !(key === 'RN' && UNITS[uid].hero && (!rnFollower(uid, here) || countOf(here, uid) >= (UNITS[uid].unique ? 1 : UNITS[uid].limit || 99))));
  const pick = (w.pick && units.includes(w.pick)) ? w.pick : units[0];
  const rows = w.f.map((f, j) => { const fu = UNITS[f.uid];
    return `<li><span class="un">${esc(fu.name)}${fu.legacy ? ' <em class="lg">Legacy</em>' : ''} <small>${fu.pts} pts each</small></span>
      ${gearChoices(f.uid, key, w.hero).length > 1 ? gearSelect(f.uid, f.opt, `data-act="rowgear" data-side="${side}" data-i="${i}" data-j="${j}"`, key, w.hero) : '<span class="muted">no options</span>'}
      <span class="step"><button data-act="dec" data-side="${side}" data-i="${i}" data-j="${j}" aria-label="One fewer">−</button><span>${f.n}</span><button data-act="inc" data-side="${side}" data-i="${i}" data-j="${j}" aria-label="One more">+</button></span>
      <span class="rp">${folPts(f)} pts</span></li>`; }).join('');
  const gearName = f => { const o = f.opt && optOf(f.uid, f.opt); return o ? ` (${o.naam})` : ''; };
  const crewTxt = u.siege ? 'The engine with ' + u.siege.crew.map(([c, k]) => `${k}× ${UNITS[c].name}`).concat(['its Siege Veteran']).join(', ') : beastIn(w) ? `${u.name} rides ${u.warBeast ? 'the ' : ''}${UNITS[beastIn(w)].name}` : u.group ? `${u.name} with ${[...new Set(u.group)].map(c => `${u.group.filter(x => x === c).length}× ${UNITS[c].name}`).join(', ')}` : '';
  const summary = w.f.length ? (crewTxt ? esc(crewTxt) + ' · ' : '') + w.f.map(f => `${f.n}× ${esc(UNITS[f.uid].name)}${esc(gearName(f))}`).join(' · ') : crewTxt ? esc(crewTxt) : max ? 'No followers yet' : 'Leads no followers';
  const heroGear = w.opts.map(id => (optOf(w.hero, id) || {}).naam).filter(Boolean);
  return `<div class="wb ${open ? 'open' : ''}">
    <button class="wbhead" data-act="fold" data-side="${side}" data-i="${i}" aria-expanded="${open}">
      <img class="portrait" alt="" data-portrait="${side}|${w.hero}|${w.opts.join(',')}" width="56" height="56">
      <span class="wbt"><b>${esc(hName(w.hero))}${u.companion ? ' & ' + esc(UNITS[u.companion].name) : ''}${u.legacy ? ' <em class="lg">Legacy</em>' : ''}</b>
        <small>${TIERS[tier].naam}${heroGear.length ? ' · ' + esc(heroGear.join(', ')) : ''}</small></span>
      <span class="wbn"><b>${pts}</b> pts<small>${models} model${models > 1 ? 's' : ''}${max ? ` · ${n}/${max}` : ''}</small></span>${CHEV}</button>
    ${open ? `<div class="wbbody">
    ${options ? `<div class="opts">${options}</div>` : ''}
    ${crewTxt ? `<p class="muted">${esc(crewTxt)}.</p>` : ''}
    ${rows ? `<ul class="fl">${rows}</ul>` : max && units.length ? '<p class="muted empty">No followers yet – a warband with only its Hero is allowed.</p>' : ''}
    ${max && units.length ? `<div class="addunit"><label>Unit <select data-act="pickunit" data-side="${side}" data-i="${i}">${units.map(uid => `<option value="${uid}" ${uid === pick ? 'selected' : ''}>${esc(UNITS[uid].name)} (${UNITS[uid].pts} pts)${UNITS[uid].legacy ? ' · Legacy' : ''}</option>`).join('')}</select></label>
      <label>Gear ${gearSelect(pick, gearChoices(pick, key, w.hero)[0].id, `id="addG_${side}_${i}"`, key, w.hero)}</label>
      <label>How many <input type="number" id="addN_${side}_${i}" min="1" max="${Math.max(1, max - n)}" value="1"></label>
      <button data-act="addf" data-side="${side}" data-i="${i}" ${n >= max ? 'disabled title="This warband is full"' : ''}>Add to warband</button></div>` : ''}
    <div class="wbfoot"><span class="muted">Hero ${heroPts(w)} pts${max ? ` · followers ${pts - heroPts(w)} pts` : ''}</span><button class="small ghost" data-act="delwb" data-side="${side}" data-i="${i}">Remove warband</button></div>
    </div>` : `<p class="wbsum">${summary}</p>`}
  </div>`;
}
/* fill in the hero portraits one at a time, so the page never waits for them */
function drawPortraits() {
  if (!window.WT_PORTRAIT) return;
  const next = () => {
    const img = document.querySelector('img.portrait:not([src])'); if (!img) return;
    const [side, uid, opts] = img.dataset.portrait.split('|');
    try { img.src = WT_PORTRAIT(side, uid, opts ? opts.split(',') : []); } catch (e) { img.src = 'data:,'; img.classList.add('none'); }
    requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
}
$('scrBuild').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
  if (b.dataset.act === 'fold') { const o = openWb[b.dataset.side], i = +b.dataset.i; if (o.has(i)) o.delete(i); else o.add(i); return drawBuild(); }
  if (online() && WTNET.ready) return;
  const side = b.dataset.side, wbs = side && R.sides[side], i = +b.dataset.i, j = +b.dataset.j;
  switch (b.dataset.act) {
    case 'addwb': { const h = $('addHero_' + side).value; if (!h) return; wbs.push({ hero: h, opts: ((UNITS[h].mustMount || {})[R.lists[side]] || []).map(id => id.split('|')[0]), f: [] }); openWb[side].add(wbs.length - 1); break; }
    case 'delwb': wbs.splice(i, 1); openWb[side] = new Set([...openWb[side]].filter(k => k !== i).map(k => k > i ? k - 1 : k)); break;
    case 'preset': R.sides[side] = preset(R.lists[side]); openWb[side].clear(); break;
    case 'pickarmy': openList(side, b.dataset.list); break;
    case 'openmine': if (!b.dataset.saved) return; openSaved(side, b.dataset.saved); break;
    case 'savemine': storeArmy(side); break;
    case 'savenew': storeArmy(side, true); break;
    case 'dropmine':   // the army stays on the screen, only the saved one goes
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure? Click again'; return; }
      WTARMIES.drop(R.from[side]); delete R.from[side]; delete draft[side]; break;
    case 'clear': R.sides[side] = []; openWb[side].clear(); break;
    case 'addf': {
      const box = b.closest('.addunit'), uid = box.querySelector('[data-act=pickunit]').value, opt = $(`addG_${side}_${i}`).value;
      const k = Math.max(1, Math.min(99, parseInt($(`addN_${side}_${i}`).value, 10) || 1));
      const ex = wbs[i].f.find(f => f.uid === uid && f.opt === opt); if (ex) ex.n += k; else wbs[i].f.push({ uid, opt, n: k });
      wbs[i].pick = uid; break;
    }
    case 'inc': wbs[i].f[j].n++; break;
    case 'dec': wbs[i].f[j].n--; if (wbs[i].f[j].n <= 0) wbs[i].f.splice(j, 1); break;
    default: return;
  }
  save(); drawBuild();
});
$('scrBuild').addEventListener('change', e => {
  const b = e.target;
  if (online() && WTNET.ready && b.id !== 'legacyTog') { drawBuild(); return; }
  if (b.dataset.act === 'openmine') { if (b.value) openSaved(b.dataset.side, b.value); save(); return drawBuild(); }
  if (b.dataset.act === 'pickunit') { R.sides[b.dataset.side][+b.dataset.i].pick = b.value; save(); return drawBuild(); }
  if (b.dataset.act === 'rowgear') {
    const fl = R.sides[b.dataset.side][+b.dataset.i].f, row = fl[+b.dataset.j]; row.opt = b.value;
    const twin = fl.find(f => f !== row && f.uid === row.uid && f.opt === row.opt); if (twin) { twin.n += row.n; fl.splice(fl.indexOf(row), 1); }
    save(); return drawBuild();
  }
  if (b.dataset.act !== 'hopt') return;
  const w = R.sides[b.dataset.side][+b.dataset.i], o = optOf(w.hero, b.dataset.o);
  if (b.checked) { if (o.group) w.opts = w.opts.filter(id => optOf(w.hero, id).group !== o.group); w.opts.push(o.id); }
  else w.opts = w.opts.filter(id => id !== o.id && optOf(w.hero, id).needs !== o.id);
  save(); drawBuild();
});
$('scrBuild').addEventListener('input', e => {   // only the button changes: drawing the column again would take the text field away
  const side = e.target.dataset.name; if (!side) return;
  draft[side] = e.target.value; const a = fromOf(side), same = isSaved(side, a), btn = e.target.parentNode.querySelector('[data-act=savemine]');
  btn.disabled = same; btn.textContent = same ? 'Saved' : a ? 'Save changes' : 'Save army';
});
$('scrBuild').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.name) e.target.parentNode.querySelector('[data-act=savemine]').click(); });
$('legacyTog').onchange = e => { R.legacy = e.target.checked; save(); drawBuild(); };
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b)); document.querySelector('.build').dataset.tab = b.dataset.tab; });
document.querySelector('.build').dataset.tab = 'good';
function rosterFrom(sides, lists, extra = {}) {
  const roster = Object.assign({ limit: R.limit, scenario: R.scenario, map: R.map, sides: {} }, extra);
  for (const side of ['good', 'evil']) roster.sides[side] = { key: lists[side], warbands: sides[side], gen: check(side, sides, lists, 99999).gen };
  return roster;
}
$('toBattle').onclick = () => {
  if (online()) return WTNET.toggleReady();
  const ctrl = R.mode === 'npc' ? { good: R.you === 'good' ? 'human' : 'ai', evil: R.you === 'evil' ? 'human' : 'ai' } : { good: 'human', evil: 'human' };
  show(null); startGame(rosterFrom(R.sides, R.lists, { ctrl }));
};

/* ------- NPC journal and training ------- */
let stopTraining = false, trainingNow = false;
/* ------- the Book of Battles ------- */
const SCEN_NAME = id => (SCENARIOS.find(x => x.id === id) || { name: id }).name;
const ARMY_NAME = k => ARMY[k] ? ARMY[k].naam : k;
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
let recTab = 'mine';
function recTabs() {
  return `<div class="rtabs" role="tablist"><button role="tab" data-rt="mine" aria-selected="${recTab === 'mine'}">Your battles</button><button role="tab" data-rt="all" aria-selected="${recTab === 'all'}">All players</button></div>`;
}
function bindRecTabs() { document.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { recTab = b.dataset.rt; drawRecord(); }); }
function drawRecord() {
  if (recTab === 'all') return drawAllPlayers();
  const all = window.WTREC ? WTREC.all() : [], mine = all.filter(b => b.you), local = all.filter(b => b.mode === 'hotseat');
  const won = mine.filter(b => b.res === 'won').length, lost = mine.filter(b => b.res === 'lost').length, drawn = mine.filter(b => b.res === 'draw').length;
  const box = $('recBody');
  if (!all.length) {
    box.innerHTML = `${recTabs()}<p class="lead">No battles written down yet.</p><p class="muted">Every battle you finish – against the NPC, at one table or online – is written in this book: who fought, who won, the Victory Points, how long it took and the heroes who did the most damage.</p>${syncLine()}`;
    bindRecTabs(); return;
  }
  // tallies keyed by army or scenario
  const tally = (rows, keyOf) => { const t = {}; for (const b of rows) for (const [k, r] of keyOf(b)) { const e = t[k] || (t[k] = { n: 0, w: 0, l: 0, d: 0 }); e.n++; if (r === 'won') e.w++; else if (r === 'lost') e.l++; else if (r === 'draw') e.d++; } return Object.entries(t).sort((a, b) => b[1].n - a[1].n); };
  const sideRes = (b, s) => !b.win ? 'draw' : b.win === s ? 'won' : 'lost';
  const yourArmies = tally(mine, b => [[b[b.you].key, b.res]]);
  const allArmies = tally(all, b => [[b.good.key, sideRes(b, 'good')], [b.evil.key, sideRes(b, 'evil')]]);
  const scen = tally(all, b => [[b.scen, b.you ? b.res : b.win ? 'won' : 'draw']]);
  const lvl = l => window.AI ? AI.levelName(l) : l || '';
  const npc = tally(all.filter(b => b.mode === 'npc'), b => [[lvl(b.level), b.res]]);
  const online = all.filter(b => b.mode === 'online');
  // honours
  let streak = 0, best = 0; for (const b of mine) { if (b.res === 'won') { streak++; best = Math.max(best, streak); } else streak = 0; }
  let cur = 0; for (let i = mine.length - 1; i >= 0 && mine[i].res === 'won'; i--) cur++;
  const wins = mine.filter(b => b.res === 'won');
  const margin = b => (b.vp ? b.vp[b.you] - b.vp[b.you === 'good' ? 'evil' : 'good'] : 0);
  const biggest = wins.slice().sort((a, b) => margin(b) - margin(a))[0];
  const quickest = wins.slice().sort((a, b) => a.turns - b.turns)[0];
  const killers = all.flatMap(b => ['good', 'evil'].filter(s => b[s].top && (!b.you || b.you === s)).map(s => ({ b, s, t: b[s].top }))).sort((a, b) => b.t.kills - a.t.kills);
  const genSlain = mine.filter(b => b[b.you === 'good' ? 'evil' : 'good'].generalSlain).length;
  const when = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' ' + new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const resChip = b => { const r = b.you ? b.res : b.win ? `${b.win === 'good' ? 'Good' : 'Evil'} won` : 'draw'; const cls = b.you ? b.res : 'neutral'; return `<span class="rchip ${cls}">${esc(r === 'won' ? 'Victory' : r === 'lost' ? 'Defeat' : r === 'draw' ? 'Draw' : r)}</span>`; };
  const modeTxt = b => b.mode === 'npc' ? `vs NPC${b.level ? ' · ' + lvl(b.level) : ''}` : b.mode === 'online' ? 'online' : 'one table';
  const bar = (w, n) => `<div class="wbar" title="${pct(w, n)}% won"><i style="width:${pct(w, n)}%"></i></div>`;
  const row = (name, e, showRes = true) => `<tr><td class="nm">${esc(name)}</td><td>${e.n}</td>${showRes ? `<td>${e.w}</td><td>${e.l}</td><td>${e.d}</td><td class="pc">${bar(e.w, e.n)}<span>${pct(e.w, e.n)}%</span></td>` : ''}</tr>`;
  const table = (title, rows, label, note) => rows.length ? `<h3>${title}</h3>${note ? `<p class="muted">${note}</p>` : ''}<table class="rtab"><thead><tr><th>${label}</th><th>Fought</th><th>Won</th><th>Lost</th><th>Drawn</th><th>Win rate</th></tr></thead><tbody>${rows.map(([k, e]) => row(label === 'Army' ? ARMY_NAME(k) : label === 'Scenario' ? SCEN_NAME(k) : k[0].toUpperCase() + k.slice(1), e)).join('')}</tbody></table>` : '';
  const minsAll = all.filter(b => b.mins), totalMins = minsAll.reduce((a, b) => a + b.mins, 0);
  const hm = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
  box.innerHTML = `${recTabs()}
    <div class="npcstats rstats">
      <div><small>Battles fought</small><b>${all.length}</b></div>
      <div><small>Won</small><b class="won">${won}</b></div>
      <div><small>Lost</small><b class="lost">${lost}</b></div>
      <div><small>Drawn</small><b>${drawn}</b></div>
      <div><small>Win rate</small><b>${mine.length ? pct(won, mine.length) + '%' : '–'}</b></div>
    </div>
    ${minsAll.length ? `<p class="center">Time at the table: <b>${hm(totalMins)}</b> · on average ${hm(Math.round(totalMins / minsAll.length))} a battle</p>` : ''}
    <p class="muted center">Won, lost and drawn count your battles against the NPC and online${local.length ? `. At one table, ${local.length} battle${local.length > 1 ? 's' : ''}: Good won ${local.filter(b => b.win === 'good').length}, Evil ${local.filter(b => b.win === 'evil').length}, drawn ${local.filter(b => !b.win).length}` : ''}.</p>
    ${mine.length ? `<div class="honours">
      <div><small>Winning streak</small><b>${cur}</b><small>best ever: ${best}</small></div>
      <div><small>Biggest victory</small><b>${biggest ? '+' + margin(biggest) + ' VP' : '–'}</b><small>${biggest ? esc(ARMY_NAME(biggest[biggest.you].key)) : ''}</small></div>
      <div><small>Quickest victory</small><b>${quickest ? quickest.turns + ' turns' : '–'}</b><small>${quickest ? esc(SCEN_NAME(quickest.scen)) : ''}</small></div>
      <div><small>Enemy generals slain</small><b>${genSlain}</b><small>in ${mine.length} battle${mine.length > 1 ? 's' : ''}</small></div>
    </div>` : ''}
    ${killers.length ? `<h3>Heroes of renown</h3><p class="muted">The most enemies slain by one model in a single battle${mine.length ? ' (your side, or either side at one table)' : ''}.</p><ol class="renown">${killers.slice(0, 5).map(k => `<li><b>${esc(k.t.name)}</b> <span>${k.t.kills} slain</span> <small>${esc(ARMY_NAME(k.b[k.s].key))} · ${esc(when(k.b.at))}</small></li>`).join('')}</ol>` : ''}
    ${table('Your armies', yourArmies, 'Army')}
    ${table('Against the NPC', npc, 'Level')}
    ${online.length ? `<p class="muted">Online: ${online.length} battle${online.length > 1 ? 's' : ''}, ${online.filter(b => b.res === 'won').length} won.</p>` : ''}
    ${table('Scenarios', scen, 'Scenario', 'Won counts your victories; at one table it counts battles with a winner.')}
    ${table('Every army on the field', allArmies, 'Army', 'Both sides of every battle, the NPC’s armies included.')}
    <h3>Recent battles</h3>
    <ul class="rlist">${all.slice(-15).reverse().map(b => `<li>${resChip(b)}<div><b>${esc(ARMY_NAME(b.good.key))}</b> against <b>${esc(ARMY_NAME(b.evil.key))}</b>${b.you ? ` <small>· you led ${b.you === 'good' ? 'Good' : 'Evil'}</small>` : ''}<br>
      <small>${esc(SCEN_NAME(b.scen))} · ${b.pts} pts · ${b.turns} turns${b.mins ? ' · ' + hm(b.mins) : ''} · ${esc(modeTxt(b))} · ${b.vp ? b.vp.good + '–' + b.vp.evil + ' VP' : ''} · ${esc(when(b.at))}</small></div></li>`).join('')}</ul>
    ${syncLine()}
    <div class="btnrow"><button id="recClear">Clear the book</button></div>`;
  bindRecTabs();
  let armed = 0;
  $('recClear').onclick = async e => { if (!armed) { armed = 1; e.target.textContent = 'Sure? Click again'; setTimeout(() => { armed = 0; if (e.target.isConnected) e.target.textContent = 'Clear the book'; }, 3000); return; } await WTREC.clear(); drawRecord(); };
}
/* anonymous counts from everyone who plays on the public site */
let allData = null, allState = 'idle';
async function loadAllPlayers() {
  if (!window.WTUSE || allState === 'loading') return;
  allState = 'loading'; drawAllPlayers();
  const months = WTUSE.months(6);
  const keys = ['opens', 'devices', 'battle-start', 'battle-end', 'mode-npc', 'mode-hotseat', 'mode-online', 'len-15', 'len-30', 'len-60', 'len-120', 'len-more']
    .concat(months.map(m => 'active-' + m), Object.keys(ARMY).map(k => 'army-' + k.toLowerCase()), SCENARIOS.filter(x => x.open).map(x => 'scen-' + x.id));
  try { allData = await WTUSE.read(keys); allState = 'done'; } catch (e) { allState = 'error'; }
  if (!$('scrRecord').hidden && recTab === 'all') drawAllPlayers();
}
function drawAllPlayers() {
  const box = $('recBody'), v = allData || {}, n = k => v[k] || 0;
  const bars = (rows) => { const max = Math.max(1, ...rows.map(r => r[1])); return `<table class="rtab ubars">${rows.map(([name, x]) => `<tr><td class="nm">${esc(name)}</td><td class="pc"><div class="wbar"><i style="width:${(x / max * 100).toFixed(0)}%"></i></div><span>${x}</span></td></tr>`).join('')}</table>`; };
  const armyRows = Object.keys(ARMY).map(k => [ARMY[k].naam, n('army-' + k.toLowerCase())]).sort((a, b) => b[1] - a[1]);
  const totalArmy = armyRows.reduce((a, r) => a + r[1], 0);
  const optOut = window.WTUSE && WTUSE.ignored;
  const top = `${recTabs()}<p class="muted">Anonymous counts from everyone who plays on the public site (markusnieuwenhuijsen-cmd.github.io). Only numbers are counted – no names, no army lists, nothing about who plays.</p>`;
  const foot = `<label class="ch optout"><input type="checkbox" id="optOut" ${optOut ? 'checked' : ''}> Leave this device out of the counts (handy for your own test games)</label>
    <p class="fine">${window.WTUSE && WTUSE.live ? 'This device is on the public site.' : 'This copy of the table does not add to the counts; only the public site does.'} The counts are kept by Abacus, a free counting service.</p>`;
  if (allState === 'idle') { box.innerHTML = `${top}<div class="btnrow"><button class="seal" id="allGo">Count the players</button></div>${foot}`; }
  else if (allState === 'loading') { box.innerHTML = `${top}<p class="lead">Counting… <small class="muted">(about ten seconds)</small></p>${foot}`; }
  else if (allState === 'error') { box.innerHTML = `${top}<p class="lead">The counting service cannot be reached from here.</p><p class="muted">Try again later, or open the public site.</p><div class="btnrow"><button id="allGo">Try again</button></div>${foot}`; }
  else {
    const months = WTUSE.months(6);
    box.innerHTML = `${top}
      <div class="npcstats rstats">
        <div><small>Devices that played</small><b>${n('devices')}</b></div>
        <div><small>Active this month</small><b>${n('active-' + months[0])}</b></div>
        <div><small>Times opened</small><b>${n('opens')}</b></div>
        <div><small>Battles begun</small><b>${n('battle-start')}</b></div>
        <div><small>Battles finished</small><b>${n('battle-end')}</b></div>
      </div>
      <h3>Armies chosen</h3><p class="muted">Every army a player led into battle (the NPC’s armies are not counted).</p>
      ${totalArmy ? bars(armyRows) : '<p class="muted">No battles yet.</p>'}
      <h3>How people play</h3>${bars([['Against the NPC', n('mode-npc')], ['Two players at one table', n('mode-hotseat')], ['Online', n('mode-online')]])}
      <h3>Scenarios</h3>${bars(SCENARIOS.filter(x => x.open).map(x => [x.name, n('scen-' + x.id)]))}
      <h3>How long a battle lasts</h3>${bars([['Under 15 minutes', n('len-15')], ['15 – 30 minutes', n('len-30')], ['30 – 60 minutes', n('len-60')], ['1 – 2 hours', n('len-120')], ['Over 2 hours', n('len-more')]])}
      <h3>Active devices per month</h3>${bars(months.slice().reverse().map(m => [new Date(m + '-15').toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), n('active-' + m)]))}
      <div class="btnrow"><button id="allGo">Count again</button></div>${foot}`;
  }
  bindRecTabs();
  const go = $('allGo'); if (go) go.onclick = () => { try { sessionStorage.removeItem('wartable-u-cache'); } catch (e) { } loadAllPlayers(); };
  const oo = $('optOut'); if (oo) oo.onchange = e => window.WTUSE && WTUSE.setIgnored(e.target.checked);
}
function syncLine() {
  const st = window.WTREC ? WTREC.state : 'local';
  return `<p class="fine sync">${st === 'synced' ? 'Kept with your account, so it follows you to other devices.' : st === 'connecting' ? 'Connecting to your account…' : window.WTACC && WTACC.available && !WTACC.user ? 'Kept in this browser on this device. Sign in under Account in the menu to take it with you.' : 'Kept in this browser on this device.'}</p>`;
}
function drawNpc() {
  const b = window.AI ? AI.brain : null; if (!b) return;
  const genes = Object.entries(AI.GENES).filter(([k]) => !['chargeMin', 'priority', 'shield'].includes(k));
  const recent = b.history.slice(-40);
  const W = 520, H = 90, bars = recent.map((h, i) => { const x = i * (W / 40), v = Math.max(-1.5, Math.min(1.5, h.r)), y = H / 2, hh = Math.abs(v) / 1.5 * (H / 2 - 4);
    return `<rect x="${x + 2}" y="${v >= 0 ? y - hh : y}" width="${W / 40 - 4}" height="${Math.max(1, hh)}" class="${h.vs === 'you' ? 'you' : 'self'} ${v >= 0 ? 'up' : 'dn'}"/>`; }).join('');
  $('npcBody').innerHTML = `
    <div class="npcstats">
      <div><small>Generation</small><b>${b.gen}</b></div><div><small>Rating</small><b>${b.rating}</b></div>
      <div><small>Against you</small><b>${b.vsHuman.w}–${b.vsHuman.l}–${b.vsHuman.d}</b><small>won · lost · drawn</small></div><div><small>Training battles</small><b>${b.selfGames}</b></div>
    </div>
    <h3>Temperament</h3><p class="muted">What the NPC has learned to value. These weights shift after every battle.</p>
    <div class="genes">${genes.map(([k, g]) => { const p = (b.w[k] - g.min) / (g.max - g.min) * 100; return `<div class="gene"><span>${esc(g.label)}</span><div class="bar"><i style="width:${p.toFixed(0)}%"></i></div></div>`; }).join('')}</div>
    <h3>Recent battles</h3><p class="muted">Each bar is one lesson: above the line it went well, below it went badly. Dark bars were against you, light bars were training.</p>
    <svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Results of recent battles"><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}"/>${bars}</svg>
    <h3>Train the NPC</h3><p>The NPC fights itself with two slightly different temperaments on both sides of the table and keeps what wins. Each round is two quick battles with the armies from the builder.</p>
    <div class="settings"><label>Rounds <select id="trainN"><option>1</option><option selected>3</option><option>5</option><option>10</option><option>25</option></select></label>
      <label>Difficulty against you <select id="npcLevel2">${levelOptions()}</select></label></div>
    <div class="btnrow"><button class="seal" id="trainGo">Start training</button><button id="npcReset">Forget everything</button></div>`;
  $('npcLevel2').value = b.level;
  $('npcLevel2').onchange = e => AI.setLevel(e.target.value);
  $('trainGo').onclick = startTraining;
  let armed = 0; $('npcReset').onclick = e => { if (!armed) { armed = 1; e.target.textContent = 'Sure? Click again'; setTimeout(() => { armed = 0; e.target.textContent = 'Forget everything'; }, 3000); return; } AI.reset(); drawNpc(); };
}
async function startTraining() {
  if (trainingNow) return;
  const n = +$('trainN').value; trainingNow = true; stopTraining = false;
  const ok = ['good', 'evil'].every(s => !check(s).err.length);
  const sides = ok ? R.sides : { good: preset('MOTW'), evil: preset('WH') }, lists = ok ? R.lists : { good: 'MOTW', evil: 'WH' };
  show(null); $('trainBar').hidden = false;
  let game = 0;
  const upd = () => { $('trainText').textContent = `Training: battle ${Math.min(game + 1, n * 2)} of ${n * 2} · generation ${AI.brain.gen}`; $('trainProg').style.width = (game / (n * 2) * 100) + '%'; };
  upd();
  await AI.train(n, rosterFrom(sides, lists), () => { game++; upd(); }, () => stopTraining);
  trainingNow = false; $('trainBar').hidden = true; window.stopGame(); $('hud').hidden = true; show('scrNpc');
}
$('trainStop').onclick = () => { stopTraining = true; $('trainText').textContent = 'Stopping after this battle…'; };

/* ------- rule status ------- */
function drawRules() {
  $('rulesBody').innerHTML = `<p>The table follows the 2024 Rules Manual, the army lists Men of the West, Army of the White Hand, Lothlórien and Depths of Moria, and the designers' commentary of July 2026 (among others Gwaihir at 200 points, Crebain D2 and W3, banner and war horn for Wild Men of Dunland, the new wording of Deadly Shot). Profiles, points and options are checked against Tabletop Admiral (game data 2026.12.18), Legacy models included.</p>
    <h3>Already working</h3><ul>${STATUS.klaar.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <h3>Still to come</h3><ul>${STATUS.later.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <p>All other army lists are already listed, with a lock.</p>`;
}
$('buildBack').onclick = () => show(online() ? 'scrOnline' : 'scrArmies');
window.WTB = { get R() { return R; }, reload: loadRoster, savedChanged: () => { if (!$('scrArmies').hidden) drawLists(); }, mapOptions, check, show, save, drawBuild, preset, PRESETS };
show('scrMenu');
}
